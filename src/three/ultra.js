/*
 * Modo Ultra (tarjetas dedicadas): cielo procedural, luz de entorno sacada del mismo cielo,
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
  u.showSunDisc.value = disco ? 1 : 0; // el disco del sol quemaría el mapa de entorno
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

  // Luz de entorno: el cielo convertido en un mapa de reflejos (PMREM), una sola vez.
  let entorno = null;
  const generarEntorno = () => {
    if (entorno) return entorno;
    const pm = new THREE.PMREMGenerator(renderer);
    const sc = new THREE.Scene();
    sc.add(cielo(dirSol, false));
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

  const normal = { hemi: hemi.intensity, sol: sol.intensity, bias: sol.shadow.bias, solColor: sol.color.clone(), hemiColor: hemi.color.clone() };
  const NOCHE = new THREE.Color('#0a1222');
  let noche = false;
  const { foco, vidrio } = materiales;
  const vidrioDia = { emissive: vidrio.emissive.clone(), opacity: vidrio.opacity };

  /** Día: cielo y sol. Noche: cielo oscuro, luna fría y tenue, bombillos y ventanas encendidos. */
  function aplicarHora() {
    if (!activo) return;
    sky.visible = !noche;
    scene.background = noche ? NOCHE : null;
    scene.environmentIntensity = noche ? 0.03 : 0.3;
    sol.intensity = noche ? 0.35 : 3;
    sol.color.set(noche ? '#9db4ff' : normal.solColor);
    hemi.intensity = noche ? 0.12 : 0.55;
    hemi.color.set(noche ? '#6b7fa8' : normal.hemiColor);
    renderer.toneMappingExposure = noche ? 0.9 : 0.6;
    foco.emissiveIntensity = noche ? 6 : 0.6;
    vidrio.emissive.set(noche ? '#ffb769' : vidrioDia.emissive);
    vidrio.emissiveIntensity = noche ? 0.55 : 1;
    vidrio.opacity = noche ? 0.55 : vidrioDia.opacity;
  }
  let activo = false, fondoNormal = null, sueloNormal = suelo.material.color.clone();
  const PASTO = new THREE.Color('#6f7f52');

  return {
    get activo() { return activo; },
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
        scene.environmentIntensity = 0.3;
        suelo.material.color.copy(PASTO);
        hemi.intensity = 0.55;
        sol.intensity = 3;
        sol.shadow.radius = 4;          // borde de sombra suave (PCF con radio)
        sol.shadow.bias = -0.0002;
        renderer.toneMappingExposure = 0.6;
        aplicarHora();
      } else {
        noche = false;
        foco.emissiveIntensity = 0.6;
        vidrio.emissive.copy(vidrioDia.emissive); vidrio.emissiveIntensity = 1; vidrio.opacity = vidrioDia.opacity;
        sol.color.copy(normal.solColor); hemi.color.copy(normal.hemiColor);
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
