/*
 * Datos de los planos 2D a partir de la misma geometría del 3D (funciones puras, sin DOM).
 * - simbolosAberturas: cada puerta, ventana y corrediza en su muro, con el lado hacia donde abre.
 * - corteLongitudinal: el corte A-A' sale de cortar las cajas del 3D con el plano x = constante.
 */
import { FH, CORTE_AA } from '../data/casa.js';
import { ubicaciones, espacioEn, construirCasa, ESPESOR } from './geometria3d.js';

/** Espacio a cada lado de una abertura, a 0.3 m del eje del muro. */
function lados(F, u) {
  const m = (u.a + u.b) / 2, d = 0.3;
  const en = s => u.o === 'h' ? espacioEn(F, u.f, m, u.c + s * d) : espacioEn(F, u.f, u.c + s * d, m);
  return { '-1': en(-1), '1': en(1) };
}

/**
 * Lado (−1 o +1, en el eje perpendicular al muro) hacia donde gira una puerta.
 * La puerta principal abre hacia adentro; una interior abre hacia el espacio que no es circulación.
 */
function ladoGiro(F, u) {
  if (u.k === 'main') return u.c === 0 ? 1 : -1;
  const l = lados(F, u);
  const sirve = r => r && r.t !== 'ext';
  if (sirve(l['1']) && l['1'].t !== 'circ') return 1;
  if (sirve(l['-1']) && l['-1'].t !== 'circ') return -1;
  return sirve(l['1']) ? 1 : -1;
}

/**
 * Símbolos de las aberturas del piso n.
 * @returns {{k:string,o:'h'|'v',c:number,a:number,b:number,t:number,lado:number,bisagra:'a'|'b',d:string}[]}
 *   c: posición del eje del muro · a–b: tramo del hueco · t: espesor del muro · lado: hacia dónde abre
 *   bisagra: extremo ('a' o 'b') donde va la bisagra de las puertas
 */
export function simbolosAberturas({ F, OP }, n) {
  return ubicaciones(OP).filter(u => u.f === n).map(u => ({
    k: u.k, o: u.o, c: u.c, a: u.a, b: u.b,
    t: ESPESOR[u.op.wall] ?? ESPESOR.int,
    lado: ['door', 'main'].includes(u.k) ? ladoGiro(F, u) : (u.c === 0 ? 1 : -1),
    // La principal tiene la bisagra en el extremo b, igual que la hoja abierta del 3D (lado del pasillo).
    bisagra: u.k === 'main' ? 'b' : 'a',
    d: u.op.d,
  }));
}

/** Tipo de dibujo de una caja cortada. */
function tipoCorte(c) {
  if (c.mat === 'losa' || c.mat === 'concreto') return 'losa';
  if (c.mat === 'vidrio') return 'vidrio';
  if (c.mat === 'madera' || c.mat === 'garaje') return 'carpinteria';
  if (c.grupo && c.grupo.startsWith('n') && c.mat === 'por') return 'peldano';
  return 'muro';
}

/**
 * Corte longitudinal (a lo largo de y) por el plano x.
 * @returns {{x:number, piezas:{y0:number,y1:number,z0:number,z1:number,tipo:string}[],
 *   espacios:{n:number,nombre:string,y0:number,y1:number,escalera:boolean}[], niveles:number[], alto:number}}
 */
export function corteLongitudinal(M, x = CORTE_AA.x) {
  const { cajas } = construirCasa(M);
  const piezas = cajas
    .filter(c => !c.piso && !c.mueble && c.x0 < x && c.x1 > x)
    .map(c => ({ y0: c.y0, y1: c.y1, z0: c.z0, z1: c.z1, tipo: tipoCorte(c) }));
  const espacios = M.F.flatMap(f => f.rooms
    .filter(r => r.x < x && r.x + r.w > x)
    .map(r => ({ n: f.n, nombre: r.sn, y0: r.y, y1: r.y + r.h, escalera: !!r.st })));
  const niveles = M.F.map(f => (f.n - 1) * FH).concat(M.F.length * FH);
  const alto = Math.max(...piezas.map(p => p.z1));
  return { x, piezas, espacios, niveles, alto };
}
