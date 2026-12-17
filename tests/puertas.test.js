// Puertas que se abren con clic en el recorrido (modo Ultra).
import { describe, it, expect } from 'vitest';
import { listaPuertas, direccionHoja, colisionesPuertas, estorba, puertaAlFrente } from '../src/calc/puertas.js';
import { crearRecorrido } from '../src/calc/recorrido.js';
import { construirCasa } from '../src/calc/geometria3d.js';
import { crearModelo } from '../src/calc/modelo.js';
import { FH } from '../src/data/casa.js';

const M = crearModelo();
const P = listaPuertas(M);

describe('puertas', () => {
  it('son las 12 puertas interiores, todas cerradas al empezar', () => {
    expect(P.length).toBe(12);
    expect(P.every(p => p.apertura === 0)).toBe(true);
    expect(colisionesPuertas(P).length).toBe(12);
  });
  it('la hoja gira de cerrada (sobre el muro) a abierta (perpendicular, hacia el lado de giro)', () => {
    for (const p of P) {
      const c = direccionHoja(p, 0), a = direccionHoja(p, 1);
      expect(c.x).toBeCloseTo(p.cerrada.x); expect(c.y).toBeCloseTo(p.cerrada.y);
      if (p.o === 'h') { expect(a.x).toBeCloseTo(0); expect(a.y).toBeCloseTo(p.lado); }
      else { expect(a.y).toBeCloseTo(0); expect(a.x).toBeCloseTo(p.lado); }
      const m = direccionHoja(p, 0.5);
      expect(Math.hypot(m.x, m.y)).toBeCloseTo(1);
    }
  });
  it('cerrada bloquea el paso y abierta lo deja libre', () => {
    const casa = construirCasa(M);
    const p = P.find(q => q.nivel === 1 && q.o === 'v' && q.c === 1.5); // ropas ↔ hall en el piso 1
    const r = crearRecorrido(casa.colision, undefined, () => colisionesPuertas(P));
    const m = (p.a + p.b) / 2, desde = { x: p.c + 0.5, y: m, z: 0 };
    expect(r.mover(desde, -1, 0).x).toBeGreaterThan(p.c);   // choca con la hoja
    p.apertura = 1;
    expect(r.mover(desde, -1, 0).x).toBeLessThan(p.c);      // pasa
    p.apertura = 0;
  });
  it('no deja cerrar si el jugador está en el barrido de la hoja', () => {
    const p = P[0], m = (p.a + p.b) / 2;
    const enVano = p.o === 'h' ? { x: m, y: p.c + 0.2 * p.lado, z: p.z0 } : { x: p.c + 0.2 * p.lado, y: m, z: p.z0 };
    expect(estorba(p, enVano)).toBe(true);
    expect(estorba(p, { ...enVano, z: p.z0 + FH })).toBe(false); // otro piso
  });
  it('encuentra la puerta que el jugador tiene al frente', () => {
    const p = P.find(q => q.nivel === 2 && q.o === 'h');
    const m = (p.a + p.b) / 2, j = { x: m, y: p.c - 1, z: FH };
    expect(puertaAlFrente(P, j, { x: 0, y: 1 })).toBe(p);
    expect(puertaAlFrente(P, j, { x: 0, y: -1 })).toBeNull();
  });
});
