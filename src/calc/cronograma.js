/*
 * Cronograma de obra y flujo de caja (funciones puras).
 * Duración = días fijos + ⌈cantidad / (rendimiento × cuadrillas)⌉, con la cantidad tomada de Q.
 * Si una actividad acabaría antes que la que la sostiene más su «cola», se alarga hasta ese día.
 * El costo de cada capítulo se reparte parejo en sus días; los indirectos (diseños, AIU, IVA)
 * se reparten en proporción al costo directo de cada día, así el flujo suma el costo total.
 */
import { ACTIVIDADES, DIAS_MES } from '../data/cronograma.js';

/**
 * @param Q cantidades de obra
 * @param caps capítulos del presupuesto (B.caps) con id, n y tot
 * @returns {{id,n,cant,u,trabajo,dias,inicio,fin,costo,nota}[]} trabajo: días de rendimiento;
 *   dias: duración en el calendario; inicio y fin en días hábiles (fin exclusivo)
 */
export function cronograma(Q, caps, actividades = ACTIVIDADES) {
  const porId = {};
  const out = [];
  for (const a of actividades) {
    const cant = a.cant(Q);
    const trabajo = a.fijo + Math.ceil(cant / (a.rend * a.cuadrillas));
    const prev = a.tras ? porId[a.tras] : null;
    if (a.tras && !prev) throw new Error(`El capítulo ${a.cap} depende de ${a.tras}, que va después en la lista`);
    const inicio = prev ? prev.inicio + Math.round(prev.dias * a.desde) : 0;
    const dias = Math.max(trabajo, prev && a.cola ? prev.fin + a.cola - inicio : 0);
    const c = caps.find(x => x.id === a.cap);
    const act = { id: a.cap, n: c ? c.n : a.cap, cant, u: a.u, trabajo, dias, inicio, fin: inicio + dias, costo: c ? c.tot : 0, nota: a.nota };
    porId[a.cap] = act;
    out.push(act);
  }
  return out;
}

/**
 * Flujo de caja mensual y acumulado (COP).
 * @param acts resultado de cronograma
 * @param total costo total del presupuesto (con indirectos)
 */
export function flujoCaja(acts, total, diasMes = DIAS_MES) {
  const fin = Math.max(...acts.map(a => a.fin));
  const cd = acts.reduce((s, a) => s + a.costo, 0);
  const factor = cd > 0 ? total / cd : 0;
  const meses = Math.ceil(fin / diasMes);
  const mensual = Array(meses).fill(0);
  for (const a of acts) {
    const porDia = a.costo * factor / a.dias;
    for (let d = a.inicio; d < a.fin; d++) mensual[Math.floor(d / diasMes)] += porDia;
  }
  let acc = 0;
  const acumulado = mensual.map(v => (acc += v));
  return { dias: fin, meses, mensual, acumulado, diasMes };
}
