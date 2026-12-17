# Casa Home Lab: plan de mejoras

Actividad final de **Desarrollo de aplicaciones en la nube**. Es una app web que presenta la casa ideal de Simon (3 pisos, lote de 8 × 12 m) con plantas, fachada, vista 3D, cantidades de obra, presupuesto y financiación.

El punto de partida es `index.html`: un solo archivo, sin dependencias, que ya funciona. Toda la geometría está en el arreglo `F` (pisos → espacios con `x, y, w, h` en metros, tipo, acabados y muebles) y en `OP` (puertas y ventanas). Los muros se calculan con una malla de 0.5 m (`WALLS`) y las cantidades y el presupuesto salen de ahí (`quantities()`, `ITEMS`, `budget()`, `credit()`). **Esa geometría es la única fuente de verdad: no la dupliques.**

## Restricciones

- Simon **no tiene internet en casa**. La app compilada tiene que abrir y funcionar sin conexión. Nada de CDN en tiempo de ejecución: las librerías se instalan con npm y quedan empaquetadas. Las funciones de nube se activan solo si hay conexión, y si no, la app sigue funcionando en modo local.
- Español de Colombia, pesos colombianos (COP) y metros.
- Conservar el diseño actual: fuente Schibsted Grotesk, fondo piedra `#e7e4df`, negro y rojo ladrillo `#c8371e`, con modo oscuro.
- Todos los cálculos tienen que ser trazables: cada cantidad muestra de dónde sale y cada precio dice si es «fuente 2026» o «supuesto».

## Stack propuesto

- **Vite + JavaScript (módulos ES)**: `npm run dev` para desarrollar y `npm run build` para generar `dist/`, que debe abrir sin internet. Usa `base: './'`; si hace falta, `vite-plugin-singlefile` para que todo quede en un solo HTML.
- **Three.js** (instalado por npm) para el 3D, con `OrbitControls` y `PointerLockControls`.
- Estructura sugerida: `src/data/casa.js` (geometría, precios), `src/calc/` (muros, cantidades, presupuesto, cronograma, crédito, con funciones puras), `src/ui/` (plantas, fachada, corte, presupuesto) y `src/three/` (escena, recorrido).
- **Pruebas con Vitest** para `src/calc/`: las cifras actuales sirven de referencia (246 m² cubiertos, 84.6 m³ de concreto, unos 7.532 kg de acero, unos 6.975 bloques y un costo total cercano a $450.6 M con los valores por defecto). Tras la corrección del diseño (franja de escalera de 2.0 m) las cifras vigentes están en `tests/calc.test.js`.

## Fase 1: Migrar sin romper nada

1. Crear el proyecto Vite y mover el código de `index.html` a módulos, sin cambiar el comportamiento.
2. Escribir las pruebas de `src/calc/` con las cifras de referencia antes de tocar cualquier fórmula.
3. Verificar que `dist/` abre con doble clic o con `npx serve dist` sin conexión.

## Fase 2: 3D y recorrido por dentro (prioridad de Simon)

1. Reemplazar el canvas casero por **Three.js**, con muros con grosor real (0.20 m los exteriores y 0.10 m los interiores), losas de 0.25 m y huecos reales para puertas y ventanas. Se pueden generar con extrusión o restando cajas.
2. **Modo exterior (órbita):** girar, hacer zoom, ocultar pisos, cortar a 1.2 m y mostrar u ocultar la cubierta (lo mismo que hay hoy).
3. **Modo recorrido en primera persona:** un botón «Entrar a la casa» que pone la cámara a 1.65 m de altura en la puerta principal.
   - Moverse con WASD o las flechas y mirar con el mouse (`PointerLockControls`). En celular, un joystick en pantalla.
   - Colisión contra los muros, para no atravesarlos.
   - Escalera: al entrar en la zona de la escalera, la cámara sube o baja de piso de forma suave. Además, botones «Ir al piso 1, 2 o 3» que llevan directo al hall de cada piso.
   - Al pasar por un espacio, una etiqueta flotante muestra su nombre y su área; al hacer clic, se ve el panel de acabados (los mismos datos de las plantas).
4. Materiales simples generados por código, sin descargar imágenes: ladrillo, madera, caucho, deck y vidrio semitransparente. Luz cálida en las zonas sociales.
5. Muebles como cajas con su color, a partir de los `fu` de cada espacio, con la altura definida en una tabla por tipo de mueble.

## Fase 3: Planos completos

1. Puertas con su arco de giro y ventanas en todos los muros de las plantas, no solo en la fachada. Agregar un campo de posición a cada abertura de `OP`.
2. **Corte longitudinal A-A'** generado desde la misma geometría: losas, escalera, alturas y niveles.
3. Exportar cada plano a SVG o PNG con su rótulo (nombre, escala 1:50, autor y fecha).
4. **Modo presentación:** pantalla completa que recorre las secciones como diapositivas, con las flechas del teclado.

## Fase 4 – Entrega (viernes)

Las fases 1, 2 y 3 están hechas. Esta fase tiene solo estos puntos, en este orden. Después de cada uno: `npm test`, `npm run build` y un commit.

0. **Correcciones.**
   - La puerta del baño principal abre desde la habitación principal y no desde el hall (aberturas, plantas y 3D; verificar con el BFS del recorrido).
   - En el corte A-A', mover la etiqueta «Esc.» para que no tape los peldaños.
   - En la planta del piso 2, mover la etiqueta «Hall» para que no quede sobre la línea A-A'.
1. **Escenarios de acabados** básico, medio y premium. Cada uno cambia los precios de pisos, carpintería y aparatos. Selector en el presupuesto y tabla comparativa de costo total y costo por m².
2. **Exportar el presupuesto** a Excel (SheetJS instalado con npm) y a PDF (hoja de estilos de impresión), con portada: proyecto, autor, fecha y escenario.
3. **Cronograma de obra** por capítulos en un diagrama de Gantt, con duraciones calculadas a partir de las cantidades y rendimientos típicos, y flujo de caja mensual y acumulado. Se incluye como sección en el modo Presentar.

Todo debe seguir funcionando sin internet.

## Después de la entrega (NO se hace ahora)

Ideas para retomar después del viernes. No se empiezan hasta que Simon lo pida.

- **Editor de distribución:** arrastrar los bordes de los espacios (con ajuste a la malla de 0.5 m) y que muros, cantidades, presupuesto y 3D se recalculen en vivo, con deshacer y rehacer y validando que los espacios no se superpongan.
- **Nube (con modo local):** guardar proyectos y escenarios en MongoDB Atlas con una API pequeña en Node/Express (o Firebase si es más simple), con login. Sin conexión, se guarda en IndexedDB y se sincroniza después.
- **Mano de obra por jornales:** cuadrilla de oficial y ayudante con el salario mínimo de 2026 y el factor prestacional, editables; días por capítulo con los rendimientos, como alternativa al porcentaje actual.
- **Opcionales:** valorización (costo de construir frente a precio por m² de venta en Suba, que el usuario escribe) y retorno de los paneles solares. Dependen de datos que Simon tendría que conseguir.

## Criterios de terminado

- `npm test` pasa y `npm run build` genera una app que abre sin internet.
- El recorrido 3D funciona con mouse y teclado en un portátil Windows sin GPU dedicada (60 fps con calidad media). Si hace falta, bajar la resolución de sombras.
- Ningún error en la consola.
- README con cómo correrla, qué hace cada sección y los supuestos del presupuesto.
