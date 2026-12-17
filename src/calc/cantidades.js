/*
 * Cantidades de obra a partir de la geometría (funciones puras).
 * Rendimientos y desperdicios: ver la tabla de la sección «Cantidades» (src/ui/cantidades.js).
 */
import { sumL } from './muros.js';

export const area = r => r.w*r.h;

/** Lista plana de espacios con su número de piso (f). */
export const roomsOf = F => F.flatMap(f=>f.rooms.map(r=>({...r,f:f.n})));

/**
 * @param {{FH:number, WH:number, OP:object[], WALLS:object, ROOMS:object[]}} m
 */
export function quantities({FH,WH,OP,WALLS,ROOMS}){
const fl=[1,2,3];
const Lext=fl.reduce((t,n)=>t+sumL(WALLS[n],'ext'),0),Lint=fl.reduce((t,n)=>t+sumL(WALLS[n],'int'),0);
const Lpar=fl.reduce((t,n)=>t+sumL(WALLS[n],'par'),0)+sumL(WALLS.roof,'par');
const oA=w=>OP.filter(o=>o.wall===w).reduce((t,o)=>t+o.w*o.h*o.n,0);
const Aext=Lext*WH-oA('ext'),Aint=Lint*WH-oA('int'),Apar=Lpar*1.0;
const Alad=8*WH-OP.filter(o=>o.f===1&&o.fx!==undefined).reduce((t,o)=>t+o.w*o.h,0);
const Ablo=Aext+Aint+Apar-Alad;
const cov={1:0,2:0,3:0};ROOMS.forEach(r=>{if(r.t!=='ext')cov[r.f]+=area(r)});
const Acov=cov[1]+cov[2]+cov[3],Aext2=ROOMS.filter(r=>r.t==='ext').reduce((t,r)=>t+area(r),0);
const losas={l2:96,l3:cov[3]+15,cub:cov[3]};const Ls=losas.l2+losas.l3+losas.cub;
const vCim=96*0.22,vCol=12*0.3*0.3*(3*FH),vLos=Ls*0.18,vEsc=2*1.2,vCon=96*0.08;
const vConc=vCim+vCol+vLos+vEsc+vCon;
const acero=vCim*80+vCol*130+vLos*95+vEsc*90+96*2.5;
const mPega=Ablo*0.018+Alad*0.03;
const Apan_int=Aint*2+Aext+Apar,Apan_ext=Aext-Alad+Apar;const Apan=Apan_int+Apan_ext;
const mPan=Apan*0.02,mort=mPega+mPan;
const pis={};ROOMS.forEach(r=>{pis[r.p]=(pis[r.p]||0)+area(r)});
const banos=ROOMS.filter(r=>r.t==='bano');const Aench=banos.reduce((t,r)=>t+2*(r.w+r.h)*1.8,0)+4;
const Apisos=Object.values(pis).reduce((a,b)=>a+b,0);
const Aimp=losas.cub+Aext2; // cubierta + terraza y rooftop descubiertos (15 + 13.5 en el original)
const extractores=ROOMS.filter(r=>r.ext).length;
const Awin=OP.filter(o=>o.k==='win').reduce((t,o)=>t+o.w*o.h*o.n,0),Aslide=OP.filter(o=>o.k==='slide').reduce((t,o)=>t+o.w*o.h*o.n,0);
const Aint_paint=Apan_int+Acov;
return {Lext,Lint,Lpar,Aext,Aint,Apar,Alad,Ablo,Acov,Aext2,cov,Ls,vCim,vCol,vLos,vEsc,vCon,vConc,acero,alambre:acero/50,
exc:vCim*1.6,bloques:Ablo*15*1.05,ladrillos:Alad*57*1.05,mPega,mPan,mort,cemento:mort*7.5*1.05,arena:mort*1.1*1.05,
Apan_int,Apan_ext,Aint_paint,galInt:Aint_paint/17.5,galExt:Apan_ext/15,pis,Aench,Apisos,Aimp,Awin,Aslide,espejo:7*2.2,extractores};
}
