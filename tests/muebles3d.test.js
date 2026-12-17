// Muebles detallados del modo Ultra: piezas hechas con primitivas.
import { describe, it, expect } from 'vitest';
import { piezasMueble, sillasMesa, lamparaColgante, ladoRespaldo } from '../src/calc/muebles3d.js';
import { construirCasa } from '../src/calc/geometria3d.js';
import { crearModelo } from '../src/calc/modelo.js';
import { FH, WH } from '../src/data/casa.js';

const M = crearModelo();
const EPS = 0.06; // grifo, manijas y llantas pueden asomar unos centímetros

describe('piezasMueble', () => {
  it('cada pieza tiene medidas positivas y queda dentro de su huella', () => {
    for (const r of M.ROOMS) for (const [x, y, w, h, tipo] of r.fu || []) {
      const p = piezasMueble(tipo, [x, y, w, h], r, 0);
      if (!p) continue;
      for (const q of p) {
        expect(q.x1 - q.x0, `${r.id}/${tipo}`).toBeGreaterThan(0);
        expect(q.y1 - q.y0).toBeGreaterThan(0);
        expect(q.z1 - q.z0).toBeGreaterThan(0);
        expect(q.x0).toBeGreaterThanOrEqual(x - EPS); expect(q.x1).toBeLessThanOrEqual(x + w + EPS);
        expect(q.y0).toBeGreaterThanOrEqual(y - EPS); expect(q.y1).toBeLessThanOrEqual(y + h + EPS);
      }
    }
  });
  it('la cabecera de la cama va contra el muro, en un lado corto', () => {
    const hab2 = M.ROOMS.find(r => r.id === 'hab2'), cama = hab2.fu.find(f => f[4] === 'cama');
    const lado = ladoRespaldo(cama, hab2, ['-y', '+y']);
    const p = piezasMueble('cama', cama.slice(0, 4), hab2);
    const cabecera = p.reduce((a, b) => (b.z1 > a.z1 ? b : a));
    expect(cabecera.z1).toBeCloseTo(1.05);
    // La cabecera es delgada en y y ocupa el ancho (x) de la cama.
    expect(cabecera.y1 - cabecera.y0).toBeLessThan(0.1);
    expect(cabecera.x1 - cabecera.x0).toBeCloseTo(cama[2]);
    expect(lado === '-y' ? cabecera.y0 : cabecera.y1).toBeCloseTo(lado === '-y' ? cama[1] : cama[1] + cama[3]);
  });
  it('el sofá tiene brazos, cojines y patas; la cama doble, dos almohadas', () => {
    const sala = M.ROOMS.find(r => r.id === 'sala');
    expect(piezasMueble('sofa', sala.fu[0].slice(0, 4), sala).length).toBeGreaterThanOrEqual(10);
    const habP = M.ROOMS.find(r => r.id === 'habP');
    const cama = piezasMueble('cama', habP.fu[0].slice(0, 4), habP);
    expect(cama.filter(q => q.c === '#e9e3d8').length).toBe(2);
  });
  it('mesa, billar y sanitario llevan partes redondas o patas', () => {
    const r = { x: 0, y: 0, w: 4, h: 4 };
    expect(piezasMueble('mesa', [1, 1, 1.9, 1], r).length).toBe(5);       // tablero + 4 patas
    expect(piezasMueble('billar', [1, 1, 1.3, 2.5], r).filter(q => q.forma === 'cilindro').length).toBe(6); // troneras
    expect(piezasMueble('sanitario', [1, 1, 0.45, 0.6], r).some(q => q.forma === 'cilindro')).toBe(true);
  });
  it('un tipo sin receta devuelve null (se dibuja como caja)', () => {
    expect(piezasMueble('rack', [0, 0, 1, 1], { x: 0, y: 0, w: 2, h: 2 })).toBeNull();
  });
});

describe('sillas y lámparas', () => {
  it('la mesa del comedor (1.9 × 1.0) tiene 6 sillas, todas fuera del tablero', () => {
    const p = sillasMesa([5, 6.4, 1.9, 1]);
    const asientos = p.filter(q => Math.abs(q.z0 - 0.43) < 1e-9 && q.z1 - q.z0 < 0.05);
    expect(asientos.length).toBe(6);
    for (const q of asientos) expect(q.x1 <= 5 || q.x0 >= 6.9 || q.y1 <= 6.4 || q.y0 >= 7.4).toBe(true);
  });
  it('la lámpara cuelga del techo', () => {
    const [cable, , foco] = lamparaColgante(1, 1, 2.55, 1.55);
    expect(cable.z1).toBe(2.55);
    expect(foco.foco).toBe(true);
  });
  it('construirCasa con detalle: más piezas, misma colisión que el modo Normal', () => {
    const n = construirCasa(M), u = construirCasa(M, { detalle: true });
    expect(u.cajas.length).toBeGreaterThan(n.cajas.length + 150);
    expect(u.colision).toEqual(n.colision);
    // Los cables de las lámparas terminan en el techo de su piso.
    const cables = u.cajas.filter(c => c.forma === 'cilindro' && c.x1 - c.x0 < 0.02);
    expect(cables.length).toBe(1 + 2 + 1 + 2); // comedor, isla, bbq, billar
    for (const c of cables) expect([WH, FH + WH, 2 * FH + WH].some(t => Math.abs(c.z1 - t) < 1e-9)).toBe(true);
  });
});

describe('entorno (Ultra)', async () => {
  const { construirEntorno } = await import('../src/calc/entorno.js');
  const e = construirEntorno();
  it('las casas vecinas quedan fuera del lote, pegadas a las medianeras', () => {
    expect(e.colision.length).toBe(2);
    const [izq, der] = [...e.colision].sort((a, b) => a.x0 - b.x0);
    expect(izq.x1).toBeLessThanOrEqual(-0.075); expect(izq.x1).toBeGreaterThan(-0.2);
    expect(der.x0).toBeGreaterThanOrEqual(8.075); expect(der.x0).toBeLessThan(8.2);
  });
  it('calle y andenes van delante de la fachada (y < 0) y nada del entorno entra al lote', () => {
    for (const c of e.cajas) expect(c.x1 <= 0 || c.x0 >= 8 || c.y1 <= 0, JSON.stringify(c)).toBe(true);
  });
  it('terraza y rooftop tienen materas y una jardinera', () => {
    for (const id of ['terraza', 'rooftop']) {
      const fu = M.ROOMS.find(r => r.id === id).fu.map(f => f[4]);
      expect(fu.filter(t => t === 'matera').length).toBe(3);
      expect(fu).toContain('jardinera');
    }
  });
});

describe('luces de noche', () => {
  it('solo con detalle: una por espacio interior no social, ninguna en terraza, rooftop ni escalera', () => {
    expect(construirCasa(M).lucesNoche).toEqual([]);
    const { luces, lucesNoche } = construirCasa(M, { detalle: true });
    const ids = lucesNoche.map(l => l.room);
    expect(ids).toContain('habP');
    expect(ids).toContain('garaje');
    for (const id of ['terraza', 'rooftop', 'sala', 'esc1']) expect(ids).not.toContain(id);
    expect(new Set([...ids, ...luces.map(l => l.room)]).size).toBe(ids.length + luces.length);
  });
});
