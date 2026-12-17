// Sugerencia de modo 3D según la tarjeta gráfica.
import { describe, it, expect } from 'vitest';
import { clasificarGPU, nombreGPU } from '../src/calc/gpu.js';

describe('clasificarGPU', () => {
  it('GTX 1060 con ANGLE → dedicada, sugiere Ultra', () => {
    const g = clasificarGPU('ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB (0x00001C03) Direct3D11 vs_5_0 ps_5_0, D3D11)');
    expect(g).toMatchObject({ tipo: 'dedicada', sugerido: 'ultra' });
    expect(g.nombre).toBe('NVIDIA GeForce GTX 1060 6GB');
  });
  it('Intel UHD 630 → integrada, sugiere Normal', () => {
    expect(clasificarGPU('ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E9B) Direct3D11 vs_5_0 ps_5_0, D3D11)'))
      .toMatchObject({ tipo: 'integrada', sugerido: 'normal' });
  });
  it('AMD Radeon RX 580 → dedicada; Radeon Graphics de un Ryzen → integrada', () => {
    expect(clasificarGPU('ANGLE (AMD, Radeon RX 580 Series Direct3D11 vs_5_0 ps_5_0, D3D11)').tipo).toBe('dedicada');
    expect(clasificarGPU('ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)').tipo).toBe('integrada');
  });
  it('RTX y Arc son dedicadas', () => {
    expect(clasificarGPU('NVIDIA GeForce RTX 3060/PCIe/SSE2').sugerido).toBe('ultra');
    expect(clasificarGPU('ANGLE (Intel, Intel(R) Arc(TM) A750 Graphics Direct3D11)').sugerido).toBe('ultra');
  });
  it('sin dato → desconocida, sugiere Normal (lo seguro)', () => {
    expect(clasificarGPU('')).toMatchObject({ tipo: 'desconocida', sugerido: 'normal' });
    expect(clasificarGPU('WebKit WebGL').sugerido).toBe('normal');
  });
  it('nombreGPU deja el texto tal cual si no viene de ANGLE', () => expect(nombreGPU('Mali-G78')).toBe('Mali-G78'));
});
