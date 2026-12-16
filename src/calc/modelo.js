/* Ensambla el modelo completo a partir de la geometría: muros, cantidades e ítems. */
import { FH, WH, F, OP } from '../data/casa.js';
import { CAPS, ITEM_DEFS, IND0, FIN0 } from '../data/precios.js';
import { computeWalls } from './muros.js';
import { quantities, roomsOf } from './cantidades.js';
import { buildItems, budget, credit } from './presupuesto.js';

export function crearModelo(geo={F,OP}){
const ROOMS=roomsOf(geo.F);
const WALLS=computeWalls(geo.F);
const Q=quantities({FH,WH,OP:geo.OP,WALLS,ROOMS});
const ITEMS=buildItems(ITEM_DEFS,Q);
const P0=Object.fromEntries(ITEMS.map(i=>[i.id,i.p0]));
const M0=Object.fromEntries(CAPS.map(c=>[c.id,c.mo]));
return {F:geo.F,OP:geo.OP,ROOMS,WALLS,Q,ITEMS,CAPS,P0,M0,IND0,FIN0,
  budget:(prices,mo,ind)=>budget(ITEMS,CAPS,prices,mo,ind,Q.Acov),credit};
}
