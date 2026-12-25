/**
 * The most a moving SVG may hold. Measured on 186 moving pictures at 175% screen scale (2026-12-25): those within these
 * numbers ran at 80 frames a second or more; the snow cloud (4320 keyframes) ran at 15 and slowed the whole page with it.
 */
export const LIGHT = { keyframes: 1500, shapes: 45000, blurs: 150 };

const count = (svg, what) => svg.match(what)?.length ?? 0;
/** What makes a moving SVG too heavy, in words. Empty when it is light enough. */
export function heavy(svg) {
  const has = { keyframes: count(svg, /@keyframes/g), shapes: count(svg, /<(?:path|polygon|polyline|circle|ellipse|rect|line)\b/g), blurs: count(svg, /filter="url/g) };
  return Object.keys(LIGHT).filter(k => has[k] > LIGHT[k]).map(k => `${has[k]} ${k}, over ${LIGHT[k]}`);
}
