import * as THREE from 'three';

/** The night the 3D scenes stand in, the same deep blue as the painted places. For a <Canvas> that shows its page behind it. */
export const NIGHT_CSS = 'radial-gradient(120% 90% at 68% 0%, #22407a 0%, #14264d 42%, #0b1530 100%)';

/** How bright a scene built for daylight is shown at night: its own lights stay, so every colour and shadow keeps its place. */
export const NIGHT_EXPOSURE = 0.72;

/** The same night with a few stars, for a scene that fills its own background. Dispose it with the scene. */
export function nightBackground(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 640;
  const ctx = c.getContext('2d');
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, c.height);
    sky.addColorStop(0, '#101d3f'); sky.addColorStop(0.55, '#1b3364'); sky.addColorStop(1, '#0d1833');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(226,240,255,${0.25 + (i % 4) * 0.15})`;
      ctx.beginPath(); ctx.arc((i * 367) % c.width, (i * 151) % (c.height * 0.55), 0.8 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
