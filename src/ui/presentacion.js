/*
 * Modo presentación: pantalla completa que muestra la portada y cada sección como una diapositiva.
 * Flechas, Re Pág/Av Pág y espacio cambian de diapositiva; Inicio/Fin van a la primera o la última; Esc sale.
 * Mientras se camina dentro del 3D, las flechas son del recorrido y no cambian de diapositiva.
 */
import { $ } from './formato.js';

export function initPresentacion() {
  const diapos = [document.querySelector('header.top'), ...document.querySelectorAll('main > section')];
  const ui = $('presUI'), cont = $('presCont');
  let i = 0, activo = false;

  const caminando = () => $('stage')?.classList.contains('walk');
  const nombre = d => d.querySelector('h2, h1')?.textContent || '';

  function mostrar(k) {
    i = Math.max(0, Math.min(diapos.length - 1, k));
    diapos.forEach((d, j) => d.classList.toggle('activa', j === i));
    cont.textContent = `${i + 1} / ${diapos.length} · ${nombre(diapos[i])}`;
    $('presPrev').disabled = i === 0;
    $('presNext').disabled = i === diapos.length - 1;
    window.scrollTo(0, 0);
  }

  async function entrar() {
    activo = true;
    document.body.classList.add('presentando');
    ui.hidden = false;
    mostrar(0);
    try { await document.documentElement.requestFullscreen?.(); } catch { /* sin pantalla completa: sigue en la ventana */ }
    $('presNext').focus();
  }

  function salir() {
    if (!activo) return;
    activo = false;
    document.body.classList.remove('presentando');
    ui.hidden = true;
    diapos.forEach(d => d.classList.remove('activa'));
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    diapos[i].scrollIntoView();
  }

  $('presentar').addEventListener('click', entrar);
  $('presPrev').addEventListener('click', () => mostrar(i - 1));
  $('presNext').addEventListener('click', () => mostrar(i + 1));
  $('presSalir').addEventListener('click', salir);

  // Esc del navegador cierra la pantalla completa: también termina la presentación (salvo en el recorrido 3D,
  // donde Esc solo suelta el mouse).
  document.addEventListener('fullscreenchange', () => {
    if (activo && !document.fullscreenElement && !caminando()) salir();
  });

  addEventListener('keydown', e => {
    if (!activo || caminando() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.('input, select, textarea')) return;
    const acciones = {
      ArrowRight: () => mostrar(i + 1), PageDown: () => mostrar(i + 1), ' ': () => mostrar(i + 1),
      ArrowLeft: () => mostrar(i - 1), PageUp: () => mostrar(i - 1),
      Home: () => mostrar(0), End: () => mostrar(diapos.length - 1),
      Escape: salir,
    };
    const f = acciones[e.key];
    if (!f) return;
    if (e.key === ' ' && e.target.closest?.('button')) return; // espacio sobre un botón lo activa
    e.preventDefault();
    f();
  });
}
