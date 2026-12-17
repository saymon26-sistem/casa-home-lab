// Recorrido 3D: aberturas bien ubicadas, escalera transitable y todos los espacios alcanzables.
import { describe, it, expect } from 'vitest';
import { crearModelo } from '../src/calc/modelo.js';
import { ubicaciones, segmentos, construirCasa, alturaSuelo, escalera, restarRect, espacioEn, ESPESOR } from '../src/calc/geometria3d.js';
import { crearRecorrido, puntosLlegada } from '../src/calc/recorrido.js';
import { FH, ESCALERA as E } from '../src/data/casa.js';
import { MUEBLES } from '../src/data/muebles.js';

const M = crearModelo();
const casa = construirCasa(M);
const R = crearRecorrido(casa.colision, casa.esc);
const PUNTOS = puntosLlegada(M);
const XE = (E.x0 + E.xm) / 2;   // centro del carril de la escalera
const XP = (E.xm + E.x1) / 2;   // centro del pasillo
const HUECO = (E.xm - E.x0) * (E.y1 - E.y0);

describe('aberturas', () => {
  it('cada abertura tiene tantas ubicaciones como unidades', () => {
    for (const op of M.OP) {
      const n = op.fx !== undefined ? 1 : (op.at || []).length;
      expect(n, op.d).toBe(op.n);
    }
  });
  it('cada ubicación cae completa sobre un muro de su piso y del tipo correcto', () => {
    const segs = segmentos(M.WALLS);
    for (const u of ubicaciones(M.OP)) {
      const linea = segs.filter(s => s.nivel === u.f && s.o === u.o && Math.abs(s.c - u.c) < 1e-6 && s.k === u.op.wall)
        .map(s => [s.a, s.b]).sort((p, q) => p[0] - q[0]);
      let x = u.a;
      for (const [a, b] of linea) if (a <= x + 1e-6 && b > x) x = b;
      expect(x >= u.b - 1e-6, `${u.op.d} en piso ${u.f}`).toBe(true);
    }
  });
});

describe('geometría', () => {
  it('muros con el grosor del plan: 0.20 exteriores y 0.10 interiores', () => {
    expect(ESPESOR.ext).toBe(0.2);
    expect(ESPESOR.int).toBe(0.1);
  });
  it('restarRect conserva el área', () => {
    const p = restarRect({ x0: 0, x1: 3, y0: 0, y1: 5 }, [{ x0: 1, x1: 2, y0: 1, y1: 4 }]);
    expect(p.reduce((t, r) => t + (r.x1 - r.x0) * (r.y1 - r.y0), 0)).toBeCloseTo(12, 9);
  });
  it('las losas de los pisos 2 y 3 tienen el vacío de la escalera', () => {
    const area = g => casa.cajas.filter(c => c.grupo === g).reduce((t, c) => t + (c.x1 - c.x0) * (c.y1 - c.y0), 0);
    expect(area('losa2')).toBeCloseTo(96 - HUECO, 6);   // 96 m² del piso 2 menos el carril de 1.0 × 4 m
    expect(area('losa3')).toBeCloseTo(82.5 - HUECO, 6); // piso 3: sin el vacío sobre la terraza ni el del tramo 2
  });
  it('todo mueble tiene altura en la tabla', () => {
    for (const r of M.ROOMS) for (const f of r.fu || []) expect(MUEBLES[f[4]], `${r.id}: ${f[4]}`).toBeDefined();
  });
  it('ninguna caja queda invertida', () => {
    for (const c of casa.cajas) expect(c.x1 > c.x0 && c.y1 > c.y0 && c.z1 > c.z0).toBe(true);
  });
});

describe('escalera', () => {
  const esc = escalera();
  it('el tramo 1 sube del piso 1 al 2 y el tramo 2 del 2 al 3', () => {
    let p = R.mover({ x: XE, y: 0.5, z: 0 }, 0, 5);
    expect(p.y).toBeGreaterThan(5);
    expect(p.z).toBe(FH);
    // Por el pasillo del carril derecho hasta el descanso del frente y a subir otra vez.
    p = R.mover({ ...p, x: XP }, 0, -5);
    expect(p.y).toBeLessThan(1);
    expect(p.z).toBe(FH);
    p = R.mover({ ...p, x: XE }, 0, 5);
    expect(p.y).toBeGreaterThan(5);
    expect(p.z).toBe(2 * FH);
  });
  it('se baja por el mismo camino', () => {
    let p = R.mover({ x: XE, y: 5.5, z: 2 * FH }, 0, -5);
    expect(p.z).toBe(FH);
    p = R.mover({ x: XE, y: 5.5, z: FH }, 0, -5);
    expect(p.z).toBe(0);
  });
  it('la altura cambia de forma continua y escoge el tramo correcto', () => {
    expect(alturaSuelo(XE, 3, 1.3, esc)).toBeCloseTo(FH / 2, 9);
    expect(alturaSuelo(XE, 3, FH + 1.3, esc)).toBeCloseTo(FH * 1.5, 9);
    expect(alturaSuelo(XE, 4.95, FH, esc)).toBeCloseTo(FH * 0.9875, 9);  // desde el hall 2 se baja
    expect(alturaSuelo(XE, 1.05, FH, esc)).toBeCloseTo(FH * 1.0125, 9);  // desde el descanso se sube
  });
  it('no se cae por el vacío ni se mete bajo el tramo', () => {
    // Piso 2 y 3: del pasillo hacia el tramo, baranda.
    expect(R.mover({ x: XP, y: 3, z: FH }, -1, 0).x).toBeGreaterThan(E.xm);
    expect(R.mover({ x: XP, y: 3, z: 2 * FH }, -1, 0).x).toBeGreaterThan(E.xm);
    // Piso 3: del descanso hacia el vacío, baranda.
    expect(R.mover({ x: XE, y: 0.5, z: 2 * FH }, 0, 1).y).toBeLessThan(1);
    // Piso 1: desde el comedor hacia el final alto del tramo 1, bloqueado.
    expect(R.mover({ x: XE, y: 5.5, z: 0 }, 0, -1).y).toBeGreaterThan(5);
  });
});

describe('recorrido', () => {
  it('los muros bloquean el paso', () => {
    const p = R.mover({ x: 6.5, y: 2.5, z: 0 }, 3, 0); // sala hacia el lindero x = 8
    expect(p.x).toBeLessThan(8 - 0.1);
  });
  it('los puntos de llegada están libres y en el hall del piso correcto', () => {
    for (const p of Object.values(PUNTOS)) expect(R.choca(p.x, p.y, p.z)).toBe(false);
    for (const n of [2, 3]) {
      expect(R.nivel(PUNTOS[n].z)).toBe(n);
      expect(espacioEn(M.F, n, PUNTOS[n].x, PUNTOS[n].y).t).toBe('circ');
    }
  });
  it('desde la puerta principal se llega a todos los espacios de los tres pisos', () => {
    const paso = 0.1, vistos = new Set(), cola = [PUNTOS.entrada], alcanzados = new Set();
    const clave = p => `${Math.round(p.x * 100)},${Math.round(p.y * 100)},${Math.round(p.z * 100)}`;
    vistos.add(clave(cola[0]));
    while (cola.length) {
      const p = cola.pop();
      const r = espacioEn(M.F, R.nivel(p.z), p.x, p.y);
      const plano = Math.abs(p.z - (R.nivel(p.z) - 1) * FH) < 1e-9;
      if (r && plano) alcanzados.add(r.id);
      // Nunca de pie sobre el vacío: en pisos altos, todo punto plano cae dentro de un espacio.
      if (plano && R.nivel(p.z) > 1) expect(r, `flotando en ${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z}`).not.toBeNull();
      for (const [dx, dy] of [[paso, 0], [-paso, 0], [0, paso], [0, -paso]]) {
        const q = R.mover(p, dx, dy);
        // Solo pasos completos: así los nodos quedan en la malla (centros a 0.05 + k·0.1).
        if (Math.abs(Math.abs(q.x - p.x) + Math.abs(q.y - p.y) - paso) > 1e-6) continue;
        q.x = Math.round((q.x - 0.05) / paso) * paso + 0.05;
        q.y = Math.round((q.y - 0.05) / paso) * paso + 0.05;
        if (q.x < -0.6 || q.x > 8.6 || q.y < -0.6 || q.y > 12.6) continue;
        const k = clave(q);
        if (!vistos.has(k)) { vistos.add(k); cola.push(q); }
      }
    }
    const faltan = M.ROOMS.filter(r => !alcanzados.has(r.id)).map(r => r.id);
    expect(faltan).toEqual([]);
  }, 60000);
});
