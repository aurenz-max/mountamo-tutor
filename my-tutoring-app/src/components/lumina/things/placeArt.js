/* eslint-disable */
// Made by scripts/place-art.mjs from service/gen-display/artSource.ts. Change that file, never this one.
import React from 'react';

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

const ART_TIME = {
  day: { sky: ['#38bdf8', '#7dd3fc', '#e0f2fe'], far: '#a7f3d0', mid: '#86efac', ground: ['#4ade80', '#16a34a'], lip: '#86efac', tuft: '#15803d', haze: '#e0f2fe', wall: ['#fde7c7', '#f8d3a5'] },
  dusk: { sky: ['#5b21b6', '#f472b6', '#fdba74'], far: '#c4b5fd', mid: '#a78bfa', ground: ['#65a30d', '#3f6212'], lip: '#84cc16', tuft: '#365314', haze: '#fbcfe8', wall: ['#f5c9a8', '#e0a77f'] },
  night: { sky: ['#0b1033', '#1e1b4b', '#3730a3'], far: '#312e81', mid: '#3b3f8f', ground: ['#166534', '#052e16'], lip: '#15803d', tuft: '#052e16', haze: '#4338ca', wall: ['#4c4f8f', '#363a75'] },
};

/** The shared gradients, filters and motion. Art.Scene draws it; draw it once yourself when you use pieces without a Scene. */
function ArtDefs() {
  const sky = (id, c) => React.createElement('linearGradient', { id: id, x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: c[0],} ), React.createElement('stop', { offset: "0.6", stopColor: c[1],} ), React.createElement('stop', { offset: "1", stopColor: c[2],} ));
  const two = (id, a, b, horiz) => React.createElement('linearGradient', { id: id, x1: "0", y1: "0", x2: horiz ? 1 : 0, y2: horiz ? 0 : 1,}, React.createElement('stop', { offset: "0", stopColor: a,} ), React.createElement('stop', { offset: "1", stopColor: b,} ));
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('defs', null
        , sky('lxaSkyDay', ART_TIME.day.sky), sky('lxaSkyDusk', ART_TIME.dusk.sky), sky('lxaSkyNight', ART_TIME.night.sky)
        , two('lxaGroundDay', ART_TIME.day.ground[0], ART_TIME.day.ground[1]), two('lxaGroundDusk', ART_TIME.dusk.ground[0], ART_TIME.dusk.ground[1]), two('lxaGroundNight', ART_TIME.night.ground[0], ART_TIME.night.ground[1])
        , two('lxaSnowGround', '#f8fafc', '#cbd5e1'), two('lxaSand', '#fde68a', '#f59e0b'), two('lxaSea', '#38bdf8', '#0369a1'), two('lxaMoonGround', '#94a3b8', '#475569')
        , React.createElement('linearGradient', { id: "lxaShade", x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: "#fff", stopOpacity: "0.28",} ), React.createElement('stop', { offset: "0.45", stopColor: "#fff", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#000", stopOpacity: "0.3",} ))
        , React.createElement('linearGradient', { id: "lxaCylinder", x1: "0", y1: "0", x2: "1", y2: "0",}, React.createElement('stop', { offset: "0", stopColor: "#000", stopOpacity: "0.25",} ), React.createElement('stop', { offset: "0.3", stopColor: "#fff", stopOpacity: "0.32",} ), React.createElement('stop', { offset: "0.55", stopColor: "#fff", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#000", stopOpacity: "0.32",} ))
        , React.createElement('radialGradient', { id: "lxaSheen", cx: "0.35", cy: "0.3", r: "0.8",}, React.createElement('stop', { offset: "0", stopColor: "#fff", stopOpacity: "0.6",} ), React.createElement('stop', { offset: "0.38", stopColor: "#fff", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#000", stopOpacity: "0.25",} ))
        , React.createElement('radialGradient', { id: "lxaGlow",}, React.createElement('stop', { offset: "0", stopColor: "#fef9c3", stopOpacity: "0.95",} ), React.createElement('stop', { offset: "0.45", stopColor: "#fde047", stopOpacity: "0.4",} ), React.createElement('stop', { offset: "1", stopColor: "#fde047", stopOpacity: "0",} ))
        , React.createElement('radialGradient', { id: "lxaMoonGlow",}, React.createElement('stop', { offset: "0", stopColor: "#e0e7ff", stopOpacity: "0.7",} ), React.createElement('stop', { offset: "1", stopColor: "#e0e7ff", stopOpacity: "0",} ))
        , React.createElement('radialGradient', { id: "lxaVignette", cx: "0.5", cy: "0.45", r: "0.78",}, React.createElement('stop', { offset: "0.72", stopColor: "#0f172a", stopOpacity: "0",} ), React.createElement('stop', { offset: "1", stopColor: "#0f172a", stopOpacity: "0.16",} ))
        , React.createElement('linearGradient', { id: "lxaBeam", x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: "#fef08a", stopOpacity: "0.5",} ), React.createElement('stop', { offset: "1", stopColor: "#fef08a", stopOpacity: "0",} ))
        , two('lxaWood', '#b45309', '#78350f'), two('lxaWoodLight', '#e7b77a', '#b98353'), two('lxaClay', '#c2410c', '#9a3412', true)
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
        , Array.from({ length: 12 }, (_, k) => React.createElement('path', { key: k, d: 'M ' + x + ' ' + (y - R - 14) + ' l -6 -14 h 12 Z', fill: "#facc15", transform: 'rotate(' + (k * 30) + ' ' + x + ' ' + y + ')',} ))
      )
      , React.createElement('circle', { cx: x, cy: y, r: R, fill: "#fde047", stroke: "#f59e0b", strokeWidth: "3",} )
      , React.createElement('circle', { cx: x - R * 0.3, cy: y - R * 0.3, r: R * 0.3, fill: "#fff", opacity: "0.45",} )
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
  const body = (
    React.createElement('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + k + ')', opacity: opacity == null ? 0.95 : opacity,}
      , React.createElement('ellipse', { cx: "4", cy: "22", rx: "58", ry: "10", fill: tint || '#cbd5e1', opacity: "0.5",} )
      , React.createElement('circle', { cx: "-30", cy: "6", r: "20", fill: "#fff",} ), React.createElement('circle', { cx: "-4", cy: "-6", r: "28", fill: "#fff",} ), React.createElement('circle', { cx: "26", cy: "4", r: "22", fill: "#fff",} )
      , React.createElement('rect', { x: "-50", y: "4", width: "98", height: "22", rx: "11", fill: "#fff",} )
      , React.createElement('ellipse', { cx: "0", cy: "20", rx: "46", ry: "6", fill: tint || '#e2e8f0',} )
    )
  );
  return React.createElement('g', { style: lxaNone,}, drift === false ? body : React.createElement('g', { className: "lxaDrift", style: { animationDuration: (30 + ((x * 7) % 20)) + 's' },}, body));
}

function ArtHills({ y, w, h, color, amp, n, phase, haze }) {
  return React.createElement('path', { d: lxaWave(y, amp == null ? 30 : amp, n || 3, w || 680, h || 440, phase), fill: color || '#86efac', opacity: haze ? 0.7 : 1, filter: haze ? 'url(#lxaHaze)' : undefined, style: lxaNone,} );
}

function ArtGrass({ x, y, w, n, color, seed }) {
  const rnd = lxaRand(seed || 3), N = n || Math.max(3, Math.round((w || 200) / 22));
  return (
    React.createElement('g', { style: lxaNone, fill: color || '#15803d',}
      , Array.from({ length: N }, (_, i) => { const gx = x + (i + rnd() * 0.6) * ((w || 200) / N), hh = 9 + rnd() * 8; return React.createElement('path', { key: i, d: 'M ' + gx + ' ' + y + ' l 3 -' + hh + ' l 3 ' + hh + ' l 4 -' + (hh * 0.75) + ' l 2 ' + (hh * 0.75) + ' Z',} ); })
    )
  );
}

function ArtShadow({ x, y, w, h, opacity }) {
  return React.createElement('ellipse', { cx: x, cy: y, rx: (w || 80) / 2, ry: h || 8, fill: "#0f172a", opacity: opacity == null ? 0.28 : opacity, filter: "url(#lxaSoft)", style: lxaNone,} );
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
  const k = s || 1, swayIt = sway !== false;
  const crown = kind === 'pine'
    ? React.createElement('g', null, [0, 1, 2].map(i => React.createElement('path', { key: i, d: 'M 0 ' + (-200 + i * 46) + ' L ' + (46 + i * 14) + ' ' + (-110 + i * 46) + ' H ' + (-46 - i * 14) + ' Z', fill: ['#166534', '#15803d', '#16a34a'][i], stroke: "#14532d", strokeWidth: "3", strokeLinejoin: "round",} ))
        , React.createElement('path', { d: "M 0 -200 L 20 -160 L -6 -150 Z"         , fill: "#fff", opacity: "0.18",} ))
    : React.createElement('g', null
        , React.createElement('circle', { cx: "-38", cy: "-118", r: "40", fill: "#15803d",} ), React.createElement('circle', { cx: "38", cy: "-122", r: "42", fill: "#15803d",} ), React.createElement('circle', { cx: "0", cy: "-160", r: "50", fill: "#16a34a",} )
        , React.createElement('circle', { cx: "-20", cy: "-118", r: "44", fill: "#22c55e",} ), React.createElement('circle', { cx: "20", cy: "-134", r: "40", fill: "#22c55e",} )
        , React.createElement('ellipse', { cx: "-18", cy: "-176", rx: "22", ry: "14", fill: "#86efac", opacity: "0.55",} )
        , React.createElement('path', { d: "M -76 -110 Q 0 -70 80 -112 Q 60 -84 0 -82 Q -60 -84 -76 -110 Z"                  , fill: "#14532d", opacity: "0.35",} )
        , kind === 'apple' && [[-40, -126], [6, -112], [34, -146], [-10, -160], [48, -108]].map(([ax, ay]) => React.createElement('g', { key: ax,}, React.createElement('circle', { cx: ax, cy: ay, r: "8", fill: "#ef4444", stroke: "#7f1d1d", strokeWidth: "1.5",} ), React.createElement('circle', { cx: ax - 2.5, cy: ay - 2.5, r: "2.5", fill: "#fff", opacity: "0.6",} )))
      );
  return (
    React.createElement('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + k + ')', style: lxaNone,}
      , React.createElement('ellipse', { cx: "0", cy: "2", rx: "56", ry: "9", fill: "#0f172a", opacity: "0.25", filter: "url(#lxaSoft)",} )
      , React.createElement('path', { d: "M -12 0 L -9 -96 H 9 L 12 0 Z"           , fill: "url(#lxaWood)",} ), React.createElement('path', { d: "M -12 0 L -9 -96 H 9 L 12 0 Z"           , fill: "url(#lxaCylinder)",} )
      , React.createElement('g', { className: swayIt ? 'lxaSway' : undefined, style: { '--lxa-deg': '1.6deg', animationDuration: (4 + (Math.abs(x) % 3)) + 's' },}, crown)
    )
  );
}

function ArtBush({ x, y, s, color, berries }) {
  const k = s || 1, c = color || '#22c55e';
  return (
    React.createElement('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + k + ')', style: lxaNone,}
      , React.createElement('ellipse', { cx: "0", cy: "2", rx: "48", ry: "7", fill: "#0f172a", opacity: "0.25", filter: "url(#lxaSoft)",} )
      , React.createElement('circle', { cx: "-26", cy: "-18", r: "22", fill: "#15803d",} ), React.createElement('circle', { cx: "24", cy: "-18", r: "22", fill: "#15803d",} ), React.createElement('circle', { cx: "0", cy: "-32", r: "28", fill: c,} )
      , React.createElement('circle', { cx: "-14", cy: "-22", r: "20", fill: c,} ), React.createElement('circle', { cx: "16", cy: "-24", r: "18", fill: c,} )
      , React.createElement('ellipse', { cx: "-8", cy: "-46", rx: "12", ry: "7", fill: "#fff", opacity: "0.25",} )
      , berries && [[-20, -24], [10, -36], [22, -16], [-4, -14]].map(([bx, by]) => React.createElement('circle', { key: bx, cx: bx, cy: by, r: "4.5", fill: berries === true ? '#ef4444' : berries,} ))
    )
  );
}

function ArtFlower({ x, y, s, color, kind, sway }) {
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
  const H = h || 64, n = Math.max(2, Math.floor((w || 300) / 30)), c = color || '#f8fafc';
  return (
    React.createElement('g', { style: lxaNone,}
      , Array.from({ length: n }, (_, k) => React.createElement('path', { key: k, d: 'M ' + (x + k * 30) + ' ' + y + ' v -' + (H - 10) + ' l 8 -10 l 8 10 v ' + (H - 10) + ' Z', fill: c, stroke: "#0f172a", strokeOpacity: "0.12",} ))
      , React.createElement('rect', { x: x - 6, y: y - H * 0.75, width: n * 30, height: "8", rx: "2", fill: c,} ), React.createElement('rect', { x: x - 6, y: y - H * 0.32, width: n * 30, height: "8", rx: "2", fill: c,} )
      , React.createElement('rect', { x: x - 6, y: y - H * 0.75 + 5, width: n * 30, height: "3", fill: "#0f172a", opacity: "0.1",} )
    )
  );
}

function ArtRock({ x, y, s, color }) {
  const k = s || 1;
  return (
    React.createElement('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + k + ')', style: lxaNone,}
      , React.createElement('ellipse', { cx: "0", cy: "2", rx: "34", ry: "6", fill: "#0f172a", opacity: "0.25", filter: "url(#lxaSoft)",} )
      , React.createElement('path', { d: "M -32 0 Q -36 -22 -14 -30 Q 6 -40 24 -26 Q 38 -14 32 0 Z"                  , fill: color || '#94a3b8', stroke: "#475569", strokeWidth: "2.5",} )
      , React.createElement('path', { d: "M -32 0 Q -36 -22 -14 -30 Q 6 -40 24 -26 Q 38 -14 32 0 Z"                  , fill: "url(#lxaShade)",} )
      , React.createElement('path', { d: "M -16 -24 Q -4 -32 8 -28"       , stroke: "#fff", strokeOpacity: "0.5", strokeWidth: "3", fill: "none", strokeLinecap: "round",} )
    )
  );
}

function ArtButterfly({ x, y, color }) {
  const c = color || '#c084fc';
  return (
    React.createElement('g', { className: "lxaFly", style: { ...lxaNone, animationDuration: (9 + (x % 5)) + 's' },}
      , React.createElement('g', { transform: 'translate(' + x + ' ' + y + ')',}
        , React.createElement('ellipse', { className: "lxaWing", cx: "-7", cy: "-4", rx: "8", ry: "10", fill: c,} ), React.createElement('ellipse', { className: "lxaWing", cx: "7", cy: "-4", rx: "8", ry: "10", fill: c, opacity: "0.85",} )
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
          : React.createElement('g', null, React.createElement('circle', { cx: x + W2 * 0.72, cy: y + H2 * 0.35, r: H2 * 0.15, fill: t === 'dusk' ? '#fb923c' : '#fde047',} ), React.createElement(ArtCloud, { x: x + W2 * 0.3, y: y + H2 * 0.3, s: 0.35,} ))
        , React.createElement('path', { d: 'M ' + x + ' ' + (y + H2 * 0.8) + ' Q ' + (x + W2 * 0.3) + ' ' + (y + H2 * 0.62) + ' ' + (x + W2 * 0.55) + ' ' + (y + H2 * 0.78) + ' T ' + (x + W2) + ' ' + (y + H2 * 0.74) + ' V ' + (y + H2) + ' H ' + x + ' Z', fill: t === 'night' ? '#1e3a8a' : '#4ade80',} )
        , React.createElement('rect', { x: x, y: y, width: W2, height: H2, fill: "url(#lxaGlass)",} )
      )
      , React.createElement('rect', { x: x - 6, y: y - 6, width: W2 + 12, height: H2 + 12, rx: "6", fill: "none", stroke: "#f8fafc", strokeWidth: "10",} )
      , React.createElement('path', { d: 'M ' + (x + W2 / 2) + ' ' + y + ' V ' + (y + H2) + ' M ' + x + ' ' + (y + H2 / 2) + ' H ' + (x + W2), stroke: "#f8fafc", strokeWidth: "6",} )
      , React.createElement('rect', { x: x - 14, y: y + H2 + 4, width: W2 + 28, height: "10", rx: "3", fill: "#e2e8f0",} )
      , curtains !== false && [-1, 1].map(d => React.createElement('path', { key: d, d: d < 0 ? 'M ' + (x - 22) + ' ' + (y - 16) + ' H ' + (x + 14) + ' Q ' + (x - 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + 6) + ' ' + (y + H2 + 18) + ' H ' + (x - 22) + ' Z' : 'M ' + (x + W2 + 22) + ' ' + (y - 16) + ' H ' + (x + W2 - 14) + ' Q ' + (x + W2 + 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + W2 - 6) + ' ' + (y + H2 + 18) + ' H ' + (x + W2 + 22) + ' Z', fill: curtains || '#f472b6', opacity: "0.9",} ))
      , curtains !== false && React.createElement('rect', { x: x - 30, y: y - 22, width: W2 + 60, height: "8", rx: "4", fill: "#78350f",} )
    )
  );
}

function ArtRug({ x, y, rx, ry, color }) {
  const c = color || '#c4b5fd';
  return (
    React.createElement('g', { style: lxaNone,}
      , React.createElement('ellipse', { cx: x, cy: y + 4, rx: rx || 220, ry: (ry || 44) + 2, fill: "#0f172a", opacity: "0.18", filter: "url(#lxaSoft)",} )
      , React.createElement('ellipse', { cx: x, cy: y, rx: rx || 220, ry: ry || 44, fill: c,} )
      , React.createElement('ellipse', { cx: x, cy: y, rx: (rx || 220) - 18, ry: (ry || 44) - 9, fill: "none", stroke: "#fff", strokeOpacity: "0.5", strokeWidth: "4", strokeDasharray: "14 10" ,} )
      , React.createElement('ellipse', { cx: x, cy: y, rx: (rx || 220) * 0.5, ry: (ry || 44) * 0.45, fill: "#fff", opacity: "0.12",} )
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
    const wall = wallColor ? [wallColor, wallColor] : P === 'kitchen' ? (T === 'night' ? ['#6b6aa8', '#55548f'] : ['#fff7d6', '#fde9b0']) : P === 'bedroom' ? (T === 'day' ? ['#c7d2fe', '#a5b4fc'] : ['#4c4f8f', '#363a75']) : pal.wall;
    const winAt = win === false ? null : (win && typeof win === 'object' ? win : { x: (typeof win === 'number' ? win : W / 2) - 70, y: 26, w: 140, h: 104 });
    const vpX = W / 2, vpY = G - 260;
    back = (
      React.createElement('g', { style: lxaNone,}
        , React.createElement('defs', null, React.createElement('linearGradient', { id: 'lxaWall' + P, x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: wall[0],} ), React.createElement('stop', { offset: "1", stopColor: wall[1],} )))
        , React.createElement('rect', { width: W, height: G, fill: 'url(#lxaWall' + P + ')',} )
        , wallColor && React.createElement('rect', { width: W, height: G, fill: "url(#lxaShade)", opacity: "0.5",} )
        , P === 'kitchen'
          ? React.createElement('g', null
              , React.createElement('rect', { y: G - 84, width: W, height: "84", fill: "#ccfbf1",} )
              , Array.from({ length: Math.ceil(W / 28) * 3 }, (_, i) => React.createElement('rect', { key: i, x: (i % Math.ceil(W / 28)) * 28 + (Math.floor(i / Math.ceil(W / 28)) % 2 ? 14 : 0) - 14 + 1.5, y: G - 84 + Math.floor(i / Math.ceil(W / 28)) * 28 + 1.5, width: "25", height: "25", rx: "3", fill: i % 5 === 2 ? '#5eead4' : '#f0fdfa',} ))
              , React.createElement('rect', { y: G - 88, width: W, height: "6", fill: "#0d9488", opacity: "0.5",} )
            )
          : Array.from({ length: Math.ceil(W / 88) * Math.ceil(G / 84) }, (_, i) => { const cols = Math.ceil(W / 88), r = Math.floor(i / cols), px = (i % cols) * 88 + (r % 2 ? 60 : 24), py = r * 84 + 30; return py > G - 20 ? null : P === 'bedroom'
            ? React.createElement('path', { key: i, transform: 'translate(' + px + ' ' + py + ')', d: "M 0 -6 L 2 -2 L 6 0 L 2 2 L 0 6 L -2 2 L -6 0 L -2 -2 Z"                        , fill: "#fff", opacity: "0.35",} )
            : React.createElement('circle', { key: i, cx: px, cy: py, r: "4", fill: "#fff", opacity: "0.4",} ); })
        , winAt && T === 'day' && React.createElement('path', { d: 'M ' + winAt.x + ' ' + (winAt.y + winAt.h) + ' L ' + (winAt.x + winAt.w) + ' ' + (winAt.y + winAt.h) + ' L ' + (winAt.x + winAt.w + 90) + ' ' + (G + 90) + ' L ' + (winAt.x - 40) + ' ' + (G + 90) + ' Z', fill: "url(#lxaBeam)", className: "lxaPulse",} )
        , winAt && React.createElement(ArtWindow, { x: winAt.x, y: winAt.y, w: winAt.w, h: winAt.h, time: T, curtains: P === 'kitchen' ? '#fca5a5' : P === 'bedroom' ? '#a78bfa' : '#f472b6',} )
        , React.createElement('path', { d: 'M 0 ' + G + ' H ' + W + ' V ' + H + ' H 0 Z', fill: P === 'kitchen' ? '#fff7ed' : 'url(#lxaWoodLight)',} )
        , P === 'kitchen'
          ? React.createElement('g', null, Array.from({ length: 4 }, (_, r) => { const y0 = G + (H - G) * [0, 0.16, 0.36, 0.62][r], y1 = G + (H - G) * [0.16, 0.36, 0.62, 1][r]; const f = (yy) => (yy - vpY) / (H - vpY); return Array.from({ length: 14 }, (_, c) => (c + r) % 2 ? null : React.createElement('path', { key: r + '-' + c, d: 'M ' + (vpX + ((c - 7) * W / 7 - 0) * f(y0) / 1) + ' ' + y0 + ' L ' + (vpX + ((c - 6) * W / 7) * f(y0)) + ' ' + y0 + ' L ' + (vpX + ((c - 6) * W / 7) * f(y1)) + ' ' + y1 + ' L ' + (vpX + ((c - 7) * W / 7) * f(y1)) + ' ' + y1 + ' Z', fill: "#f87171", opacity: "0.55",} )); }))
          : React.createElement('g', { stroke: "#78350f", strokeOpacity: "0.3", strokeWidth: "2",}
              , [0.12, 0.3, 0.55, 0.85].map(f => React.createElement('path', { key: f, d: 'M 0 ' + (G + (H - G) * f) + ' H ' + W,} ))
              , Array.from({ length: 11 }, (_, i) => { const bx = (i - 5) * (W / 7) + vpX; const tx = vpX + (bx - vpX) * ((G - vpY) / (H - vpY)); return React.createElement('path', { key: i, d: 'M ' + tx + ' ' + G + ' L ' + bx + ' ' + H,} ); })
            )
        , React.createElement('rect', { y: G - 8, width: W, height: "12", fill: "#f8fafc",} ), React.createElement('rect', { y: G + 2, width: W, height: "3", fill: "#0f172a", opacity: "0.12",} )
        , winAt && T === 'day' && showLife && [0, 1, 2, 3].map(i => React.createElement('circle', { key: i, className: "lxaMote", style: { animationDelay: (i * 1.6) + 's' }, cx: winAt.x + 20 + i * 34, cy: winAt.y + winAt.h + 30 + (i % 2) * 40, r: "2", fill: "#fff",} ))
        , rug && React.createElement(ArtRug, { x: W / 2, y: G + (H - G) * 0.55, rx: W * 0.36, ry: (H - G) * 0.3, color: typeof rug === 'string' ? rug : (P === 'bedroom' ? '#c4b5fd' : '#fda4af'),} )
      )
    );
  } else if (flat) {
    // Seen from above: a wooden tabletop, or a lawn. No sky; things lie anywhere on it.
    back = P === 'table'
      ? React.createElement('g', { style: lxaNone,}
          , React.createElement('rect', { width: W, height: H, fill: "#c98b52",} )
          , Array.from({ length: Math.ceil(H / 56) }, (_, i) => React.createElement('g', { key: i,}, React.createElement('rect', { y: i * 56, width: W, height: "56", fill: i % 2 ? '#c4844a' : '#cf9459',} ), React.createElement('path', { d: 'M 0 ' + (i * 56 + 20) + ' Q ' + (W * 0.3) + ' ' + (i * 56 + 12 + (i % 3) * 6) + ' ' + (W * 0.6) + ' ' + (i * 56 + 24) + ' T ' + W + ' ' + (i * 56 + 18), stroke: "#9a5b2a", strokeOpacity: "0.28", strokeWidth: "2", fill: "none",} ), React.createElement('rect', { y: i * 56 + 54, width: W, height: "2", fill: "#7c4a1e", opacity: "0.35",} )))
          , [[0.18, 0.3], [0.72, 0.68]].map(([fx, fy]) => React.createElement('ellipse', { key: fx, cx: W * fx, cy: H * fy, rx: "26", ry: "9", fill: "none", stroke: "#8a4f22", strokeOpacity: "0.3", strokeWidth: "2",} ))
          , React.createElement('ellipse', { cx: W * 0.3, cy: H * 0.2, rx: W * 0.45, ry: H * 0.4, fill: "#fff", opacity: "0.08",} )
        )
      : React.createElement('g', { style: lxaNone,}
          , React.createElement('rect', { width: W, height: H, fill: "url(#lxaGroundDay)",} )
          , Array.from({ length: 90 }, (_, i) => { const x = rnd() * W, y = rnd() * H; return React.createElement('path', { key: i, d: 'M ' + x + ' ' + y + ' l 3 -9 l 3 9 l 3 -7 l 2 7', fill: "#15803d", opacity: "0.55",} ); })
          , Array.from({ length: 12 }, (_, i) => React.createElement('ellipse', { key: 'p' + i, cx: rnd() * W, cy: rnd() * H, rx: 30 + rnd() * 40, ry: 14 + rnd() * 16, fill: "#86efac", opacity: "0.18",} ))
          , decorOn && [[0.04, 0.08], [0.95, 0.1], [0.06, 0.92], [0.93, 0.9], [0.5, 0.05]].map(([fx, fy], i) => React.createElement('g', { key: 'd' + i, transform: 'translate(' + (W * fx) + ' ' + (H * fy) + ')',}, Array.from({ length: 6 }, (_, k) => React.createElement('ellipse', { key: k, cx: "0", cy: "-6", rx: "3.5", ry: "6", fill: "#fff", transform: 'rotate(' + (k * 60) + ')',} )), React.createElement('circle', { r: "3.5", fill: "#fde047",} )))
          , React.createElement('ellipse', { cx: W * 0.35, cy: H * 0.25, rx: W * 0.5, ry: H * 0.45, fill: "#fff", opacity: "0.07",} )
        );
  } else if (P === 'underwater') {
    // Under the sea: light from the surface, rays, a sand floor at ground, weed that sways, bubbles that rise.
    back = (
      React.createElement('g', { style: lxaNone,}
        , React.createElement('defs', null, React.createElement('linearGradient', { id: "lxaDeep", x1: "0", y1: "0", x2: "0", y2: "1",}, React.createElement('stop', { offset: "0", stopColor: "#7dd3fc",} ), React.createElement('stop', { offset: "0.5", stopColor: "#0ea5e9",} ), React.createElement('stop', { offset: "1", stopColor: "#075985",} )))
        , React.createElement('rect', { width: W, height: H, fill: "url(#lxaDeep)",} )
        , React.createElement('path', { d: 'M 0 10 Q ' + (W * 0.25) + ' 0 ' + (W * 0.5) + ' 10 T ' + W + ' 10 V 0 H 0 Z', fill: "#e0f2fe", opacity: "0.6",} )
        , React.createElement('g', { className: "lxaPulse",}, [0.12, 0.3, 0.52, 0.74, 0.9].map((f, i) => React.createElement('path', { key: f, d: 'M ' + (W * f) + ' 0 L ' + (W * f + 40 + i * 6) + ' 0 L ' + (W * f + 120) + ' ' + G + ' L ' + (W * f + 60) + ' ' + G + ' Z', fill: "#fff", opacity: 0.08 + (i % 2) * 0.04,} )))
        , React.createElement('path', { d: 'M 0 ' + G + ' Q ' + (W * 0.3) + ' ' + (G - 14) + ' ' + (W * 0.6) + ' ' + G + ' T ' + W + ' ' + (G - 4) + ' V ' + H + ' H 0 Z', fill: "url(#lxaSand)",} )
        , [0.08, 0.2, 0.62, 0.93].map((f, i) => React.createElement(ArtRock, { key: f, x: W * f, y: G + 16 + (i % 2) * 10, s: 0.5 + (i % 2) * 0.2, color: "#a8a29e",} ))
        , decorOn && [0.04, 0.15, 0.27, 0.71, 0.84, 0.96].map((f, i) => React.createElement('g', { key: 'w' + f, className: "lxaSway", style: { '--lxa-deg': '6deg', animationDuration: (2.6 + i * 0.4) + 's' },}, React.createElement('path', { d: 'M ' + (W * f) + ' ' + (G + 12) + ' q -14 -30 0 -60 q 14 -30 0 -' + (40 + (i % 3) * 18), stroke: i % 2 ? '#16a34a' : '#22c55e', strokeWidth: "8", fill: "none", strokeLinecap: "round",} )))
        , showLife && Array.from({ length: 10 }, (_, i) => React.createElement('circle', { key: 'b' + i, className: "lxaBubble", style: { animationDelay: (-rnd() * 6).toFixed(2) + 's', animationDuration: (5 + rnd() * 4).toFixed(1) + 's' }, cx: rnd() * W, cy: G, r: 3 + rnd() * 5, fill: "none", stroke: "#e0f2fe", strokeWidth: "2", opacity: "0.8",} ))
      )
    );
  } else if (P === 'space') {
    back = (
      React.createElement('g', { style: lxaNone,}
        , React.createElement('rect', { width: W, height: H, fill: "url(#lxaSkyNight)",} )
        , React.createElement(ArtStars, { w: W, h: G, n: 46, seed: seed || 11, dots: !decorOn,} )
        , React.createElement('circle', { cx: W * 0.18, cy: H * 0.22, r: "34", fill: "#f97316",} ), React.createElement('circle', { cx: W * 0.18, cy: H * 0.22, r: "34", fill: "url(#lxaSheen)",} )
        , React.createElement('ellipse', { cx: W * 0.18, cy: H * 0.22, rx: "56", ry: "12", fill: "none", stroke: "#fde68a", strokeWidth: "4", transform: 'rotate(-18 ' + (W * 0.18) + ' ' + (H * 0.22) + ')',} )
        , React.createElement(ArtHills, { y: G, w: W, h: H, color: "url(#lxaMoonGround)", amp: 10, n: 4,} )
        , [[0.2, 14], [0.55, 10], [0.8, 18]].map(([f, r]) => React.createElement('ellipse', { key: f, cx: W * f, cy: G + (H - G) * 0.5, rx: r * 2, ry: r * 0.6, fill: "#334155", opacity: "0.6",} ))
      )
    );
  } else {
    const groundFill = P === 'snow' ? 'url(#lxaSnowGround)' : P === 'beach' ? 'url(#lxaSand)' : 'url(#lxaGround' + tn + ')';
    const far = P === 'snow' ? '#e2e8f0' : pal.far, mid = P === 'snow' ? '#f1f5f9' : pal.mid;
    back = (
      React.createElement('g', { style: lxaNone,}
        , React.createElement(ArtSky, { w: W, h: H, time: T,} )
        , T === 'night' && React.createElement(ArtStars, { w: W, h: G - 60, seed: seed || 5,} )
        , T === 'night' ? (moon !== false && React.createElement(ArtMoon, { x: (moon && moon.x) || W - 90, y: (moon && moon.y) || 70,} ))
          : showSun && React.createElement(ArtSun, { x: sunAt.x, y: sunAt.y, r: T === 'dusk' ? 40 : 34,} )
        , rain && React.createElement('rect', { width: W, height: H, fill: "#334155", opacity: "0.5",} )
        , !rain && Array.from({ length: cloudN }, (_, i) => React.createElement(ArtCloud, { key: i, x: 70 + ((i * 0.37 + rnd() * 0.2) % 1) * (W - 260), y: 46 + (i % 2) * 34, s: 0.8 + (i % 2) * 0.25, opacity: T === 'night' ? 0.25 : 0.95, tint: T === 'dusk' ? '#f9a8d4' : rain ? '#64748b' : undefined,} ))
        , rain && Array.from({ length: 3 }, (_, i) => React.createElement('g', { key: 'rc' + i, transform: 'translate(' + (W * (0.12 + i * 0.36)) + ' ' + (30 + (i % 2) * 18) + ') scale(1.4)', opacity: "0.95",}, React.createElement('circle', { cx: "-26", cy: "6", r: "20", fill: "#64748b",} ), React.createElement('circle', { cx: "0", cy: "-6", r: "28", fill: "#64748b",} ), React.createElement('circle', { cx: "28", cy: "4", r: "22", fill: "#64748b",} ), React.createElement('rect', { x: "-46", y: "4", width: "96", height: "22", rx: "11", fill: "#475569",} )))
        , showLife && T === 'day' && P !== 'snow' && !rain && React.createElement('g', { className: "lxaBird", style: { animationDuration: '30s' },}, [0, 1].map(i => React.createElement('path', { key: i, className: "lxaFlapV", d: 'M ' + (i * 26) + ' ' + (110 + i * 12) + ' q 6 -7 12 0 q 6 -7 12 0', stroke: "#334155", strokeWidth: "2.5", fill: "none", strokeLinecap: "round",} )))
        , P === 'beach'
          ? React.createElement('g', null
              , React.createElement('rect', { y: G - 46, width: W, height: "50", fill: "url(#lxaSea)",} )
              , React.createElement('g', { className: "lxaWave",}, Array.from({ length: Math.ceil(W / 60) + 2 }, (_, i) => React.createElement('path', { key: i, d: 'M ' + (i * 60) + ' ' + (G - 24) + ' q 15 -8 30 0 t 30 0', stroke: "#e0f2fe", strokeWidth: "3", fill: "none", opacity: "0.7",} )))
              , React.createElement('path', { d: 'M 0 ' + (G + 4) + ' Q ' + (W * 0.3) + ' ' + (G - 10) + ' ' + (W * 0.6) + ' ' + (G + 2) + ' T ' + W + ' ' + (G - 2) + ' V ' + (G + 8) + ' H 0 Z', fill: "#f0f9ff", opacity: "0.85",} )
            )
          : React.createElement('g', null
              , React.createElement(ArtHills, { y: G - 64, w: W, h: H, color: far, amp: 34, n: 3, haze: true,} )
              , React.createElement(ArtHills, { y: G - 30, w: W, h: H, color: mid, amp: 24, n: 4, phase: true,} )
            )
        , P === 'forest' && [0.06, 0.2, 0.33, 0.68, 0.8, 0.94].map((f, i) => React.createElement(ArtTree, { key: f, x: W * f, y: G - 14 + (i % 2) * 8, s: 0.55 + (i % 3) * 0.08, kind: i % 2 ? 'round' : 'pine',} ))
        , P === 'park' && [0.08, 0.92].map((f, i) => React.createElement(ArtTree, { key: f, x: W * f, y: G + 6, s: 0.8, kind: i ? 'apple' : 'round',} ))
        , P === 'farm' && React.createElement('g', null
          , React.createElement('g', { transform: 'translate(' + (W * 0.12) + ' ' + (G - 26) + ') scale(0.7)',}
            , React.createElement('rect', { x: "-60", y: "-80", width: "120", height: "80", fill: "#b91c1c",} ), React.createElement('rect', { x: "-60", y: "-80", width: "120", height: "80", fill: "url(#lxaShade)",} )
            , React.createElement('path', { d: "M -72 -78 L 0 -130 L 72 -78 Z"         , fill: "#7f1d1d",} ), React.createElement('rect', { x: "-20", y: "-50", width: "40", height: "50", fill: "#fef3c7",} ), React.createElement('path', { d: "M -20 -50 L 20 0 M 20 -50 L -20 0"           , stroke: "#b91c1c", strokeWidth: "5",} )
            , React.createElement('rect', { x: "72", y: "-120", width: "36", height: "120", rx: "18", fill: "#cbd5e1",} ), React.createElement('rect', { x: "72", y: "-120", width: "36", height: "120", rx: "18", fill: "url(#lxaCylinder)",} )
          )
          , React.createElement(ArtFence, { x: W * 0.32, y: G - 4, w: W * 0.68, color: "#d6a36a", h: 46,} )
        )
        , P === 'garden' && React.createElement(ArtFence, { x: W * 0.04, y: G + 2, w: W * 0.92,} )
        , React.createElement('path', { d: 'M 0 ' + G + ' Q ' + (W * 0.25) + ' ' + (G - 8) + ' ' + (W * 0.5) + ' ' + G + ' T ' + W + ' ' + G + ' V ' + H + ' H 0 Z', fill: groundFill,} )
        , React.createElement('path', { d: 'M 0 ' + G + ' Q ' + (W * 0.25) + ' ' + (G - 8) + ' ' + (W * 0.5) + ' ' + G + ' T ' + W + ' ' + G + ' V ' + (G + 10) + ' Q ' + (W * 0.75) + ' ' + (G + 2) + ' ' + (W * 0.5) + ' ' + (G + 10) + ' T 0 ' + (G + 10) + ' Z', fill: P === 'snow' ? '#fff' : P === 'beach' ? '#fef3c7' : pal.lip, opacity: "0.8",} )
        , decorOn && (P === 'meadow' || P === 'garden' || P === 'park') && [0.05, 0.16, 0.85, 0.95].map((f, i) => React.createElement(ArtFlower, { key: f, x: W * f, y: G + 22 + (i % 2) * 14, s: 0.7, color: ['#f472b6', '#fde047', '#c084fc', '#fb7185'][i], kind: i % 2 ? 'tulip' : 'daisy',} ))
        , P !== 'snow' && P !== 'beach' && React.createElement(ArtGrass, { x: 0, y: H - 4, w: W, n: Math.round(W / 20), color: pal.tuft, seed: seed || 9,} )
        , showLife && decorOn && T === 'day' && P !== 'snow' && P !== 'beach' && !rain && React.createElement(ArtButterfly, { x: W * 0.7, y: G - 90,} )
        , showLife && T === 'night' && Array.from({ length: 7 }, (_, i) => React.createElement('circle', { key: i, className: "lxaFirefly", style: { animationDelay: (i * 0.7) + 's' }, cx: 40 + rnd() * (W - 80), cy: G - 40 + rnd() * 80, r: "3", fill: "#fef08a",} ))
      )
    );
  }

  return (
    React.createElement('g', null
      , React.createElement(ArtDefs, null )
      , React.createElement('defs', null, React.createElement('clipPath', { id: clip,}, React.createElement('rect', { width: W, height: H, rx: "14",} )))
      , React.createElement('rect', { width: W, height: H, fill: "#0f172a", style: lxaNone,} )
      , React.createElement('g', { clipPath: 'url(#' + clip + ')',}
        , back
        , children
        , rain && React.createElement('g', { style: lxaNone,}, Array.from({ length: 46 }, (_, i) => React.createElement('path', { key: i, className: "lxaRain", style: { animationDelay: (-rnd()).toFixed(2) + 's' }, d: 'M ' + (rnd() * (W + 40)) + ' ' + (rnd() * H) + ' l -5 16', stroke: "#e0f2fe", strokeOpacity: "0.7", strokeWidth: "2.2", strokeLinecap: "round",} )))
        , snowing && React.createElement('g', { style: lxaNone,}, Array.from({ length: 22 }, (_, i) => React.createElement('circle', { key: i, className: "lxaSnow", style: { animationDelay: (-rnd() * 9).toFixed(2) + 's', animationDuration: (7 + rnd() * 5).toFixed(1) + 's' }, cx: rnd() * W, cy: "0", r: 2 + rnd() * 2.5, fill: "#fff", opacity: "0.9",} )))
        , front && !indoor && !flat && P !== 'underwater' && P !== 'snow' && P !== 'beach' && P !== 'space' && React.createElement(ArtGrass, { x: -6, y: H + 2, w: W + 12, n: Math.round(W / 14), color: pal.tuft, seed: (seed || 1) + 4,} )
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
  Scene: ArtScene, Defs: ArtDefs, Sky: ArtSky, Sun: ArtSun, Moon: ArtMoon, Stars: ArtStars, Cloud: ArtCloud, Hills: ArtHills,
  Grass: ArtGrass, Shadow: ArtShadow, Glow: ArtGlow, Tree: ArtTree, Bush: ArtBush, Flower: ArtFlower, Fence: ArtFence,
  Rock: ArtRock, Butterfly: ArtButterfly, Window: ArtWindow, Rug: ArtRug,
  Burst: ArtBurst, Bounce: ArtBounce, Float: ArtFloat, Sway: ArtSway,
  fill: ART_FILL, filter: ART_FILTER,
  places: ['meadow', 'garden', 'farm', 'forest', 'park', 'beach', 'snow', 'space', 'room', 'bedroom', 'kitchen', 'table', 'lawn', 'underwater'],
};

export default Art;
