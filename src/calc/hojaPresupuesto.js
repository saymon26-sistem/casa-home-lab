/*
 * Contenido del presupuesto para exportar (Excel): arreglos de filas, sin DOM ni SheetJS.
 * Así se puede probar que el archivo trae las mismas cifras que la pantalla.
 */

/**
 * @param {{proyecto:string, autor:string, fecha:string, escenario:string, Acov:number}} meta
 * @param B   presupuesto (budget)
 * @param mo  % de mano de obra por capítulo
 * @param ind indirectos en %
 * @param comparacion filas de compararEscenarios
 * @returns {{portada:any[][], detalle:any[][], resumen:any[][], escenarios:any[][]}}
 */
export function hojasPresupuesto(meta, B, mo, ind, comparacion) {
  const portada = [
    ['Presupuesto de obra'],
    [],
    ['Proyecto', meta.proyecto],
    ['Autor', meta.autor],
    ['Fecha', meta.fecha],
    ['Escenario de acabados', meta.escenario],
    [],
    ['Área construida cubierta (m²)', meta.Acov],
    ['Costo directo (COP)', Math.round(B.cd)],
    ['Costo total (COP)', Math.round(B.total)],
    ['Costo por m² (COP)', Math.round(B.m2)],
    [],
    ['Precios en pesos colombianos de diciembre de 2026, aproximados. Estimación académica: un presupuesto real requiere diseño estructural (NSR-10) y cotizaciones.'],
  ];

  const detalle = [['Capítulo', 'Ítem', 'Unidad', 'Cantidad', 'Precio unitario (COP)', 'Subtotal (COP)', 'Fuente']];
  for (const c of B.caps) {
    for (const i of c.its) detalle.push([c.n, i.n, i.u, i.q, i.p, Math.round(i.t), i.src === 'f' ? 'fuente 2026' : 'supuesto']);
    detalle.push([c.n, `Mano de obra y equipo (${mo[c.id]} %)`, '', '', '', Math.round(c.m), '']);
    detalle.push([c.n, 'Total del capítulo', '', '', '', Math.round(c.tot), '']);
  }

  const resumen = [
    ['Concepto', 'Valor (COP)'],
    ['Materiales', Math.round(B.caps.reduce((s, c) => s + c.mat, 0))],
    ['Mano de obra y equipo', Math.round(B.caps.reduce((s, c) => s + c.m, 0))],
    ['Costo directo', Math.round(B.cd)],
    [`Diseños y licencia (${ind.dis} %)`, Math.round(B.dis)],
    [`Administración (${ind.a} %)`, Math.round(B.A)],
    [`Imprevistos (${ind.i} %)`, Math.round(B.I)],
    [`Utilidad (${ind.u} %)`, Math.round(B.U)],
    [`IVA sobre utilidad (${ind.iva} %)`, Math.round(B.IVA)],
    ['Costo total', Math.round(B.total)],
    [`Costo por m² (${meta.Acov} m²)`, Math.round(B.m2)],
  ];

  const escenarios = [['Escenario', 'Pisos y enchapes (COP)', 'Carpintería (COP)', 'Aparatos (COP)', 'Costo total (COP)', 'Costo por m² (COP)']];
  for (const e of comparacion) escenarios.push([e.n, Math.round(e.pis), Math.round(e.car), Math.round(e.apa), Math.round(e.total), Math.round(e.m2)]);

  return { portada, detalle, resumen, escenarios };
}
