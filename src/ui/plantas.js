/* Plantas amobladas en SVG, cuadro de áreas y ficha del espacio seleccionado. */
import { TYPES, ESCALERA as E } from '../data/casa.js';
import { area } from '../calc/cantidades.js';
import { $, esc, fmt } from './formato.js';
import { fichaEspacioHTML } from './espacio.js';

/*
 * Manda el alzado: x crece hacia la derecha de quien mira la fachada desde la calle.
 * La planta se ve desde arriba con la fachada arriba, así que el dibujo se espeja en x
 * (el garaje, en x 0–3.0, queda a la derecha). Los textos anulan el espejo para leerse bien.
 */
const ANCHO = 8;
const ESPEJO = `matrix(-1 0 0 1 ${ANCHO} 0)`;
/** Atributo que anula el espejo de un texto centrado en x. */
const leer = x => `transform="matrix(-1 0 0 1 ${2*x} 0)"`;

export function initPlantas({F, ROOMS, WALLS, OP}){
let curF=1,curR='sala';
const tcol=t=>`var(--${t})`;
$('legend').innerHTML=Object.entries(TYPES).map(([k,v])=>`<span><i style="background:${tcol(k)}"></i>${v}</span>`).join('');
$('floorTabs').innerHTML=F.map(f=>`<button data-f="${f.n}" aria-pressed="${f.n===curF}">Piso ${f.n}</button>`).join('');
$('floorTabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;curF=+b.dataset.f;curR=F[curF-1].rooms[0].id;drawPlan()});
function drawPlan(){
document.querySelectorAll('#floorTabs button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.f===curF));
const fl=F[curF-1];let s=`<g transform="${ESPEJO}">`;
if(curF===3)s+=`<rect x="5" y="7.5" width="3" height="4.5" fill="none" stroke="var(--muted)" stroke-width=".03" stroke-dasharray=".15 .12"/><text x="6.5" y="9.6" ${leer(6.5)} font-size=".28" text-anchor="middle" fill="var(--muted)">Vacío</text><text x="6.5" y="10" ${leer(6.5)} font-size=".24" text-anchor="middle" fill="var(--muted)">sobre la terraza</text>`;
for(const r of fl.rooms){
let st='';if(r.st){const ph=(E.y1-E.y0)/E.peldanos;for(let k=0;k<=E.peldanos;k++){const y=E.y0+k*ph;st+=`<line x1="${E.x0}" y1="${y}" x2="${E.xm}" y2="${y}" stroke="var(--muted)" stroke-width=".02"/>`}st+=`<line x1="${E.xm}" y1="${E.y0}" x2="${E.xm}" y2="${E.y1}" stroke="var(--ink)" stroke-width=".03"/>`;st+=`<text x="${(E.x0+E.xm)/2}" y="${E.y0-0.25}" ${leer((E.x0+E.xm)/2)} font-size=".24" text-anchor="middle" fill="var(--muted)">${r.st===2?'llega':'sube'}</text>`}
const fu=(r.fu||[]).map(a=>`<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx=".05" fill="var(--panel)" fill-opacity=".55" stroke="var(--muted)" stroke-width=".025"/>`).join('');
const cx=r.st?(E.xm+E.x1)/2:r.x+r.w/2,cy=r.y+r.h/2+(r.st?0.4:0);const small=r.w<2;
s+=`<g class="room${r.id===curR?' sel':''}" data-r="${r.id}" tabindex="0" role="button" aria-label="${esc(r.n)}, ${fmt(area(r),1)} m²"><rect class="f" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${tcol(r.t)}" stroke="none"/>${st}${fu}
<text x="${cx}" y="${cy-(small?0:0.05)}" ${leer(cx)} font-size="${small?0.24:0.34}" font-weight="700" text-anchor="middle" fill="var(--ink)" stroke="${tcol(r.t)}" stroke-width=".1" paint-order="stroke">${esc(r.sn)}</text>${small?'':`<text x="${cx}" y="${cy+0.36}" ${leer(cx)} font-size=".26" text-anchor="middle" fill="var(--muted)" stroke="${tcol(r.t)}" stroke-width=".08" paint-order="stroke">${fmt(area(r),1)} m²</text>`}</g>`}
for(const w of WALLS[curF]){const sw=w.k==='ext'?0.2:w.k==='int'?0.1:0.12;s+=`<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="${w.k==='par'?'var(--muted)':'var(--ink)'}" stroke-width="${sw}" stroke-linecap="square"${w.k==='par'?' stroke-dasharray=".2 .12"':''} pointer-events="none"/>`}
for(const o of OP.filter(o=>o.f===curF&&o.fx!==undefined)){s+=`<rect x="${o.fx}" y="-0.06" width="${o.w}" height=".12" fill="${o.k==='win'?'var(--glass)':'var(--panel)'}" stroke="var(--ink)" stroke-width=".02" pointer-events="none"/>`}
const ve=OP.find(o=>o.k==='win'&&o.h>4&&o.fx!==undefined);
if(curF===3&&ve)s+=`<rect x="${ve.fx}" y="-0.06" width="${ve.w}" height=".12" fill="var(--glass)" stroke="var(--ink)" stroke-width=".02"/>`;
s+='</g>';
s+=`<line x1="0" y1="12.6" x2="8" y2="12.6" stroke="var(--muted)" stroke-width=".02"/><text x="4" y="13.05" font-size=".3" text-anchor="middle" fill="var(--muted)">8.00</text>`;
s+=`<line x1="8.6" y1="0" x2="8.6" y2="12" stroke="var(--muted)" stroke-width=".02"/><text x="8.85" y="6.1" font-size=".3" fill="var(--muted)">12.00</text>`;
s+=`<text x="4" y="-0.55" font-size=".3" text-anchor="middle" fill="var(--muted)">Fachada principal · calle</text>`;
$('planSvg').innerHTML=s;
const tot=fl.rooms.filter(r=>r.t!=='ext').reduce((t,r)=>t+area(r),0),te=fl.rooms.filter(r=>r.t==='ext').reduce((t,r)=>t+area(r),0);
$('areasTitle').textContent=`Cuadro de áreas · piso ${curF}`;
$('areasTable').innerHTML=`<thead><tr><th>Espacio</th><th>Medidas</th><th class="n">Área</th></tr></thead><tbody>`+fl.rooms.map(r=>`<tr><td>${esc(r.n)}</td><td>${fmt(r.w,2)} × ${fmt(r.h,2)} m</td><td class="n">${fmt(area(r),2)} m²</td></tr>`).join('')+`<tr><td><b>Cubierta del piso</b></td><td></td><td class="n"><b>${fmt(tot,2)} m²</b></td></tr>${te?`<tr><td>Descubierta</td><td></td><td class="n">${fmt(te,2)} m²</td></tr>`:''}</tbody>`;
info()}
function info(){const r=ROOMS.find(x=>x.id===curR);if(!r)return;$('roomInfo').innerHTML=fichaEspacioHTML(r)}
$('planSvg').addEventListener('click',e=>{const g=e.target.closest('.room');if(!g)return;curR=g.dataset.r;drawPlan()});
$('planSvg').addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const g=e.target.closest('.room');if(!g)return;e.preventDefault();curR=g.dataset.r;drawPlan();const n=document.querySelector(`#planSvg [data-r="${curR}"]`);n&&n.focus()});
drawPlan();
}
