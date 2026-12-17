/*
 * Materiales generados por código (sin descargar imágenes): cada textura se dibuja en un canvas.
 * Las coordenadas UV de la casa están en metros, así que `metros` dice cuánto mide la textura.
 */
import * as THREE from 'three';

/** Aleatorio con semilla: la misma textura en cada carga. */
function azar(semilla) {
  let s = semilla >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;

function lienzo(px, dibujar) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  dibujar(c.getContext('2d'), px);
  return c;
}

function textura(canvas, metros, anis) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / metros, 1 / metros);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anis;
  return t;
}

/** Ruido fino sobre lo ya pintado (poros, grano). */
function grano(g, px, r, n, alfa) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${alfa * r()})` : `rgba(255,255,255,${alfa * r()})`;
    g.fillRect(r() * px, r() * px, 1 + r() * 2, 1 + r() * 2);
  }
}

/** Baldosas: n × n piezas con junta. */
const baldosas = (n, base, junta, varia, semilla) => (g, px) => {
  const r = azar(semilla), t = px / n;
  g.fillStyle = junta; g.fillRect(0, 0, px, px);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = hsl(base[0], base[1], base[2] + (r() - 0.5) * varia);
    g.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3);
  }
  grano(g, px, r, 2500, 0.06);
};

/** Tablas de madera: franjas con vetas. */
const tablas = (filas, base, gap, semilla) => (g, px) => {
  const r = azar(semilla), h = px / filas;
  for (let f = 0; f < filas; f++) {
    let x = -r() * px;
    while (x < px) {
      const L = px * (0.45 + r() * 0.5);
      const l = base[2] + (r() - 0.5) * 10;
      g.fillStyle = hsl(base[0] + (r() - 0.5) * 6, base[1], l);
      g.fillRect(x, f * h, L, h);
      g.strokeStyle = hsl(base[0], base[1], l - 8);
      g.globalAlpha = 0.35;
      for (let v = 0; v < 4; v++) {
        const y = f * h + r() * h;
        g.beginPath(); g.moveTo(x, y);
        g.bezierCurveTo(x + L * 0.3, y + (r() - 0.5) * 6, x + L * 0.6, y + (r() - 0.5) * 6, x + L, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = gap; g.fillRect(x, f * h, 2, h);
      x += L;
    }
    g.fillStyle = gap; g.fillRect(0, f * h, px, Math.max(1, h * 0.04));
  }
};

/** Ladrillo tolete a la vista: 4 piezas por metro y 14 hiladas, trabadas. */
const ladrillo = (g, px) => {
  const r = azar(7), filas = 14, porFila = 4, h = px / filas, w = px / porFila;
  g.fillStyle = '#cfc6bb'; g.fillRect(0, 0, px, px);
  for (let f = 0; f < filas; f++) for (let i = -1; i <= porFila; i++) {
    const x = i * w + (f % 2) * w / 2;
    g.fillStyle = hsl(12 + r() * 10, 55 + r() * 10, 36 + r() * 10);
    g.fillRect(x + 2, f * h + 2, w - 4, h - 4);
  }
  grano(g, px, r, 6000, 0.12);
};

const liso = (color, semilla, alfa = 0.08) => (g, px) => {
  g.fillStyle = color; g.fillRect(0, 0, px, px);
  grano(g, px, azar(semilla), 9000, alfa);
};

/** Crea todos los materiales de la casa. Los muebles se crean bajo demanda por color. */
export function crearMateriales(renderer) {
  const anis = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const tex = (dib, m, px = 512) => textura(lienzo(px, dib), m, anis);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

  const M = {
    pintura: std({ color: '#f2eee8', roughness: 0.92 }),
    panete: std({ color: '#f6f4f0', roughness: 0.95 }),
    losa: std({ color: '#ece9e4', roughness: 0.95 }),
    ladrillo: std({ map: tex(ladrillo, 1), roughness: 0.95 }),
    concreto: std({ map: tex(liso('#a9a59f', 3, 0.14), 2), roughness: 0.9 }),
    con: std({ map: tex(liso('#9c9993', 5, 0.12), 2), roughness: 0.6 }),
    por: std({ map: tex(baldosas(2, [35, 10, 86], '#bdb6ac', 3, 11), 1.2), roughness: 0.35 }),
    cer: std({ map: tex(baldosas(4, [40, 14, 80], '#a9a197', 4, 13), 1.2), roughness: 0.6 }),
    rus: std({ map: tex(baldosas(3, [18, 38, 52], '#8a7a6c', 8, 17), 1.35), roughness: 0.8 }),
    lam: std({ map: tex(tablas(6, [30, 42, 52], '#4a3420', 19), 1.2), roughness: 0.55 }),
    dek: std({ map: tex(tablas(8, [28, 18, 46], '#231d18', 23), 1.2), roughness: 0.75 }),
    cau: std({ map: tex(liso('#2d2f31', 29, 0.25), 1), roughness: 0.95 }),
    madera: std({ map: tex(tablas(5, [26, 48, 34], '#2b1b10', 31), 1), roughness: 0.6 }),
    garaje: std({ color: '#8d9196', roughness: 0.5, metalness: 0.3 }),
    // Bombillos de las lámparas: brillan solos (de noche suben su intensidad).
    foco: new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd59a', emissiveIntensity: 0.6, roughness: 0.4 }),
    vidrio: new THREE.MeshStandardMaterial({
      color: '#9fc3d6', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide,
    }),
  };
  for (const [k, m] of Object.entries(M)) m.name = k; // el modo Ultra ajusta por nombre
  const muebles = new Map();
  return {
    get(clave) {
      if (M[clave]) return M[clave];
      // 'mueble:#hex' y 'color:#hex': color liso; 'planta:#hex': facetado (low-poly).
      const m = clave.match(/^(mueble|color|planta):(#[0-9a-f]{3,6})$/i);
      if (m) {
        if (!muebles.has(clave)) muebles.set(clave, std({ name: clave, color: m[2], roughness: m[1] === 'mueble' ? 0.7 : 0.9, flatShading: m[1] === 'planta' }));
        return muebles.get(clave);
      }
      return M.pintura;
    },
    todos: () => [...Object.values(M), ...muebles.values()],
  };
}
