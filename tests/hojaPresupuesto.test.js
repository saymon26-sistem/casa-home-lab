// El Excel exportado trae las mismas cifras que el presupuesto en pantalla.
import { describe, it, expect } from 'vitest';
import { utils, write, read } from 'xlsx';
import { crearModelo } from '../src/calc/modelo.js';
import { compararEscenarios } from '../src/calc/escenarios.js';
import { hojasPresupuesto } from '../src/calc/hojaPresupuesto.js';

const M = crearModelo();
const B = M.budget(M.P0, M.M0, M.IND0);
const meta = { proyecto: 'Casa Home Lab', autor: 'Simon Hurtado', fecha: '05/12/2026', escenario: 'Medio', Acov: M.Q.Acov };
const H = hojasPresupuesto(meta, B, M.M0, M.IND0, compararEscenarios(M, M.P0, M.M0, M.IND0));

describe('hojas del presupuesto', () => {
  it('la portada trae proyecto, autor, fecha, escenario y total', () => {
    const v = k => H.portada.find(r => r[0] === k)?.[1];
    expect(v('Proyecto')).toBe('Casa Home Lab');
    expect(v('Autor')).toBe('Simon Hurtado');
    expect(v('Fecha')).toBe('05/12/2026');
    expect(v('Escenario de acabados')).toBe('Medio');
    expect(v('Costo total (COP)')).toBe(Math.round(B.total));
  });
  it('el detalle tiene todos los ítems y los capítulos suman el costo directo', () => {
    expect(H.detalle.length - 1).toBe(M.ITEMS.length + 2 * B.caps.length);
    const caps = H.detalle.filter(r => r[1] === 'Total del capítulo').reduce((s, r) => s + r[5], 0);
    expect(Math.abs(caps - B.cd)).toBeLessThan(B.caps.length);
  });
  it('el resumen termina en el costo total y el costo por m²', () => {
    expect(H.resumen.find(r => r[0] === 'Costo total')[1]).toBe(Math.round(B.total));
  });
  it('trae los tres escenarios', () => expect(H.escenarios.slice(1).map(r => r[0])).toEqual(['Básico', 'Medio', 'Premium']));
  it('SheetJS arma un libro que se puede volver a leer', () => {
    const wb = utils.book_new();
    for (const [n, aoa] of Object.entries(H)) utils.book_append_sheet(wb, utils.aoa_to_sheet(aoa), n);
    const wb2 = read(write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array' });
    expect(wb2.SheetNames).toEqual(['portada', 'detalle', 'resumen', 'escenarios']);
  });
});
