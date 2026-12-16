/* En pantallas angostas las tablas .stack se apilan: cada celda toma el nombre de su columna. */
function etiquetar(){
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, p = c;
    while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '';
  }
}
export function initTablasApiladas(){
  new MutationObserver(etiquetar).observe(document, {childList:true, subtree:true});
  etiquetar();
}
