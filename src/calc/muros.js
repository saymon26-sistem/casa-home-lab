/*
 * Muros calculados sobre una malla de 0.5 m.
 * Cada celda se asigna al espacio que la contiene; donde dos celdas vecinas pertenecen a
 * espacios distintos hay un muro. Tipos: ext (exterior), int (interior), par (parapeto de 1 m).
 */
export const C = 0.5, NX = 16, NY = 24;

/** Índice del espacio de cada celda de la malla (-1 si no hay espacio). */
export function cellsOf(rooms){const g=[];for(let i=0;i<NX;i++){g[i]=[];for(let j=0;j<NY;j++){const cx=i*C+C/2,cy=j*C+C/2;g[i][j]=rooms.findIndex(r=>cx>r.x&&cx<r.x+r.w&&cy>r.y&&cy<r.y+r.h)}}return g}

/** Recorre los bordes de la malla, clasifica cada uno con kind(a,b) y une los tramos colineales. */
export function edges(get,kind){const out=[];
for(let i=0;i<=NX;i++)for(let j=0;j<NY;j++){const k=kind(get(i-1,j),get(i,j));if(k)out.push({o:'v',c:i*C,a:j*C,k})}
for(let j=0;j<=NY;j++)for(let i=0;i<NX;i++){const k=kind(get(i,j-1),get(i,j));if(k)out.push({o:'h',c:j*C,a:i*C,k})}
const m=[];out.sort((p,q)=>p.o.localeCompare(q.o)||p.k.localeCompare(q.k)||p.c-q.c||p.a-q.a);
for(const e of out){const l=m[m.length-1];if(l&&l.o===e.o&&l.k===e.k&&l.c===e.c&&Math.abs(l.b-e.a)<1e-9)l.b=e.a+C;else m.push({o:e.o,k:e.k,c:e.c,a:e.a,b:e.a+C})}
return m.map(s=>({k:s.k,L:s.b-s.a,x1:s.o==='v'?s.c:s.a,y1:s.o==='v'?s.a:s.c,x2:s.o==='v'?s.c:s.b,y2:s.o==='v'?s.b:s.c}))}

/** Muros de cada piso (WALLS[1..n]) y parapetos de la cubierta (WALLS.roof). */
export function computeWalls(F){
const WALLS={};
for(const fl of F){const rs=fl.rooms,g=cellsOf(rs);const get=(i,j)=>(i<0||j<0||i>=NX||j>=NY)?-1:g[i][j];
WALLS[fl.n]=edges(get,(a,b)=>{if(a===b)return null;const ra=rs[a],rb=rs[b];
if(ra&&rb){if(ra.g&&ra.g===rb.g)return null;const ea=ra.t==='ext',eb=rb.t==='ext';if(ea&&eb)return null;return(ea||eb)?'ext':'int'}
const r=ra||rb;if(!r)return null;return r.t==='ext'?'par':'ext'})}
{const rs=F[F.length-1].rooms,g=cellsOf(rs);const cov=(i,j)=>(i<0||j<0||i>=NX||j>=NY||g[i][j]<0)?0:(rs[g[i][j]].t==='ext'?0:1);
WALLS.roof=edges(cov,(a,b)=>a!==b?'par':null)}
return WALLS}

/** Longitud total de los muros de un tipo. */
export const sumL=(arr,k)=>arr.filter(s=>s.k===k).reduce((t,s)=>t+s.L,0);
