/* Ficha de un espacio (área, acabados y mobiliario): la usan las plantas y el recorrido 3D. */
import { FIN, TYPES } from '../data/casa.js';
import { area } from '../calc/cantidades.js';
import { esc, fmt } from './formato.js';

export function fichaEspacioHTML(r){
  return `<p class="note" style="margin:0">Piso ${r.f} · ${TYPES[r.t]}</p><h3 style="font-size:26px;margin-top:4px">${esc(r.n)}</h3>
<dl><dt>Área</dt><dd>${fmt(area(r),2)} m² (${fmt(r.w,2)} × ${fmt(r.h,2)} m)</dd><dt>Piso</dt><dd>${FIN[r.p]}</dd><dt>Muros</dt><dd>${esc(r.m)}</dd><dt>Techo</dt><dd>${r.t==='ext'?'Descubierto':'Estuco y pintura blanca, luz LED '+(r.t==='social'||r.t==='privado'?'cálida 3000 K':'neutra 4000 K')}</dd><dt>Mobiliario</dt><dd>${esc(r.mob)}</dd></dl>`;
}
