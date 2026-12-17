/*
 * Entorno del lote para el modo Ultra (funciones puras): andén, bordillo, calle con su línea
 * central, andén del frente, árboles low-poly y dos casas vecinas grises sobre las medianeras.
 * Coordenadas de planta: la fachada está en y = 0 y la calle hacia y < 0; el lote va de x 0 a 8.
 * Los muros medianeros están centrados en x = 0 y x = 8 (15 cm), así que los vecinos arrancan a 8 cm.
 */
import { FH } from '../data/casa.js';

const GRIS = ['#a3a3a0', '#8f9092'], VENTANA = '#4f5963', ANDEN = '#b9b5ad', CALLE = '#3a3c3f';
const SUELO = -0.16; // el plano del terreno en el 3D

const b = (x0, x1, y0, y1, z0, z1, mat, extra = {}) => ({ x0, x1, y0, y1, z0, z1, mat, grupo: 'entorno', ...extra });
const vec = c => ({ ...c, grupo: 'vecinas' }); // se ocultan con el corte o si hay pisos apagados

/** Casa vecina: volumen gris con ventanas y puerta en la fachada. */
function vecina(x0, x1, pisos, color, y1 = 12) {
  const alto = pisos * FH + 0.6, cajas = [b(x0, x1, 0, y1, SUELO, alto, 'color:' + color, { solido: true })];
  const w = x1 - x0;
  for (let p = 0; p < pisos; p++) {
    const z = p * FH;
    if (p === 0) {
      cajas.push(b(x0 + w * 0.12, x0 + w * 0.12 + 1, -0.03, 0, z, z + 2.1, 'color:#5b4a3c'));            // puerta
      cajas.push(b(x0 + w * 0.45, x0 + w * 0.88, -0.03, 0, z + 0.9, z + 2.1, 'color:' + VENTANA));       // ventana ancha
    } else {
      for (const f of [0.12, 0.58]) cajas.push(b(x0 + w * f, x0 + w * (f + 0.3), -0.03, 0, z + 0.9, z + 2.2, 'color:' + VENTANA));
    }
  }
  cajas.push(b(x0, x1, -0.05, 0, alto - 0.12, alto, 'color:#7a7b7d')); // remate
  return cajas;
}

/** Árbol low-poly: tronco cilíndrico y copa de icosaedros. */
function arbol(x, y) {
  return [
    b(x - 0.1, x + 0.1, y - 0.1, y + 0.1, SUELO, 2.2, 'color:#5b4331', { forma: 'cilindro' }),
    b(x - 1.1, x + 1.1, y - 1.1, y + 1.1, 1.8, 3.9, 'planta:#4d7a3c', { forma: 'icosaedro' }),
    b(x - 0.7, x + 0.7, y - 0.5, y + 0.9, 3.3, 4.6, 'planta:#5e8c45', { forma: 'icosaedro' }),
  ];
}

/**
 * @returns {{cajas: object[], colision: object[]}} cajas para dibujar (grupo 'entorno')
 * y las cajas que bloquean el recorrido (las casas vecinas).
 */
export function construirEntorno() {
  const X0 = -24, X1 = 32;
  const cajas = [
    b(X0, X1, -2.2, 0, SUELO, -0.03, 'color:' + ANDEN),                       // andén
    b(X0, X1, -2.35, -2.2, SUELO, -0.03, 'color:#d2cec6'),                    // bordillo
    b(X0, X1, -9.4, -2.35, SUELO, -0.14, 'color:' + CALLE),                   // calle
    b(X0, X1, -11.6, -9.4, SUELO, -0.03, 'color:' + ANDEN),                   // andén del frente
  ];
  for (let x = X0 + 1; x < X1 - 2; x += 4) cajas.push(b(x, x + 2, -5.93, -5.81, -0.14, -0.135, 'color:#e8e4da')); // línea central
  cajas.push(...vecina(-7.9, -0.08, 2, GRIS[0]).map(vec), ...vecina(8.08, 15.9, 2, GRIS[1], 11.5).map(vec));
  cajas.push(...arbol(-3.2, -1.2), ...arbol(11.6, -1.2));
  const colision = cajas.filter(c => c.solido).map(({ x0, x1, y0, y1, z0, z1 }) => ({ x0, x1, y0, y1, z0, z1 }));
  return { cajas, colision };
}
