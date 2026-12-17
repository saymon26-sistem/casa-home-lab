/*
 * Rendimientos típicos para el cronograma de obra (supuestos de referencia, obra pequeña en Bogotá).
 * Cada capítulo del presupuesto tiene una actividad:
 *   cant(Q):    cantidad de obra que define la duración (sale de la geometría)
 *   u:          unidad de esa cantidad
 *   rend:       unidades por día por cuadrilla (un oficial y uno o dos ayudantes)
 *   cuadrillas: cuadrillas trabajando a la vez
 *   fijo:       días que no dependen de la cantidad (replanteo, curado, pruebas)
 *   tras:       capítulo del que depende
 *   desde:      fracción del capítulo previo que debe estar hecha para empezar (1 = al terminar)
 *   cola:       días mínimos que termina después del previo (no puede acabar antes que lo que lo sostiene)
 */
export const DIAS_MES = 24;   // lunes a sábado, descontando festivos y lluvias
export const ACTIVIDADES = [
  { cap: 'pre', cant: Q => Q.exc, u: 'm³ de excavación', rend: 4, cuadrillas: 2, fijo: 4, tras: null, desde: 0,
    nota: 'Replanteo y campamento (4 días) más excavación a mano' },
  { cap: 'est', cant: Q => Q.vConc, u: 'm³ de concreto', rend: 0.8, cuadrillas: 2, fijo: 21, tras: 'pre', desde: 1,
    nota: 'Formaleta, acero y vaciado; 7 días de curado por cada losa antes de desencofrar' },
  { cap: 'mam', cant: Q => Q.Ablo + Q.Alad, u: 'm² de muro', rend: 8, cuadrillas: 2, fijo: 0, tras: 'est', desde: 0.4, cola: 8,
    nota: 'Empieza en el piso 1 cuando la estructura va por el piso 2' },
  { cap: 'ins', cant: () => 22 + 70 + 16, u: 'puntos', rend: 4, cuadrillas: 2, fijo: 5, tras: 'mam', desde: 0.5, cola: 5,
    nota: 'Regatas y tubería con los muros; 5 días de pruebas de presión y de la red' },
  { cap: 'cub', cant: Q => Q.Aimp, u: 'm² de impermeabilización', rend: 20, cuadrillas: 1, fijo: 2, tras: 'est', desde: 1,
    nota: 'Al terminar la última losa; prueba de inundación (2 días)' },
  { cap: 'pin', cant: Q => Q.Apan_int + Q.Apan_ext, u: 'm² de pañete', rend: 12, cuadrillas: 2, fijo: 6, tras: 'mam', desde: 0.6, cola: 6,
    nota: 'Pañete, estuco y dos manos de pintura (6 días de secado entre capas)' },
  { cap: 'pis', cant: Q => Q.Apisos + Q.Aench, u: 'm² de piso y enchape', rend: 8, cuadrillas: 2, fijo: 0, tras: 'pin', desde: 0.5, cola: 4,
    nota: 'Pisos y enchapes cuando el pañete del piso está seco' },
  { cap: 'car', cant: Q => Q.Awin + Q.Aslide + 12 * 1.7, u: 'm² de ventanas y puertas', rend: 4, cuadrillas: 1, fijo: 0, tras: 'pis', desde: 0.5, cola: 3,
    nota: 'Ventanería, puertas, clósets y barandas' },
  { cap: 'apa', cant: () => 4 + 1 + 1 + 1 + 1, u: 'aparatos', rend: 0.7, cuadrillas: 1, fijo: 2, tras: 'pis', desde: 1,
    nota: 'Baños, cocina, calentador, lavadero y asador; 2 días de pruebas y aseo final' },
];
