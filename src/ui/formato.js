/* Utilidades de interfaz: DOM, formato colombiano y almacenamiento local. */
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fmt = (v, d=0) => v.toLocaleString('es-CO', {minimumFractionDigits:d, maximumFractionDigits:d});
export const cop = v => '$' + fmt(Math.round(v));
export const mill = v => '$' + fmt(v/1e6, 1) + ' M';
export const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ? {...d, ...v} : {...d}; } catch(e) { return {...d}; } };
export const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} };
