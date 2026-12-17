/*
 * Clasifica la tarjeta gráfica por el texto que da WEBGL_debug_renderer_info y sugiere un modo 3D.
 * Solo sugiere: el usuario escoge. Integrada (Intel, Apple de gama baja, móviles) → Normal;
 * dedicada (NVIDIA GeForce/RTX/Quadro, AMD Radeon RX/Pro, Intel Arc) → Ultra.
 */
const DEDICADA = /nvidia|geforce|gtx|rtx|quadro|radeon\s*(rx|pro|r9|hd\s*7[89])|\brx\s*\d{3,4}|intel.*\barc\b|apple m\d (pro|max|ultra)/i;
const INTEGRADA = /intel|uhd|iris|hd graphics|radeon\s*(\(tm\)\s*)?graphics|vega \d+ graphics|apple|mali|adreno|powervr|swiftshader|llvmpipe|microsoft basic/i;

/** Nombre legible: quita el envoltorio de ANGLE, p. ej. «ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB Direct3D11 …)». */
export function nombreGPU(texto = '') {
  let t = texto.trim();
  const angle = t.match(/^ANGLE \((.*)\)$/i);
  if (angle) { const partes = angle[1].split(/,\s*/); t = partes.length > 1 ? partes[1] : partes[0]; }
  return t.replace(/\s*\(0x[0-9a-f]+\)/i, '').replace(/\s+(Direct3D|OpenGL|Vulkan|Metal).*$/i, '').replace(/\/PCIe.*$/i, '').trim();
}

/**
 * @param {string} texto renderer de WEBGL_debug_renderer_info (o gl.RENDERER)
 * @returns {{tipo:'dedicada'|'integrada'|'desconocida', sugerido:'normal'|'ultra', nombre:string}}
 */
export function clasificarGPU(texto = '') {
  const nombre = nombreGPU(texto);
  if (DEDICADA.test(nombre)) return { tipo: 'dedicada', sugerido: 'ultra', nombre };
  if (INTEGRADA.test(nombre)) return { tipo: 'integrada', sugerido: 'normal', nombre };
  return { tipo: 'desconocida', sugerido: 'normal', nombre };
}
