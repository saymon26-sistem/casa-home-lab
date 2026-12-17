/*
 * Muebles detallados para el modo Ultra, hechos con primitivas (funciones puras).
 * Cada mueble de la planta (huella x, y, ancho, fondo) se descompone en piezas:
 *   { x0, x1, y0, y1, z0, z1, c: '#color', forma: 'caja' | 'cilindro' | 'esfera' }
 * en coordenadas de planta; el cilindro y la esfera llenan su caja (eje vertical).
 * Cada receta se escribe en un marco local: u a lo ancho (0…W), v desde el respaldo (0) hacia
 * el frente (D) y z hacia arriba desde el piso. El respaldo va contra el muro más cercano del espacio.
 */
import { MUEBLES } from '../data/muebles.js';

const MADERA = '#8a5a32', MADERA_CLARA = '#c9a27a', METAL = '#2e2e2e', CROMO = '#b9bec4', BLANCO = '#f4f4f2';
const TELA_CLARA = '#e9e3d8', ESPEJO = '#cdd9de', NEGRO = '#1d1d1d', FOCO = '#fff3d6';

/** Lado de la huella que queda contra el muro más cercano del espacio ('-x', '+x', '-y', '+y'). */
export function ladoRespaldo([x, y, w, h], r, permitidos = ['-x', '+x', '-y', '+y']) {
  const d = { '-x': x - r.x, '+x': r.x + r.w - (x + w), '-y': y - r.y, '+y': r.y + r.h - (y + h) };
  return permitidos.reduce((a, b) => (d[b] < d[a] ? b : a));
}

/** Convierte una pieza del marco local (u, v, z) a planta según el lado del respaldo. */
function aPlanta([x, y, w, h], lado, z0) {
  return ({ u0, u1, v0, v1, z0: a, z1: b, c, forma = 'caja' }) => {
    let X, Y;
    if (lado === '-y') { X = [x + u0, x + u1]; Y = [y + v0, y + v1]; }
    else if (lado === '+y') { X = [x + w - u1, x + w - u0]; Y = [y + h - v1, y + h - v0]; }
    else if (lado === '-x') { X = [x + v0, x + v1]; Y = [y + h - u1, y + h - u0]; }
    else { X = [x + w - v1, x + w - v0]; Y = [y + u0, y + u1]; }
    return { x0: X[0], x1: X[1], y0: Y[0], y1: Y[1], z0: z0 + a, z1: z0 + b, c, forma };
  };
}

const caja = (u0, u1, v0, v1, z0, z1, c, forma) => ({ u0, u1, v0, v1, z0, z1, c, forma });

/** Cuatro patas cuadradas metidas `m` desde los bordes. */
function patas(W, D, alto, c, g = 0.05, m = 0.04) {
  return [[m, m], [W - m - g, m], [m, D - m - g], [W - m - g, D - m - g]].map(([u, v]) => caja(u, u + g, v, v + g, 0, alto, c));
}

// --- Recetas: (W, D, H, color) → piezas locales ---
const RECETAS = {
  sofa(W, D, H, c) {
    const brazo = Math.min(0.16, W / 6), p = [];
    p.push(caja(0, W, 0, 0.2, 0.08, H, c));                         // respaldo
    p.push(caja(0, brazo, 0, D, 0.08, 0.62, c), caja(W - brazo, W, 0, D, 0.08, 0.62, c)); // brazos
    p.push(caja(brazo, W - brazo, 0.2, D, 0.08, 0.38, c));          // base
    const n = Math.max(1, Math.round((W - 2 * brazo) / 0.7)), a = (W - 2 * brazo) / n;
    for (let i = 0; i < n; i++) {
      const u0 = brazo + i * a + 0.01, u1 = brazo + (i + 1) * a - 0.01;
      p.push(caja(u0, u1, 0.22, D - 0.02, 0.38, 0.5, TELA_CLARA));  // cojín de asiento
      p.push(caja(u0, u1, 0.2, 0.36, 0.38, H - 0.04, TELA_CLARA)); // cojín de espalda
    }
    p.push(...patas(W, D, 0.08, NEGRO, 0.05, 0.03));
    return p;
  },
  sillon(W, D, H, c) { return RECETAS.sofa(Math.min(W, 0.85), Math.min(D, 0.8), H, c).map(q => ({ ...q, u0: q.u0 + (W - Math.min(W, 0.85)) / 2, u1: q.u1 + (W - Math.min(W, 0.85)) / 2 })); },
  cama(W, D, H, c) {
    const p = [caja(0, W, 0, D, 0.1, 0.3, MADERA), caja(0, W, 0, 0.07, 0, 1.05, MADERA)]; // base y cabecera
    p.push(...patas(W, D, 0.1, NEGRO, 0.06, 0.05));
    p.push(caja(0.03, W - 0.03, 0.07, D - 0.03, 0.3, 0.5, BLANCO));  // colchón
    p.push(caja(0.01, W - 0.01, 0.75, D - 0.01, 0.48, 0.53, c));      // cobija
    const n = W > 1.2 ? 2 : 1, a = (W - 0.16) / n;
    for (let i = 0; i < n; i++) p.push(caja(0.08 + i * a + 0.03, 0.08 + (i + 1) * a - 0.03, 0.14, 0.48, 0.5, 0.63, TELA_CLARA)); // almohadas
    return p;
  },
  mesa(W, D, H, c) { return [caja(0, W, 0, D, H - 0.04, H, c), ...patas(W, D, H - 0.04, c, 0.06, 0.06)]; },
  escritorio(W, D, H, c) { return [caja(0, W, 0, D, H - 0.03, H, c), ...patas(W, D, H - 0.03, METAL, 0.04, 0.03)]; },
  mesaCentro(W, D, H, c) { return [caja(0, W, 0, D, H - 0.04, H, c), caja(0.06, W - 0.06, 0.06, D - 0.06, 0.1, 0.13, c), ...patas(W, D, H - 0.04, c, 0.05, 0.03)]; },
  mesaExt(W, D, H, c) {
    const r = Math.min(W, D) * 0.45, cu = W / 2, cv = D / 2;
    return [caja(cu - r, cu + r, cv - r, cv + r, H - 0.04, H, c, 'cilindro'), caja(cu - 0.04, cu + 0.04, cv - 0.04, cv + 0.04, 0.03, H - 0.04, METAL, 'cilindro'),
      caja(cu - 0.25, cu + 0.25, cv - 0.25, cv + 0.25, 0, 0.03, METAL, 'cilindro')];
  },
  silla(W, D, H, c) {
    const s = 0.45, u = (W - s) / 2, v = (D - s) / 2;
    return [caja(u, u + s, v, v + s, 0.43, 0.47, c), caja(u, u + s, v, v + 0.04, 0.47, 0.88, c),
      ...patas(s, s, 0.43, METAL, 0.03, 0.02).map(q => ({ ...q, u0: q.u0 + u, u1: q.u1 + u, v0: q.v0 + v, v1: q.v1 + v }))];
  },
  sanitario(W, D, H, c) {
    const cu = W / 2;
    return [caja(cu - 0.19, cu + 0.19, 0, 0.18, 0.38, 0.78, c),             // tanque
      caja(cu - 0.11, cu + 0.11, 0.15, D - 0.12, 0, 0.36, c, 'cilindro'),     // pie
      caja(cu - 0.19, cu + 0.19, 0.13, D, 0.3, 0.4, c, 'cilindro'),           // taza
      caja(cu - 0.19, cu + 0.19, 0.13, D, 0.4, 0.42, BLANCO, 'cilindro'),     // tapa
      caja(cu - 0.03, cu + 0.03, 0.06, 0.12, 0.78, 0.8, CROMO)];              // botón
  },
  lavamanos(W, D, H, c) {
    const cu = W / 2, r = Math.min(0.22, W / 2 - 0.04);
    const p = W > 0.7
      ? [caja(0, W, 0, D, 0.12, H - 0.05, MADERA_CLARA), caja(0, W, 0, D, H - 0.05, H, c)]  // mueble con mesón
      : [caja(cu - 0.08, cu + 0.08, 0.04, 0.2, 0, H - 0.1, c, 'cilindro'), caja(0, W, 0, D, H - 0.12, H, c)]; // pedestal
    p.push(caja(cu - r, cu + r, D / 2 - r * 0.8, D / 2 + r * 0.8, H - 0.01, H + 0.005, '#d9dee0', 'cilindro')); // poceta
    p.push(caja(cu - 0.02, cu + 0.02, 0.02, 0.1, H, H + 0.22, CROMO, 'cilindro'), caja(cu - 0.02, cu + 0.02, 0.02, 0.16, H + 0.18, H + 0.22, CROMO)); // grifo
    p.push(caja(Math.max(0, cu - 0.35), Math.min(W, cu + 0.35), 0, 0.02, 1.15, 1.85, ESPEJO)); // espejo
    return p;
  },
  nevera(W, D, H, c) {
    return [caja(0.02, W - 0.02, 0, D - 0.04, 0, H, c), caja(0.02, W - 0.02, D - 0.04, D, 0, H * 0.62, c), caja(0.02, W - 0.02, D - 0.04, D, H * 0.63, H, c),
      caja(W - 0.1, W - 0.07, D, D + 0.04, H * 0.3, H * 0.58, CROMO), caja(W - 0.1, W - 0.07, D, D + 0.04, H * 0.67, H * 0.85, CROMO)];
  },
  billar(W, D, H, c) {
    const b = 0.1, p = [caja(0, W, 0, D, H - 0.18, H - 0.06, MADERA)];                  // caja de la mesa
    p.push(caja(b, W - b, b, D - b, H - 0.06, H - 0.04, c));                              // paño
    p.push(caja(0, W, 0, b, H - 0.06, H, MADERA), caja(0, W, D - b, D, H - 0.06, H, MADERA),
      caja(0, b, b, D - b, H - 0.06, H, MADERA), caja(W - b, W, b, D - b, H - 0.06, H, MADERA)); // bandas
    for (const [u, v] of [[b, b], [W - b, b], [b, D - b], [W - b, D - b], [b, D / 2], [W - b, D / 2]])
      p.push(caja(u - 0.05, u + 0.05, v - 0.05, v + 0.05, H - 0.045, H - 0.035, NEGRO, 'cilindro')); // troneras
    p.push(...patas(W, D, H - 0.18, MADERA, 0.14, 0.12));
    return p;
  },
  meson(W, D, H, c) { return [caja(0, W, 0, D - 0.03, 0.1, H - 0.04, c), caja(0, W, 0, D - 0.05, 0, 0.1, NEGRO), caja(0, W, 0, D, H - 0.04, H, '#5c5a57')]; },
  isla(W, D, H, c) { return [caja(0, W, 0, D - 0.3, 0, H - 0.04, c), caja(0, W, 0, D, H - 0.04, H, '#e6e1d8')]; },
  carro(W, D, H, c) {
    // El carro entra de frente: su largo va por v.
    const p = [caja(0.05, W - 0.05, 0, D, 0.22, 0.85, c), caja(0.15, W - 0.15, D * 0.25, D * 0.72, 0.85, H, '#22303d')];
    for (const v of [0.6, D - 0.75]) for (const u of [0, W - 0.22]) p.push(caja(u, u + 0.22, v - 0.33, v + 0.33, 0, 0.66, NEGRO, 'esfera'));
    return p;
  },
  lavadora(W, D, H, c) { return [caja(0, W, 0, D, 0, H, c), caja(W / 2 - 0.2, W / 2 + 0.2, D, D + 0.02, H / 2 - 0.25, H / 2 + 0.15, '#9fb2bd', 'cilindro')]; },
  repisa(W, D, H, c) { return [0, 0.43, 0.86].map(z => caja(0, W, 0, D, z, z + 0.04, c)); },
  banca(W, D, H, c) { return [caja(0, W, 0, D, H - 0.05, H, c), ...patas(W, D, H - 0.05, METAL, 0.05, 0.08)]; },
  banco(W, D, H, c) { return RECETAS.banca(W, D, H, c); },
  minibar(W, D, H, c) { return [caja(0, W, 0, D, 0, H, c), caja(W - 0.08, W - 0.05, D, D + 0.03, H * 0.4, H * 0.8, CROMO)]; },
  matera(W, D, H, c) {
    const cu = W / 2, cv = D / 2, r = Math.min(W, D) / 2;
    return [caja(cu - r * 0.8, cu + r * 0.8, cv - r * 0.8, cv + r * 0.8, 0, 0.42, '#a65f3f', 'cilindro'),           // matera de barro
      caja(cu - r * 0.9, cu + r * 0.9, cv - r * 0.9, cv + r * 0.9, 0.42, 0.48, '#94533a', 'cilindro'),               // borde
      { ...caja(cu - r, cu + r, cv - r, cv + r, 0.4, 0.95, c, 'icosaedro'), planta: true },                          // follaje
      { ...caja(cu - r * 0.6, cu + r * 0.6, cv - r * 0.6, cv + r * 0.6, 0.75, H, '#5e8c45', 'cono'), planta: true }];
  },
  jardinera(W, D, H, c) {
    const p = [caja(0, W, 0, D, 0, 0.42, '#6b5a4a')], n = Math.max(1, Math.round(W / 0.42)), a = W / n;
    for (let i = 0; i < n; i++) {
      const alto = i % 2 ? H - 0.15 : H;
      p.push({ ...caja(i * a, (i + 1) * a, 0, D, 0.3, alto, i % 2 ? '#5e8c45' : c, 'icosaedro'), planta: true });
    }
    return p;
  },
  muebleTv(W, D, H, c) { return [caja(0, W, 0, D, 0, H, c), caja(0.3, W - 0.3, 0, 0.04, H + 0.15, H + 0.85, NEGRO)]; },
};

/** Puntos de la huella detallados de un mueble del tipo dado; `null` si no hay receta. */
export function piezasMueble(tipo, huella, room, z0 = 0) {
  const m = MUEBLES[tipo], receta = RECETAS[tipo];
  if (!m || !receta) return null;
  const [, , w, h] = huella;
  // Cama: la cabecera va en un lado corto. Carro: entra de frente desde la fachada.
  const permitidos = tipo === 'cama' ? (h >= w ? ['-y', '+y'] : ['-x', '+x']) : tipo === 'carro' ? ['-y'] : undefined;
  const lado = ladoRespaldo(huella, room, permitidos);
  const W = lado === '-y' || lado === '+y' ? w : h, D = lado === '-y' || lado === '+y' ? h : w;
  return receta(W, D, m.h, m.c).map(aPlanta(huella, lado, z0));
}

/** Sillas alrededor de una mesa (afuera de la huella, con el espaldar hacia afuera). */
export function sillasMesa([x, y, w, h], z0 = 0) {
  const largoX = w >= h, L = largoX ? w : h, n = Math.max(1, Math.floor(L / 0.65));
  const paso = L / n, s = 0.45, sep = 0.08, p = [];
  for (let i = 0; i < n; i++) {
    const t = (largoX ? x : y) + paso * (i + 0.5) - s / 2;
    if (largoX) {
      p.push([t, y - sep - s, s, s, '-y'], [t, y + h + sep, s, s, '+y']);
    } else {
      p.push([x - sep - s, t, s, s, '-x'], [x + w + sep, t, s, s, '+x']);
    }
  }
  // Cabeceras: una silla en cada extremo si el lado corto lo permite.
  const corto = largoX ? h : w;
  if (corto >= 0.8) {
    if (largoX) p.push([x - sep - s, y + h / 2 - s / 2, s, s, '-x'], [x + w + sep, y + h / 2 - s / 2, s, s, '+x']);
    else p.push([x + w / 2 - s / 2, y - sep - s, s, s, '-y'], [x + w / 2 - s / 2, y + h + sep, s, s, '+y']);
  }
  // Espaldar lejos de la mesa: el «muro» imaginario está del lado de afuera.
  return p.flatMap(([sx, sy, sw, sh, lado]) => RECETAS.silla(s, s, 0.8, MADERA).map(aPlanta([sx, sy, sw, sh], lado, z0)));
}

/** Lámpara colgante centrada en (cx, cy) bajo un techo a altura `techo`; la pantalla queda a `alto`. */
export function lamparaColgante(cx, cy, techo, alto, r = 0.18) {
  return [
    { x0: cx - 0.006, x1: cx + 0.006, y0: cy - 0.006, y1: cy + 0.006, z0: alto + 0.22, z1: techo, c: NEGRO, forma: 'cilindro' }, // cable
    { x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r, z0: alto, z1: alto + 0.22, c: '#2b2b2b', forma: 'cilindro' },          // pantalla
    { x0: cx - 0.06, x1: cx + 0.06, y0: cy - 0.06, y1: cy + 0.06, z0: alto - 0.04, z1: alto + 0.08, c: FOCO, forma: 'esfera', foco: true }, // bombillo
  ];
}
