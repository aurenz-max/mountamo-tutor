/* eslint-disable */
// Made by scripts/place-art.mjs from service/gen-display/artSource.ts. Change that file, never this one.
import React from 'react';
import { ART_PIECES } from '../service/gen-display/artPieces';

// ---------------------------------------------------------------------------------------------------------------
// The art kit (12-17). Everything is SVG in the svg's own viewBox units, and nothing here takes a pointer event
// unless the canvas puts its own handlers on it, so a scene never steals a tap from the child's things.
// ---------------------------------------------------------------------------------------------------------------
const ART_CSS = ''
  + '.lxaSpin{animation:lxaSpin 40s linear infinite}@keyframes lxaSpin{to{transform:rotate(360deg)}}'
  + '.lxaDrift{animation:lxaDrift 36s ease-in-out infinite alternate}@keyframes lxaDrift{to{transform:translateX(70px)}}'
  + '.lxaPulse{animation:lxaPulse 4s ease-in-out infinite alternate}@keyframes lxaPulse{from{opacity:.65}to{opacity:1}}'
  + '.lxaTwinkle{animation:lxaTwinkle 2.6s ease-in-out infinite alternate}@keyframes lxaTwinkle{from{opacity:.25}to{opacity:1}}'
  + '.lxaFly{animation:lxaFly 11s ease-in-out infinite}@keyframes lxaFly{0%,100%{transform:translate(0,0)}25%{transform:translate(-70px,-26px)}50%{transform:translate(-24px,-56px)}75%{transform:translate(48px,-22px)}}'
  + '.lxaWing{transform-box:fill-box;transform-origin:50% 100%;animation:lxaFlap .22s ease-in-out infinite alternate}@keyframes lxaFlap{to{transform:scaleY(.3)}}'
  + '.lxaBird{animation:lxaBird 26s linear infinite}@keyframes lxaBird{from{transform:translateX(-120px)}to{transform:translateX(820px)}}'
  + '.lxaFlapV{transform-box:fill-box;transform-origin:50% 50%;animation:lxaFlapV .5s ease-in-out infinite alternate}@keyframes lxaFlapV{to{transform:scaleY(-.6)}}'
  + '.lxaSnow{animation:lxaSnow 9s linear infinite}@keyframes lxaSnow{from{transform:translate(0,-40px)}to{transform:translate(30px,480px)}}'
  + '.lxaBubble{animation:lxaBubble 7s linear infinite}@keyframes lxaBubble{from{transform:translate(0,0);opacity:.8}to{transform:translate(12px,-460px);opacity:0}}'
  + '.lxaRain{animation:lxaRain .7s linear infinite}@keyframes lxaRain{from{transform:translate(0,-60px)}to{transform:translate(-14px,60px)}}'
  + '.lxaFirefly{animation:lxaFirefly 5s ease-in-out infinite alternate}@keyframes lxaFirefly{0%{opacity:.1;transform:translate(0,0)}50%{opacity:1}100%{opacity:.2;transform:translate(26px,-18px)}}'
  + '.lxaWave{animation:lxaWave 3.2s ease-in-out infinite alternate}@keyframes lxaWave{to{transform:translateX(-24px)}}'
  + '.lxaMote{animation:lxaMote 7s ease-in-out infinite alternate}@keyframes lxaMote{0%{opacity:0;transform:translate(0,0)}50%{opacity:.9}100%{opacity:0;transform:translate(18px,40px)}}'
  + '.lxaFloat{animation:lxaFloat 3s ease-in-out infinite alternate}@keyframes lxaFloat{from{transform:translateY(0)}to{transform:translateY(var(--lxa-amp,-8px))}}'
  + '.lxaSway{transform-box:fill-box;transform-origin:50% 100%;animation:lxaSway 3.4s ease-in-out infinite alternate}@keyframes lxaSway{from{transform:rotate(calc(var(--lxa-deg,4deg) * -1))}to{transform:rotate(var(--lxa-deg,4deg))}}'
  + '.lxaP{animation:lxaP .7s cubic-bezier(.15,.75,.3,1) forwards}@keyframes lxaP{0%{transform:translate(0,0) scale(.3);opacity:1}65%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:0}}'
  + '.lxaArc{animation:lxaArc .8s cubic-bezier(.3,.6,.6,1) forwards}@keyframes lxaArc{0%{transform:translate(0,0) scale(.5);opacity:1}45%{transform:translate(calc(var(--dx) * .6),var(--dy)) scale(1)}100%{transform:translate(var(--dx),calc(var(--dy) * -.3 + 24px)) scale(.8);opacity:0}}'
  + '.lxaUp{animation:lxaUp 1.3s ease-out forwards}@keyframes lxaUp{0%{transform:translate(0,0) scale(.3);opacity:0}20%{opacity:1;transform:translate(calc(var(--dx) * .2),-10px) scale(1)}100%{transform:translate(var(--dx),var(--dy)) scale(1.1);opacity:0}}'
  + '.lxaRing{transform-box:fill-box;transform-origin:50% 50%;animation:lxaRing .55s ease-out forwards}@keyframes lxaRing{0%{transform:scale(.3);opacity:.9}100%{transform:scale(1.5);opacity:0}}'
  + '@media (prefers-reduced-motion: reduce){.lxaSpin,.lxaDrift,.lxaFly,.lxaBird,.lxaSnow,.lxaWave,.lxaMote,.lxaFloat,.lxaSway,.lxaTwinkle,.lxaFirefly,.lxaPulse,.lxaRain,.lxaBubble{animation:none!important}}';

const lxaNone = { pointerEvents: 'none' };
/** A seeded random number, so a scene looks the same on every render and every play. */
function lxaRand(seed) { let s = (seed * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

/** The night every place stands in, and the look of a place on it: a deep fill, and a bright line of the same hue. By day the sky is a real, deep blue. */
const ART_NIGHT = '#0b1224';
const ART_TIME = {
  day: { sky: ['#0f4c9e', '#2474c6', '#69b1e6'], far: ['#3f86a6', '#2f6f92', '#245a7c'], farLine: '#a5dcef', mid: ['#2f8a5c', '#226e4c', '#18543d'], midLine: '#86e3b0', ground: ['#308a50', '#164a33'], line: '#9df0ab' },
  dusk: { sky: ['#130f30', '#47235f', '#a8506a'], far: ['#55336f', '#3d2658', '#251b3e'], farLine: '#d79be8', mid: ['#4a3a63', '#33294d', '#1e1c36'], midLine: '#b79be8', ground: ['#3f4c26', '#171f18'], line: '#d9cf6e' },
  night: { sky: ['#060a18', '#0a1430', '#162a56'], far: ['#1e2f5e', '#152247', '#0e1834'], farLine: '#6f8ad8', mid: ['#173a4e', '#102a3c', '#0b1c2c'], midLine: '#4fa3b8', ground: ['#12392f', '#08191b'], line: '#46a886' },
};
/** What the furniture of a place looks like in the light of the hour. */
const ART_LIGHT = { day: undefined, dusk: 'saturate(0.9) brightness(0.92)', night: 'brightness(0.72) saturate(0.85)' };
const lxaRgb = (c) => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || '')); if (!m) return null; const v = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]; return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)); };
/** One hex colour part of the way (0 to 1) to another. Anything that is not hex comes back as it is. */
function lxaMix(a, b, k) { const p = lxaRgb(a), q = lxaRgb(b); return p && q ? '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('') : a; }
/** The bright line of a colour's own hue. A grey, black or white takes pale slate. */
function lxaLine(c) {
  const p = lxaRgb(c); if (!p) return '#cbd5e1';
  const hi = Math.max(p[0], p[1], p[2]), lo = Math.min(p[0], p[1], p[2]);
  if (hi - lo < 24) return '#cbd5e1';
  return '#' + p.map((v) => Math.round(110 + ((v - lo) / (hi - lo)) * 145).toString(16).padStart(2, '0')).join('');
}
/** A line that glows: wide and faint under a crisp one. No blur, so it can move. */
function lxaGlowLine(d, c, o) { const k = o == null ? 1 : o; return React.createElement('g', { fill: "none", stroke: c, strokeLinejoin: "round", strokeLinecap: "round", style: lxaNone,}, React.createElement('path', { d: d, strokeWidth: "9", strokeOpacity: 0.12 * k,} ), React.createElement('path', { d: d, strokeWidth: "2", strokeOpacity: 0.85 * k,} )); }
/**
 * Art.Lit({ color, line, width, glow, children }): one shape in Lumina's look. The child is a plain <path>, <rect>, <circle>, <ellipse> or
 * <polygon> with no fill or stroke of its own; it gets its colour, a bright line of the same hue and a soft light round it.
 */
function ArtLit({ color, line, width, glow, children }) {
  const w = width || 2.4, ink = line || lxaLine(color), one = React.Children.only(children);
  return React.createElement('g', null, glow === false ? null : React.cloneElement(one, { id: undefined, fill: 'none', stroke: ink, strokeWidth: w + 6, strokeOpacity: 0.16, strokeLinejoin: 'round', style: lxaNone }), React.cloneElement(one, { fill: color, stroke: ink, strokeWidth: w, strokeLinejoin: 'round' }));
}

/** One modelled piece of scenery (qa/drawings/scenery), standing on (x, y), h units tall. */
function ArtPiece({ id, x, y, h, w }) {
  const p = ART_PIECES[id], H = h || (w * p.h) / p.w, W = w || (h * p.w) / p.h;
  return React.createElement('image', { href: p.src, x: x - W / 2, y: y - H, width: W, height: H, preserveAspectRatio: "none", style: lxaNone,} );
}


/** The shared gradients, filters and motion. Art.Scene draws it; draw it once yourself when you use pieces without a Scene. */
function ArtDefs() {
  const sky = (id, c) => React.createElement('linearGradient', { id: id, x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: c[0],} ), React.createElement('stop', { offset: "0.6", stopColor: c[1],} ), React.createElement('stop', { offset: "1", stopColor: c[2],} ));
  const two = (id, a, b, horiz) => React.createElement('linearGradient', { id: id, x1: "0", y1: "0", x2: horiz ? 1 : 0, y2: horiz ? 0 : 1,}, React.createElement('stop', { offset: "0", stopColor: a,} ), React.createElement('stop', { offset: "1", stopColor: b,} ));
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('defs', null
        , sky('lxaSkyDay', ART_TIME.day.sky), sky('lxaSkyDusk', ART_TIME.dusk.sky), sky('lxaSkyNight', ART_TIME.night.sky)
        , two('lxaGroundDay', ART_TIME.day.ground[0], ART_TIME.day.ground[1]), two('lxaGroundDusk', ART_TIME.dusk.ground[0], ART_TIME.dusk.ground[1]), two('lxaGroundNight', ART_TIME.night.ground[0], ART_TIME.night.ground[1])
        , two('lxaSnowGround', '#5f7aa6', '#24365c'), two('lxaSnowGroundDay', '#a9c4e6', '#6388ba'), two('lxaSand', '#8a6532', '#38291c'), two('lxaSea', '#136a96', '#0a3358')
        , ['day', 'dusk', 'night'].map(t => ['far', 'mid'].map(k => React.createElement('radialGradient', { key: t + k, id: 'lxaHill' + t + k, cx: "0.36", cy: "0", r: "0.85",}, React.createElement('stop', { offset: "0", stopColor: ART_TIME[t][k][0],} ), React.createElement('stop', { offset: "0.45", stopColor: ART_TIME[t][k][1],} ), React.createElement('stop', { offset: "1", stopColor: ART_TIME[t][k][2],} ))))
        , React.createElement('radialGradient', { id: "lxaHillSnow", cx: "0.36", cy: "0", r: "0.85",}, React.createElement('stop', { offset: "0", stopColor: "#4a6594",} ), React.createElement('stop', { offset: "0.45", stopColor: "#32496f",} ), React.createElement('stop', { offset: "1", stopColor: "#1d2d4e",} ))
        , React.createElement('radialGradient', { id: "lxaHillSnowDay", cx: "0.36", cy: "0", r: "0.85",}, React.createElement('stop', { offset: "0", stopColor: "#93b3da",} ), React.createElement('stop', { offset: "0.45", stopColor: "#779cca",} ), React.createElement('stop', { offset: "1", stopColor: "#587db0",} ))
        , React.createElement('radialGradient', { id: "lxaPool", cx: "0.5", cy: "0.5", r: "0.5",}, React.createElement('stop', { offset: "0", stopColor: "#dbeafe", stopOpacity: "0.1",} ), React.createElement('stop', { offset: "1", stopColor: "#fff", stopOpacity: "0",} ))
        , React.createElement('radialGradient', { id: "lxaDip", cx: "0.5", cy: "0.5", r: "0.5",}, React.createElement('stop', { offset: "0", stopColor: "#020617", stopOpacity: "0.4",} ), React.createElement('stop', { offset: "1", stopColor: "#020617", stopOpacity: "0",} ))
        , React.createElement('linearGradient', { id: "lxaEdge", x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: "#dbeafe", stopOpacity: "0.14",} ), React.createElement('stop', { offset: "1", stopColor: "#fff", stopOpacity: "0",} ))
        , React.createElement('radialGradient', { id: "lxaSunBall", cx: "0.36", cy: "0.3", r: "0.8",}, React.createElement('stop', { offset: "0", stopColor: "#fffbe0",} ), React.createElement('stop', { offset: "0.35", stopColor: "#ffe066",} ), React.createElement('stop', { offset: "0.8", stopColor: "#f9b61a",} ), React.createElement('stop', { offset: "1", stopColor: "#e8930c",} ))
        , React.createElement('linearGradient', { id: "lxaFolds", x1: "0", y1: "0", x2: "14", y2: "0", gradientUnits: "userSpaceOnUse", spreadMethod: "reflect",}, React.createElement('stop', { offset: "0", stopColor: "#fff", stopOpacity: "0.38",} ), React.createElement('stop', { offset: "0.45", stopColor: "#fff", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#000", stopOpacity: "0.28",} )), two('lxaMoonGround', '#3f4f70', '#1a2440')
        , React.createElement('linearGradient', { id: "lxaShade", x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: "#fff", stopOpacity: "0.28",} ), React.createElement('stop', { offset: "0.45", stopColor: "#fff", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#000", stopOpacity: "0.3",} ))
        , React.createElement('linearGradient', { id: "lxaCylinder", x1: "0", y1: "0", x2: "1", y2: "0",}, React.createElement('stop', { offset: "0", stopColor: "#000", stopOpacity: "0.25",} ), React.createElement('stop', { offset: "0.3", stopColor: "#fff", stopOpacity: "0.32",} ), React.createElement('stop', { offset: "0.55", stopColor: "#fff", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#000", stopOpacity: "0.32",} ))
        , React.createElement('radialGradient', { id: "lxaSheen", cx: "0.35", cy: "0.3", r: "0.8",}, React.createElement('stop', { offset: "0", stopColor: "#fff", stopOpacity: "0.6",} ), React.createElement('stop', { offset: "0.38", stopColor: "#fff", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#000", stopOpacity: "0.25",} ))
        , React.createElement('radialGradient', { id: "lxaGlow",}, React.createElement('stop', { offset: "0", stopColor: "#fef9c3", stopOpacity: "0.7",} ), React.createElement('stop', { offset: "0.45", stopColor: "#fbbf24", stopOpacity: "0.26",} ), React.createElement('stop', { offset: "1", stopColor: "#fde047", stopOpacity: "0",} ))
        , React.createElement('radialGradient', { id: "lxaMoonGlow",}, React.createElement('stop', { offset: "0", stopColor: "#e0e7ff", stopOpacity: "0.7",} ), React.createElement('stop', { offset: "1", stopColor: "#e0e7ff", stopOpacity: "0",} ))
        , React.createElement('radialGradient', { id: "lxaVignette", cx: "0.5", cy: "0.45", r: "0.78",}, React.createElement('stop', { offset: "0.72", stopColor: "#0f172a", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#0f172a", stopOpacity: "0.16",} ))
        , React.createElement('linearGradient', { id: "lxaBeam", x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: "#fde68a", stopOpacity: "0.16",} ), React.createElement('stop', { offset: "1", stopColor: "#fef08a", stopOpacity: "0",} ))
        , two('lxaWood', '#9a4a12', '#5a2a10'), two('lxaWoodLight', '#7d5430', '#432b1b'), two('lxaClay', '#c2410c', '#9a3412', true)
        , React.createElement('linearGradient', { id: "lxaClayRound", x1: "0", y1: "0", x2: "1", y2: "0",}, React.createElement('stop', { offset: "0", stopColor: "#c2410c",} ), React.createElement('stop', { offset: "0.35", stopColor: "#ea7a45",} ), React.createElement('stop', { offset: "1", stopColor: "#9a3412",} ))
        , two('lxaMetal', '#e2e8f0', '#64748b'), two('lxaWater', '#7dd3fc', '#0284c7'), two('lxaSoil', '#7c4a1e', '#3b1d08'), two('lxaGold', '#fde68a', '#d97706')
        , React.createElement('linearGradient', { id: "lxaGlass", x1: "0", y1: "0", x2: "1", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: "#fff", stopOpacity: "0.55",} ), React.createElement('stop', { offset: "0.5", stopColor: "#fff", stopOpacity: "0.08",} ), React.createElement('stop', { offset: "1", stopColor: "#fff", stopOpacity: "0.3",} ))
        , React.createElement('filter', { id: "lxaSoft", x: "-50%", y: "-50%", width: "200%", height: "200%",}, React.createElement('feGaussianBlur', { stdDeviation: "3",} ))
        , React.createElement('filter', { id: "lxaHaze", x: "-10%", y: "-10%", width: "120%", height: "120%",}, React.createElement('feGaussianBlur', { stdDeviation: "1.4",} ))
      )
      , React.createElement('style', null, ART_CSS)
    )
  );
}

const ART_FILL = { shade: 'url(#lxaShade)', sheen: 'url(#lxaSheen)', cylinder: 'url(#lxaCylinder)', glow: 'url(#lxaGlow)', wood: 'url(#lxaWood)', woodLight: 'url(#lxaWoodLight)', clay: 'url(#lxaClayRound)', metal: 'url(#lxaMetal)', glass: 'url(#lxaGlass)', water: 'url(#lxaWater)', soil: 'url(#lxaSoil)', gold: 'url(#lxaGold)', beam: 'url(#lxaBeam)' };
const ART_FILTER = { soft: 'url(#lxaSoft)', haze: 'url(#lxaHaze)' };

/** A rolling line of hills from x 0 to w: a path closed down to h. */
function lxaWave(y, amp, n, w, h, phase) {
  const step = w / n; let d = 'M 0 ' + y + ' Q ' + (step / 2) + ' ' + (y - amp * (phase ? -1 : 1)) + ' ' + step + ' ' + y;
  for (let i = 2; i <= n; i++) d += ' T ' + (step * i) + ' ' + y;
  return d + ' V ' + h + ' H 0 Z';
}

function ArtSky({ w, h, time }) {
  const t = time === 'night' ? 'Night' : time === 'dusk' ? 'Dusk' : 'Day';
  return React.createElement('rect', { width: w || 680, height: h || 440, fill: 'url(#lxaSky' + t + ')', style: lxaNone,} );
}

function ArtSun({ x, y, r }) {
  const R = r || 34;
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('circle', { cx: x, cy: y, r: R * 2.8, fill: "url(#lxaGlow)", className: "lxaPulse",} )
      , React.createElement('g', { className: "lxaSpin", style: { transformOrigin: x + 'px ' + y + 'px' },}
        , Array.from({ length: 12 }, (_, k) => React.createElement('path', { key: k, d: 'M ' + (x - R * 0.17) + ' ' + (y - R - 5) + ' Q ' + x + ' ' + (y - R - 9) + ' ' + (x + R * 0.17) + ' ' + (y - R - 5) + ' Q ' + (x + R * 0.08) + ' ' + (y - R - 16) + ' ' + x + ' ' + (y - R - (k % 2 ? 17 : 25)) + ' Q ' + (x - R * 0.08) + ' ' + (y - R - 16) + ' ' + (x - R * 0.17) + ' ' + (y - R - 5) + ' Z', fill: "url(#lxaSunBall)", transform: 'rotate(' + (k * 30) + ' ' + x + ' ' + y + ')',} ))
      )
      , React.createElement('circle', { cx: x, cy: y, r: R, fill: "url(#lxaSunBall)", stroke: "#fff3b0", strokeWidth: "2.2",} )
    )
  );
}

function ArtMoon({ x, y, r }) {
  const R = r || 28;
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('circle', { cx: x, cy: y, r: R * 2.6, fill: "url(#lxaMoonGlow)", className: "lxaPulse",} )
      , React.createElement('path', { d: 'M ' + x + ' ' + (y - R) + ' A ' + R + ' ' + R + ' 0 1 0 ' + (x + R * 0.95) + ' ' + (y + R * 0.3) + ' A ' + (R * 0.8) + ' ' + (R * 0.8) + ' 0 1 1 ' + x + ' ' + (y - R) + ' Z', fill: "#fef3c7", stroke: "#fde68a", strokeWidth: "2",} )
      , React.createElement('circle', { cx: x - R * 0.45, cy: y + R * 0.2, r: R * 0.12, fill: "#fde68a",} ), React.createElement('circle', { cx: x - R * 0.2, cy: y + R * 0.55, r: R * 0.08, fill: "#fde68a",} )
    )
  );
}

function ArtStars({ w, h, n, seed, dots }) {
  const rnd = lxaRand(seed || 7), W = w || 680, H = h || 260;
  return (
    React.createElement('g', { style: lxaNone,}
      , Array.from({ length: n || 26 }, (_, i) => {
        const x = rnd() * W, y = rnd() * H, r = 1.2 + rnd() * 2.2, big = r > 2.8 && !dots;
        return big
          ? React.createElement('path', { key: i, className: "lxaTwinkle", style: { animationDelay: (rnd() * 2.5).toFixed(2) + 's' }, d: 'M ' + x + ' ' + (y - r * 2.4) + ' L ' + (x + r * 0.6) + ' ' + (y - r * 0.6) + ' L ' + (x + r * 2.4) + ' ' + y + ' L ' + (x + r * 0.6) + ' ' + (y + r * 0.6) + ' L ' + x + ' ' + (y + r * 2.4) + ' L ' + (x - r * 0.6) + ' ' + (y + r * 0.6) + ' L ' + (x - r * 2.4) + ' ' + y + ' L ' + (x - r * 0.6) + ' ' + (y - r * 0.6) + ' Z', fill: "#fef9c3",} )
          : React.createElement('circle', { key: i, className: "lxaTwinkle", style: { animationDelay: (rnd() * 2.5).toFixed(2) + 's' }, cx: x, cy: y, r: r, fill: "#fff",} );
      })
    )
  );
}

function ArtCloud({ x, y, s, drift, opacity, tint }) {
  const k = s || 1;
  const body = React.createElement('g', { opacity: opacity == null ? 0.96 : opacity, style: tint && tint !== '#e2e8f0' ? { filter: 'sepia(0.35) saturate(1.6) hue-rotate(-50deg)' } : opacity == null || opacity > 0.5 ? { filter: 'brightness(1.2)' } : undefined,}, React.createElement(ArtPiece, { id: "cloud", x: x, y: y + 32 * k, w: 126 * k,} ));
  return React.createElement('g', { style: lxaNone,}, drift === false ? body : React.createElement('g', { className: "lxaDrift", style: { animationDuration: (30 + ((x * 7) % 20)) + 's' },}, body));
}

function ArtHills({ y, w, h, color, amp, n, phase, haze }) {
  const d = lxaWave(y, amp == null ? 30 : amp, n || 3, w || 680, h || 440, phase);
  return (
    React.createElement('g', { opacity: haze ? 0.8 : 1, filter: haze ? 'url(#lxaHaze)' : undefined, style: lxaNone,}
      , React.createElement('path', { d: d, fill: color ? lxaMix(color, ART_NIGHT, 0.62) : '#15493d',} )
      , React.createElement('path', { d: d, fill: "url(#lxaShade)", opacity: "0.4",} )
      , lxaGlowLine(d, color ? lxaLine(color) : '#5fd6a4', 0.7)
    )
  );
}

/** Rounded hills side by side along a ground line, each lit from the upper left, so they stand as solid mounds. */
function lxaMounds({ w, y, tall, n, fill, line, seed }) {
  const rnd = lxaRand(seed), step = w / n;
  return Array.from({ length: n + 1 }, (_, i) => { const rx = step * (0.72 + rnd() * 0.3), ry = tall * (0.72 + rnd() * 0.4); return { x: step * (i + (rnd() - 0.5) * 0.3), rx, ry }; })
    .sort((a, b) => b.ry - a.ry).map((m, i) => React.createElement('ellipse', { key: i, cx: m.x, cy: y + m.ry * 0.12, rx: m.rx, ry: m.ry * 1.12, fill: fill, stroke: line, strokeOpacity: "0.6", strokeWidth: "1.8",} ));
}

function ArtGrass({ x, y, w, n, color, seed }) {
  const rnd = lxaRand(seed || 3), N = color ? (n || Math.max(3, Math.round((w || 200) / 22))) : Math.max(2, Math.round((w || 200) / 46));
  if (!color) return React.createElement('g', { style: lxaNone,}, Array.from({ length: N }, (_, i) => React.createElement(ArtPiece, { key: i, id: "tuft", x: x + (i + 0.15 + rnd() * 0.7) * ((w || 200) / N), y: y + rnd() * 3, h: 12 + rnd() * 10,} )));
  return (
    React.createElement('g', { style: lxaNone, fill: color,}
      , Array.from({ length: N }, (_, i) => { const gx = x + (i + rnd() * 0.6) * ((w || 200) / N), hh = 9 + rnd() * 8; return React.createElement('path', { key: i, d: 'M ' + gx + ' ' + y + ' l 3 -' + hh + ' l 3 ' + hh + ' l 4 -' + (hh * 0.75) + ' l 2 ' + (hh * 0.75) + ' Z',} ); })
    )
  );
}

function ArtShadow({ x, y, w, h, opacity }) {
  // The light comes from the upper left: a dark core right under the thing, and a wider shade falling a little to the right.
  const W = (w || 80) / 2, H = h || 8, o = opacity == null ? 0.28 : opacity;
  return (
    React.createElement('g', { filter: "url(#lxaSoft)", fill: "#020617", style: lxaNone,}
      , React.createElement('ellipse', { cx: x + W * 0.1, cy: y + H * 0.15, rx: W * 1.06, ry: H * 1.15, opacity: Math.min(0.8, o * 1.5),} )
      , React.createElement('ellipse', { cx: x, cy: y, rx: W * 0.7, ry: H * 0.62, opacity: Math.min(0.8, o * 1.5),} )
    )
  );
}

function ArtGlow({ x, y, r, color, pulse }) {
  const id = 'lxaG' + String(color || 'warm').replace(/[^a-z0-9]/gi, '');
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('defs', null, React.createElement('radialGradient', { id: id,}, React.createElement('stop', { offset: "0", stopColor: color || '#fef08a', stopOpacity: "0.8",} ), React.createElement('stop', { offset: "1", stopColor: color || '#fef08a', stopOpacity: "0",} )))
      , React.createElement('circle', { cx: x, cy: y, r: r || 60, fill: 'url(#' + id + ')', className: pulse === false ? undefined : 'lxaPulse',} )
    )
  );
}

function ArtTree({ x, y, s, kind, sway }) {
  const k = s || 1, id = kind === 'pine' ? 'pine' : kind === 'apple' ? 'apple-tree' : 'tree';
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement(ArtShadow, { x: x + 6 * k, y: y - 1, w: 120 * k, h: 9 * k + 1,} )
      , React.createElement('g', { className: sway === false ? undefined : 'lxaSway', style: { '--lxa-deg': '0.8deg', animationDuration: (4 + (Math.abs(x) % 3)) + 's' },}, React.createElement(ArtPiece, { id: id, x: x, y: y + 3 * k, h: 208 * k,} ))
    )
  );
}

function ArtBush({ x, y, s, color, berries }) {
  const k = s || 1, own = color && !/^#(22c55e|16a34a|15803d|4ade80)$/i.test(color);
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement(ArtShadow, { x: x + 3 * k, y: y - 1, w: 96 * k, h: 7 * k,} )
      , React.createElement('g', { style: own ? { filter: 'saturate(0.85) brightness(1.08)' } : undefined,}, React.createElement(ArtPiece, { id: berries ? 'berry-bush' : 'bush', x: x, y: y + 3 * k, w: 104 * k,} ))
    )
  );
}

/** The modelled flowers, by kind and colour. Any other colour is painted, so a flower is always the colour asked for. */
const ART_FLOWERS = { 'daisy#f472b6': 'pink-daisy', 'daisy#ffffff': 'white-daisy', 'daisy#fff': 'white-daisy', 'tulip#fde047': 'yellow-tulip', 'tulip#fb7185': 'red-tulip', 'tulip#ef4444': 'red-tulip', 'tulip#c084fc': 'purple-tulip' };
function ArtFlower({ x, y, s, color, kind, sway }) {
  const made = ART_FLOWERS[(kind || 'daisy') + String(color || '#f472b6').toLowerCase()];
  if (made) return React.createElement('g', { className: sway === false ? undefined : 'lxaSway', style: { ...lxaNone, '--lxa-deg': '4deg', animationDuration: (2.6 + (Math.abs(x) % 2)) + 's' },}, React.createElement(ArtPiece, { id: made, x: x, y: y, h: 60 * (s || 1),} ));
  const k = s || 1, c = color || '#f472b6';
  const head = kind === 'tulip'
    ? React.createElement('path', { d: "M -11 -4 Q -14 -22 -6 -26 L 0 -16 L 6 -26 Q 14 -22 11 -4 Q 0 4 -11 -4 Z"                        , fill: c, stroke: "#0f172a", strokeOpacity: "0.2",} )
    : React.createElement('g', null, Array.from({ length: 8 }, (_, i) => React.createElement('ellipse', { key: i, cx: "0", cy: "-8", rx: "4.5", ry: "8", fill: c, transform: 'rotate(' + (i * 45) + ')',} )), React.createElement('circle', { r: "5", fill: "#fde047", stroke: "#ca8a04", strokeWidth: "1",} ));
  return (
    React.createElement('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + k + ')', style: lxaNone,}
      , React.createElement('g', { className: sway === false ? undefined : 'lxaSway', style: { '--lxa-deg': '5deg', animationDuration: (2.6 + (Math.abs(x) % 2)) + 's' },}
        , React.createElement('path', { d: "M 0 0 Q -3 -20 0 -40"       , stroke: "#16a34a", strokeWidth: "3.5", fill: "none", strokeLinecap: "round",} )
        , React.createElement('path', { d: "M 0 -16 Q 10 -24 14 -16 Q 8 -10 0 -16 Z"             , fill: "#22c55e",} )
        , React.createElement('g', { transform: "translate(0 -42)" ,}, head)
      )
    )
  );
}

function ArtFence({ x, y, w, color, h }) {
  const H = h || 64, id = !color || /^#(f|e)/i.test(color) ? 'white-fence' : 'wood-fence', p = ART_PIECES[id], W = w || 300, n = Math.max(1, Math.round(W / ((H * p.w) / p.h))), t = W / n;
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('rect', { x: x, y: y - 3, width: W, height: "6", fill: "#0f2318", opacity: "0.25", filter: "url(#lxaSoft)",} )
      , Array.from({ length: n }, (_, k) => React.createElement(ArtPiece, { key: k, id: id, x: x + (k + 0.5) * t, y: y, w: t + 0.8, h: H,} ))
    )
  );
}

function ArtRock({ x, y, s, color }) {
  const k = s || 1;
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement(ArtShadow, { x: x + 2 * k, y: y, w: 74 * k, h: 6 * k,} )
      , React.createElement('g', { style: color ? { filter: 'sepia(0.4) brightness(1.1)' } : undefined,}, React.createElement(ArtPiece, { id: "rock", x: x, y: y + 4 * k, w: 74 * k,} ))
    )
  );
}

const ART_PROPS = { plate: 'plate', cloth: 'cloth', nest: 'nest', hippo: 'hippo-eater', bear: 'bear-eater', bunny: 'bunny-eater', weed: 'pond-weed', 'bitten-weed': 'pond-weed-bitten', reeds: 'reeds', tuft: 'tuft' };
/** A modelled thing for the child's work to happen on or beside, standing on (x, y). */
function ArtProp({ kind, x, y, w, h }) {
  const id = ART_PROPS[kind];
  return id ? React.createElement(ArtPiece, { id: id, x: x, y: y, w: w, h: h || (w ? undefined : 100),} ) : null;
}

function ArtButterfly({ x, y, color }) {
  const c = color || '#c084fc';
  return (
    React.createElement('g', { className: "lxaFly", style: { ...lxaNone, animationDuration: (9 + (x % 5)) + 's' },}
      , React.createElement('g', { transform: 'translate(' + x + ' ' + y + ')',}
        , React.createElement('ellipse', { className: "lxaWing", cx: "-7", cy: "-4", rx: "8", ry: "10", fill: c,} ), React.createElement('ellipse', { className: "lxaWing", cx: "7", cy: "-4", rx: "8", ry: "10", fill: c,} )
        , React.createElement('ellipse', { className: "lxaWing", cx: "-7", cy: "-4", rx: "8", ry: "10", fill: "url(#lxaSheen)",} ), React.createElement('ellipse', { className: "lxaWing", cx: "7", cy: "-4", rx: "8", ry: "10", fill: "url(#lxaSheen)",} )
        , React.createElement('rect', { x: "-1.5", y: "-10", width: "3", height: "14", rx: "1.5", fill: "#3b0764",} )
      )
    )
  );
}

function ArtWindow({ x, y, w, h, time, curtains }) {
  const W2 = w || 140, H2 = h || 104, t = time || 'day', id = 'lxaWin' + Math.round(x) + '-' + Math.round(y);
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('defs', null, React.createElement('clipPath', { id: id,}, React.createElement('rect', { x: x, y: y, width: W2, height: H2,} )))
      , React.createElement('g', { clipPath: 'url(#' + id + ')',}
        , React.createElement('rect', { x: x, y: y, width: W2, height: H2, fill: 'url(#lxaSky' + (t === 'night' ? 'Night' : t === 'dusk' ? 'Dusk' : 'Day') + ')',} )
        , t === 'night' ? React.createElement('g', null, React.createElement(ArtMoon, { x: x + W2 * 0.7, y: y + H2 * 0.32, r: H2 * 0.16,} ), React.createElement('circle', { cx: x + W2 * 0.2, cy: y + H2 * 0.2, r: "2", fill: "#fff",} ), React.createElement('circle', { cx: x + W2 * 0.4, cy: y + H2 * 0.45, r: "1.6", fill: "#fff",} ), React.createElement('circle', { cx: x + W2 * 0.15, cy: y + H2 * 0.6, r: "1.8", fill: "#fff",} ))
          : React.createElement('g', null, React.createElement('circle', { cx: x + W2 * 0.72, cy: y + H2 * 0.35, r: H2 * 0.15, fill: "url(#lxaSunBall)",} ), React.createElement(ArtCloud, { x: x + W2 * 0.3, y: y + H2 * 0.3, s: 0.35,} ))
        , React.createElement('path', { d: 'M ' + x + ' ' + (y + H2 * 0.8) + ' Q ' + (x + W2 * 0.3) + ' ' + (y + H2 * 0.62) + ' ' + (x + W2 * 0.55) + ' ' + (y + H2 * 0.78) + ' T ' + (x + W2) + ' ' + (y + H2 * 0.74) + ' V ' + (y + H2) + ' H ' + x + ' Z', fill: 'url(#lxaHill' + t + 'mid)',} )
        , React.createElement('rect', { x: x, y: y, width: W2, height: H2, fill: "url(#lxaGlass)",} )
      )
      , React.createElement('rect', { x: x - 6, y: y - 3, width: W2 + 16, height: H2 + 14, rx: "6", fill: "none", stroke: "#0f172a", strokeOpacity: "0.22", strokeWidth: "11", filter: "url(#lxaSoft)",} )
      , React.createElement('rect', { x: x - 6, y: y - 6, width: W2 + 12, height: H2 + 12, rx: "6", fill: "none", stroke: "#22365e", strokeWidth: "11",} ), React.createElement('rect', { x: x - 12, y: y - 12, width: W2 + 24, height: H2 + 24, rx: "8", fill: "none", stroke: "#8fb4e8", strokeOpacity: "0.8", strokeWidth: "1.8",} ), React.createElement('rect', { x: x, y: y, width: W2, height: H2, rx: "2", fill: "none", stroke: "#8fb4e8", strokeOpacity: "0.8", strokeWidth: "1.8",} )
      , React.createElement('path', { d: 'M ' + (x + W2 / 2) + ' ' + y + ' V ' + (y + H2) + ' M ' + x + ' ' + (y + H2 / 2) + ' H ' + (x + W2), stroke: "#8fb4e8", strokeOpacity: "0.8", strokeWidth: "7",} ), React.createElement('path', { d: 'M ' + (x + W2 / 2) + ' ' + y + ' V ' + (y + H2) + ' M ' + x + ' ' + (y + H2 / 2) + ' H ' + (x + W2), stroke: "#22365e", strokeWidth: "4",} )
      , React.createElement('rect', { x: x - 14, y: y + H2 + 4, width: W2 + 28, height: "10", rx: "3", fill: "#22365e", stroke: "#8fb4e8", strokeOpacity: "0.8", strokeWidth: "1.8",} )
      , curtains !== false && [-1, 1].map(d => React.createElement('path', { key: d, d: d < 0 ? 'M ' + (x - 22) + ' ' + (y - 16) + ' H ' + (x + 14) + ' Q ' + (x - 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + 6) + ' ' + (y + H2 + 18) + ' H ' + (x - 22) + ' Z' : 'M ' + (x + W2 + 22) + ' ' + (y - 16) + ' H ' + (x + W2 - 14) + ' Q ' + (x + W2 + 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + W2 - 6) + ' ' + (y + H2 + 18) + ' H ' + (x + W2 + 22) + ' Z', fill: lxaMix(curtains || '#f472b6', ART_NIGHT, 0.5), stroke: lxaLine(curtains || '#f472b6'), strokeOpacity: "0.8", strokeWidth: "1.8",} ))
      , curtains !== false && [-1, 1].map(d => React.createElement('path', { key: 'f' + d, d: d < 0 ? 'M ' + (x - 22) + ' ' + (y - 16) + ' H ' + (x + 14) + ' Q ' + (x - 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + 6) + ' ' + (y + H2 + 18) + ' H ' + (x - 22) + ' Z' : 'M ' + (x + W2 + 22) + ' ' + (y - 16) + ' H ' + (x + W2 - 14) + ' Q ' + (x + W2 + 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + W2 - 6) + ' ' + (y + H2 + 18) + ' H ' + (x + W2 + 22) + ' Z', fill: "url(#lxaFolds)", opacity: "0.5",} ))
      , curtains !== false && React.createElement('rect', { x: x - 30, y: y - 22, width: W2 + 60, height: "8", rx: "4", fill: "url(#lxaWood)",} )
    )
  );
}

function ArtRug({ x, y, rx, ry, color }) {
  const c = color || '#a78bfa', X = rx || 220, Y = ry || 44, deep = lxaMix(c, ART_NIGHT, 0.6), ink = lxaLine(c);
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('ellipse', { cx: x, cy: y + 5, rx: X + 6, ry: Y + 5, fill: "#020617", opacity: "0.5", filter: "url(#lxaSoft)",} )
      , React.createElement('ellipse', { cx: x, cy: y, rx: X, ry: Y, fill: "none", stroke: ink, strokeOpacity: "0.14", strokeWidth: "9",} )
      , React.createElement('ellipse', { cx: x, cy: y, rx: X, ry: Y, fill: deep, stroke: ink, strokeOpacity: "0.85", strokeWidth: "2",} )
      , React.createElement('ellipse', { cx: x, cy: y, rx: X - 18, ry: Y - 9, fill: "none", stroke: ink, strokeOpacity: "0.45", strokeWidth: "2", strokeDasharray: "14 10" ,} )
      , React.createElement('ellipse', { cx: x, cy: y, rx: X * 0.5, ry: Y * 0.45, fill: ink, opacity: "0.08",} )
    )
  );
}

const ART_INDOOR = { room: 1, bedroom: 1, kitchen: 1 };

/**
 * A whole place, in layers, filling the svg. Children are drawn on the ground, above the scenery and below the vignette.
 * Art.Scene({ w, h, place, time, ground, sun, moon, clouds, life, decor, weather, wall, window, rug, front, children })
 */
function ArtScene({ w, h, place, time, ground, sun, moon, clouds, life, decor, weather, wall: wallColor, window: win, rug, front, vignette, seed, children }) {
  const W = w || 680, H = h || 440, P = place || 'meadow', indoor = !!ART_INDOOR[P], flat = P === 'table' || P === 'lawn';
  const rain = weather === 'rain' && !indoor && !flat, snowing = (P === 'snow' || weather === 'snow') && !indoor && !flat;
  const decorOn = decor !== false;
  const T = P === 'space' ? 'night' : (time || (P === 'bedroom' ? 'night' : 'day')), pal = ART_TIME[T] || ART_TIME.day;
  const G = ground == null ? Math.round(H * (indoor ? 0.6 : 0.72)) : ground;
  const tn = T === 'night' ? 'Night' : T === 'dusk' ? 'Dusk' : 'Day';
  const rnd = lxaRand(seed || (W + H));
  const clip = 'lxaClip' + W + 'x' + H;
  const showLife = life !== false;
  const showSun = sun !== false && !rain;
  const sunAt = sun && typeof sun === 'object' ? sun : { x: W - 82, y: 68 };
  const cloudN = clouds == null ? 2 : Number(clouds) || 0;

  let back;
  if (indoor) {
    // A wall keeps a breath of its colour, deep enough that the child's things stand out from it.
    const own = wallColor || (P === 'kitchen' ? '#2dd4bf' : P === 'bedroom' ? '#818cf8' : '#60a5fa'), hour = T === 'day' ? 0.8 : 0.88, wall = [lxaMix(own, ART_NIGHT, hour), lxaMix(own, ART_NIGHT, hour + 0.07)], ink = lxaMix(lxaLine(own), ART_NIGHT, 0.45);
    const winAt = win === false ? null : (win && typeof win === 'object' ? win : { x: (typeof win === 'number' ? win : W / 2) - 70, y: 26, w: 140, h: 104 });
    const vpX = W / 2, vpY = G - 260;
    back = (
      React.createElement('g', { style: lxaNone,}
        , React.createElement('defs', null, React.createElement('linearGradient', { id: 'lxaWall' + P, x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: wall[0],} ), React.createElement('stop', { offset: "1", stopColor: wall[1],} )))
        , React.createElement('rect', { width: W, height: G, fill: 'url(#lxaWall' + P + ')',} )
        , React.createElement('rect', { width: W, height: G, fill: "url(#lxaShade)", opacity: "0.4",} )
        , React.createElement('ellipse', { cx: W * 0.36, cy: G * 0.3, rx: W * 0.5, ry: G * 0.7, fill: "url(#lxaPool)",} )
        , P === 'kitchen'
          ? React.createElement('g', { fill: "none", stroke: ink, strokeOpacity: "0.5", strokeWidth: "1.4",}, Array.from({ length: Math.ceil(W / 170) + 1 }, (_, i) => React.createElement('g', { key: i,}, React.createElement('rect', { x: i * 170 - 70, y: G - 92, width: "158", height: "76", rx: "3",} ), React.createElement('rect', { x: i * 170 - 58, y: G - 80, width: "134", height: "52", rx: "2", strokeOpacity: "0.3",} ), React.createElement('circle', { cx: i * 170 + 66, cy: G - 86, r: "3",} ))), React.createElement('path', { d: 'M 0 ' + (G - 98) + ' H ' + W + ' M 0 ' + (G - 106) + ' H ' + W,} ))
          : P === 'bedroom'
          ? Array.from({ length: Math.ceil(W / 88) * Math.ceil(G / 84) }, (_, i) => { const cols = Math.ceil(W / 88), r = Math.floor(i / cols), px = (i % cols) * 88 + (r % 2 ? 60 : 24), py = r * 84 + 30; return py > G - 20 ? null : React.createElement('path', { key: i, transform: 'translate(' + px + ' ' + py + ')', d: "M 0 -6 L 2 -2 L 6 0 L 2 2 L 0 6 L -2 2 L -6 0 L -2 -2 Z"                        , fill: ink, opacity: "0.55",} ); })
          : React.createElement('g', { fill: "none", stroke: ink, strokeOpacity: "0.4", strokeWidth: "1.4",}, Array.from({ length: Math.ceil(W / 170) + 1 }, (_, i) => React.createElement('rect', { key: i, x: i * 170 - 76, y: G - 84, width: "152", height: "58", rx: "3",} )), React.createElement('path', { d: 'M 0 ' + (G - 98) + ' H ' + W,} ))
        , winAt && T === 'day' && React.createElement('path', { d: 'M ' + winAt.x + ' ' + (winAt.y + winAt.h) + ' L ' + (winAt.x + winAt.w) + ' ' + (winAt.y + winAt.h) + ' L ' + (winAt.x + winAt.w + 90) + ' ' + (G + 90) + ' L ' + (winAt.x - 40) + ' ' + (G + 90) + ' Z', fill: "url(#lxaBeam)", className: "lxaPulse",} )
        , winAt && React.createElement(ArtWindow, { x: winAt.x, y: winAt.y, w: winAt.w, h: winAt.h, time: T, curtains: P === 'kitchen' ? '#fb7185' : P === 'bedroom' ? '#a78bfa' : '#f472b6',} )
        , React.createElement('path', { d: 'M 0 ' + G + ' H ' + W + ' V ' + H + ' H 0 Z', fill: "#0e1c38",} )
        , React.createElement('ellipse', { cx: W / 2, cy: G + (H - G) * 0.5, rx: W * 0.55, ry: (H - G) * 0.6, fill: "url(#lxaPool)",} )
        , React.createElement('g', { stroke: "#7ea6e0", strokeOpacity: "0.2", strokeWidth: "1.6",}
          , [0.12, 0.3, 0.55, 0.85].map((f, r) => Array.from({ length: 11 }, (_, i) => { const f0 = [0, 0.12, 0.3, 0.55][r], at = (n, g) => vpX + (n - 5) * (W / 7) * ((G + (H - G) * g - vpY) / (H - vpY)); return P === 'kitchen' || (i + r) % 2 ? React.createElement('path', { key: r + '-' + i, d: 'M ' + at(i, f) + ' ' + (G + (H - G) * f) + ' H ' + at(i + 1, f),} ) : null; }))
          , Array.from({ length: 13 }, (_, i) => { const bx = (i - 6) * (W / 7) + vpX, tx = vpX + (bx - vpX) * ((G - vpY) / (H - vpY)); return React.createElement('path', { key: i, d: 'M ' + tx + ' ' + G + ' L ' + bx + ' ' + H,} ); })
        )
        , React.createElement('rect', { y: G - 12, width: W, height: "14", fill: "#13244a",} ), React.createElement('path', { d: 'M 0 ' + (G - 12) + ' H ' + W + ' M 0 ' + (G + 2) + ' H ' + W, stroke: "#7ea6e0", strokeOpacity: "0.55", strokeWidth: "1.8",} )
        , winAt && T === 'day' && showLife && [0, 1, 2, 3].map(i => React.createElement('circle', { key: i, className: "lxaMote", style: { animationDelay: (i * 1.6) + 's' }, cx: winAt.x + 20 + i * 34, cy: winAt.y + winAt.h + 30 + (i % 2) * 40, r: "2", fill: "#fff",} ))
        , rug && React.createElement(ArtRug, { x: W / 2, y: G + (H - G) * 0.55, rx: W * 0.36, ry: (H - G) * 0.3, color: typeof rug === 'string' ? rug : (P === 'bedroom' ? '#a78bfa' : '#f472b6'),} )
      )
    );
  } else if (flat) {
    // Seen from above: a wooden tabletop, or a lawn. No sky; things lie anywhere on it.
    back = P === 'table'
      ? React.createElement('g', { style: lxaNone,}
          , React.createElement('rect', { width: W, height: H, fill: "#241a22",} )
          , Array.from({ length: Math.ceil(H / 56) }, (_, i) => React.createElement('g', { key: i,}, React.createElement('rect', { y: i * 56, width: W, height: "56", fill: i % 2 ? '#2c1f22' : '#332425',} ), React.createElement('path', { d: 'M 0 ' + (i * 56 + 20) + ' Q ' + (W * 0.3) + ' ' + (i * 56 + 12 + (i % 3) * 6) + ' ' + (W * 0.6) + ' ' + (i * 56 + 24) + ' T ' + W + ' ' + (i * 56 + 18), stroke: "#d99a5b", strokeOpacity: "0.16", strokeWidth: "1.6", fill: "none",} ), React.createElement('path', { d: 'M 0 ' + (i * 56 + 56) + ' H ' + W, stroke: "#d99a5b", strokeOpacity: "0.4", strokeWidth: "1.6",} )))
          , React.createElement('ellipse', { cx: W * 0.5, cy: H * 0.45, rx: W * 0.6, ry: H * 0.6, fill: "url(#lxaPool)",} )
        )
      : React.createElement('g', { style: lxaNone,}
          , React.createElement('rect', { width: W, height: H, fill: "#113a2b",} ), React.createElement('ellipse', { cx: W / 2, cy: H / 2, rx: W * 0.7, ry: H * 0.75, fill: "url(#lxaPool)",} )
          , Array.from({ length: 90 }, (_, i) => { const x = rnd() * W, y = rnd() * H; return React.createElement('path', { key: i, d: 'M ' + x + ' ' + y + ' l 3 -9 l 3 9 l 3 -7 l 2 7', fill: "none", stroke: i % 3 ? '#3f9a5c' : '#7be38f', strokeWidth: "1.4", opacity: "0.45",} ); })
          , Array.from({ length: 12 }, (_, i) => React.createElement('ellipse', { key: 'p' + i, cx: rnd() * W, cy: rnd() * H, rx: 30 + rnd() * 40, ry: 14 + rnd() * 16, fill: i % 2 ? 'url(#lxaPool)' : 'url(#lxaDip)', opacity: "0.6",} ))
          , decorOn && [[0.04, 0.08], [0.95, 0.1], [0.06, 0.92], [0.93, 0.9], [0.5, 0.05]].map(([fx, fy], i) => React.createElement('g', { key: 'd' + i, transform: 'translate(' + (W * fx) + ' ' + (H * fy) + ')',}, Array.from({ length: 6 }, (_, k) => React.createElement('ellipse', { key: k, cx: "0", cy: "-6", rx: "3.5", ry: "6", fill: "#fff", transform: 'rotate(' + (k * 60) + ')',} )), React.createElement('circle', { r: "3.5", fill: "#fde047",} )))
          , React.createElement('ellipse', { cx: W * 0.35, cy: H * 0.25, rx: W * 0.7, ry: H * 0.7, fill: "url(#lxaPool)", opacity: "0.7",} )
        );
  } else if (P === 'underwater') {
    // Under the sea: light from the surface, rays, a sand floor at ground, weed that sways, bubbles that rise.
    back = (
      React.createElement('g', { style: lxaNone,}
        , React.createElement('defs', null, React.createElement('linearGradient', { id: "lxaDeep", x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: "#136a96",} ), React.createElement('stop', { offset: "0.5", stopColor: "#0c3f69",} ), React.createElement('stop', { offset: "1", stopColor: "#0a2244",} )))
        , React.createElement('rect', { width: W, height: H, fill: "url(#lxaDeep)",} )
        , React.createElement('path', { d: 'M 0 10 Q ' + (W * 0.25) + ' 0 ' + (W * 0.5) + ' 10 T ' + W + ' 10 V 0 H 0 Z', fill: "#e0f2fe", opacity: "0.6",} )
        , React.createElement('g', { className: "lxaPulse",}, [0.12, 0.3, 0.52, 0.74, 0.9].map((f, i) => React.createElement('path', { key: f, d: 'M ' + (W * f) + ' 0 L ' + (W * f + 40 + i * 6) + ' 0 L ' + (W * f + 120) + ' ' + G + ' L ' + (W * f + 60) + ' ' + G + ' Z', fill: "#7dd3fc", opacity: 0.05 + (i % 2) * 0.03,} )))
        , React.createElement('path', { d: 'M 0 ' + G + ' Q ' + (W * 0.3) + ' ' + (G - 14) + ' ' + (W * 0.6) + ' ' + G + ' T ' + W + ' ' + (G - 4) + ' V ' + H + ' H 0 Z', fill: "url(#lxaSand)",} )
        , lxaGlowLine('M 0 ' + G + ' Q ' + (W * 0.3) + ' ' + (G - 14) + ' ' + (W * 0.6) + ' ' + G + ' T ' + W + ' ' + (G - 4), '#f0c67a', 0.8)
        , [0.08, 0.2, 0.62, 0.93].map((f, i) => React.createElement(ArtRock, { key: f, x: W * f, y: G + 16 + (i % 2) * 10, s: 0.5 + (i % 2) * 0.2, color: "#a8a29e",} ))
        , decorOn && [0.04, 0.15, 0.27, 0.71, 0.84, 0.96].map((f, i) => React.createElement('g', { key: 'w' + f, className: "lxaSway", style: { '--lxa-deg': '6deg', animationDuration: (2.6 + i * 0.4) + 's' },}, React.createElement('path', { d: 'M ' + (W * f) + ' ' + (G + 12) + ' q -14 -30 0 -60 q 14 -30 0 -' + (40 + (i % 3) * 18), stroke: i % 2 ? '#2f7d3a' : '#4a9a3c', strokeWidth: "9", fill: "none", strokeLinecap: "round",} ), React.createElement('path', { d: 'M ' + (W * f) + ' ' + (G + 12) + ' q -14 -30 0 -60 q 14 -30 0 -' + (40 + (i % 3) * 18), transform: "translate(-1.8 0)" , stroke: "#c8f08e", strokeOpacity: "0.6", strokeWidth: "2.6", fill: "none", strokeLinecap: "round",} )))
        , showLife && Array.from({ length: 10 }, (_, i) => React.createElement('circle', { key: 'b' + i, className: "lxaBubble", style: { animationDelay: (-rnd() * 6).toFixed(2) + 's', animationDuration: (5 + rnd() * 4).toFixed(1) + 's' }, cx: rnd() * W, cy: G, r: 3 + rnd() * 5, fill: "none", stroke: "#e0f2fe", strokeWidth: "2", opacity: "0.8",} ))
      )
    );
  } else if (P === 'space') {
    back = (
      React.createElement('g', { style: lxaNone,}
        , React.createElement('rect', { width: W, height: H, fill: "url(#lxaSkyNight)",} )
        , React.createElement(ArtStars, { w: W, h: G, n: 46, seed: seed || 11, dots: !decorOn,} )
        , decorOn && React.createElement('g', null
          , React.createElement('circle', { cx: W * 0.18, cy: H * 0.22, r: "34", fill: "#c2541a", stroke: "#fdba74", strokeWidth: "2",} ), React.createElement('circle', { cx: W * 0.18, cy: H * 0.22, r: "34", fill: "url(#lxaSheen)",} )
          , React.createElement('ellipse', { cx: W * 0.18, cy: H * 0.22, rx: "56", ry: "12", fill: "none", stroke: "#fde68a", strokeWidth: "4", transform: 'rotate(-18 ' + (W * 0.18) + ' ' + (H * 0.22) + ')',} )
        )
        , React.createElement(ArtHills, { y: G, w: W, h: H, color: "url(#lxaMoonGround)", amp: 10, n: 4,} )
        , [[0.2, 14], [0.55, 10], [0.8, 18]].map(([f, r]) => React.createElement('ellipse', { key: f, cx: W * f, cy: G + (H - G) * 0.5, rx: r * 2, ry: r * 0.6, fill: "#121b33", stroke: "#cbd5e1", strokeOpacity: "0.4", strokeWidth: "1.5", opacity: "0.8",} ))
      )
    );
  } else {
    const groundFill = P === 'snow' ? 'url(#lxaSnowGround' + (T === 'day' ? 'Day' : '') + ')' : P === 'beach' ? 'url(#lxaSand)' : 'url(#lxaGround' + tn + ')';
    const lit = { filter: ART_LIGHT[T] };
    back = (
      React.createElement('g', { style: lxaNone,}
        , React.createElement(ArtSky, { w: W, h: H, time: T,} )
        , T === 'night' && React.createElement(ArtStars, { w: W, h: G - 60, seed: seed || 5,} )
        , T === 'night' ? (moon !== false && React.createElement(ArtMoon, { x: (moon && moon.x) || W - 90, y: (moon && moon.y) || 70,} ))
          : showSun && React.createElement(ArtSun, { x: sunAt.x, y: sunAt.y, r: T === 'dusk' ? 40 : 34,} )
        , rain && React.createElement('rect', { width: W, height: H, fill: "#334155", opacity: "0.5",} )
        , !rain && Array.from({ length: cloudN }, (_, i) => React.createElement(ArtCloud, { key: i, x: 70 + ((i * 0.37 + rnd() * 0.2) % 1) * (W - 260), y: 46 + (i % 2) * 34, s: 0.8 + (i % 2) * 0.25, opacity: T === 'night' ? 0.25 : 0.95, tint: T === 'dusk' ? '#f9a8d4' : rain ? '#64748b' : undefined,} ))
        , rain && Array.from({ length: 3 }, (_, i) => React.createElement('g', { key: 'rc' + i, style: { filter: 'brightness(0.62) saturate(1.4)' },}, React.createElement(ArtPiece, { id: "cloud", x: W * (0.12 + i * 0.36), y: 64 + (i % 2) * 18, w: 150,} )))
        , showLife && T === 'day' && P !== 'snow' && !rain && React.createElement('g', { className: "lxaBird", style: { animationDuration: '30s' },}, [0, 1].map(i => React.createElement('path', { key: i, className: "lxaFlapV", d: 'M ' + (i * 26) + ' ' + (110 + i * 12) + ' q 6 -7 12 0 q 6 -7 12 0', stroke: "#cbd5e1", strokeWidth: "2", fill: "none", strokeLinecap: "round",} )))
        , P === 'beach'
          ? React.createElement('g', null
              , React.createElement('rect', { y: G - 46, width: W, height: "50", fill: "url(#lxaSea)",} ), lxaGlowLine('M 0 ' + (G - 46) + ' H ' + W, '#38bdf8', 0.7)
              , React.createElement('g', { className: "lxaWave",}, Array.from({ length: Math.ceil(W / 60) + 2 }, (_, i) => React.createElement('path', { key: i, d: 'M ' + (i * 60) + ' ' + (G - 24) + ' q 15 -8 30 0 t 30 0', stroke: "#67e8f9", strokeWidth: "2.2", fill: "none", opacity: "0.75",} )))
              , React.createElement('path', { d: 'M 0 ' + (G + 4) + ' Q ' + (W * 0.3) + ' ' + (G - 10) + ' ' + (W * 0.6) + ' ' + (G + 2) + ' T ' + W + ' ' + (G - 2) + ' V ' + (G + 8) + ' H 0 Z', fill: "#a5e8f7", opacity: "0.55",} )
            )
          : React.createElement('g', null
              , React.createElement('g', { filter: "url(#lxaHaze)", opacity: "0.9",}, lxaMounds({ w: W, y: G + 6, tall: Math.min(G * 0.62, 92), n: 3, fill: P === 'snow' ? 'url(#lxaHillSnow' + (T === 'day' ? 'Day' : '') + ')' : 'url(#lxaHill' + T + 'far)', line: P === 'snow' ? '#c7dcff' : pal.farLine, seed: 3 }))
              , lxaMounds({ w: W, y: G + 6, tall: Math.min(G * 0.36, 52), n: 4, fill: P === 'snow' ? 'url(#lxaHillSnow' + (T === 'day' ? 'Day' : '') + ')' : 'url(#lxaHill' + T + 'mid)', line: P === 'snow' ? '#c7dcff' : pal.midLine, seed: 8 })
            )
        , React.createElement('g', { style: lit,}
        , P === 'forest' && [0.06, 0.2, 0.33, 0.68, 0.8, 0.94].map((f, i) => React.createElement(ArtTree, { key: f, x: W * f, y: G - 14 + (i % 2) * 8, s: 0.55 + (i % 3) * 0.08, kind: i % 2 ? 'round' : 'pine',} ))
        , P === 'park' && [0.08, 0.92].map((f, i) => React.createElement(ArtTree, { key: f, x: W * f, y: G + 6, s: 0.8, kind: i && decorOn ? 'apple' : 'round',} ))
        , P === 'farm' && React.createElement('g', null
          , React.createElement(ArtPiece, { id: "barn", x: W * 0.15, y: G + 1, h: Math.min(G * 0.86, 124),} )
          , React.createElement(ArtFence, { x: W * 0.3, y: G + 1, w: W * 0.72, color: "#d6a36a", h: 42,} )
        )
        , P === 'garden' && React.createElement(ArtFence, { x: W * 0.02, y: G + 2, w: W * 0.96, h: 56,} )
        )
        , React.createElement('path', { d: 'M 0 ' + G + ' Q ' + (W * 0.25) + ' ' + (G - 8) + ' ' + (W * 0.5) + ' ' + G + ' T ' + W + ' ' + G + ' V ' + H + ' H 0 Z', fill: groundFill,} )
        , React.createElement('path', { d: 'M 0 ' + G + ' Q ' + (W * 0.25) + ' ' + (G - 8) + ' ' + (W * 0.5) + ' ' + G + ' T ' + W + ' ' + G + ' V ' + (G + 34) + ' H 0 Z', fill: "url(#lxaEdge)",} )
        , lxaGlowLine('M 0 ' + G + ' Q ' + (W * 0.25) + ' ' + (G - 8) + ' ' + (W * 0.5) + ' ' + G + ' T ' + W + ' ' + G, P === 'snow' ? '#dbe8ff' : P === 'beach' ? '#f0c67a' : pal.line)
        , React.createElement('ellipse', { cx: W * 0.32, cy: G + (H - G) * 0.36, rx: W * 0.52, ry: (H - G) * 0.42, fill: "url(#lxaPool)", opacity: T === 'day' ? 0.9 : 0.35,} )
        , [[0.1, 0.8, 0.3], [0.66, 0.95, 0.44]].map(([fx, fy, fr]) => React.createElement('ellipse', { key: fx, cx: W * fx, cy: G + (H - G) * fy, rx: W * fr, ry: (H - G) * 0.2, fill: "url(#lxaDip)", opacity: P === 'snow' || P === 'beach' ? 0.25 : 0.5,} ))
        , React.createElement('g', { style: lit,}
        , decorOn && (P === 'meadow' || P === 'garden' || P === 'park') && [0.05, 0.16, 0.85, 0.95].map((f, i) => React.createElement(ArtFlower, { key: f, x: W * f, y: G + 22 + (i % 2) * 14, s: 0.8, color: ['#f472b6', '#fde047', '#ffffff', '#fb7185'][i], kind: i % 2 ? 'tulip' : 'daisy',} ))
        , P !== 'snow' && P !== 'beach' && React.createElement(ArtGrass, { x: 0, y: H + 2, w: W, seed: seed || 9,} )
        )
        , showLife && decorOn && T === 'day' && P !== 'snow' && P !== 'beach' && !rain && React.createElement(ArtButterfly, { x: W * 0.7, y: G - 90,} )
        , showLife && T === 'night' && Array.from({ length: 7 }, (_, i) => React.createElement('circle', { key: i, className: "lxaFirefly", style: { animationDelay: (i * 0.7) + 's' }, cx: 40 + rnd() * (W - 80), cy: G - 40 + rnd() * 80, r: "3", fill: "#fef08a",} ))
      )
    );
  }

  return (
    React.createElement('g', null
      , React.createElement(ArtDefs, null )
      , React.createElement('defs', null, React.createElement('clipPath', { id: clip,}, React.createElement('rect', { width: W, height: H, rx: "14",} )))
      , React.createElement('rect', { width: W, height: H, fill: ART_NIGHT, style: lxaNone,} )
      , React.createElement('g', { clipPath: 'url(#' + clip + ')',}
        , back
        , children
        , rain && React.createElement('g', { style: lxaNone,}, Array.from({ length: 46 }, (_, i) => React.createElement('path', { key: i, className: "lxaRain", style: { animationDelay: (-rnd()).toFixed(2) + 's' }, d: 'M ' + (rnd() * (W + 40)) + ' ' + (rnd() * H) + ' l -5 16', stroke: "#e0f2fe", strokeOpacity: "0.7", strokeWidth: "2.2", strokeLinecap: "round",} )))
        , snowing && React.createElement('g', { style: lxaNone,}, Array.from({ length: 22 }, (_, i) => React.createElement('circle', { key: i, className: "lxaSnow", style: { animationDelay: (-rnd() * 9).toFixed(2) + 's', animationDuration: (7 + rnd() * 5).toFixed(1) + 's' }, cx: rnd() * W, cy: "0", r: 2 + rnd() * 2.5, fill: "#fff", opacity: "0.9",} )))
        , front && !indoor && !flat && P !== 'underwater' && P !== 'snow' && P !== 'beach' && P !== 'space' && React.createElement('g', { style: { filter: ART_LIGHT[T] },}, React.createElement(ArtGrass, { x: -6, y: H + 3, w: W + 12, seed: (seed || 1) + 4,} ))
        , vignette !== false && React.createElement('rect', { width: W, height: H, fill: "url(#lxaVignette)", style: lxaNone,} )
      )
    )
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Juice: the world's reply to what the child just did. Each plays once when its play value changes (a count, a time,
// a tap number), and not on the first render while play is null, false or 0.
// ---------------------------------------------------------------------------------------------------------------
const ART_BURSTS = {
  pop: { n: 10, dist: 64, anim: 'lxaP', ring: true, shape: 'dot' },
  sparkle: { n: 9, dist: 74, anim: 'lxaP', shape: 'star' },
  dust: { n: 8, dist: 46, anim: 'lxaP', shape: 'puff', flat: true },
  splash: { n: 11, dist: 58, anim: 'lxaArc', shape: 'drop', up: true },
  hearts: { n: 5, dist: 90, anim: 'lxaUp', shape: 'heart', up: true },
  notes: { n: 4, dist: 96, anim: 'lxaUp', shape: 'note', up: true },
  leaves: { n: 7, dist: 70, anim: 'lxaArc', shape: 'leaf', up: true },
};
const ART_BURST_COLOR = { pop: '#7dd3fc', sparkle: '#fde047', dust: '#e7d3b5', splash: '#38bdf8', hearts: '#fb7185', notes: '#818cf8', leaves: '#4ade80' };

function lxaShape(shape, c, r) {
  if (shape === 'star') return React.createElement('path', { d: 'M 0 ' + (-r * 1.6) + ' L ' + (r * 0.45) + ' ' + (-r * 0.45) + ' L ' + (r * 1.6) + ' 0 L ' + (r * 0.45) + ' ' + (r * 0.45) + ' L 0 ' + (r * 1.6) + ' L ' + (-r * 0.45) + ' ' + (r * 0.45) + ' L ' + (-r * 1.6) + ' 0 L ' + (-r * 0.45) + ' ' + (-r * 0.45) + ' Z', fill: c,} );
  if (shape === 'puff') return React.createElement('circle', { r: r * 1.6, fill: c, opacity: "0.75",} );
  if (shape === 'drop') return React.createElement('path', { d: 'M 0 ' + (-r * 1.4) + ' Q ' + r + ' 0 0 ' + r + ' Q ' + (-r) + ' 0 0 ' + (-r * 1.4) + ' Z', fill: c,} );
  if (shape === 'heart') return React.createElement('path', { d: 'M 0 ' + (r * 1.2) + ' C ' + (-r * 2.4) + ' ' + (-r * 0.4) + ' ' + (-r * 0.8) + ' ' + (-r * 2) + ' 0 ' + (-r * 0.6) + ' C ' + (r * 0.8) + ' ' + (-r * 2) + ' ' + (r * 2.4) + ' ' + (-r * 0.4) + ' 0 ' + (r * 1.2) + ' Z', fill: c,} );
  if (shape === 'note') return React.createElement('g', { fill: c,}, React.createElement('ellipse', { cx: "0", cy: "0", rx: r * 0.9, ry: r * 0.7, transform: "rotate(-20)",} ), React.createElement('rect', { x: r * 0.6, y: -r * 3, width: r * 0.35, height: r * 3,} ), React.createElement('path', { d: 'M ' + (r * 0.6) + ' ' + (-r * 3) + ' q ' + (r * 1.4) + ' ' + (r * 0.5) + ' ' + (r * 1.2) + ' ' + (r * 1.6), stroke: c, strokeWidth: r * 0.35, fill: "none",} ));
  if (shape === 'leaf') return React.createElement('path', { d: 'M 0 ' + (-r * 1.5) + ' Q ' + (r * 1.2) + ' 0 0 ' + (r * 1.5) + ' Q ' + (-r * 1.2) + ' 0 0 ' + (-r * 1.5) + ' Z', fill: c,} );
  return React.createElement('circle', { r: r, fill: c,} );
}

/** Art.Burst({ x, y, kind: 'pop'|'sparkle'|'dust'|'splash'|'hearts'|'notes'|'leaves', play, color, size }) */
function ArtBurst({ x, y, kind, play, color, size }) {
  if (play == null || play === false || play === 0) return null;
  const k = ART_BURSTS[kind] || ART_BURSTS.sparkle, s = size || 1, c = color || ART_BURST_COLOR[kind] || '#fde047';
  const rnd = lxaRand(String(play).length * 31 + (Number(play) % 97 || 3));
  return (
    React.createElement('g', { transform: 'translate(' + x + ' ' + y + ')', style: lxaNone,}
      , React.createElement('g', { key: String(play),}
        , k.ring && React.createElement('circle', { className: "lxaRing", r: k.dist * 0.6 * s, fill: "none", stroke: c, strokeWidth: "4",} )
        , Array.from({ length: k.n }, (_, i) => {
          const a = k.up ? -Math.PI / 2 + (i / (k.n - 1 || 1) - 0.5) * (kind === 'hearts' || kind === 'notes' ? 1.2 : 2.4) : (i / k.n) * Math.PI * 2 + rnd() * 0.4;
          const d = k.dist * s * (0.7 + rnd() * 0.5);
          const dx = Math.cos(a) * d, dy = k.flat ? -Math.abs(Math.sin(a)) * d * 0.35 : Math.sin(a) * d;
          return React.createElement('g', { key: i, className: k.anim, style: { '--dx': dx.toFixed(1) + 'px', '--dy': dy.toFixed(1) + 'px', animationDelay: (k.anim === 'lxaUp' ? i * 0.12 : rnd() * 0.06).toFixed(2) + 's', opacity: k.anim === 'lxaUp' ? 0 : 1 },}
            , lxaShape(k.shape, i % 3 === 2 && kind === 'sparkle' ? '#fff' : c, (kind === 'dust' ? 7 : kind === 'hearts' || kind === 'notes' ? 8 : 5) * s * (0.75 + rnd() * 0.5))
          );
        })
      )
    )
  );
}

const ART_BOUNCE = {
  squash: [{ transform: 'scale(1,1)' }, { transform: 'scale(1.18,.8)' }, { transform: 'scale(.9,1.12) translateY(-8px)' }, { transform: 'scale(1.04,.96)' }, { transform: 'scale(1,1)' }],
  hop: [{ transform: 'translateY(0)' }, { transform: 'translateY(0) scale(1.1,.88)' }, { transform: 'translateY(-34px) scale(.95,1.06)' }, { transform: 'translateY(0) scale(1.08,.92)' }, { transform: 'translateY(0)' }],
  wobble: [{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(0)' }],
  'pop-in': [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1 }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }],
  shake: [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }],
};

/** Art.Bounce({ play, kind: 'squash'|'hop'|'wobble'|'pop-in'|'shake', children }): wraps a thing and moves it once when play changes, from its bottom middle. Children keep their state. */
function ArtBounce({ play, kind, ms, children }) {
  const ref = React.useRef(null), first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) { first.current = false; if (kind !== 'pop-in' || !play) return; }
    if (play == null || play === false || play === 0 || !ref.current || !ref.current.animate) return;
    try { ref.current.animate(ART_BOUNCE[kind] || ART_BOUNCE.squash, { duration: ms || (kind === 'hop' ? 560 : 480), easing: 'ease-out' }); } catch (e) {}
  }, [play]);
  return React.createElement('g', { ref: ref, style: { transformBox: 'fill-box', transformOrigin: kind === 'pop-in' || kind === 'shake' ? '50% 50%' : '50% 100%' },}, children);
}

/** Art.Float({ amp, s, children }): a slow idle bob (a balloon, a boat, a bubble). */
function ArtFloat({ amp, s, delay, children }) {
  return React.createElement('g', { className: "lxaFloat", style: { '--lxa-amp': (-(amp == null ? 8 : amp)) + 'px', animationDuration: (s || 3) + 's', animationDelay: (delay || 0) + 's' },}, children);
}

/** Art.Sway({ deg, s, children }): a slow idle sway from the bottom (a plant, a flag, a sleepy head). */
function ArtSway({ deg, s, delay, children }) {
  return React.createElement('g', { className: "lxaSway", style: { '--lxa-deg': (deg == null ? 4 : deg) + 'deg', animationDuration: (s || 3.4) + 's', animationDelay: (delay || 0) + 's' },}, children);
}

const Art = {
  Scene: ArtScene, Lit: ArtLit, line: lxaLine, Defs: ArtDefs, Sky: ArtSky, Sun: ArtSun, Moon: ArtMoon, Stars: ArtStars, Cloud: ArtCloud, Hills: ArtHills,
  Grass: ArtGrass, Shadow: ArtShadow, Glow: ArtGlow, Tree: ArtTree, Bush: ArtBush, Flower: ArtFlower, Fence: ArtFence,
  Rock: ArtRock, Butterfly: ArtButterfly, Prop: ArtProp, Window: ArtWindow, Rug: ArtRug,
  Burst: ArtBurst, Bounce: ArtBounce, Float: ArtFloat, Sway: ArtSway,
  fill: ART_FILL, filter: ART_FILTER,
  places: ['meadow', 'garden', 'farm', 'forest', 'park', 'beach', 'snow', 'space', 'room', 'bedroom', 'kitchen', 'table', 'lawn', 'underwater'],
};

export default Art;
