/* Vista 3D casera en canvas 2D (fase 1, sin cambios respecto al original). */
import { FH, WH } from '../data/casa.js';
import { $ } from './formato.js';

export function initVista3DCanvas({F, WALLS, OP}){
const cv=$('c3d'),ctx=cv.getContext('2d');let az=-0.65,el=0.62,zoom=1;
const probe=document.createElement('span');probe.style.display='none';document.body.appendChild(probe);
let PAL={};
function readPal(){const g=v=>{probe.style.color=`var(--${v})`;return getComputedStyle(probe).color};
PAL={};for(const k of ['social','privado','serv','bano','circ','ext','brick','panel','glass','muted','bg','ink','line'])PAL[k]=g(k)}
const rgb=c=>{const m=c.match(/[\d.]+/g)||[0,0,0];return m.slice(0,3).map(Number)};
const shade=(c,f,a=1)=>{const[r,g,b]=rgb(c);return`rgba(${Math.round(r*f)},${Math.round(g*f)},${Math.round(b*f)},${a})`};
function quads(){const Qs=[];const cut=$('vcut').checked;
Qs.push({p:[[-2,-3,-0.02],[10,-3,-0.02],[10,15,-0.02],[-2,15,-0.02]],c:PAL.bg,f:0.97,flat:1});
for(const fl of F){if(!$('v'+fl.n).checked)continue;const z=(fl.n-1)*FH;
for(const r of fl.rooms)Qs.push({p:[[r.x,r.y,z],[r.x+r.w,r.y,z],[r.x+r.w,r.y+r.h,z],[r.x,r.y+r.h,z]],c:PAL[r.t],f:1});
for(const w of WALLS[fl.n]){const h=w.k==='par'?1:(cut?1.2:(w.k==='ext'?FH:WH));const brick=fl.n===1&&w.k==='ext'&&(w.y1===0&&w.y2===0||w.y1===12&&w.y2===12&&w.x1>=3.5);
const c=w.k==='ext'?(brick?PAL.brick:PAL.panel):w.k==='int'?PAL.serv:PAL.ext;
const nx=w.y1===w.y2?0:1,ny=w.y1===w.y2?1:0;const lf=0.72+0.28*Math.abs(nx*0.55+ny*0.83);
Qs.push({p:[[w.x1,w.y1,z],[w.x2,w.y2,z],[w.x2,w.y2,z+h],[w.x1,w.y1,z+h]],c,f:lf,wall:1,fr:(w.y1===0&&w.y2===0)?fl.n:0})}
if(!cut)for(const o of OP.filter(o=>o.f===fl.n&&o.fx!==undefined)){const z0=z+o.s;const c=o.k==='win'?PAL.glass:o.k==='main'?'rgb(154,106,60)':PAL.muted;
Qs.push({p:[[o.fx,-0.03,z0],[o.fx+o.w,-0.03,z0],[o.fx+o.w,-0.03,z0+o.h],[o.fx,-0.03,z0+o.h]],c,f:0.95,win:fl.n})}}
if($('v3').checked&&!cut){for(const w of WALLS.roof)Qs.push({p:[[w.x1,w.y1,3*FH],[w.x2,w.y2,3*FH],[w.x2,w.y2,3*FH+1],[w.x1,w.y1,3*FH+1]],c:PAL.panel,f:0.8,wall:1});
if($('vroof').checked)for(const r of F[2].rooms.filter(r=>r.t!=='ext'))Qs.push({p:[[r.x,r.y,3*FH],[r.x+r.w,r.y,3*FH],[r.x+r.w,r.y+r.h,3*FH],[r.x,r.y+r.h,3*FH]],c:PAL.serv,f:0.9})}
if($('v2').checked&&$('vroof').checked&&!$('v3').checked&&!cut)for(const r of F[1].rooms.filter(r=>r.t!=='ext'))Qs.push({p:[[r.x,r.y,2*FH],[r.x+r.w,r.y,2*FH],[r.x+r.w,r.y+r.h,2*FH],[r.x,r.y+r.h,2*FH]],c:PAL.serv,f:0.9});
return Qs}
function draw3d(){const W=cv.clientWidth,H=cv.clientHeight,dpr=window.devicePixelRatio||1;if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle=PAL.panel;ctx.fillRect(0,0,W,H);
const s=Math.min(W,H)/17*zoom,ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
const P=([x,y,z])=>{const dx=x-4,dy=y-6,dz=z-4.2;const x1=dx*ca-dy*sa,y1=dx*sa+dy*ca;return[W/2+x1*s,H/2-(dz*ce+y1*se)*s,y1*ce-dz*se]};
const front=P([4,-1,0])[2]<P([4,0,0])[2];
let list=quads().map(q=>{const pts=q.p.map(P);let d=pts.reduce((t,p)=>t+p[2],0)/4;if(q.flat)d=1e9;return{...q,pts,d}});
list=list.filter(q=>!q.win||front);
for(const q of list)if(q.win){const ws=list.filter(w=>w.fr===q.win);if(ws.length)q.d=Math.min(...ws.map(w=>w.d))-0.001}
list.sort((a,b)=>b.d-a.d);
for(const q of list){ctx.beginPath();q.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=shade(q.c,q.f);ctx.fill();if(!q.flat){ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=0.7;ctx.stroke()}}}
let drag=null;
cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'});
cv.addEventListener('pointermove',e=>{if(!drag)return;az+=(e.clientX-drag.x)*0.01;el=Math.max(0.12,Math.min(1.45,el+(e.clientY-drag.y)*0.01));drag={x:e.clientX,y:e.clientY};draw3d()});
const end=()=>{drag=null;cv.style.cursor='grab'};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(0.5,Math.min(3,zoom*(e.deltaY<0?1.1:0.9)));draw3d()},{passive:false});
$('zin').addEventListener('click',()=>{zoom=Math.min(3,zoom*1.2);draw3d()});$('zout').addEventListener('click',()=>{zoom=Math.max(0.5,zoom/1.2);draw3d()});
$('vreset').addEventListener('click',()=>{az=-0.65;el=0.62;zoom=1;draw3d()});
['v1','v2','v3','vcut','vroof'].forEach(id=>$(id).addEventListener('change',draw3d));
const ro3=new ResizeObserver(draw3d);ro3.observe(cv);
const reTheme=()=>{readPal();draw3d()};new MutationObserver(reTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',reTheme);readPal();
}
