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
src/data/casa.js      Geometría: pisos, espacios, muebles y aberturas. ÚNICA fuente de verdad
src/data/precios.js   Capítulos, ítems, precios unitarios, indirectos y supuestos
src/calc/             Funciones puras: muros, cantidades, presupuesto y crédito
src/ui/               Plantas, fachada, 3D, cantidades, presupuesto y financiación
tests/                Pruebas con las cifras de referencia
referencia/           index.html original (la paridad se prueba contra él)
```

## Qué hace cada sección

- **Plantas**: plano de cada piso con muebles; al tocar un espacio se ve su área, acabados y mobiliario.
- **Fachada**: alzado frontal con niveles y materiales.
- **Vista 3D**: modelo para girar y hacer zoom; se pueden ocultar pisos, cortar a 1.2 m y mostrar la cubierta.
- **Cantidades**: concreto, acero, muros, morteros, pinturas y pisos, cada uno con la fórmula de donde sale.
- **Presupuesto**: precios editables (se guardan en el navegador), mano de obra por capítulo y AIU.
- **Financiación**: cuota fija mensual con tasa efectiva anual, cuota inicial y plazo editables.

## Supuestos del presupuesto

- Altura de piso a piso de 2.80 m, losa de 25 cm, muros de 2.55 m de altura libre.
- Muros calculados en una malla de 0.5 m desde las plantas; se descuentan puertas y ventanas.
- Desperdicio del 5 % en materiales. Mano de obra como porcentaje de materiales por capítulo.
- Indirectos por defecto: diseños 4 %, administración 10 %, imprevistos 4 %, utilidad 5 % e IVA 19 % sobre la utilidad.
- Cada precio dice si es «fuente 2026» (Construdata / OneEstimate / vivienda.com.co) o «supuesto».
- Es una estimación académica: un presupuesto real requiere diseño estructural (NSR-10) y cotizaciones.

Cifras de referencia con los valores por defecto: 246 m² cubiertos, 84.6 m³ de concreto, unos 7.532 kg de acero, unos 6.975 bloques y un costo total de $450.6 M.
