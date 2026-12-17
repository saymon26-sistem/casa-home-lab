/*
 * Cronograma de obra (Gantt) y flujo de caja mensual y acumulado, en SVG.
 * Se recalcula cuando cambia el presupuesto (evento «presupuesto»).
 * Una sola serie por gráfica (color ladrillo); el mensual y el acumulado van en gráficas separadas
 * para no mezclar dos escalas. Cada marca tiene tooltip y debajo hay tablas con las mismas cifras.
 */
import { ACTIVIDADES, DIAS_MES } from '../data/cronograma.js';
import { cronograma, flujoCaja } from '../calc/cronograma.js';
import { $, esc, fmt, cop, mill } from './formato.js';

const mes = d => Math.floor(d / DIAS_MES) + 1;

function gantt(A, dias) {
  const W = 900, izq = 230, der = 50, fila = 32, arriba = 28, H = arriba + A.length * fila + 6;
  const x = d => izq + d / dias * (W - izq - der);
  const meses = Math.ceil(dias / DIAS_MES);
  let s = '';
  for (let m = 0; m <= meses; m++) {
    const xm = x(Math.min(m * DIAS_MES, dias));
    s += `<line x1="${xm}" y1="${arriba - 6}" x2="${xm}" y2="${H}" stroke="var(--line)"/>`;
    if (m < meses) s += `<text x="${(xm + x(Math.min((m + 1) * DIAS_MES, dias))) / 2}" y="15" font-size="13" text-anchor="middle" fill="var(--muted)">Mes ${m + 1}</text>`;
  }
  A.forEach((a, i) => {
    const y = arriba + i * fila, x0 = x(a.inicio), x1 = x(a.fin);
    const def = ACTIVIDADES.find(d => d.cap === a.id);
    const tip = `${a.n}: días ${a.inicio + 1} a ${a.fin} (${a.dias} días hábiles, meses ${mes(a.inicio)}–${mes(a.fin - 1)}). ` +
      `${fmt(a.cant, 1)} ${a.u} ÷ (${fmt(def.rend, 1)} por día × ${def.cuadrillas} cuadrilla${def.cuadrillas > 1 ? 's' : ''})` +
      `${def.fijo ? ` + ${def.fijo} días fijos` : ''} = ${a.trabajo} días de trabajo. Costo directo ${mill(a.costo)}.`;
    s += `<text x="${izq - 10}" y="${y + fila / 2 + 4}" font-size="15" text-anchor="end" fill="var(--ink)">${esc(a.n)}</text>`;
    s += `<g class="gb" tabindex="0" role="img" aria-label="${esc(tip)}"><title>${esc(tip)}</title>` +
      `<rect x="${izq}" y="${y}" width="${W - izq - der}" height="${fila}" fill="transparent"/>` +
      `<rect x="${x0}" y="${y + 7}" width="${Math.max(2, x1 - x0)}" height="${fila - 14}" rx="4" fill="var(--brick)"/>` +
      `<text x="${x1 + 6}" y="${y + fila / 2 + 4}" font-size="13" fill="var(--muted)">${a.dias} d</text></g>`;
  });
  return { svg: s, vb: `0 0 ${W} ${H}` };
}

/** Eje y con 4 divisiones redondas en millones. */
function eje(max) {
  const paso = [5, 10, 20, 25, 50, 100, 200].map(v => v * 1e6).find(p => max / p <= 5) || 1e8;
  const top = Math.ceil(max / paso) * paso;
  return { top, marcas: Array.from({ length: Math.round(top / paso) + 1 }, (_, i) => i * paso) };
}

function grafica(valores, { tipo, etiqueta }) {
  const W = 440, H = 250, izq = 54, der = 14, arriba = 30, abajo = 28;
  const n = valores.length, { top, marcas } = eje(Math.max(...valores));
  const y = v => arriba + (1 - v / top) * (H - arriba - abajo);
  const banda = (W - izq - der) / n, cx = i => izq + banda * (i + 0.5);
  let s = '';
  for (const m of marcas) s += `<line x1="${izq}" y1="${y(m)}" x2="${W - der}" y2="${y(m)}" stroke="var(--line)"/>` +
    `<text x="${izq - 6}" y="${y(m) + 4}" font-size="11" text-anchor="end" fill="var(--muted)">${fmt(m / 1e6, 0)}</text>`;
  s += `<text x="4" y="12" font-size="11" fill="var(--muted)">Millones de pesos</text>`;
  valores.forEach((_, i) => { s += `<text x="${cx(i)}" y="${H - 9}" font-size="11" text-anchor="middle" fill="var(--muted)">Mes ${i + 1}</text>`; });
  const pico = valores.indexOf(Math.max(...valores));
  if (tipo === 'barras') {
    const w = Math.min(46, banda - 2);
    valores.forEach((v, i) => {
      const tip = `Mes ${i + 1}: ${cop(v)}`;
      const h = y(0) - y(v), r = Math.min(4, h / 2);
      s += `<g class="gb" tabindex="0" role="img" aria-label="${tip}"><title>${tip}</title>` +
        `<rect x="${cx(i) - banda / 2}" y="${arriba}" width="${banda}" height="${y(0) - arriba}" fill="transparent"/>` +
        `<path d="M${cx(i) - w / 2} ${y(0)}V${y(v) + r}q0 ${-r} ${r} ${-r}H${cx(i) + w / 2 - r}q${r} 0 ${r} ${r}V${y(0)}Z" fill="var(--brick)"/></g>`;
    });
    s += `<text x="${cx(pico)}" y="${y(valores[pico]) - 6}" font-size="11" font-weight="700" text-anchor="middle" fill="var(--ink)">${mill(valores[pico])}</text>`;
  } else {
    s += `<path d="${valores.map((v, i) => `${i ? 'L' : 'M'}${cx(i)} ${y(v)}`).join('')}" fill="none" stroke="var(--brick)" stroke-width="2"/>`;
    valores.forEach((v, i) => {
      const tip = `Acumulado al mes ${i + 1}: ${cop(v)}`;
      s += `<g class="gb" tabindex="0" role="img" aria-label="${tip}"><title>${tip}</title>` +
        `<rect x="${cx(i) - banda / 2}" y="${arriba}" width="${banda}" height="${y(0) - arriba}" fill="transparent"/>` +
        `<circle cx="${cx(i)}" cy="${y(v)}" r="4.5" fill="var(--brick)" stroke="var(--panel)" stroke-width="2"/></g>`;
    });
    const u = n - 1;
    s += `<text x="${cx(u) - 8}" y="${y(valores[u]) - 10}" font-size="11" font-weight="700" text-anchor="end" fill="var(--ink)">${mill(valores[u])}</text>`;
  }
  s += `<line x1="${izq}" y1="${y(0)}" x2="${W - der}" y2="${y(0)}" stroke="var(--muted)"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(etiqueta)}" style="width:100%;height:auto;display:block">${s}</svg>`;
}

export function initCronograma(M) {
  function dibujar(B) {
    const A = cronograma(M.Q, B.caps), F = flujoCaja(A, B.total);
    const g = gantt(A, F.dias);
    const svg = $('ganttSvg');
    svg.setAttribute('viewBox', g.vb);
    svg.innerHTML = g.svg;
    $('cronoResumen').textContent = `${F.dias} días hábiles (unos ${fmt(F.dias / DIAS_MES, 1)} meses de ${DIAS_MES} días, lunes a sábado). ` +
      `El mes más pesado es el ${F.mensual.indexOf(Math.max(...F.mensual)) + 1}, con ${mill(Math.max(...F.mensual))}.`;
    $('flujoMes').innerHTML = grafica(F.mensual, { tipo: 'barras', etiqueta: 'Inversión de cada mes' });
    $('flujoAcum').innerHTML = grafica(F.acumulado, { tipo: 'linea', etiqueta: 'Inversión acumulada' });
    $('flujoTable').innerHTML = '<thead><tr><th>Mes</th><th class="n">Inversión del mes</th><th class="n">Acumulado</th><th class="n">% del total</th></tr></thead><tbody>' +
      F.mensual.map((v, i) => `<tr><td>Mes ${i + 1}</td><td class="n">${cop(v)}</td><td class="n">${cop(F.acumulado[i])}</td><td class="n">${fmt(F.acumulado[i] / B.total * 100, 1)} %</td></tr>`).join('') + '</tbody>';
    $('cronoTable').innerHTML = '<thead><tr><th>Capítulo</th><th class="n">Cantidad</th><th>Rendimiento</th><th class="n">Días</th><th>Calendario</th><th>Supuesto</th></tr></thead><tbody>' +
      A.map(a => {
        const d = ACTIVIDADES.find(x => x.cap === a.id);
        return `<tr><td>${esc(a.n)}</td><td class="n">${fmt(a.cant, 1)} ${esc(a.u)}</td><td>${fmt(d.rend, 1)}/día × ${d.cuadrillas}${d.fijo ? ` + ${d.fijo} d fijos` : ''}</td>` +
          `<td class="n">${a.trabajo}${a.dias > a.trabajo ? ` (${a.dias})` : ''}</td><td>días ${a.inicio + 1}–${a.fin}</td><td class="note">${esc(a.nota)}</td></tr>`;
      }).join('') + '</tbody>';
  }
  dibujar(M.estadoPresupuesto().B);
  document.addEventListener('presupuesto', e => dibujar(e.detail));
}
