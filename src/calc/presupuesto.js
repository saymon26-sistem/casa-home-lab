/* Presupuesto por capítulos y crédito hipotecario (funciones puras). */

/** Ítems con su cantidad calculada desde Q. */
export const buildItems = (defs, Q) => defs.map(a=>({cap:a[0],id:a[1],n:a[2],u:a[3],q:a[4](Q),p0:a[5],src:a[6]}));

/**
 * Costo directo por capítulo (materiales + % de mano de obra) más indirectos (AIU, diseños, IVA).
 * @param {object[]} ITEMS  ítems con cantidad
 * @param {object[]} CAPS   capítulos
 * @param {object} prices   precio unitario por id de ítem
 * @param {object} mo       % de mano de obra por capítulo
 * @param {object} ind      indirectos en %
 * @param {number} Acov     área cubierta para el costo por m²
 */
export function budget(ITEMS,CAPS,prices,mo,ind,Acov){
const caps=CAPS.map(c=>{const its=ITEMS.filter(i=>i.cap===c.id).map(i=>({...i,p:prices[i.id],t:i.q*prices[i.id]}));const mat=its.reduce((s,i)=>s+i.t,0);const m=mat*(mo[c.id]/100);return{...c,its,mat,m,tot:mat+m}});
const cd=caps.reduce((s,c)=>s+c.tot,0);const dis=cd*ind.dis/100,A=cd*ind.a/100,I=cd*ind.i/100,U=cd*ind.u/100,IVA=U*ind.iva/100;
const total=cd+dis+A+I+U+IVA;return{caps,cd,dis,A,I,U,IVA,total,m2:total/Acov}}

/** Crédito con cuota fija mensual; la tasa efectiva anual se convierte a mensual. */
export function credit(total,f){const P=(total+f.lote)*(1-f.ini/100),i=Math.pow(1+f.tasa/100,1/12)-1,n=f.anos*12;const c=i>0?P*i/(1-Math.pow(1+i,-n)):P/n;return{P,c,pag:c*n,int:c*n-P,ini:(total+f.lote)*f.ini/100,base:total+f.lote}}
