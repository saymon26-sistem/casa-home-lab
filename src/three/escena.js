/*
 * Convierte las cajas de src/calc/geometria3d.js en mallas de Three.js.
 * Planta (x, y, z↑) → Three (x, z, −y): z de la planta es la altura y la fachada (y = 0) mira hacia +Z.
 * Así, visto desde la calle, x crece hacia la derecha, igual que en el alzado de la fachada.
 * Las cajas se agrupan por grupo y material en una sola malla para pocas llamadas de dibujo.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Primitivas redondas de los muebles detallados (cilindro y esfera de diámetro 1, alto 1).
const PRIMITIVAS = {
  cilindro: new THREE.CylinderGeometry(0.5, 0.5, 1, 18),
  esfera: new THREE.SphereGeometry(0.5, 16, 10),
  cono: new THREE.CylinderGeometry(0, 0.5, 1, 7),
  icosaedro: new THREE.IcosahedronGeometry(0.5, 0), // follaje low-poly
};

// Caras de una caja en coordenadas de planta: normal, eje fijo y ejes UV (en metros).
const CARAS = {
  '+x': { n: [1, 0, 0], u: 'y', v: 'z' }, '-x': { n: [-1, 0, 0], u: 'y', v: 'z' },
  '+y': { n: [0, 1, 0], u: 'x', v: 'z' }, '-y': { n: [0, -1, 0], u: 'x', v: 'z' },
  '+z': { n: [0, 0, 1], u: 'x', v: 'y' }, '-z': { n: [0, 0, -1], u: 'x', v: 'y' },
};

class Lote {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; }
  cara(c, k) {
    const { n, u, v } = CARAS[k];
    const lim = { x: [c.x0, c.x1], y: [c.y0, c.y1], z: [c.z0, c.z1] };
    const fijo = n[0] ? 'x' : n[1] ? 'y' : 'z';
    const val = lim[fijo][(n[0] + n[1] + n[2]) > 0 ? 1 : 0];
    const [ua, ub] = lim[u], [va, vb] = lim[v];
    const p = (uu, vv) => { const o = { [fijo]: val, [u]: uu, [v]: vv }; return [o.x, o.z, -o.y]; }; // → Three
    let q = [p(ua, va), p(ub, va), p(ub, vb), p(ua, vb)];
    let t = [[ua, va], [ub, va], [ub, vb], [ua, vb]];
    // Orden antihorario visto desde afuera (según la normal en Three).
    const N = [n[0], n[2], -n[1]];
    const e1 = q[1].map((x, i) => x - q[0][i]), e2 = q[2].map((x, i) => x - q[0][i]);
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * N[0] + cr[1] * N[1] + cr[2] * N[2] < 0) { q = q.reverse(); t = t.reverse(); }
    const b = this.pos.length / 3;
    for (let i = 0; i < 4; i++) { this.pos.push(...q[i]); this.nor.push(...N); this.uv.push(...t[i]); }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * @returns {{grupos: Object<string, THREE.Group>, raiz: THREE.Group, pisos: THREE.Mesh[]}}
 */
export function mallasCasa(cajas, materiales) {
  const lotes = new Map(); // `${grupo}|${mat}` → Lote
  const lote = (g, m) => { const k = g + '|' + m; if (!lotes.has(k)) lotes.set(k, new Lote()); return lotes.get(k); };
  const redondas = new Map(); // `${grupo}|${mat}` → geometrías de cilindros y esferas
  const m4 = new THREE.Matrix4();
  for (const c of cajas) {
    if (c.forma && c.forma !== 'caja') {
      const k = c.grupo + '|' + c.mat;
      lote(c.grupo, c.mat);
      if (!redondas.has(k)) redondas.set(k, []);
      // Planta (x, y, z) → Three (x, z, −y): ancho en x, alto en y, fondo en z.
      m4.makeScale(c.x1 - c.x0, c.z1 - c.z0, c.y1 - c.y0).setPosition((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, -(c.y0 + c.y1) / 2);
      redondas.get(k).push(PRIMITIVAS[c.forma].clone().applyMatrix4(m4));
      continue;
    }
    if (c.piso) { lote(c.grupo, c.mat).cara(c, '+z'); continue; } // acabado de piso: solo la cara de arriba
    for (const k of Object.keys(CARAS)) lote(c.grupo, (c.caras && c.caras[k]) || c.mat).cara(c, k);
  }
  const raiz = new THREE.Group(), grupos = {}, pisos = [];
  for (const [k, l] of lotes) {
    const [g, m] = k.split('|');
    if (!grupos[g]) { grupos[g] = new THREE.Group(); grupos[g].name = g; raiz.add(grupos[g]); }
    let geo = l.geometria();
    if (redondas.has(k)) {
      let partes = l.idx.length ? [geo, ...redondas.get(k)] : redondas.get(k);
      // Para fundirlas, todas deben ser indexadas o ninguna (el icosaedro no lo es).
      if (partes.some(g => !g.index)) partes = partes.map(g => (g.index ? g.toNonIndexed() : g));
      geo = mergeGeometries(partes, false);
    }
    const malla = new THREE.Mesh(geo, materiales.get(m));
    malla.name = k;
    const vidrio = m === 'vidrio';
    malla.castShadow = !vidrio;
    malla.receiveShadow = !vidrio;
    if (vidrio) malla.renderOrder = 1;
    // Para saber en qué espacio se hizo clic: los acabados de piso.
    if (cajas.some(c => c.piso && c.grupo === g && c.mat === m)) pisos.push(malla);
    grupos[g].add(malla);
  }
  return { raiz, grupos, pisos };
}

/** Libera la memoria de GPU de un conjunto de mallas (no los materiales compartidos). */
export function liberar(raiz) {
  raiz.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
}
