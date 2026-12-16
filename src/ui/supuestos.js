/* Lista de supuestos del modelo. */
import { SUPUESTOS } from '../data/precios.js';
import { $ } from './formato.js';

export function initSupuestos(){
  $('supList').innerHTML = SUPUESTOS.map(t => `<li style="margin:6px 0">${t}</li>`).join('');
}
