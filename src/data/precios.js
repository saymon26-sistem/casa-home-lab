/*
 * Capítulos, ítems y precios unitarios del presupuesto (COP, diciembre de 2026).
 * src: 'f' = fuente 2026 (ver sección de fuentes), 's' = supuesto de mercado.
 * La cantidad de cada ítem es una función de las cantidades de obra Q (src/calc/cantidades.js),
 * así cada cifra se puede rastrear hasta la geometría.
 */

/** mo: porcentaje de mano de obra y equipo sobre los materiales del capítulo. */
export const CAPS = [
{id:'pre',n:'Preliminares',mo:0},{id:'est',n:'Cimentación y estructura',mo:70},{id:'mam',n:'Mampostería y morteros',mo:80},
{id:'pin',n:'Pañetes, estuco y pintura',mo:80},{id:'pis',n:'Pisos y enchapes',mo:50},{id:'cub',n:'Cubierta e impermeabilización',mo:35},
{id:'car',n:'Carpintería y ventanería',mo:0},{id:'ins',n:'Instalaciones',mo:0},{id:'apa',n:'Aparatos y equipos',mo:15}];

export const r1 = v => Math.round(v*10)/10, ru = v => Math.ceil(v);

/** [capítulo, id, nombre, unidad, cantidad(Q), precio unitario, fuente] */
export const ITEM_DEFS = [
['pre','loc','Localización y replanteo','m²',()=>96,6000,'s'],
['pre','cam','Campamento, cerramiento y aseo de obra','gl',()=>1,6000000,'s'],
['pre','equ','Alquiler de equipo y herramienta','gl',()=>1,6000000,'s'],
['pre','exc','Excavación y retiro de tierra','m³',Q=>r1(Q.exc),55000,'s'],
['est','con','Concreto premezclado 3000 psi','m³',Q=>r1(Q.vConc),485000,'f'],
['est','ace','Acero de refuerzo 60.000 psi','kg',Q=>ru(Q.acero),3300,'f'],
['est','ala','Alambre negro calibre 18','kg',Q=>ru(Q.alambre),7800,'f'],
['est','for','Formaleta y obra falsa para losas','m²',Q=>r1(Q.Ls),28000,'s'],
['mam','blo','Bloque No. 4 (10×20×30)','und',Q=>ru(Q.bloques),2450,'f'],
['mam','lad','Ladrillo tolete a la vista (fachada)','und',Q=>ru(Q.ladrillos),1280,'f'],
['mam','cem','Cemento gris (bulto 50 kg) para morteros','bulto',Q=>ru(Q.cemento),40000,'f'],
['mam','are','Arena lavada para morteros','m³',Q=>r1(Q.arena),95000,'f'],
['pin','est','Estuco y masilla de muros y cielos','m²',Q=>ru(Q.Aint_paint),6000,'s'],
['pin','vin','Pintura vinilo tipo 1 interior','galón',Q=>ru(Q.galInt),85000,'s'],
['pin','kor','Pintura exterior tipo koraza','galón',Q=>ru(Q.galExt),120000,'s'],
['pis','por','Porcelanato','m²',Q=>r1((Q.pis.por||0)*1.05),65000,'s'],
['pis','lam','Piso laminado','m²',Q=>r1((Q.pis.lam||0)*1.05),58000,'s'],
['pis','cau','Piso de caucho deportivo 15 mm','m²',Q=>r1((Q.pis.cau||0)*1.05),95000,'s'],
['pis','cer','Cerámica antideslizante','m²',Q=>r1((Q.pis.cer||0)*1.05),42000,'s'],
['pis','rus','Porcelanato rústico antideslizante (BBQ)','m²',Q=>r1((Q.pis.rus||0)*1.05),55000,'s'],
['pis','conp','Concreto con endurecedor (garaje)','m²',Q=>r1(Q.pis.con||0),25000,'s'],
['pis','dek','Deck WPC exterior','m²',Q=>r1((Q.pis.dek||0)*1.05),170000,'s'],
['pis','enc','Enchape de muros en baños y cocina','m²',Q=>r1(Q.Aench*1.05),42000,'s'],
['pis','peg','Pegante y boquilla','m²',Q=>r1(Q.Apisos+Q.Aench),9000,'s'],
['cub','imp','Impermeabilización con manto (cubierta, terraza, rooftop)','m²',Q=>r1(Q.Aimp),48000,'s'],
['car','ven','Ventanas en aluminio y vidrio','m²',Q=>r1(Q.Awin),380000,'s'],
['car','cor','Puertas-ventana corredizas','m²',Q=>r1(Q.Aslide),450000,'s'],
['car','pri','Puerta principal en madera','und',()=>1,1800000,'s'],
['car','pin2','Puertas interiores en madera','und',()=>12,650000,'s'],
['car','gar','Puerta de garaje seccional','und',()=>1,6500000,'s'],
['car','esp','Espejo del gimnasio','m²',Q=>r1(Q.espejo),160000,'s'],
['car','clo','Clósets y vestier','m',()=>6,900000,'s'],
['car','bar','Baranda en vidrio templado (terraza)','m',()=>7.5,650000,'s'],
['ins','hid','Puntos hidrosanitarios','und',()=>22,280000,'s'],
['ins','red','Red hidrosanitaria y de gas (tubería)','gl',()=>1,8000000,'s'],
['ins','ele','Salidas eléctricas con cableado','und',()=>70,160000,'s'],
['ins','tab','Tablero eléctrico y acometidas','gl',()=>1,5500000,'s'],
['ins','dat','Puntos de red Cat 6','und',()=>16,130000,'s'],
['ins','rak','Rack 12U, patch panel y switch','und',()=>1,2400000,'s'],
['ins','xtr','Extractor de baño con ducto a cubierta (baños sin ventana)','und',Q=>Q.extractores,380000,'s'],
['apa','ban','Baño completo (sanitario, lavamanos, ducha, grifería)','und',()=>4,1500000,'s'],
['apa','coc','Cocina integral con mesón','und',()=>1,10000000,'s'],
['apa','cal','Calentador de paso a gas','und',()=>1,1400000,'s'],
['apa','lav','Lavadero','und',()=>1,450000,'s'],
['apa','asa','Asador BBQ en ladrillo','und',()=>1,2500000,'s']];

/** Costos indirectos por defecto (%): diseños, administración, imprevistos, utilidad, IVA sobre utilidad. */
export const IND0 = {dis:4,a:10,i:4,u:5,iva:19};

/** Financiación por defecto: lote (COP), cuota inicial (%), tasa E.A. (%), plazo (años). */
export const FIN0 = {lote:0,ini:30,tasa:12.5,anos:20};

export const SUPUESTOS = ['Altura de piso a piso de 2.80 m, losa aligerada de 25 cm y muros con 2.55 m de altura libre.','Sistema de pórticos en concreto con 12 columnas de 30 × 30 cm y muros divisorios en bloque No. 4.','Fachada del piso 1 en ladrillo tolete a la vista; el resto, pañetado y pintado.','No se abren ventanas sobre las medianeras (x = 0 y x = 8): el baño principal y el vestier ventilan con extractor mecánico y ducto a la cubierta.','Cantidades calculadas desde las plantas con malla de 0.5 m; incluyen desperdicio del 5 % en materiales.','La mano de obra y el equipo se suman como porcentaje de los materiales de cada capítulo. En carpintería, instalaciones y preliminares el precio unitario ya la incluye.','No incluye el valor del lote, salvo que lo escribas en la sección de financiación.','Es una estimación académica: un presupuesto real requiere diseño estructural (NSR-10), cotizaciones y análisis de precios unitarios.'];
