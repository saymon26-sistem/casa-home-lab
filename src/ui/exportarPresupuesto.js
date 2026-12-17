/*
 * Exportar el presupuesto: Excel con SheetJS (empaquetado, sin internet) y PDF con la impresión del
 * navegador y una hoja de estilos de impresión. Ambos con portada: proyecto, autor, fecha y escenario.
 */
import { utils, writeFile } from 'xlsx';
import { $, esc, fmt, cop, mill } from './formato.js';
import { AUTOR, PROYECTO, fechaHoy } from './exportar.js';
import { hojasPresupuesto } from '../calc/hojaPresupuesto.js';
import { compararEscenarios } from '../calc/escenarios.js';

/** Hoja con anchos de columna y formato de miles en las columnas numéricas. */
function hoja(aoa, anchos, desdeCol = 1) {
  const ws = utils.aoa_to_sheet(aoa);
  ws['!cols'] = anchos.map(wch => ({ wch }));
  for (const [ref, c] of Object.entries(ws)) {
    if (ref[0] === '!' || c.t !== 'n') continue;
    if (utils.decode_cell(ref).c >= desdeCol && Math.abs(c.v) >= 1000) c.z = '#,##0';
  }
  return ws;
}

export function initExportarPresupuesto(M) {
  const meta = () => ({ proyecto: PROYECTO, autor: AUTOR, fecha: fechaHoy(), escenario: M.escenarioActivo(), Acov: M.Q.Acov });

  $('xlsBud').addEventListener('click', () => {
    const { B, mo, ind, prices } = M.estadoPresupuesto();
    const H = hojasPresupuesto(meta(), B, mo, ind, compararEscenarios(M, prices, mo, ind));
    const wb = utils.book_new();
    wb.Props = { Title: 'Presupuesto de obra · ' + PROYECTO, Author: AUTOR };
    utils.book_append_sheet(wb, hoja(H.portada, [32, 60]), 'Portada');
    utils.book_append_sheet(wb, hoja(H.detalle, [28, 52, 8, 10, 20, 18, 12], 3), 'Presupuesto');
    utils.book_append_sheet(wb, hoja(H.resumen, [36, 20]), 'Resumen');
    utils.book_append_sheet(wb, hoja(H.escenarios, [14, 22, 20, 18, 20, 20]), 'Escenarios');
    writeFile(wb, 'presupuesto-casa-home-lab.xlsx');
    $('copyMsg').textContent = 'Excel descargado: portada, presupuesto, resumen y escenarios.';
  });

  $('pdfBud').addEventListener('click', () => {
    const m = meta(), { B } = M.estadoPresupuesto();
    $('printCover').innerHTML = `<p class="pc-k">Presupuesto de obra</p><h1>${esc(m.proyecto)}</h1>
<dl><dt>Autor</dt><dd>${esc(m.autor)}</dd><dt>Fecha</dt><dd>${m.fecha}</dd><dt>Escenario de acabados</dt><dd>${esc(m.escenario)}</dd>
<dt>Área construida cubierta</dt><dd>${fmt(m.Acov, 1)} m²</dd><dt>Costo total</dt><dd>${cop(B.total)} (${mill(B.total)})</dd><dt>Costo por m²</dt><dd>${cop(B.m2)}</dd></dl>
<p class="pc-n">Desarrollo de aplicaciones en la nube · Precios en pesos colombianos de diciembre de 2026, aproximados.</p>`;
    // En el papel los campos editables se ven como texto con formato de miles.
    for (const inp of document.querySelectorAll('#presupuesto input[type=number]')) {
      const v = parseFloat(inp.value) || 0, sp = document.createElement('span');
      sp.className = 'pv';
      sp.textContent = inp.id.startsWith('p-') ? cop(v) : fmt(v, v % 1 ? 1 : 0) + ' %';
      inp.after(sp);
    }
    document.body.classList.add('imp-pres');
    const fin = () => {
      document.body.classList.remove('imp-pres');
      document.querySelectorAll('#presupuesto .pv').forEach(s => s.remove());
      removeEventListener('afterprint', fin);
    };
    addEventListener('afterprint', fin);
    print();
  });
}
