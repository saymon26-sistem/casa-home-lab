/*
 * Convierte las cajas de src/calc/geometria3d.js en mallas de Three.js.
 * Planta (x, y, z↑) → Three (x, z, −y): z de la planta es la altura y la fachada (y = 0) mira hacia +Z.
 * Así, visto desde la calle, x crece hacia la derecha, igual que en el alzado de la fachada.
 * Las cajas se agrupan por grupo y material en una sola malla para pocas llamadas de dibujo.
 */
import * as THREE from 'three';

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
  for (const c of cajas) {
    if (c.piso) { lote(c.grupo, c.mat).cara(c, '+z'); continue; } // acabado de piso: solo la cara de arriba
    for (const k of Object.keys(CARAS)) lote(c.grupo, (c.caras && c.caras[k]) || c.mat).cara(c, k);
  }
  const raiz = new THREE.Group(), grupos = {}, pisos = [];
  for (const [k, l] of lotes) {
    const [g, m] = k.split('|');
    if (!grupos[g]) { grupos[g] = new THREE.Group(); grupos[g].name = g; raiz.add(grupos[g]); }
    const malla = new THREE.Mesh(l.geometria(), materiales.get(m));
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
