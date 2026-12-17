/*
 * Geometría y datos de la casa: ÚNICA fuente de verdad.
 * Plantas, fachada, 3D, cantidades y presupuesto salen de aquí. No dupliques estos datos.
 * Unidades: metros. Origen (0,0) en la esquina frontal izquierda; y crece hacia el fondo del lote.
 */

/** Altura de piso a piso, espesor de losa y altura libre de muros. */
export const FH = 2.8, SLAB = 0.25, WH = FH - SLAB;

/** Acabados de piso por clave. */
export const FIN = {por:'Porcelanato',lam:'Piso laminado',cau:'Caucho deportivo 15 mm',cer:'Cerámica antideslizante',con:'Concreto con endurecedor',dek:'Deck WPC exterior',rus:'Porcelanato rústico antideslizante'};

/** Corte longitudinal A-A': plano x = 3.7, pasa por la puerta principal, la escalera y su ventana vertical. */
export const CORTE_AA = { x: 3.7 };

/** Tipos de espacio (definen el color en planta). */
export const TYPES = {social:'Social y recreación',privado:'Privado y trabajo',serv:'Servicio',bano:'Baños',circ:'Circulación',ext:'Terraza descubierta'};

/*
 * Pisos → espacios.
 * x, y, w, h: rectángulo en metros · t: tipo · g: grupo de espacios abiertos entre sí (sin muro)
 * p: acabado de piso · m: muros · mob: mobiliario · st: escalera (1 sube, 2 llega)
 * fu: muebles [x, y, ancho, fondo, tipo]; el tipo define altura y color en el 3D (ver muebles.js).
 * ext: lleva extractor mecánico (baño sin ventana; no se abren ventanas sobre la medianera x = 0 / x = 8).
 */
export const F = [
{n:1,rooms:[
{id:'garaje',n:'Garaje y taller',sn:'Garaje',t:'serv',x:0,y:0,w:3,h:5,p:'con',m:'Bloque pañetado y pintado, tablero de herramientas',mob:'Un carro, mesa de taller para electrónica',fu:[[0.6,0.4,1.8,4.2,'carro']]},
{id:'esc1',n:'Hall y escalera',sn:'Esc.',t:'circ',x:3,y:0,w:2,h:5,g:'s1',p:'por',m:'Pañete y pintura blanca',mob:'Escalera en concreto con huella en porcelanato',st:1},
{id:'sala',n:'Sala',sn:'Sala',t:'social',x:5,y:0,w:3,h:5,g:'s1',p:'por',m:'Muro de ladrillo a la vista, resto en pintura blanca',mob:'Sofá en L, mesa de centro en madera, mueble de TV flotante',fu:[[5.3,0.35,2.4,0.85,'sofa'],[5.3,1.2,0.85,1.7,'sofa'],[6.5,1.7,0.9,0.6,'mesaCentro'],[7.55,0.9,0.35,2.4,'muebleTv']]},
{id:'cocina',n:'Cocina abierta',sn:'Cocina',t:'social',x:0,y:5,w:3,h:4,g:'s1',p:'por',m:'Salpicadero en cerámica metro blanca',mob:'Cocina integral en L, isla con barra, nevera',fu:[[0,5.1,0.6,2.85,'meson'],[0,8,0.7,0.7,'nevera'],[0.6,5.1,2.3,0.6,'meson'],[1.3,6.7,1.5,0.9,'isla']]},
{id:'comedor',n:'Comedor',sn:'Comedor',t:'social',x:3,y:5,w:5,h:4,g:'s1',p:'por',m:'Pintura blanca, puerta corrediza al BBQ',mob:'Mesa de madera para 6, lámparas colgantes',fu:[[5,6.4,1.9,1,'mesa']]},
{id:'rack',n:'Cuarto de rack',sn:'Rack',t:'serv',x:0,y:9,w:1.5,h:1.5,p:'por',m:'Pintura, rejilla de ventilación',mob:'Gabinete 12U, patch panel, switch, UPS',fu:[[0.1,9.1,0.6,0.6,'rack']]},
{id:'bano1',n:'Baño social',sn:'Baño',t:'bano',x:0,y:10.5,w:1.5,h:1.5,p:'cer',m:'Cerámica a 1.8 m',mob:'Sanitario y lavamanos',fu:[[0.3,11.3,0.45,0.6,'sanitario'],[0.95,10.6,0.45,0.35,'lavamanos']]},
{id:'ropas',n:'Patio de ropas',sn:'Ropas',t:'serv',x:1.5,y:9,w:1.5,h:3,p:'cer',m:'Cerámica a 1.5 m',mob:'Lavadora, lavadero, calentador',fu:[[1.65,11.2,0.7,0.7,'lavadora'],[2.4,10.4,0.6,0.8,'lavadero']]},
{id:'bbq',n:'Zona BBQ cubierta',sn:'BBQ',t:'social',x:3,y:9,w:5,h:3,p:'rus',m:'Ladrillo a la vista y mesón en concreto',mob:'Asador en ladrillo, mesa exterior',fu:[[6.4,11.35,1.5,0.6,'asador'],[4.2,10,1.7,0.9,'mesa']]}]},
{n:2,rooms:[
{id:'estudio',n:'Estudio',sn:'Estudio',t:'privado',x:0,y:0,w:3,h:5,p:'lam',m:'Panel acústico detrás de la cámara',mob:'Escritorio en L de 1.80 m, repisas flotantes, silla ergonómica',fu:[[0.1,0.1,1.8,0.7,'escritorio'],[0.1,0.8,0.65,1.1,'escritorio'],[2.6,1.2,0.35,2.6,'repisa']]},
{id:'esc2',n:'Escalera',sn:'Esc.',t:'circ',x:3,y:0,w:2,h:5,g:'c2',p:'por',m:'Ventana vertical de piso a techo',mob:'Escalera',st:1},
{id:'hab2',n:'Habitación 2',sn:'Hab. 2',t:'privado',x:5,y:0,w:3,h:5,p:'lam',m:'Pintura blanca cálida',mob:'Cama doble, clóset empotrado, escritorio pequeño',fu:[[5.6,2.7,1.4,1.9,'cama'],[7.4,2.6,0.6,2.3,'closet'],[5.2,0.1,1.2,0.5,'escritorio']]},
{id:'banoP',n:'Baño principal',sn:'Baño ppal.',t:'bano',x:0,y:5,w:3,h:2,ext:1,p:'cer',m:'Porcelanato tipo concreto, ducha en cerámica metro',mob:'Sanitario, lavamanos doble, ducha',fu:[[0.2,5.1,0.45,0.6,'sanitario'],[0.9,5.1,1.1,0.5,'lavamanos'],[2.05,5.1,0.9,0.9,'ducha']]},
{id:'hall2',n:'Hall',sn:'Hall',t:'circ',x:3,y:5,w:2,h:2,g:'c2',p:'por',m:'Pintura blanca',mob:'Distribuye a las habitaciones'},
{id:'bano2',n:'Baño 2',sn:'Baño 2',t:'bano',x:5,y:5,w:3,h:2.5,p:'cer',m:'Cerámica a 1.8 m',mob:'Sanitario, lavamanos, ducha',fu:[[7,5.1,0.95,1,'ducha'],[5.2,6.8,0.45,0.6,'sanitario'],[6,6.95,0.5,0.45,'lavamanos']]},
{id:'habP',n:'Habitación principal',sn:'Hab. ppal.',t:'privado',x:0,y:7,w:5,h:5,p:'lam',m:'Cabecero en madera listonada hasta el techo',mob:'Cama king, vestier abierto en negro mate, salida a la terraza y acceso al baño principal',fu:[[1.6,9.9,1.9,2,'cama'],[0.1,7.1,0.6,2.6,'vestier']]},
{id:'terraza',n:'Terraza',sn:'Terraza',t:'ext',x:5,y:7.5,w:3,h:4.5,p:'dek',m:'Baranda en vidrio templado',mob:'Dos sillas exteriores, mesa, materas grandes',fu:[[7.45,7.65,0.45,0.45,'matera'],[7.45,11.4,0.45,0.45,'matera'],[5.15,11.4,0.45,0.45,'matera'],[5.8,11.5,1.5,0.4,'jardinera'],[5.9,9,0.7,0.7,'silla'],[7,9,0.7,0.7,'silla'],[6.4,10.1,0.8,0.8,'mesaExt']]}]},
{n:3,rooms:[
{id:'gym',n:'Gimnasio',sn:'Gimnasio',t:'social',x:0,y:0,w:3,h:7,p:'cau',m:'Muro completo en espejo, ventanal al frente',mob:'Rack de sentadillas, banco, caminadora, bicicleta, mancuernas',fu:[[0.3,0.4,1.2,1.4,'rackGym'],[1.9,0.8,0.45,1.2,'banco'],[0.3,3.2,0.8,1.9,'caminadora'],[1.7,3.4,0.6,1.3,'bicicleta'],[2.5,1.4,0.4,1.8,'mancuernas']]},
{id:'esc3',n:'Escalera',sn:'Esc.',t:'circ',x:3,y:0,w:2,h:5,g:'c3',p:'por',m:'Ventana vertical',mob:'Llegada de la escalera',st:2},
{id:'juegos',n:'Sala de juegos',sn:'Juegos',t:'social',x:5,y:0,w:3,h:7.5,p:'lam',m:'Muro gris grafito con LED RGB',mob:'Mesa de billar, sofá, TV de 65", minibar',fu:[[5.85,0.5,1.3,2.5,'billar'],[5.4,4.7,2.2,0.9,'sofa'],[5.6,7.1,1.6,0.25,'muebleTv'],[7.35,3.4,0.6,0.6,'minibar']]},
{id:'hall3',n:'Hall',sn:'Hall',t:'circ',x:3,y:5,w:2,h:4,g:'c3',p:'por',m:'Pintura blanca, salida al rooftop',mob:'Conecta gimnasio, juegos y rooftop'},
{id:'vestier',n:'Vestier del gimnasio',sn:'Vestier',t:'bano',x:0,y:7,w:3,h:2,ext:1,p:'cer',m:'Cerámica a 1.8 m',mob:'Ducha, banca de madera, lockers',fu:[[2.0,7.1,0.9,1,'ducha'],[0.3,8.45,1.6,0.4,'banca'],[0.1,7.1,1.6,0.4,'lockers']]},
{id:'rooftop',n:'Rooftop',sn:'Rooftop',t:'ext',x:0,y:9,w:5,h:3,p:'dek',m:'Parapeto de 1 m, luces colgantes',mob:'Sillones exteriores, mesa, materas',fu:[[0.1,11.45,0.45,0.45,'matera'],[4.45,11.45,0.45,0.45,'matera'],[4.45,10.3,0.45,0.45,'matera'],[2.3,11.5,1.8,0.4,'jardinera'],[0.5,9.6,1.8,0.8,'sillon'],[1,10.6,0.8,0.8,'mesaExt']]}]}
];

/*
 * Aberturas.
 * k: win | door | slide | garage | main · wall: ext | int · n: cantidad · s: altura del antepecho (m)
 * fx: posición en la fachada frontal (y = 0).
 * at: ubicación de cada unidad cuando no está en la fachada: {f: piso, x, y, o}
 *     o = 'h' (corre sobre un muro horizontal, hacia +x) o 'v' (muro vertical, hacia +y).
 *     Hay tantas ubicaciones como unidades (n).
 */
export const OP = [
{f:1,k:'garage',d:'Puerta de garaje seccional',w:2.6,h:2.4,n:1,wall:'ext',fx:0.2,s:0},
{f:1,k:'main',d:'Puerta principal en madera',w:1,h:2.2,n:1,wall:'ext',fx:3.5,s:0},
{f:1,k:'win',d:'Ventana sala',w:2,h:1.4,n:1,wall:'ext',fx:5.5,s:0.9},
{f:2,k:'win',d:'Ventana estudio',w:2.5,h:1.4,n:1,wall:'ext',fx:0.25,s:0.9},
{f:2,k:'win',d:'Ventana habitación 2',w:2,h:1.4,n:1,wall:'ext',fx:5.5,s:0.9},
{f:2,k:'win',d:'Ventana vertical escalera',w:0.7,h:4.7,n:1,wall:'ext',fx:3.65,s:0.5},
{f:3,k:'win',d:'Ventanal gimnasio',w:2.6,h:2.3,n:1,wall:'ext',fx:0.2,s:0.1},
{f:3,k:'win',d:'Ventana sala de juegos',w:2,h:1.4,n:1,wall:'ext',fx:5.5,s:0.9},
{f:3,k:'win',d:'Ventana juegos hacia la terraza',w:2,h:1.4,n:1,wall:'ext',s:0.9,at:[{f:3,x:5.5,y:7.5,o:'h'}]},
{f:2,k:'win',d:'Ventana habitación principal',w:2,h:1.4,n:1,wall:'ext',s:0.9,at:[{f:2,x:1.55,y:12,o:'h'}]},
{f:1,k:'win',d:'Ventana del baño social',w:0.6,h:0.6,n:1,wall:'ext',s:1.6,at:[{f:1,x:0.45,y:12,o:'h'}]},
{f:2,k:'slide',d:'Puerta-ventana a la terraza',w:1.8,h:2.2,n:1,wall:'ext',s:0,at:[{f:2,x:5,y:8.6,o:'v'}]},
{f:3,k:'slide',d:'Puerta-ventana al rooftop',w:1.5,h:2.2,n:1,wall:'ext',s:0,at:[{f:3,x:3.25,y:9,o:'h'}]},
{f:1,k:'slide',d:'Puerta corrediza comedor-BBQ',w:2.4,h:2.2,n:1,wall:'int',s:0,at:[{f:1,x:4.5,y:9,o:'h'}]},
{f:1,k:'door',d:'Puertas interiores',w:0.8,h:2.1,n:12,wall:'int',s:0,at:[
  {f:1,x:3,y:0.1,o:'v'},{f:1,x:1.5,y:9.5,o:'v'},{f:1,x:1.5,y:10.5,o:'v'},{f:1,x:1.9,y:9,o:'h'},
  {f:2,x:3,y:0.1,o:'v'},{f:2,x:5,y:0.1,o:'v'},{f:2,x:1,y:7,o:'h'},{f:2,x:5,y:5.6,o:'v'},{f:2,x:3.6,y:7,o:'h'},
  {f:3,x:3,y:5.6,o:'v'},{f:3,x:5,y:5.6,o:'v'},{f:3,x:3,y:8.1,o:'v'}]}];

/*
 * Escalera de tramos rectos apilados dentro de la caja de escalera (x 3–5, y 0–5):
 * - Los dos tramos van por el carril izquierdo (x 3–4, 1.0 m de ancho) y suben hacia el fondo (+y),
 *   el del piso 2 → 3 justo encima del 1 → 2 (queda 2.6 m de altura libre entre ellos).
 * - El carril derecho (x 4–5, 1.0 m) es el pasillo de cada piso entre el descanso del frente (y 0–1)
 *   y el hall del fondo, separado del tramo por una baranda.
 * Cada tramo tiene 15 peldaños de 0.267 m de huella y 0.187 m de contrahuella.
 * Las losas de los pisos 2 y 3 llevan el vacío del tramo que llega a ellas.
 */
export const ESCALERA = {
  x0: 3, xm: 4, x1: 5, y0: 1, y1: 5, peldanos: 15, espesor: 0.25,
  tramos: [
    { desde: 1, carril: 'izq', sube: '+y' },
    { desde: 2, carril: 'izq', sube: '+y' },
  ],
};
