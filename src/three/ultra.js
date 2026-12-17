/*
 * Modo Ultra (tarjetas dedicadas): cielo procedural, luz de entorno de un domo neutro y cálido,
 * sombras suaves de alta resolución, ambient occlusion (N8AO), tone mapping ACES y antialiasing SMAA.
 * Todo se genera en el navegador: no se descarga nada.
 */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { N8AOPass } from 'n8ao';

/** Cielo de Three (modelo de Preetham) apuntando al sol. */
function cielo(dirSol, disco = true) {
  const s = new Sky();
  s.scale.setScalar(250);
  const u = s.material.uniforms;
  u.turbidity.value = 2.5;
  u.rayleigh.value = 2;
  u.mieCoefficient.value = 0.004;
  u.mieDirectionalG.value = 0.8;
  u.sunPosition.value.copy(dirSol);
  u.showSunDisc.value = disco ? 1 : 0;
  return s;
}

/**
 * @param ctx {renderer, scene, camera, sol, hemi}
 * @returns objeto con activar(on), dibujar(), tamano(w, h, dpr)
 */
export function crearUltra({ renderer, scene, camera, sol, hemi, suelo, materiales }) {
  const dirSol = sol.position.clone().sub(sol.target.position).normalize();
  const sky = cielo(dirSol);
  sky.visible = false;
  scene.add(sky);

  // Luz de entorno: un domo con degradado (cenit blanco neutro, horizonte crema, suelo pardo)
  // convertido en mapa de reflejos (PMREM), una sola vez. El cielo de Preetham es muy azul:
  // como luz ambiente teñía de frío todo el interior, así que solo se usa de fondo.
  let entorno = null;
  const generarEntorno = () => {
    if (entorno) return entorno;
    const pm = new THREE.PMREMGenerator(renderer);
    const sc = new THREE.Scene();
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { cenit: { value: new THREE.Color('#e8ecef') }, horizonte: { value: new THREE.Color('#f4e7d6') }, suelo: { value: new THREE.Color('#7d6b58') } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 cenit, horizonte, suelo; varying vec3 vDir;
        void main(){ float y = vDir.y; vec3 c = y > 0.0 ? mix(horizonte, cenit, pow(y, 0.6)) : mix(horizonte, suelo, pow(-y, 0.4));
        gl_FragColor = vec4(c * 2.0, 1.0); }`,
    })));
    entorno = pm.fromScene(sc, 0, 0.1, 500).texture;
    pm.dispose();
    return entorno;
  };

  // Posproceso: AO → tone mapping y sRGB → SMAA.
  let composer = null, ao = null;
  const armar = () => {
    if (composer) return;
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    composer = new EffectComposer(renderer, rt);
    ao = new N8AOPass(scene, camera, 1, 1);
    ao.setQualityMode('Medium');
    Object.assign(ao.configuration, {
      aoRadius: 0.8, distanceFalloff: 0.6, intensity: 2.2, screenSpaceRadius: false,
      halfRes: false, transparencyAware: true, gammaCorrection: false, color: new THREE.Color('#000000'),
    });
    composer.addPass(ao);
    composer.addPass(new OutputPass());
    composer.addPass(new SMAAPass());
  };

  // Interior: los materiales de adentro reflejan poco el cielo; los de afuera quedan igual.
  const EXTERIOR = /^(panete|ladrillo|concreto|garaje|vidrio|losa|color:|planta:)/;
  const AJUSTE = { por: { roughness: 0.55, color: '#f3e6d4' }, cer: { color: '#f5ece0' } };
  function ajustarMateriales(lista) {
    for (const m of lista) {
      if (!m.isMeshStandardMaterial || !m.name) continue;
      const u = m.userData;
      if (!u.ultraBase) u.ultraBase = { envMapIntensity: m.envMapIntensity, roughness: m.roughness, color: m.color.clone() };
      const b = u.ultraBase, a = AJUSTE[m.name] || {};
      if (activo) {
        m.envMapIntensity = EXTERIOR.test(m.name) ? 1 : 0.35;
        m.roughness = a.roughness ?? b.roughness;
        if (a.color) m.color.set(a.color); else m.color.copy(b.color);
      } else {
        m.envMapIntensity = b.envMapIntensity; m.roughness = b.roughness; m.color.copy(b.color);
      }
    }
  }

  const normal = { hemi: hemi.intensity, sol: sol.intensity, bias: sol.shadow.bias, solColor: sol.color.clone(), hemiColor: hemi.color.clone(), hemiSuelo: hemi.groundColor.clone() };
  const NOCHE = new THREE.Color('#0a1222');
  let noche = false;
  const { foco, vidrio } = materiales;
  const vidrioDia = { emissive: vidrio.emissive.clone(), opacity: vidrio.opacity };

  /** Día: cielo y sol. Noche: cielo oscuro, luna fría y tenue, bombillos y ventanas encendidos. */
  function aplicarHora() {
    if (!activo) return;
    sky.visible = !noche;
    scene.background = noche ? NOCHE : null;
    scene.environmentIntensity = noche ? 0.03 : 0.45;
    sol.intensity = noche ? 0.35 : 3;
    sol.color.set(noche ? '#9db4ff' : normal.solColor);
    hemi.intensity = noche ? 0.12 : 0.4;
    hemi.color.set(noche ? '#6b7fa8' : '#ffe9d0');      // cielo del hemisférico cálido: menos azul adentro
    hemi.groundColor.set(noche ? '#3a332c' : '#d6c9b8'); // ilumina las caras que miran abajo (techos)
    renderer.toneMappingExposure = noche ? 0.85 : 0.48;
    foco.emissiveIntensity = noche ? 6 : 0.6;
    vidrio.emissive.set(noche ? '#ffb769' : vidrioDia.emissive);
    vidrio.emissiveIntensity = noche ? 0.55 : 1;
    vidrio.opacity = noche ? 0.55 : vidrioDia.opacity;
  }
  let activo = false, fondoNormal = null, sueloNormal = suelo.material.color.clone();
  const PASTO = new THREE.Color('#6f7f52');

  return {
    get activo() { return activo; },
    ajustarMateriales,
    get noche() { return noche; },
    ponerNoche(on) { noche = !!on && activo; aplicarHora(); },
    sky,
    get composer() { return composer; },
    get ao() { return ao; },
    activar(on) {
      if (on === activo) return;
      activo = on;
      sky.visible = on;
      if (on) {
        armar();
        fondoNormal = scene.background;
        scene.background = null;
        scene.environment = generarEntorno();
        scene.environmentIntensity = 0.45;
        suelo.material.color.copy(PASTO);
        sol.intensity = 3;
        sol.shadow.radius = 4;          // borde de sombra suave (PCF con radio)
        sol.shadow.bias = -0.0002;
        aplicarHora();
      } else {
        noche = false;
        foco.emissiveIntensity = 0.6;
        vidrio.emissive.copy(vidrioDia.emissive); vidrio.emissiveIntensity = 1; vidrio.opacity = vidrioDia.opacity;
        sol.color.copy(normal.solColor); hemi.color.copy(normal.hemiColor); hemi.groundColor.copy(normal.hemiSuelo);
        scene.background = fondoNormal;
        scene.environment = null;
        suelo.material.color.copy(sueloNormal);
        hemi.intensity = normal.hemi;
        sol.intensity = normal.sol;
        sol.shadow.radius = 1;
        sol.shadow.bias = normal.bias;
        renderer.toneMappingExposure = 1;
      }
    },
    /** Fondo del tema mientras Ultra está activo (para volver a él al salir). */
    fondo(c, piso) { sueloNormal.copy(piso); if (activo) fondoNormal = c; else { scene.background = c; suelo.material.color.copy(piso); } },
    dibujar() { composer.render(); },
    tamano(w, h, dpr) {
      if (!composer) return;
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
    },
  };
}
