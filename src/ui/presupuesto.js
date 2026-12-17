/* Presupuesto editable, costos indirectos, financiación y KPIs del encabezado. */
import { $, esc, fmt, cop, mill, load, save } from './formato.js';
import { ESCENARIOS, CAPS_ESCENARIO } from '../data/precios.js';
import { escenario, preciosEscenario, compararEscenarios } from '../calc/escenarios.js';

export function initPresupuesto(M){
const {Q,ITEMS,CAPS,P0,M0,IND0,FIN0}=M;
let prices=load('casa-precios-v1',P0),mo=load('casa-mo-v1',M0),ind=load('casa-ind-v1',IND0),fin=load('casa-fin-v1',FIN0);
let last=null;
let escId=load('casa-esc-v1',{id:'medio'}).id;
$('escSel').innerHTML=ESCENARIOS.map(e=>`<option value="${e.id}">${e.n}</option>`).join('');
/** ¿Hay precios de pisos, carpintería o aparatos editados a mano después de escoger el escenario? */
const editado=()=>{const p=preciosEscenario(ITEMS,prices,escenario(escId));return ITEMS.some(i=>CAPS_ESCENARIO.includes(i.cap)&&p[i.id]!==prices[i.id])};
function drawEsc(){const e=escenario(escId);$('escSel').value=e.id;
$('escDesc').textContent=e.d;
const C=compararEscenarios(M,prices,mo,ind),base=C.find(c=>c.id==='medio');
$('escTable').innerHTML='<thead><tr><th>Escenario</th><th class="n">Pisos y enchapes</th><th class="n">Carpintería</th><th class="n">Aparatos</th><th class="n">Costo total</th><th class="n">Costo por m²</th><th class="n">Frente al medio</th></tr></thead><tbody>'+
C.map(c=>{const d=c.total-base.total;return `<tr${c.id===e.id?' class="sel"':''}><td>${c.n}${c.id===e.id?' <b>(activo)</b>':''}</td><td class="n">${mill(c.pis)}</td><td class="n">${mill(c.car)}</td><td class="n">${mill(c.apa)}</td><td class="n"><b>${mill(c.total)}</b></td><td class="n">${cop(c.m2)}</td><td class="n">${d?(d>0?'+':'−')+mill(Math.abs(d))+` (${d>0?'+':'−'}${fmt(Math.abs(d)/base.total*100,1)} %)`:'—'}</td></tr>`}).join('')+'</tbody>';
$('escNota').textContent=editado()?'Cambiaste a mano precios de pisos, carpintería o aparatos: el detalle usa tus precios, pero la tabla compara los precios de cada escenario.':'La tabla usa tus porcentajes de mano de obra e indirectos.'}
/** Estado actual y escenario activo, para exportar. */
M.estadoPresupuesto=()=>({B:last,mo,ind,prices});
M.escenarioActivo=()=>escenario(escId).n+(editado()?' (con precios editados)':'');
const numIn=(id,v,lab,step=1)=>`<input type="number" inputmode="decimal" id="${id}" value="${v}" step="${step}" min="0" aria-label="${esc(lab)}">`;
function buildBud(){let h=`<thead><tr><th>Ítem</th><th>Unidad</th><th class="n">Cantidad</th><th class="n">Precio unitario</th><th class="n">Subtotal</th><th>Fuente</th></tr></thead><tbody>`;
for(const c of CAPS){h+=`<tr class="cap"><td colspan="3">${c.n}</td><td class="n" colspan="2"><label style="display:flex;gap:8px;align-items:center;justify-content:flex-end;font-weight:400;font-size:14px">Mano de obra y equipo % <span style="width:80px">${numIn('mo-'+c.id,mo[c.id],'Mano de obra '+c.n)}</span></label></td><td class="n" id="ct-${c.id}"></td></tr>`;
for(const i of ITEMS.filter(i=>i.cap===c.id))h+=`<tr><td>${esc(i.n)}</td><td>${i.u}</td><td class="n">${fmt(i.q,i.q<100&&i.q%1?1:0)}</td><td class="n" style="min-width:120px">${numIn('p-'+i.id,prices[i.id],'Precio '+i.n,100)}</td><td class="n" id="st-${i.id}"></td><td class="note">${i.src==='f'?'fuente 2026':'supuesto'}</td></tr>`}
$('budTable').innerHTML=h+'</tbody>';
$('indInputs').innerHTML=[['dis','Diseños, licencia y estudios (% del costo directo)'],['a','Administración (%)'],['i','Imprevistos (%)'],['u','Utilidad (%)'],['iva','IVA sobre la utilidad (%)']].map(([k,l])=>`<label class="field"><span>${l}</span>${numIn('ind-'+k,ind[k],l,0.5)}</label>`).join('');
$('finInputs').innerHTML=[['lote','Valor del lote (COP, 0 si ya es propio)',1000000],['ini','Cuota inicial (%)',1],['tasa','Tasa efectiva anual (%)',0.1],['anos','Plazo (años)',1]].map(([k,l,st])=>`<label class="field"><span>${l}</span>${numIn('fin-'+k,fin[k],l,st)}</label>`).join('')+'<p class="note">Tasa de 12.5 % E.A. como supuesto de referencia.</p>'}
function recalc(){const B=M.budget(prices,mo,ind);
for(const c of B.caps){$('ct-'+c.id).textContent=cop(c.tot);for(const i of c.its)$('st-'+i.id).textContent=cop(i.t)}
const mx=Math.max(...B.caps.map(c=>c.tot));
$('bars').innerHTML=B.caps.slice().sort((a,b)=>b.tot-a.tot).map(c=>`<div><span>${c.n}</span><span class="b" style="width:${(c.tot/mx*100).toFixed(1)}%"></span><em>${mill(c.tot)}</em></div>`).join('');
const rows=[['Materiales',B.caps.reduce((s,c)=>s+c.mat,0)],['Mano de obra y equipo',B.caps.reduce((s,c)=>s+c.m,0)],['Costo directo',B.cd,1],[`Diseños y licencia (${ind.dis} %)`,B.dis],[`Administración (${ind.a} %)`,B.A],[`Imprevistos (${ind.i} %)`,B.I],[`Utilidad (${ind.u} %)`,B.U],[`IVA sobre utilidad (${ind.iva} %)`,B.IVA],['Costo total',B.total,2]];
$('sumTable').innerHTML='<tbody>'+rows.map(r=>`<tr${r[2]===2?' class="tot"':r[2]?' style="font-weight:700"':''}><td>${r[0]}</td><td class="n">${cop(r[1])}</td></tr>`).join('')+`<tr><td>Costo por m² (${fmt(Q.Acov,1)} m²)</td><td class="n">${cop(B.m2)}</td></tr></tbody>`;
const pos=Math.max(0,Math.min(100,(B.m2-1.8e6)/(7e6-1.8e6)*100));$('rangeMark').style.left=`calc(${pos}% - 2px)`;
$('refNote').textContent=`Rango de referencia en Colombia para 2026: entre $1.8 y $7 millones por m² según el tipo de proyecto. Esta casa queda en ${mill(B.m2)} por m².`;
const C=M.credit(B.total,fin);
$('finTable').innerHTML='<tbody>'+[['Valor de la casa',B.total],['Lote',fin.lote],['Valor total',C.base,1],[`Cuota inicial (${fin.ini} %)`,C.ini],['Monto del crédito',C.P,1],['Cuota mensual fija',C.c,2],[`Total pagado en ${fin.anos} años`,C.pag],['Intereses pagados',C.int]].map(r=>`<tr${r[2]===2?' class="tot"':r[2]?' style="font-weight:700"':''}><td>${r[0]}</td><td class="n">${cop(r[1])}</td></tr>`).join('')+'</tbody>';
$('k-area').textContent=fmt(Q.Acov,1)+' m²';$('k-total').textContent=mill(B.total);$('k-m2').textContent=mill(B.m2);$('k-cuota').textContent=mill(C.c);
last=B;window.__last=B;drawEsc();document.dispatchEvent(new CustomEvent('presupuesto',{detail:B}))}
buildBud();recalc();
$('escSel').addEventListener('change',e=>{escId=e.target.value;save('casa-esc-v1',{id:escId});
prices=preciosEscenario(ITEMS,prices,escenario(escId));save('casa-precios-v1',prices);buildBud();recalc();
$('copyMsg').textContent=`Escenario ${escenario(escId).n}: precios de pisos, carpintería y aparatos actualizados.`});
document.addEventListener('input',e=>{const t=e.target,id=t.id||'',v=parseFloat(t.value);if(!isFinite(v)||v<0)return;
if(id.startsWith('p-')){prices[id.slice(2)]=v;save('casa-precios-v1',prices)}
else if(id.startsWith('mo-')){mo[id.slice(3)]=v;save('casa-mo-v1',mo)}
else if(id.startsWith('ind-')){ind[id.slice(4)]=v;save('casa-ind-v1',ind)}
else if(id.startsWith('fin-')){fin[id.slice(4)]=v;save('casa-fin-v1',fin)}else return;recalc()});
$('resetBud').addEventListener('click',()=>{prices={...P0};escId='medio';save('casa-esc-v1',{id:escId});mo={...M0};ind={...IND0};fin={...FIN0};['casa-precios-v1','casa-mo-v1','casa-ind-v1','casa-fin-v1'].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});buildBud();recalc();$('copyMsg').textContent='Precios restablecidos.'});
$('copyBud').addEventListener('click',async()=>{const B=last;const L=['Capítulo\tÍtem\tUnidad\tCantidad\tPrecio unitario\tSubtotal'];
for(const c of B.caps){for(const i of c.its)L.push([c.n,i.n,i.u,i.q,i.p,Math.round(i.t)].join('\t'));L.push([c.n,'Mano de obra y equipo ('+mo[c.id]+' %)','','','',Math.round(c.m)].join('\t'))}
L.push(['','Costo directo','','','',Math.round(B.cd)].join('\t'),['','Costo total','','','',Math.round(B.total)].join('\t'));
try{await navigator.clipboard.writeText(L.join('\n'));$('copyMsg').textContent='Tabla copiada. Pégala en Excel o Google Sheets.'}catch(e){$('copyMsg').textContent='No se pudo copiar desde este navegador.'}});
}
