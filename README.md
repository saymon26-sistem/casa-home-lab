# Casa Home Lab

App web que presenta la casa de tres pisos de Simon (lote de 8 × 12 m): plantas amobladas, fachada, vista 3D, cantidades de obra, presupuesto por capítulos en COP y simulación del crédito. Actividad final de **Desarrollo de aplicaciones en la nube**.

## Cómo correrla

Necesitas Node.js 20 o superior. La primera vez (con internet) instala las dependencias:

```
npm install
```

Después todo funciona sin conexión:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en vivo (http://localhost:5173) |
| `npm test` | Pruebas de los cálculos (Vitest) |
| `npm run build` | Genera `dist/index.html`: un solo archivo con todo adentro (JS, CSS y fuentes) |
| `npm run verificar` | Build + revisión de que `dist/` no dependa de internet + pruebas |

`dist/index.html` abre con doble clic, sin internet y sin servidor. También sirve `npx serve dist`.

## Estructura

```
index.html            Estructura de la página (secciones)
src/data/casa.js      Geometría: pisos, espacios, muebles, aberturas y escalera. ÚNICA fuente de verdad
src/data/precios.js   Capítulos, ítems, precios unitarios, indirectos y supuestos
src/data/muebles.js   Altura, color y si bloquea el paso, por tipo de mueble
src/calc/             Funciones puras: muros, cantidades, presupuesto, crédito,
                      geometría 3D (cajas), movimiento del recorrido y planos 2D (aberturas, corte A-A')
src/three/            Materiales generados por código y mallas de Three.js
src/ui/               Plantas, fachada, corte, exportar, presentación, escenarios, cronograma, 3D/recorrido, cantidades, presupuesto y financiación
tests/                Pruebas con las cifras de referencia
referencia/           index.html original (la paridad se prueba contra él)
```

## Qué hace cada sección

- **Plantas**: plano de cada piso visto desde arriba con la fachada arriba (garaje a la derecha, como se ve desde la calle). Muestra muebles, todas las puertas con su arco de giro, ventanas, corredizas y la línea del corte A-A'. Al tocar un espacio se ve su área, acabados y mobiliario.
- **Fachada**: alzado frontal con niveles y materiales.
- **Corte A-A'**: corte longitudinal por x = 3.70 m (puerta principal, escalera y su ventana vertical). Sale de cortar las mismas cajas del 3D: losas, muros, peldaños, vidrios y niveles.
- **Exportar planos**: cada planta, la fachada y el corte se descargan en SVG (a escala 1:50 real: 1 m = 20 mm) o PNG a 200 ppp, con rótulo de nombre, escala, autor y fecha.
- **Presentar** (botón en la barra de secciones): pantalla completa con la portada y cada sección como diapositiva. Flechas, Re Pág/Av Pág o espacio para avanzar; Inicio/Fin; Esc para salir. Dentro del recorrido 3D las flechas mueven a la persona y no cambian de diapositiva.
- **Vista 3D** (Three.js): muros con grosor real (0.20 m exteriores, 0.10 m interiores), losas de 0.25 m y huecos de puertas y ventanas. Girar, zoom, ocultar pisos, corte a 1.2 m y cubierta. Clic en un piso muestra sus acabados.
- **Recorrido**: «Entrar a la casa» pone la cámara a 1.65 m en la puerta principal. WASD o flechas para caminar (Shift corre), mouse para mirar (clic bloquea el mouse, Esc lo suelta), clic para ver los acabados del espacio. En celular, joystick en pantalla y arrastre para mirar. Choca con muros y muebles grandes; la escalera sube y baja de piso de forma continua, y los botones «Piso 1, 2, 3» llevan al hall de cada piso.
- **Modo gráfico Normal / Ultra**: Normal es el 3D de la entrega (fluido en gráficos integrados Intel). Ultra es para tarjetas dedicadas: cielo procedural, sombras suaves de 4096 px, ambient occlusion (N8AO), tone mapping ACES y antialiasing SMAA; muebles con forma real hechos con primitivas (sofá con brazos y cojines, cama con almohadas, mesas y sillas con patas, sanitario, lavamanos, nevera, billar, lámparas colgantes); entorno con calle, andenes, árboles y casas vecinas grises; casilla «Noche» con luces interiores cálidas; y en el recorrido, puertas que se abren con clic o con la tecla E, minimapa y balanceo al caminar (ambos se pueden apagar). La app lee la GPU con `WEBGL_debug_renderer_info` y sugiere un modo sin forzarlo; la elección se recuerda. «Medir fps» muestra fps y ms por cuadro.
- **Cantidades**: concreto, acero, muros, morteros, pinturas y pisos, cada uno con la fórmula de donde sale.
- **Presupuesto**: precios editables (se guardan en el navegador), mano de obra por capítulo y AIU.
- **Escenarios de acabados**: básico, medio y premium. El selector del presupuesto cambia los precios de pisos, carpintería y aparatos; la tabla compara el costo de esos capítulos, el total y el costo por m² de los tres (básico ≈ $406.9 M, medio ≈ $450.5 M, premium ≈ $566.5 M con los valores por defecto). Los precios de básico y premium son supuestos (`ESCENARIOS` en `src/data/precios.js`).
- **Exportar el presupuesto**: «Descargar Excel» genera `presupuesto-casa-home-lab.xlsx` con SheetJS (empaquetado, funciona sin internet) con las hojas Portada, Presupuesto, Resumen y Escenarios. «Exportar PDF» abre la impresión del navegador con una hoja de estilos propia: portada (proyecto, autor, fecha y escenario) y luego el presupuesto; en el diálogo se escoge «Guardar como PDF».
- **Cronograma y flujo de caja**: Gantt por capítulos. Cada duración = días fijos + cantidad de obra ÷ (rendimiento × cuadrillas), con dependencias entre capítulos (`src/data/cronograma.js`, rendimientos supuestos). Con los valores por defecto da 132 días hábiles (unos 5.5 meses de 24 días). El flujo reparte el costo de cada capítulo en sus días y los indirectos en proporción; muestra la inversión de cada mes y la acumulada, que termina en el costo total. Se recalcula al cambiar precios o escenario y aparece como diapositiva en «Presentar».
- **Financiación**: cuota fija mensual con tasa efectiva anual, cuota inicial y plazo editables.

## Supuestos del modelo 3D

- La franja de escalera mide 2.0 m (x 3.0–5.0): escalera de 1.0 m en el carril izquierdo (dos tramos rectos apilados, 15 peldaños de 0.267 × 0.187 m) y pasillo de 1.0 m en el derecho. La columna izquierda (garaje, estudio, gimnasio, baño principal, vestier, cocina) mide 3.0 m de ancho.
- No hay ventanas sobre las medianeras (x = 0 y x = 8): el baño principal y el vestier tienen extractor con ducto a la cubierta (`ext:1` en `src/data/casa.js`).
- Las puertas interiores, corredizas y ventanas que no están en la fachada tienen una ubicación propuesta (`at` en `src/data/casa.js`); las plantas las dibujan desde ese mismo dato. Cada puerta interior abre hacia el espacio que no es circulación; la principal abre hacia adentro con la bisagra del lado del pasillo.
- Los muebles son cajas con la altura de `src/data/muebles.js`.

## Supuestos del presupuesto

- Altura de piso a piso de 2.80 m, losa de 25 cm, muros de 2.55 m de altura libre.
- Muros calculados en una malla de 0.5 m desde las plantas; se descuentan puertas y ventanas.
- Desperdicio del 5 % en materiales. Mano de obra como porcentaje de materiales por capítulo.
- Indirectos por defecto: diseños 4 %, administración 10 %, imprevistos 4 %, utilidad 5 % e IVA 19 % sobre la utilidad.
- Cada precio dice si es «fuente 2026» (Construdata / OneEstimate / vivienda.com.co) o «supuesto».
- Es una estimación académica: un presupuesto real requiere diseño estructural (NSR-10) y cotizaciones.

Cifras de referencia con los valores por defecto: 246 m² cubiertos, 84.6 m³ de concreto, unos 7.532 kg de acero, unos 6.937 bloques y un costo total de $450.5 M.
