/*
 * Vista 3D con Three.js: modo exterior (órbita) y recorrido en primera persona.
 * La casa sale de construirCasa() (src/calc/geometria3d.js); aquí solo se dibuja y se controla.
 * Si el equipo no tiene WebGL, se usa la vista casera en canvas 2D.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { FH } from '../data/casa.js';
import { construirCasa, espacioEn, ALTURA_OJOS } from '../calc/geometria3d.js';
import { crearRecorrido, espacioJugador, puntosLlegada } from '../calc/recorrido.js';
import { area } from '../calc/cantidades.js';
import { crearMateriales } from '../three/materiales.js';
import { mallasCasa } from '../three/escena.js';
import { crearUltra } from '../three/ultra.js';
import { construirEntorno } from '../calc/entorno.js';
import { listaPuertas, direccionHoja, colisionesPuertas, estorba, puertaAlFrente, ALTO_HOJA, GRUESO_HOJA } from '../calc/puertas.js';
import { crearMinimapa } from './minimapa.js';
import { fichaEspacioHTML } from './espacio.js';
import { initVista3DCanvas } from './vista3d-canvas.js';
import { $, esc, fmt } from './formato.js';
import { clasificarGPU } from '../calc/gpu.js';

/*
 * Modos gráficos. Normal = lo de la entrega (fluido en gráficos integrados Intel).
 * Ultra = para tarjetas dedicadas: cielo, sombras suaves en alta resolución, AO, muebles detallados,
 * entorno y modo noche (ver src/three/ultra.js).
 */
const CALIDAD = {
  normal: { sombras: 1024, dpr: 1.25, luces: true, ultra: false },
  ultra: { sombras: 4096, dpr: 2, luces: true, ultra: true },
};
const CLAVE_MODO = 'casa-3d-modo';
const LUZ_3000K = '#ffb46b'; // color de una fuente de 3000 K en sRGB
const P3 = (x, y, z) => new THREE.Vector3(x, z, -y); // planta → Three (ver src/three/escena.js)

function hayWebGL() {
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // libera el contexto de prueba
    return !!gl;
  } catch (e) { return false; }
}

export function initVista3D(M) {
  if (!hayWebGL()) {
    initVista3DCanvas(M);
    const m = $('walkIn'); m.disabled = true; m.textContent = 'Recorrido no disponible (sin WebGL)';
    return;
  }
  const cv = $('c3d'), stage = $('stage');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // El sol no se mueve: el mapa de sombras solo se recalcula cuando cambia la escena.
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 300);
  const mats = crearMateriales(renderer);

  // --- Luces: cielo, sol con sombras y luz cálida en las zonas sociales ---
  const hemi = new THREE.HemisphereLight('#fff4e6', '#a89c8c', 1.6);
  const sol = new THREE.DirectionalLight('#fff1dc', 2.6);
  sol.position.copy(P3(14, -9, 16));
  sol.target.position.copy(P3(4, 6, 0));
  Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
  sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02;
  scene.add(hemi, sol, sol.target);
  

  // Suelo alrededor (color del tema)
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ roughness: 1 }));
  suelo.rotation.x = -Math.PI / 2; suelo.position.copy(P3(4, 6, -0.16)); suelo.receiveShadow = true;
  scene.add(suelo);
  const ultra = crearUltra({ renderer, scene, camera, sol, hemi, suelo, materiales: { foco: mats.get('foco'), vidrio: mats.get('vidrio') } });

  // --- Casa: dos variantes (completa y cortada a 1.2 m), se arman cuando se necesitan ---
  const variantes = {};
  const variante = corte => {
    const clave = corte + (cal.ultra ? '-ultra' : '');
    if (!variantes[clave]) {
      const casa = construirCasa(M, { corte, detalle: cal.ultra });
      const m = mallasCasa(casa.cajas, mats);
      const luces = new THREE.Group();
      for (const l of [...casa.luces, ...casa.lucesNoche.map(x => ({ ...x, noche: true }))]) {
        // Ultra: blanco cálido de ≈3000 K; Normal conserva su tono.
        const p = new THREE.PointLight(cal.ultra ? LUZ_3000K : '#ffc98a', 5, 7, 2);
        p.position.copy(P3(l.x, l.y, l.z));
        p.userData.nivel = l.nivel; p.userData.intensidad = p.intensity; p.userData.noche = !!l.noche;
        p.visible = !l.noche; // las luces que solo son de noche se apagan de día (sin costo en el shader)
        luces.add(p);
      }
      m.raiz.add(luces);
      // Ultra sin corte: hojas de las puertas interiores, que giran sobre su bisagra.
      if (cal.ultra && !corte) for (const q of puertas) {
        const pivote = new THREE.Group(), hoja = new THREE.Mesh(geoHoja(q.largo), mats.get('madera'));
        hoja.castShadow = hoja.receiveShadow = true; hoja.userData.puerta = q;
        pivote.position.copy(P3(q.bisagra.x, q.bisagra.y, q.z0)); pivote.add(hoja);
        m.grupos['n' + q.nivel].add(pivote);
        hojas.push({ q, pivote, hoja });
      }
      variantes[clave] = { ...m, casa, luces };
      ultra.ajustarMateriales(mats.todos()); // los muebles crean materiales nuevos
    }
    return variantes[clave];
  };
  let actual = null;
  const usarVariante = corte => {
    const v = variante(corte);
    if (actual === v) return;
    if (actual) scene.remove(actual.raiz);
    actual = v; scene.add(v.raiz);
  };
  // Puertas interiores (Ultra): se abren y cierran con clic o con la tecla E.
  const puertas = listaPuertas(M), hojas = [];
  const geoHoja = largo => new THREE.BoxGeometry(largo, ALTO_HOJA, GRUESO_HOJA).translate(largo / 2, ALTO_HOJA / 2, 0);
  const girarHoja = h => { const d = direccionHoja(h.q); h.pivote.rotation.y = Math.atan2(d.y, d.x); };
  // Entorno (solo Ultra): calle, andenes, árboles y casas vecinas; se arma la primera vez.
  let entorno = null;
  const verEntorno = on => {
    if (on && !entorno) { const e = construirEntorno(); entorno = { ...e, ...mallasCasa(e.cajas, mats) }; scene.add(entorno.raiz); }
    if (entorno) entorno.raiz.visible = on;
  };
  // En Ultra las casas vecinas también bloquean el paso.
  const colisionCasa = construirCasa(M).colision;
  const recorridos = {
    normal: crearRecorrido(colisionCasa),
    ultra: crearRecorrido([...colisionCasa, ...construirEntorno().colision], undefined, () => colisionesPuertas(puertas)),
  };
  let recorrido = recorridos.normal;
  const PUNTOS = puntosLlegada(M);

  // --- Modo gráfico: Normal o Ultra, con sugerencia según la GPU (no se fuerza) ---
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = clasificarGPU(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  try { const g = localStorage.getItem(CLAVE_MODO); if (CALIDAD[g]) $('q3d').value = g; } catch (e) { /* sin almacenamiento */ }
  function notaGPU() {
    const nombre = gpu.nombre || 'no identificada';
    const sug = gpu.sugerido === 'ultra' ? 'Ultra' : 'Normal';
    const tipo = { dedicada: 'tarjeta dedicada', integrada: 'gráficos integrados', desconocida: 'tipo desconocido' }[gpu.tipo];
    $('gpuNota').textContent = `GPU: ${nombre} (${tipo}). Sugerido: ${sug}.`;
    const b = $('usarSugerido');
    b.hidden = $('q3d').value === gpu.sugerido;
    b.textContent = `Usar el modo ${sug}`;
  }
  $('usarSugerido').addEventListener('click', () => { $('q3d').value = gpu.sugerido; aplicarCalidad(); });

  let cal = CALIDAD.normal;
  const aplicarCalidad = () => {
    cal = CALIDAD[$('q3d').value] || CALIDAD.normal;
    try { localStorage.setItem(CLAVE_MODO, $('q3d').value); } catch (e) { /* sin almacenamiento */ }
    notaGPU();
    ultra.activar(cal.ultra);
    verEntorno(cal.ultra);
    ultra.ajustarMateriales(mats.todos());
    $('ultraOpts').hidden = !cal.ultra;
    if (!cal.ultra) $('vnoche').checked = false;
    recorrido = cal.ultra ? recorridos.ultra : recorridos.normal;
    // Si el jugador quedó en el vano de una puerta cerrada, se abre para no dejarlo atrapado.
    if (cal.ultra) for (const q of puertas) if (q.objetivo !== 1 && estorba(q, p)) { q.apertura = 1; q.objetivo = 1; }
    hojas.forEach(girarHoja);
    $('walkUltra').hidden = !cal.ultra;
    $('minimapa').hidden = !(cal.ultra && modo === 'walk' && $('vmapa').checked);
    renderer.shadowMap.enabled = cal.sombras > 0;
    sol.castShadow = cal.sombras > 0;
    if (cal.sombras) { sol.shadow.mapSize.set(cal.sombras, cal.sombras); sol.shadow.map?.dispose(); sol.shadow.map = null; }
    mats.todos().forEach(m => (m.needsUpdate = true));
    tamano(); visibilidad(); pedir();
  };

  // --- Tema claro / oscuro ---
  const probe = document.createElement('span'); probe.style.display = 'none'; document.body.appendChild(probe);
  const cssColor = v => { probe.style.color = `var(--${v})`; return new THREE.Color(getComputedStyle(probe).color); };
  const tema = () => { ultra.fondo(cssColor('panel'), cssColor('bg')); pedir(); };

  // --- Cámara exterior (órbita) ---
  const orbit = new OrbitControls(camera, cv);
  orbit.enableDamping = true;
  orbit.maxPolarAngle = Math.PI * 0.49;
  orbit.minDistance = 5; orbit.maxDistance = 45;
  const vistaInicial = () => {
    camera.fov = 45; camera.position.copy(P3(16, -11, 13)); orbit.target.copy(P3(4, 6, 3.2));
    camera.updateProjectionMatrix(); orbit.update(); pedir();
  };
  const zoom = f => { const o = camera.position.clone().sub(orbit.target).multiplyScalar(f); const d = o.length();
    if (d < orbit.minDistance || d > orbit.maxDistance) return; camera.position.copy(orbit.target).add(o); orbit.update(); pedir(); };
  $('zin').addEventListener('click', () => zoom(1 / 1.2));
  $('zout').addEventListener('click', () => zoom(1.2));
  $('vreset').addEventListener('click', vistaInicial);
  orbit.addEventListener('change', pedir);

  // Visibilidad de pisos, corte y cubierta (las mismas opciones de antes).
  function visibilidad() {
    const v = n => $('v' + n).checked, corte = $('vcut').checked, techo = $('vroof').checked;
    const enRecorrido = modo === 'walk';
    usarVariante(enRecorrido ? false : corte);
    const g = actual.grupos, ver = (k, b) => { if (g[k]) g[k].visible = b; };
    for (const n of [1, 2, 3]) {
      ver('n' + n, enRecorrido || v(n));
      // La losa de un piso se ve si el piso está, o como techo del de abajo con la cubierta activa.
      ver('losa' + n, enRecorrido || v(n) || (n > 1 && techo && v(n - 1) && !corte));
    }
    ver('parapetos', enRecorrido || (v(3) && !corte));
    ver('cubierta', enRecorrido || (techo && v(3) && !corte));
    if (entorno?.grupos.vecinas) entorno.grupos.vecinas.visible = enRecorrido || (!corte && v(1) && v(2) && v(3));
    // Intensidad 0 en vez de ocultar: cambiar el número de luces obliga a recompilar los shaders.
    const noche = ultra.noche;
    for (const l of actual.luces.children) {
      if (l.userData.noche) l.visible = noche;
      l.intensity = cal.luces && (enRecorrido || v(l.userData.nivel)) ? l.userData.intensidad * (noche ? 1.6 : 1) : 0;
    }
    sombras();
  }
  ['v1', 'v2', 'v3', 'vcut', 'vroof'].forEach(id => $(id).addEventListener('change', visibilidad));
  $('q3d').addEventListener('change', aplicarCalidad);
  $('vnoche').addEventListener('change', () => { ultra.ponerNoche($('vnoche').checked); visibilidad(); });

  // --- Clic en un piso (modo exterior): ficha del espacio ---
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let abajo = null;
  cv.addEventListener('pointerdown', e => { abajo = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', e => {
    if (modo !== 'orbit' || !abajo || Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) > 5) return;
    const r = cv.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const visibles = [];
    actual.raiz.traverseVisible(o => { if (o.isMesh && o.material !== mats.get('vidrio')) visibles.push(o); });
    const hit = ray.intersectObjects(visibles, false)[0];
    if (!hit || !actual.pisos.includes(hit.object)) return cerrarPanel();
    const p = hit.point, nivel = Math.min(3, Math.max(1, Math.round(p.y / FH) + 1));
    const room = espacioEn(M.F, nivel, p.x, -p.z);
    if (room) abrirPanel(M.ROOMS.find(r => r.id === room.id), false);
  });

  // --- Panel de acabados ---
  function abrirPanel(r, enRecorrido) {
    $('hudPanelBody').innerHTML = fichaEspacioHTML(r);
    $('hudPanelClose').textContent = enRecorrido ? 'Seguir recorrido' : 'Cerrar';
    $('hudPanel').hidden = false;
  }
  function cerrarPanel() { $('hudPanel').hidden = true; }
  $('hudPanelClose').addEventListener('click', () => { cerrarPanel(); if (modo === 'walk') bloquear(); });

  // --- Recorrido en primera persona ---
  let modo = 'orbit';
  const pl = new PointerLockControls(camera, cv);
  const tactil = matchMedia('(pointer: coarse)').matches;
  let p = { ...PUNTOS.entrada }, ojoY = ALTURA_OJOS, viaje = null, ultimoEspacio = null, guardado = null;
  const teclas = new Set(), joy = { x: 0, y: 0 };

  const mirar = dir => { const d = { '+y': [0, 1], '-y': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[dir];
    camera.lookAt(P3(p.x + d[0], p.y + d[1], p.z + ALTURA_OJOS)); };
  function ponerEn(pt) { p = { x: pt.x, y: pt.y, z: pt.z }; ojoY = p.z + ALTURA_OJOS; camera.position.copy(P3(p.x, p.y, ojoY)); mirar(pt.mira); }

  function entrar() {
    guardado = { pos: camera.position.clone(), target: orbit.target.clone() };
    modo = 'walk'; orbit.enabled = false;
    stage.classList.add('walk');
    $('ctlOrbit').hidden = true; $('ctlWalk').hidden = false;
    $('hudLabel').hidden = false; $('hudCross').hidden = false;
    $('joy').hidden = !tactil;
    ayuda(tactil ? 'Joystick para caminar, arrastra para mirar.' : 'Haz clic en la vista para mirar con el mouse.');
    camera.fov = 70; camera.updateProjectionMatrix();
    visibilidad(); ponerEn(PUNTOS.entrada); ultimoEspacio = null;
    $('minimapa').hidden = !(cal.ultra && $('vmapa').checked);
    cv.focus();
  }
  function salir() {
    if (pl.isLocked) pl.unlock();
    modo = 'orbit'; orbit.enabled = true; viaje = null; teclas.clear(); arrastre = null; joy.x = joy.y = 0; $('joyKnob').style.transform = '';
    stage.classList.remove('walk');
    $('ctlOrbit').hidden = false; $('ctlWalk').hidden = true;
    ['hudLabel', 'hudCross', 'hudHelp', 'joy', 'minimapa'].forEach(id => ($(id).hidden = true));
    cerrarPanel();
    camera.fov = 45; camera.updateProjectionMatrix();
    if (guardado) { camera.position.copy(guardado.pos); orbit.target.copy(guardado.target); orbit.update(); }
    visibilidad();
  }
  const ayuda = t => { $('hudHelp').textContent = t; $('hudHelp').hidden = !t; };
  const bloquear = () => { if (!tactil && modo === 'walk') { try { const r = pl.lock(); r?.catch?.(() => ayuda('Arrastra en la vista para mirar.')); } catch (e) { ayuda('Arrastra en la vista para mirar.'); } } };
  pl.addEventListener('lock', () => { ayuda(''); cerrarPanel(); });
  pl.addEventListener('unlock', () => { if (modo === 'walk' && $('hudPanel').hidden) ayuda('Haz clic en la vista para seguir mirando con el mouse.'); });
  document.addEventListener('pointerlockerror', () => ayuda('Arrastra en la vista para mirar.'));

  $('walkIn').addEventListener('click', entrar);
  $('walkOut').addEventListener('click', salir);
  document.querySelectorAll('#ctlWalk [data-piso]').forEach(b => b.addEventListener('click', () => irAPiso(+b.dataset.piso)));

  function irAPiso(n) {
    const d = PUNTOS[n];
    viaje = { de: { ...p }, a: d, t: 0, dur: 0.9 };
    cerrarPanel();
  }

  // Clic en el recorrido: con el mouse bloqueado abre la ficha; si no, bloquea el mouse.
  // Arrastrar sin bloquear también sirve para mirar (táctil o si el bloqueo falla).
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  let arrastre = null;
  cv.addEventListener('pointerdown', e => {
    if (modo !== 'walk' || pl.isLocked || e.target !== cv) return;
    arrastre = { x: e.clientX, y: e.clientY, id: e.pointerId, movio: false };
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener('pointermove', e => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) arrastre.movio = true;
    euler.setFromQuaternion(camera.quaternion);
    euler.y -= dx * 0.005; euler.x = Math.max(-1.4, Math.min(1.4, euler.x - dy * 0.005));
    camera.quaternion.setFromEuler(euler);
    arrastre.x = e.clientX; arrastre.y = e.clientY;
  });
  const finArrastre = e => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const fueClic = !arrastre.movio; arrastre = null;
    if (fueClic) {
      if (puertaEn(e.clientX, e.clientY)) return;
      if (tactil) fichaActual(); else bloquear();
    }
  };
  cv.addEventListener('pointerup', finArrastre);
  cv.addEventListener('pointercancel', () => (arrastre = null));
  cv.addEventListener('mousedown', e => {
    if (modo !== 'walk' || !pl.isLocked || e.button !== 0) return;
    if (puertaEn()) return; // con el mouse bloqueado se apunta con la mira del centro
    fichaActual(); pl.unlock();
  });

  // --- Puertas: clic sobre la hoja (o frente al vano) y tecla E ---
  const dirMirada = () => { camera.getWorldDirection(fwd); const l = Math.hypot(fwd.x, fwd.z) || 1; return { x: fwd.x / l, y: -fwd.z / l }; };
  /** Abre o cierra la puerta apuntada (pantalla x, y; sin argumentos, el centro). Devuelve si hubo puerta. */
  function puertaEn(px, py) {
    if (!cal.ultra || modo !== 'walk') return false;
    if (px === undefined) ptr.set(0, 0);
    else { const r = cv.getBoundingClientRect(); ptr.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1); }
    ray.setFromCamera(ptr, camera);
    const visibles = hojas.filter(h => h.pivote.parent?.visible && h.pivote.parent.parent === actual.raiz).map(h => h.hoja);
    const hit = ray.intersectObjects(visibles, false)[0];
    const q = hit && hit.distance < 2.6 ? hit.object.userData.puerta : puertaAlFrente(puertas, p, dirMirada(), 1.3);
    if (!q) return false;
    alternarPuerta(q);
    return true;
  }
  function alternarPuerta(q) {
    if ((q.objetivo ?? 0) === 1) {
      if (estorba(q, p)) { ayuda('Sal del paso de la puerta para cerrarla.'); setTimeout(() => ayuda(''), 1800); return; }
      q.objetivo = 0;
    } else q.objetivo = 1;
  }
  function animarPuertas(dt) {
    let movio = false;
    for (const q of puertas) {
      const obj = q.objetivo ?? 0;
      if (q.apertura === obj) continue;
      q.apertura = obj > q.apertura ? Math.min(obj, q.apertura + dt * 2.5) : Math.max(obj, q.apertura - dt * 2.5);
      movio = true;
    }
    if (movio) { hojas.forEach(girarHoja); renderer.shadowMap.needsUpdate = true; }
  }
  $('hudLabel').addEventListener('click', fichaActual);
  function fichaActual() { const r = espacioJugador(M.F, p); if (r) abrirPanel(M.ROOMS.find(x => x.id === r.id), true); }

  // Teclado
  const CODIGOS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', e => {
    if (modo !== 'walk' || (!pl.isLocked && !stage.contains(document.activeElement))) return;
    if (e.code === 'KeyE' && !e.repeat) { const q = cal.ultra && puertaAlFrente(puertas, p, dirMirada(), 1.6); if (q) alternarPuerta(q); return; }
    const k = CODIGOS[e.code]; if (!k) return;
    teclas.add(k);
    if (e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', e => { const k = CODIGOS[e.code]; if (k) teclas.delete(k); });
  addEventListener('blur', () => teclas.clear());

  // Joystick en pantalla (celular)
  {
    const base = $('joy'), knob = $('joyKnob'); let id = null;
    const mover = e => { const r = base.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      joy.x = x; joy.y = y; knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; };
    base.addEventListener('pointerdown', e => { id = e.pointerId; base.setPointerCapture(id); mover(e); e.stopPropagation(); });
    base.addEventListener('pointermove', e => { if (e.pointerId === id) mover(e); });
    const fin = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
    base.addEventListener('pointerup', fin); base.addEventListener('pointercancel', fin);
  }

  const fwd = new THREE.Vector3(), der = new THREE.Vector3();
  const bob = { fase: 0, amp: 0 };
  const minimapa = crearMinimapa($('minimapa'), M);
  $('vmapa').addEventListener('change', () => { $('minimapa').hidden = !(cal.ultra && modo === 'walk' && $('vmapa').checked); });
  function pasoRecorrido(dt) {
    if (viaje) {
      viaje.t = Math.min(1, viaje.t + dt / viaje.dur);
      const s = viaje.t < 0.5 ? 2 * viaje.t * viaje.t : 1 - Math.pow(-2 * viaje.t + 2, 2) / 2;
      p = { x: viaje.de.x + (viaje.a.x - viaje.de.x) * s, y: viaje.de.y + (viaje.a.y - viaje.de.y) * s, z: viaje.de.z + (viaje.a.z - viaje.de.z) * s };
      ojoY = p.z + ALTURA_OJOS;
      camera.position.copy(P3(p.x, p.y, ojoY));
      if (viaje.t >= 1) { mirar(viaje.a.mira); viaje = null; }
    } else {
      let ax = (teclas.has('r') ? 1 : 0) - (teclas.has('l') ? 1 : 0) + joy.x;
      let ay = (teclas.has('f') ? 1 : 0) - (teclas.has('b') ? 1 : 0) - joy.y;
      const l = Math.hypot(ax, ay);
      if (l > 0.05) {
        if (l > 1) { ax /= l; ay /= l; }
        const v = teclas.has('run') ? 3.2 : 1.6;
        camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
        der.crossVectors(fwd, camera.up).normalize();
        const mx = (fwd.x * ay + der.x * ax) * v * dt, mz = (fwd.z * ay + der.z * ax) * v * dt;
        const antes = p;
        p = recorrido.mover(p, mx, -mz); // Three (x, −z) = planta (x, y)
        bob.fase += Math.hypot(p.x - antes.x, p.y - antes.y) * (Math.PI * 2 / 1.4); // un paso cada 0.7 m
      }
      // Balanceo de la cabeza (Ultra, desactivable): sube y baja con cada paso y se apaga al detenerse.
      const quiere = cal.ultra && $('vbob').checked && l > 0.05 ? 1 : 0;
      bob.amp += (quiere - bob.amp) * (1 - Math.exp(-dt * 8));
      // La cámara sigue la altura del piso con suavidad (escalera).
      ojoY += (p.z + ALTURA_OJOS - ojoY) * (1 - Math.exp(-dt * 10));
      camera.position.copy(P3(p.x, p.y, ojoY));
      if (bob.amp > 0.001) {
        camera.position.y += Math.abs(Math.sin(bob.fase)) * 0.045 * bob.amp - 0.02 * bob.amp;
        camera.getWorldDirection(fwd); der.crossVectors(fwd, camera.up).normalize();
        camera.position.addScaledVector(der, Math.sin(bob.fase) * 0.018 * bob.amp);
      }
    }
    if (cal.ultra) {
      animarPuertas(dt);
      if (!$('minimapa').hidden) minimapa.dibujar(p, dirMirada(), recorrido.nivel(p.z), puertas);
    }
    const r = espacioJugador(M.F, p);
    const clave = r ? r.id : '';
    if (clave !== ultimoEspacio) {
      ultimoEspacio = clave;
      const piso = recorrido.nivel(p.z);
      $('hudLabel').innerHTML = r ? `${esc(r.n)} · ${fmt(area(r), 1)} m²<small>Piso ${piso}</small>` : `Afuera<small>Piso ${piso}</small>`;
    }
  }

  // --- Tamaño, dibujo bajo demanda y pausa fuera de pantalla ---
  let sucio = true, visible = true, ultimo = performance.now();
  function pedir() { sucio = true; }
  function sombras() { renderer.shadowMap.needsUpdate = true; pedir(); }
  function tamano() {
    const w = cv.clientWidth, h = cv.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cal.dpr));
    renderer.setSize(w, h, false);
    ultra.tamano(w, h, renderer.getPixelRatio());
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); pedir();
  }
  new ResizeObserver(tamano).observe(cv);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cv);
  // Medidor de fps: con «Medir fps» se dibuja en cada cuadro (sin él, el dibujo es bajo demanda).
  const fps = { n: 0, t0: performance.now(), cpu: 0 };
  $('vfps').addEventListener('change', () => { $('hudFps').hidden = !$('vfps').checked; fps.n = 0; fps.t0 = performance.now(); fps.cpu = 0; pedir(); });
  function dibujar() {
    const a = performance.now();
    if (ultra.activo) ultra.dibujar(); else renderer.render(scene, camera);
    if ($('vfps').checked) {
      fps.cpu += performance.now() - a; fps.n++;
      const dt = performance.now() - fps.t0;
      if (dt > 500) {
        $('hudFps').textContent = `${cal.ultra ? 'Ultra' : 'Normal'} · ${Math.round(fps.n * 1000 / dt)} fps · ${(dt / fps.n).toFixed(1)} ms/cuadro · CPU ${(fps.cpu / fps.n).toFixed(1)} ms`;
        fps.n = 0; fps.t0 = performance.now(); fps.cpu = 0;
      }
    }
  }
  function cuadro(t) {
    requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
    if (!visible) return;
    if (modo === 'walk') { pasoRecorrido(dt); dibujar(); return; }
    if (orbit.update() || sucio || $('vfps').checked) { sucio = false; dibujar(); }
  }

  new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema);

  tema(); vistaInicial(); aplicarCalidad();
  requestAnimationFrame(cuadro);
  // Para depurar y medir desde la consola: solo con ?debug en la dirección.
  let depurar = new URLSearchParams(location.search).has('debug');
  try { depurar ||= localStorage.getItem('debug3d') === '1'; } catch (e) { /* sin almacenamiento */ }
  if (depurar) window.__vista3d = { renderer, scene, camera, entrar, salir, irAPiso, estado: () => ({ modo, p: { ...p }, cal, gpu, puertas }), alternarPuerta, paso: dt => pasoRecorrido(dt), ponerEn, dibujar, ultra, sol, hemi, orbit, mover: (dx, dy) => (p = recorrido.mover(p, dx, dy)) };
}
