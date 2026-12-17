/* Alzado de la fachada frontal en SVG, a partir de las aberturas con posición en fachada (fx). */
import { FH } from '../data/casa.js';
import { $ } from './formato.js';
import { botonesExportar } from './exportar.js';

export function initFachada({OP}){
let s=`<defs><pattern id="brk" width=".5" height=".14" patternUnits="userSpaceOnUse"><rect width=".5" height=".14" fill="var(--social)"/><path d="M0 .07H.5M0 .14H.5M.25 0V.07M0 .07V.14M.5 .07V.14" stroke="var(--brick)" stroke-width=".012" fill="none"/></pattern></defs>`;
s+=`<rect x="0" y="-9.4" width="8" height="6.6" fill="var(--panel)" stroke="var(--ink)" stroke-width=".04"/><rect x="0" y="-2.8" width="8" height="2.8" fill="url(#brk)" stroke="var(--ink)" stroke-width=".04"/>`;
for(const z of [2.8,5.6,8.4])s+=`<line x1="0" y1="${-z}" x2="8" y2="${-z}" stroke="var(--ink)" stroke-width=".025"/>`;
for(const o of OP.filter(o=>o.fx!==undefined)){const y=-((o.f-1)*FH+o.s+o.h);const fill=o.k==='win'?'var(--glass)':o.k==='main'?'#9a6a3c':'var(--serv)';
s+=`<rect x="${o.fx}" y="${y}" width="${o.w}" height="${o.h}" fill="${fill}" stroke="var(--ink)" stroke-width=".03"/>`;
if(o.k==='garage')for(let k=1;k<4;k++)s+=`<line x1="${o.fx}" y1="${y+k*0.6}" x2="${o.fx+o.w}" y2="${y+k*0.6}" stroke="var(--ink)" stroke-width=".02"/>`;
if(o.k==='win'&&o.w>1.5){const n=o.w>2.6?3:2;for(let k=1;k<n;k++)s+=`<line x1="${o.fx+o.w*k/n}" y1="${y}" x2="${o.fx+o.w*k/n}" y2="${y+o.h}" stroke="var(--ink)" stroke-width=".02"/>`}}
s+=`<line x1="-0.2" y1="0" x2="9.4" y2="0" stroke="var(--ink)" stroke-width=".08"/>`;
for(const [z,l] of [[0,'N ±0.00'],[2.8,'N +2.80'],[5.6,'N +5.60'],[8.4,'N +8.40'],[9.4,'N +9.40']])s+=`<line x1="-0.25" y1="${-z}" x2="0" y2="${-z}" stroke="var(--muted)" stroke-width=".02"/><text x="-0.35" y="${-z+(z?0.1:-0.08)}" font-size=".3" text-anchor="end" fill="var(--muted)">${l}</text>`;
s+=`<line x1="0" y1=".6" x2="8" y2=".6" stroke="var(--muted)" stroke-width=".02"/><text x="4" y="1.05" font-size=".3" text-anchor="middle" fill="var(--muted)">8.00 m</text>`;
const lab=[[-9.0,'Parapeto del rooftop'],[-7.2,'Pañete blanco'],[-4.6,'Ventana vertical de la escalera'],[-1.4,'Ladrillo tolete a la vista']];
for(const [y,t] of lab)s+=`<line x1="8" y1="${y}" x2="8.5" y2="${y}" stroke="var(--muted)" stroke-width=".02" stroke-dasharray=".08 .06"/><text x="8.6" y="${y+0.1}" font-size=".3" fill="var(--ink)">${t}</text>`;
const ve=OP.find(o=>o.k==='win'&&o.h>4&&o.fx!==undefined);
if(ve)s+=`<line x1="${ve.fx+ve.w}" y1="-4.6" x2="8" y2="-4.6" stroke="var(--muted)" stroke-width=".02" stroke-dasharray=".08 .06"/>`;
$('facSvg').innerHTML=s;
botonesExportar($('facExport'),$('facSvg'),()=>({titulo:'Fachada principal',archivo:'fachada-principal'}));
}
