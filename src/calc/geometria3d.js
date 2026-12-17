/*
 * Geometría 3D de la casa como cajas (sin Three.js, funciones puras y testeables).
 * Coordenadas de planta: x hacia la derecha, y hacia el fondo, z hacia arriba (metros).
 * Todo sale de F, OP, WALLS y ESCALERA: no hay medidas repetidas aquí.
 *
 * Una caja es {x0,y0,z0,x1,y1,z1, mat, caras?, grupo}.
 *   mat: material por defecto · caras: material por cara ('+x','-x','+y','-y','+z','-z')
 *   grupo: n1 | n2 | n3 (todo lo de un piso), losa1..3, cubierta, parapetos
 */
import { FH, WH, SLAB, ESCALERA } from '../data/casa.js';
import { MUEBLES } from '../data/muebles.js';
import { piezasMueble, sillasMesa, lamparaColgante } from './muebles3d.js';

/** Espesor de muro por tipo (m). */
export const ESPESOR = { ext: 0.20, int: 0.10, par: 0.15 };
export const ALTURA_OJOS = 1.65;
const EPS = 1e-6;

/** Ubicación de cada unidad de cada abertura (las de fachada salen de fx, las demás de at). */
export function ubicaciones(OP) {
  const out = [];
  for (const op of OP) {
    const at = op.fx !== undefined ? [{ f: op.f, x: op.fx, y: 0, o: 'h' }] : (op.at || []);
    for (const p of at) {
      const c = p.o === 'h' ? p.y : p.x, a = p.o === 'h' ? p.x : p.y;
      const z0 = (p.f - 1) * FH + (op.s || 0);
      out.push({ op, k: op.k, f: p.f, o: p.o, c, a, b: a + op.w, z0, z1: z0 + op.h });
    }
  }
  return out;
}

/** Muros como segmentos normalizados: orientación, coordenada fija y tramo [a, b]. */
export function segmentos(WALLS) {
  const out = [];
  const add = (w, nivel, zb) => {
    const o = w.y1 === w.y2 ? 'h' : 'v';
    out.push({ o, c: o === 'h' ? w.y1 : w.x1, a: o === 'h' ? w.x1 : w.y1, b: o === 'h' ? w.x2 : w.y2, k: w.k, nivel, zb });
  };
  for (const n of [1, 2, 3]) for (const w of WALLS[n]) add(w, n, (n - 1) * FH);
  for (const w of WALLS.roof) add(w, 'roof', 3 * FH);
  return out;
}

const contienePunto = (s, x, y) => s.o === 'h'
  ? Math.abs(y - s.c) < EPS && x >= s.a - EPS && x <= s.b + EPS
  : Math.abs(x - s.c) < EPS && y >= s.a - EPS && y <= s.b + EPS;

/**
 * Cuánto se alarga cada extremo de un muro para cerrar las esquinas con el muro que llega.
 * Los horizontales y los verticales se alargan un poco distinto para que sus caras nunca
 * queden en el mismo plano (evita el parpadeo de caras coplanares).
 */
function extension(seg, todos, extremo) {
  const v = extremo === 'a' ? seg.a : seg.b;
  const x = seg.o === 'h' ? v : seg.c, y = seg.o === 'h' ? seg.c : v;
  let t = 0;
  for (const s of todos) if (s !== seg && s.nivel === seg.nivel && contienePunto(s, x, y)) t = Math.max(t, ESPESOR[s.k]);
  return t ? t / 2 - (seg.o === 'h' ? 0.002 : 0.001) : 0;
}

/** Altura de la parte superior de un muro según su tipo. */
function topeMuro(seg) {
  const h = seg.k === 'ext' ? FH : seg.k === 'int' ? WH : 1;
  return seg.zb + h - (seg.o === 'v' ? 0.0015 : 0);
}

/** Espacio del piso n que contiene el punto (estrictamente adentro). */
export function espacioEn(F, n, x, y) {
  const fl = F[n - 1];
  if (!fl) return null;
  return fl.rooms.find(r => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) || null;
}

/**
 * Corta un muro en cajas: resta los huecos de las aberturas (en planta y en altura).
 * @param tiposHueco qué aberturas abren hueco (para colisión solo puertas)
 */
function cortarMuro(seg, ubic, { a, b, zb, zt }, tiposHueco) {
  const ops = ubic.filter(u => tiposHueco.includes(u.k) && u.o === seg.o && Math.abs(u.c - seg.c) < EPS &&
    u.b > a + EPS && u.a < b - EPS && u.z1 > zb + EPS && u.z0 < zt - EPS);
  const cortes = [...new Set([a, b, ...ops.flatMap(u => [Math.max(a, u.a), Math.min(b, u.b)])])].sort((p, q) => p - q);
  const piezas = [];
  for (let i = 0; i < cortes.length - 1; i++) {
    const u = cortes[i], v = cortes[i + 1];
    if (v - u < EPS) continue;
    const activos = ops.filter(o => o.a <= u + EPS && o.b >= v - EPS)
      .map(o => [Math.max(zb, o.z0), Math.min(zt, o.z1)]).sort((p, q) => p[0] - q[0]);
    let z = zb;
    for (const [h0, h1] of activos) { if (h0 > z + EPS) piezas.push({ u, v, z0: z, z1: h0 }); z = Math.max(z, h1); }
    if (zt > z + EPS) piezas.push({ u, v, z0: z, z1: zt });
  }
  return { piezas, ops };
}

const cajaMuro = (seg, t, p) => seg.o === 'h'
  ? { x0: p.u, x1: p.v, y0: seg.c - t / 2, y1: seg.c + t / 2, z0: p.z0, z1: p.z1 }
  : { x0: seg.c - t / 2, x1: seg.c + t / 2, y0: p.u, y1: p.v, z0: p.z0, z1: p.z1 };

/** Resta rectángulos (huecos) a un rectángulo; devuelve hasta 4 piezas por hueco. */
export function restarRect(r, huecos) {
  let piezas = [r];
  for (const h of huecos) {
    const sig = [];
    for (const p of piezas) {
      if (h.x0 >= p.x1 || h.x1 <= p.x0 || h.y0 >= p.y1 || h.y1 <= p.y0) { sig.push(p); continue; }
      if (h.y0 > p.y0) sig.push({ ...p, y1: h.y0 });
      if (h.y1 < p.y1) sig.push({ ...p, y0: h.y1 });
      const y0 = Math.max(p.y0, h.y0), y1 = Math.min(p.y1, h.y1);
      if (h.x0 > p.x0) sig.push({ ...p, x1: h.x0, y0, y1 });
      if (h.x1 < p.x1) sig.push({ ...p, x0: h.x1, y0, y1 });
    }
    piezas = sig;
  }
  return piezas;
}

/** Datos derivados de la escalera: carriles, vacíos en losas, peldaños, barandas y bloqueos. */
export function escalera(E = ESCALERA) {
  const carril = c => c === 'izq' ? [E.x0, E.xm] : [E.xm, E.x1];
  const d = (E.y1 - E.y0) / E.peldanos, r = FH / E.peldanos;
  const tramos = E.tramos.map(t => {
    const [x0, x1] = carril(t.carril);
    return { ...t, x0, x1, zBase: (t.desde - 1) * FH, llega: t.desde + 1 };
  });
  // El piso al que llega cada tramo tiene un vacío sobre él.
  const vacios = tramos.map(t => ({ nivel: t.llega, x0: t.x0, x1: t.x1, y0: E.y0, y1: E.y1 }));
  const peldanos = [];
  for (const t of tramos) for (let i = 0; i < E.peldanos; i++) {
    const [ya, yb] = t.sube === '+y' ? [E.y0 + i * d, E.y0 + (i + 1) * d] : [E.y1 - (i + 1) * d, E.y1 - i * d];
    const top = t.zBase + (i + 1) * r; // losa de escalera dentada: deja altura libre bajo cada tramo
    peldanos.push({ x0: t.x0, x1: t.x1, y0: ya, y1: yb, z0: Math.max(t.zBase, top - E.espesor), z1: top, mat: 'por', grupo: 'n' + t.desde });
  }
  const g = 0.03; // medio espesor de barandas y bloqueos
  const zf = n => (n - 1) * FH;
  // visible: muro (pintura) o vidrio; invisible: solo para colisión (bajo los tramos)
  const barandas = [
    // Separan el tramo (carril izquierdo) del pasillo (carril derecho) en cada piso.
    { x0: E.xm - g, x1: E.xm + g, y0: E.y0, y1: E.y1, z0: zf(1), z1: zf(1) + WH, mat: 'pintura', grupo: 'n1' },
    { x0: E.xm - g, x1: E.xm + g, y0: E.y0, y1: E.y1, z0: zf(2), z1: zf(2) + WH, mat: 'vidrio', grupo: 'n2' },
    { x0: E.xm - g, x1: E.xm + g, y0: E.y0, y1: E.y1, z0: zf(3), z1: zf(3) + 1, mat: 'vidrio', grupo: 'n3' },
    // Piso 3: frente del vacío, hacia el descanso.
    { x0: E.x0, x1: E.xm - g, y0: E.y0 - g, y1: E.y0 + g, z0: zf(3), z1: zf(3) + 1, mat: 'vidrio', grupo: 'n3' },
  ];
  const bloqueos = [
    // Piso 1: no se pasa por debajo del final alto del tramo 1 desde el comedor.
    { x0: E.x0, x1: E.xm, y0: E.y1 - 0.1, y1: E.y1, z0: zf(1), z1: zf(1) + WH },
  ];
  return { E, tramos, vacios, peldanos, barandas, bloqueos, d, r };
}

/**
 * Altura del piso bajo el jugador. En un carril de la escalera la altura sigue la rampa;
 * fuera de ella se ajusta al nivel más cercano.
 */
export function alturaSuelo(x, y, z, esc = escalera()) {
  const { E } = esc;
  if (y > E.y0 && y < E.y1) {
    // Si hay tramos apilados, vale el que pasa más cerca de la altura actual.
    let mejor = null, dif = 0.5;
    for (const t of esc.tramos) {
      if (x < t.x0 || x >= t.x1) continue;
      const s = t.sube === '+y' ? (y - E.y0) / (E.y1 - E.y0) : (E.y1 - y) / (E.y1 - E.y0);
      const h = t.zBase + s * FH;
      if (Math.abs(h - z) < dif) { dif = Math.abs(h - z); mejor = h; }
    }
    if (mejor !== null) return mejor;
  }
  return Math.min(2, Math.max(0, Math.round(z / FH))) * FH;
}

/**
 * Construye todas las cajas de la casa.
 * @param M modelo (crearModelo)
 * @param opts.corte muros cortados a 1.2 m (vista exterior)
 */
// Lámparas colgantes del modo detallado: sobre qué muebles, cuántas y a qué altura sobre el piso.
const COLGANTES = { mesa: { n: 1, z: 1.55 }, isla: { n: 2, z: 1.7 }, billar: { n: 2, z: 1.6 } };

/**
 * @param detalle muebles con forma real (modo Ultra); si no, una caja por mueble (modo Normal).
 */
export function construirCasa(M, { corte = false, detalle = false } = {}) {
  const { F, OP, WALLS } = M;
  const ubic = ubicaciones(OP);
  const segs = segmentos(WALLS);
  const esc = escalera();
  const cajas = [], colision = [], luces = [], lucesNoche = [];

  // --- Muros ---
  for (const seg of segs) {
    if (corte && seg.nivel === 'roof') continue;
    const t = ESPESOR[seg.k];
    const a = seg.a - extension(seg, segs, 'a'), b = seg.b + extension(seg, segs, 'b');
    const zt0 = seg.nivel === 'roof' ? seg.zb + 1 : topeMuro(seg);
    const zb = seg.nivel === 'roof' ? seg.zb - 0.01 : seg.zb; // el parapeto se asienta sobre el muro
    const zt = corte ? Math.min(zt0, seg.zb + 1.2) : zt0;
    const grupo = seg.nivel === 'roof' ? 'parapetos' : 'n' + seg.nivel;

    const { piezas, ops } = cortarMuro(seg, ubic, { a, b, zb, zt }, ['win', 'door', 'slide', 'garage', 'main']);
    for (const p of piezas) {
      const caja = { ...cajaMuro(seg, t, p), mat: 'pintura', grupo };
      if (seg.k === 'par') caja.mat = 'panete';
      else if (seg.k === 'ext') {
        // Cada cara del muro exterior que da afuera lleva pañete (o ladrillo en la fachada del piso 1).
        const m = (p.u + p.v) / 2, fuera = (dx, dy) => {
          const r = espacioEn(F, seg.nivel, seg.o === 'h' ? m + dx : seg.c + dx, seg.o === 'h' ? seg.c + dy : m + dy);
          return !r || r.t === 'ext';
        };
        const matFuera = seg.nivel === 1 && seg.o === 'h' && seg.c === 0 ? 'ladrillo' : 'panete';
        caja.caras = seg.o === 'h'
          ? { '-y': fuera(0, -0.25) ? matFuera : 'pintura', '+y': fuera(0, 0.25) ? matFuera : 'pintura', '+z': 'panete' }
          : { '-x': fuera(-0.25, 0) ? matFuera : 'pintura', '+x': fuera(0.25, 0) ? matFuera : 'pintura', '+z': 'panete' };
      }
      cajas.push(caja);
    }

    // Contenido de los huecos: vidrio, puerta de garaje, hoja de la puerta principal, corrediza.
    for (const u of ops) {
      const ua = Math.max(a, u.a), ub = Math.min(b, u.b), z0 = Math.max(zb, u.z0), z1 = Math.min(zt, u.z1);
      if (z1 - z0 < EPS) continue;
      const panel = (u0, v0, esp, mat) => ({ ...cajaMuro(seg, esp, { u: u0, v: v0, z0, z1 }), mat, grupo });
      if (u.k === 'win') cajas.push(panel(ua, ub, 0.02, 'vidrio'));
      else if (u.k === 'garage') cajas.push(panel(ua, ub, 0.06, 'garaje'));
      else if (u.k === 'slide') cajas.push(panel((ua + ub) / 2, ub, 0.03, 'vidrio'));
      else if (u.k === 'main' && seg.o === 'h') {
        // Hoja abierta 90° hacia adentro, con la bisagra en el lado derecho.
        cajas.push({ x0: ub - 0.05, x1: ub, y0: seg.c + t / 2, y1: seg.c + t / 2 + (ub - ua) - 0.05, z0, z1, mat: 'madera', grupo });
      }
    }

    // Colisión: solo las puertas abren paso (las ventanas cuentan como muro). Sin corte.
    if (seg.nivel !== 'roof') {
      const zc = seg.nivel === 'roof' ? seg.zb + 1 : topeMuro(seg);
      const col = cortarMuro(seg, ubic, { a, b, zb: seg.zb, zt: zc }, ['door', 'slide', 'main']);
      for (const p of col.piezas) colision.push(cajaMuro(seg, t, p));
      for (const u of col.ops) if (u.k === 'slide') {
        colision.push(cajaMuro(seg, t, { u: (Math.max(a, u.a) + Math.min(b, u.b)) / 2, v: Math.min(b, u.b), z0: u.z0, z1: u.z1 }));
      }
    }
  }

  // --- Losas y acabados de piso ---
  const zf = n => (n - 1) * FH;
  for (const fl of F) {
    const vac = esc.vacios.filter(v => v.nivel === fl.n);
    for (const r of fl.rooms) {
      const rect = { x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h };
      for (const p of restarRect(rect, vac)) {
        const z = zf(fl.n);
        cajas.push({ ...p, z0: z - (fl.n === 1 ? 0.15 : SLAB), z1: z - 0.001, mat: fl.n === 1 ? 'concreto' : 'losa', grupo: 'losa' + fl.n });
        cajas.push({ ...p, z0: z - 0.001, z1: z + 0.002, mat: r.p, grupo: 'n' + fl.n, piso: true });
      }
    }
  }
  // Cubierta: losa sobre los espacios cubiertos del piso 3.
  const ultimo = F[F.length - 1];
  for (const r of ultimo.rooms.filter(r => r.t !== 'ext')) {
    const z = F.length * FH;
    cajas.push({ x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h, z0: z - SLAB, z1: z - 0.001, mat: 'losa', grupo: 'cubierta' });
  }

  // --- Escalera ---
  cajas.push(...esc.peldanos);
  for (const b of esc.barandas) {
    const zc = corte ? Math.min(b.z1, b.z0 + 1.2) : b.z1;
    cajas.push({ ...b, z1: zc });
  }
  colision.push(...esc.barandas.map(({ x0, x1, y0, y1, z0, z1 }) => ({ x0, x1, y0, y1, z0, z1 })), ...esc.bloqueos);

  // --- Muebles y luces ---
  for (const fl of F) for (const r of fl.rooms) {
    for (const [x, y, w, h, tipo] of r.fu || []) {
      const m = MUEBLES[tipo];
      if (!m) continue;
      const z0 = zf(fl.n) + (m.z0 || 0);
      const caja = { x0: x, x1: x + w, y0: y, y1: y + h, z0, z1: z0 + m.h };
      if (m.solido) colision.push(caja);
      const piezas = detalle && piezasMueble(tipo, [x, y, w, h], r, z0);
      if (!piezas) { cajas.push({ ...caja, mat: 'mueble:' + m.c, grupo: 'n' + fl.n, mueble: tipo }); continue; }
      const extra = [...piezas];
      if (tipo === 'mesa') extra.push(...sillasMesa([x, y, w, h], z0));
      const col = COLGANTES[tipo];
      if (col && !corte) {
        const largoX = w >= h;
        for (let i = 0; i < col.n; i++) {
          const t = (i + 0.5) / col.n;
          extra.push(...lamparaColgante(largoX ? x + w * t : x + w / 2, largoX ? y + h / 2 : y + h * t, zf(fl.n) + WH, zf(fl.n) + col.z));
        }
      }
      for (const p of extra) cajas.push({ ...p, mat: p.foco ? 'foco' : (p.planta ? 'planta:' : 'mueble:') + p.c, grupo: 'n' + fl.n, mueble: tipo });
    }
    const luz = { x: r.x + r.w / 2, y: r.y + r.h / 2, z: zf(fl.n) + WH - 0.3, nivel: fl.n, room: r.id };
    if (r.t === 'social') luces.push(luz);
    // Modo noche (detalle): una luz más en cada espacio interior que no es social.
    else if (detalle && r.t !== 'ext' && !r.st) lucesNoche.push(luz);
  }

  return { cajas, colision, luces, lucesNoche, esc };
}
