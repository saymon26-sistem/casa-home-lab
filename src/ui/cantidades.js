/* Tabla de cantidades de obra con la explicación de cada cálculo (trazabilidad). */
import { FIN, WH } from '../data/casa.js';
import { $, esc, fmt } from './formato.js';

export function initCantidades({Q}){
const rows=[
['Concreto','Cimentación (zapatas y vigas)',Q.vCim,'m³','0.22 m³ por m² de huella × 96 m²'],
['Concreto','Columnas (12 de 30 × 30 cm)',Q.vCol,'m³','12 × 0.09 m² × 8.40 m'],
['Concreto','Losas aligeradas y vigas',Q.vLos,'m³',`0.18 m³/m² × ${fmt(Q.Ls,1)} m² de losas`],
['Concreto','Escaleras (2 tramos)',Q.vEsc,'m³','1.2 m³ por tramo'],
['Concreto','Contrapiso del piso 1',Q.vCon,'m³','96 m² × 8 cm'],
['Concreto','Total concreto 3000 psi',Q.vConc,'m³',''],
['Acero','Acero de refuerzo',Q.acero,'kg','80–130 kg por m³ según elemento + malla del contrapiso'],
['Acero','Alambre negro',Q.alambre,'kg','1 kg por cada 50 kg de acero'],
['Muros','Muros exteriores',Q.Lext,'m lineales',`altura libre ${fmt(WH,2)} m; ${fmt(Q.Aext,1)} m² netos`],
['Muros','Muros interiores',Q.Lint,'m lineales',`${fmt(Q.Aint,1)} m² netos`],
['Muros','Parapetos y antepechos',Q.Lpar,'m lineales','altura 1.00 m (terraza, rooftop y cubierta)'],
['Muros','Bloque No. 4',Q.bloques,'und',`${fmt(Q.Ablo,1)} m² × 15 und/m² + 5 %`],
['Muros','Ladrillo tolete a la vista',Q.ladrillos,'und',`${fmt(Q.Alad,1)} m² de fachada × 57 und/m² + 5 %`],
['Morteros','Mortero de pega',Q.mPega,'m³','0.018 m³/m² en bloque, 0.03 m³/m² en ladrillo'],
['Morteros','Mortero de pañete',Q.mPan,'m³',`${fmt(Q.Apan_int+Q.Apan_ext,1)} m² × 2 cm`],
['Morteros','Cemento gris',Q.cemento,'bultos 50 kg','mortero 1:4 ≈ 7.5 bultos/m³ + 5 %'],
['Morteros','Arena lavada',Q.arena,'m³','1.1 m³ por m³ de mortero + 5 %'],
['Acabados','Pintura interior (muros y cielos)',Q.galInt,'galones',`${fmt(Q.Aint_paint,0)} m², 2 manos`],
['Acabados','Pintura exterior',Q.galExt,'galones',`${fmt(Q.Apan_ext,0)} m², 2 manos`],
...Object.entries(Q.pis).map(([k,v])=>['Pisos',FIN[k],v*(k==='con'?1:1.05),'m²',k==='con'?'área neta':'área + 5 % de desperdicio']),
['Pisos','Enchape de muros (baños y cocina)',Q.Aench*1.05,'m²','perímetro de baños × 1.80 m + salpicadero'],
['Cubierta','Impermeabilización',Q.Aimp,'m²','cubierta del piso 3, terraza y rooftop'],
['Carpintería','Ventanas',Q.Awin,'m²','aluminio y vidrio'],
['Carpintería','Puertas-ventana corredizas',Q.Aslide,'m²','BBQ, terraza y rooftop'],
['Carpintería','Puertas interiores',12,'und','0.80 × 2.10 m']];
$('qTable').innerHTML=`<thead><tr><th>Grupo</th><th>Material o elemento</th><th class="n">Cantidad</th><th>Unidad</th><th>Cómo se calculó</th></tr></thead><tbody>`+rows.map(r=>`<tr${/^Total/.test(r[1])?' style="font-weight:700"':''}><td>${r[0]}</td><td>${esc(r[1])}</td><td class="n">${fmt(r[2],r[2]<100?1:0)}</td><td>${r[3]}</td><td class="note">${esc(r[4])}</td></tr>`).join('')+'</tbody>';
}
