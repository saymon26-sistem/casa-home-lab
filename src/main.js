/* Punto de entrada: arma el modelo desde la geometría y monta cada sección. */
import '@fontsource/schibsted-grotesk/latin-400.css';
import '@fontsource/schibsted-grotesk/latin-500.css';
import '@fontsource/schibsted-grotesk/latin-700.css';
import './styles.css';
import { crearModelo } from './calc/modelo.js';
import { initTablasApiladas } from './ui/tablas.js';
import { initPlantas } from './ui/plantas.js';
import { initFachada } from './ui/fachada.js';
import { initCorte } from './ui/corte.js';
import { initPresentacion } from './ui/presentacion.js';
import { initVista3D } from './ui/vista3d.js';
import { initCantidades } from './ui/cantidades.js';
import { initPresupuesto } from './ui/presupuesto.js';
import { initExportarPresupuesto } from './ui/exportarPresupuesto.js';
import { initCronograma } from './ui/cronograma.js';
import { initSupuestos } from './ui/supuestos.js';

const M = crearModelo();
// Acceso para depurar desde la consola, igual que en la versión original.
window.__casa = M;

initTablasApiladas();
initPlantas(M);
initFachada(M);
initCorte(M);
initVista3D(M);
initCantidades(M);
initPresupuesto(M);
initExportarPresupuesto(M);
initCronograma(M);
initSupuestos();
initPresentacion();
