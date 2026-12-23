/**
 * The art kit (USER 2026-12-17, "a strong visual style"): one painted world that every canvas can stand in, so a child
 * moving between canvases sees the same sky, the same light and the same garden, and no program redraws its own sun.
 * It is part of the display kit (`sdkSource.ts` appends it) and is reached through one name, `Art`, plus nothing else,
 * so it cannot collide with a name an existing program declares.
 *
 * What it gives:
 * - `Art.Scene`: a whole place in layers (sky and light, far hills in haze, the place's own features, ground, life that
 *   moves, a soft vignette), outdoors ('meadow', 'garden', 'farm', 'forest', 'park', 'beach', 'snow', 'space') or
 *   indoors ('room', 'bedroom', 'kitchen'), by day, dusk or night. The canvas draws its own things as children.
 * - Pieces for a place drawn by hand: Sky, Sun, Moon, Stars, Cloud, Hills, Tree, Bush, Flower, Fence, Grass, Rock,
 *   Window, Rug, Shadow, Glow, Butterfly.
 * - Materials: shared gradients and filters in `Art.Defs`, named in `Art.fill` (shade, sheen, cylinder, glow, wood,
 *   clay, metal, glass, water, soil, gold) and `Art.filter` (soft, haze).
 * - Juice that answers an action: `Art.Burst` (pop, sparkle, dust, splash, hearts, notes, leaves) and `Art.Bounce`
 *   (squash, hop, wobble, pop-in, shake), each played when its `play` value changes; `Art.Float` and `Art.Sway` for
 *   idle life. Juice is the world's reply to what the child did, the same for a right and a wrong try: never a verdict.
 *
 * Source is a String.raw literal: no backticks and no dollar-brace in it.
 */
export const ART_SOURCE = String.raw`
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
  day: { sky: ['#4aa8e8', '#8fcff5', '#e6f5fd'], far: ['#cfe8cf', '#a3cfb4', '#86b9a4'], mid: ['#c3e29a', '#93c767', '#6ba64a'], ground: ['#94cd62', '#4f9c3c'], tuft: '#3f8425', haze: '#e6f5fd', wall: ['#fde9cd', '#f3cfa3'] },
  dusk: { sky: ['#5b3a94', '#e88aa8', '#fcc48a'], far: ['#d9b8d8', '#a98cc4', '#8570ac'], mid: ['#b99ac4', '#8b75ad', '#6a5a92'], ground: ['#93a553', '#4f6a30'], tuft: '#365314', haze: '#fbcfe8', wall: ['#f5c9a8', '#dca276'] },
  night: { sky: ['#0d1238', '#242a63', '#46519a'], far: ['#4a5596', '#363f7c', '#2a3166'], mid: ['#3f5a82', '#2c4468', '#203352'], ground: ['#356b4b', '#123024'], tuft: '#052e16', haze: '#4338ca', wall: ['#565a9c', '#383c78'] },
};
/** What the furniture of a place looks like in the light of the hour. */
const ART_LIGHT = { day: undefined, dusk: 'brightness(0.86) sepia(0.22) saturate(1.05)', night: 'brightness(0.5) saturate(0.75) hue-rotate(12deg)' };

/** One modelled piece of scenery (qa/drawings/scenery), standing on (x, y), h units tall. */
function ArtPiece({ id, x, y, h, w }) {
  const p = ART_PIECES[id], H = h || (w * p.h) / p.w, W = w || (h * p.w) / p.h;
  return <image href={p.src} x={x - W / 2} y={y - H} width={W} height={H} preserveAspectRatio="none" style={lxaNone} />;
}


/** The shared gradients, filters and motion. Art.Scene draws it; draw it once yourself when you use pieces without a Scene. */
function ArtDefs() {
  const sky = (id, c) => <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c[0]} /><stop offset="0.6" stopColor={c[1]} /><stop offset="1" stopColor={c[2]} /></linearGradient>;
  const two = (id, a, b, horiz) => <linearGradient id={id} x1="0" y1="0" x2={horiz ? 1 : 0} y2={horiz ? 0 : 1}><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>;
  return (
    <g style={lxaNone}>
      <defs>
        {sky('lxaSkyDay', ART_TIME.day.sky)}{sky('lxaSkyDusk', ART_TIME.dusk.sky)}{sky('lxaSkyNight', ART_TIME.night.sky)}
        {two('lxaGroundDay', ART_TIME.day.ground[0], ART_TIME.day.ground[1])}{two('lxaGroundDusk', ART_TIME.dusk.ground[0], ART_TIME.dusk.ground[1])}{two('lxaGroundNight', ART_TIME.night.ground[0], ART_TIME.night.ground[1])}
        {two('lxaSnowGround', '#f6f9fd', '#bccbe0')}{two('lxaSand', '#f8e2ab', '#dda556')}{two('lxaSea', '#5cc3ee', '#0f73ad')}
        {['day', 'dusk', 'night'].map(t => ['far', 'mid'].map(k => <radialGradient key={t + k} id={'lxaHill' + t + k} cx="0.36" cy="0" r="0.85"><stop offset="0" stopColor={ART_TIME[t][k][0]} /><stop offset="0.45" stopColor={ART_TIME[t][k][1]} /><stop offset="1" stopColor={ART_TIME[t][k][2]} /></radialGradient>))}
        <radialGradient id="lxaHillSnow" cx="0.36" cy="0" r="0.85"><stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor="#e6eef8" /><stop offset="1" stopColor="#b9c9e0" /></radialGradient>
        <radialGradient id="lxaPool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff" stopOpacity="0.34" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id="lxaDip" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#0f2a18" stopOpacity="0.3" /><stop offset="1" stopColor="#0f2a18" stopOpacity="0" /></radialGradient>
        <linearGradient id="lxaEdge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.42" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <radialGradient id="lxaSunBall" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#fffbe0" /><stop offset="0.35" stopColor="#ffe066" /><stop offset="0.8" stopColor="#f9b61a" /><stop offset="1" stopColor="#e8930c" /></radialGradient>
        <linearGradient id="lxaFolds" x1="0" y1="0" x2="14" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="reflect"><stop offset="0" stopColor="#fff" stopOpacity="0.38" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>{two('lxaMoonGround', '#94a3b8', '#475569')}
        <linearGradient id="lxaShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
        <linearGradient id="lxaCylinder" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.25" /><stop offset="0.3" stopColor="#fff" stopOpacity="0.32" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.32" /></linearGradient>
        <radialGradient id="lxaSheen" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.6" /><stop offset="0.38" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></radialGradient>
        <radialGradient id="lxaGlow"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.95" /><stop offset="0.45" stopColor="#fde047" stopOpacity="0.4" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
        <radialGradient id="lxaMoonGlow"><stop offset="0" stopColor="#e0e7ff" stopOpacity="0.7" /><stop offset="1" stopColor="#e0e7ff" stopOpacity="0" /></radialGradient>
        <radialGradient id="lxaVignette" cx="0.5" cy="0.45" r="0.78"><stop offset="0.72" stopColor="#0f172a" stopOpacity="0" /><stop offset="1" stopColor="#0f172a" stopOpacity="0.16" /></radialGradient>
        <linearGradient id="lxaBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef08a" stopOpacity="0.5" /><stop offset="1" stopColor="#fef08a" stopOpacity="0" /></linearGradient>
        {two('lxaWood', '#b45309', '#78350f')}{two('lxaWoodLight', '#e7b77a', '#b98353')}{two('lxaClay', '#c2410c', '#9a3412', true)}
        <linearGradient id="lxaClayRound" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c2410c" /><stop offset="0.35" stopColor="#ea7a45" /><stop offset="1" stopColor="#9a3412" /></linearGradient>
        {two('lxaMetal', '#e2e8f0', '#64748b')}{two('lxaWater', '#7dd3fc', '#0284c7')}{two('lxaSoil', '#7c4a1e', '#3b1d08')}{two('lxaGold', '#fde68a', '#d97706')}
        <linearGradient id="lxaGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.08" /><stop offset="1" stopColor="#fff" stopOpacity="0.3" /></linearGradient>
        <filter id="lxaSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id="lxaHaze" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.4" /></filter>
      </defs>
      <style>{ART_CSS}</style>
    </g>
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
  return <rect width={w || 680} height={h || 440} fill={'url(#lxaSky' + t + ')'} style={lxaNone} />;
}

function ArtSun({ x, y, r }) {
  const R = r || 34;
  return (
    <g style={lxaNone}>
      <circle cx={x} cy={y} r={R * 2.8} fill="url(#lxaGlow)" className="lxaPulse" />
      <g className="lxaSpin" style={{ transformOrigin: x + 'px ' + y + 'px' }}>
        {Array.from({ length: 12 }, (_, k) => <path key={k} d={'M ' + (x - R * 0.17) + ' ' + (y - R - 5) + ' Q ' + x + ' ' + (y - R - 9) + ' ' + (x + R * 0.17) + ' ' + (y - R - 5) + ' Q ' + (x + R * 0.08) + ' ' + (y - R - 16) + ' ' + x + ' ' + (y - R - (k % 2 ? 17 : 25)) + ' Q ' + (x - R * 0.08) + ' ' + (y - R - 16) + ' ' + (x - R * 0.17) + ' ' + (y - R - 5) + ' Z'} fill="url(#lxaSunBall)" transform={'rotate(' + (k * 30) + ' ' + x + ' ' + y + ')'} />)}
      </g>
      <circle cx={x} cy={y} r={R} fill="url(#lxaSunBall)" />
    </g>
  );
}

function ArtMoon({ x, y, r }) {
  const R = r || 28;
  return (
    <g style={lxaNone}>
      <circle cx={x} cy={y} r={R * 2.6} fill="url(#lxaMoonGlow)" className="lxaPulse" />
      <path d={'M ' + x + ' ' + (y - R) + ' A ' + R + ' ' + R + ' 0 1 0 ' + (x + R * 0.95) + ' ' + (y + R * 0.3) + ' A ' + (R * 0.8) + ' ' + (R * 0.8) + ' 0 1 1 ' + x + ' ' + (y - R) + ' Z'} fill="#fef3c7" stroke="#fde68a" strokeWidth="2" />
      <circle cx={x - R * 0.45} cy={y + R * 0.2} r={R * 0.12} fill="#fde68a" /><circle cx={x - R * 0.2} cy={y + R * 0.55} r={R * 0.08} fill="#fde68a" />
    </g>
  );
}

function ArtStars({ w, h, n, seed, dots }) {
  const rnd = lxaRand(seed || 7), W = w || 680, H = h || 260;
  return (
    <g style={lxaNone}>
      {Array.from({ length: n || 26 }, (_, i) => {
        const x = rnd() * W, y = rnd() * H, r = 1.2 + rnd() * 2.2, big = r > 2.8 && !dots;
        return big
          ? <path key={i} className="lxaTwinkle" style={{ animationDelay: (rnd() * 2.5).toFixed(2) + 's' }} d={'M ' + x + ' ' + (y - r * 2.4) + ' L ' + (x + r * 0.6) + ' ' + (y - r * 0.6) + ' L ' + (x + r * 2.4) + ' ' + y + ' L ' + (x + r * 0.6) + ' ' + (y + r * 0.6) + ' L ' + x + ' ' + (y + r * 2.4) + ' L ' + (x - r * 0.6) + ' ' + (y + r * 0.6) + ' L ' + (x - r * 2.4) + ' ' + y + ' L ' + (x - r * 0.6) + ' ' + (y - r * 0.6) + ' Z'} fill="#fef9c3" />
          : <circle key={i} className="lxaTwinkle" style={{ animationDelay: (rnd() * 2.5).toFixed(2) + 's' }} cx={x} cy={y} r={r} fill="#fff" />;
      })}
    </g>
  );
}

function ArtCloud({ x, y, s, drift, opacity, tint }) {
  const k = s || 1;
  const body = <g opacity={opacity == null ? 0.96 : opacity} style={tint && tint !== '#e2e8f0' ? { filter: 'sepia(0.35) saturate(1.6) hue-rotate(-50deg)' } : undefined}><ArtPiece id="cloud" x={x} y={y + 32 * k} w={126 * k} /></g>;
  return <g style={lxaNone}>{drift === false ? body : <g className="lxaDrift" style={{ animationDuration: (30 + ((x * 7) % 20)) + 's' }}>{body}</g>}</g>;
}

function ArtHills({ y, w, h, color, amp, n, phase, haze }) {
  const d = lxaWave(y, amp == null ? 30 : amp, n || 3, w || 680, h || 440, phase);
  return (
    <g opacity={haze ? 0.8 : 1} filter={haze ? 'url(#lxaHaze)' : undefined} style={lxaNone}>
      <path d={d} fill={color || '#93c767'} />
      <path d={d} fill="url(#lxaShade)" />
    </g>
  );
}

/** Rounded hills side by side along a ground line, each lit from the upper left, so they stand as solid mounds. */
function lxaMounds({ w, y, tall, n, fill, seed }) {
  const rnd = lxaRand(seed), step = w / n;
  return Array.from({ length: n + 1 }, (_, i) => { const rx = step * (0.72 + rnd() * 0.3), ry = tall * (0.72 + rnd() * 0.4); return { x: step * (i + (rnd() - 0.5) * 0.3), rx, ry }; })
    .sort((a, b) => b.ry - a.ry).map((m, i) => <ellipse key={i} cx={m.x} cy={y + m.ry * 0.12} rx={m.rx} ry={m.ry * 1.12} fill={fill} />);
}

function ArtGrass({ x, y, w, n, color, seed }) {
  const rnd = lxaRand(seed || 3), N = color ? (n || Math.max(3, Math.round((w || 200) / 22))) : Math.max(2, Math.round((w || 200) / 46));
  if (!color) return <g style={lxaNone}>{Array.from({ length: N }, (_, i) => <ArtPiece key={i} id="tuft" x={x + (i + 0.15 + rnd() * 0.7) * ((w || 200) / N)} y={y + rnd() * 3} h={12 + rnd() * 10} />)}</g>;
  return (
    <g style={lxaNone} fill={color}>
      {Array.from({ length: N }, (_, i) => { const gx = x + (i + rnd() * 0.6) * ((w || 200) / N), hh = 9 + rnd() * 8; return <path key={i} d={'M ' + gx + ' ' + y + ' l 3 -' + hh + ' l 3 ' + hh + ' l 4 -' + (hh * 0.75) + ' l 2 ' + (hh * 0.75) + ' Z'} />; })}
    </g>
  );
}

function ArtShadow({ x, y, w, h, opacity }) {
  // The light comes from the upper left: a dark core right under the thing, and a wider shade falling a little to the right.
  const W = (w || 80) / 2, H = h || 8, o = opacity == null ? 0.28 : opacity;
  return (
    <g filter="url(#lxaSoft)" fill="#0f2318" style={lxaNone}>
      <ellipse cx={x + W * 0.1} cy={y + H * 0.15} rx={W * 1.06} ry={H * 1.15} opacity={o * 0.75} />
      <ellipse cx={x} cy={y} rx={W * 0.7} ry={H * 0.62} opacity={o * 0.9} />
    </g>
  );
}

function ArtGlow({ x, y, r, color, pulse }) {
  const id = 'lxaG' + String(color || 'warm').replace(/[^a-z0-9]/gi, '');
  return (
    <g style={lxaNone}>
      <defs><radialGradient id={id}><stop offset="0" stopColor={color || '#fef08a'} stopOpacity="0.8" /><stop offset="1" stopColor={color || '#fef08a'} stopOpacity="0" /></radialGradient></defs>
      <circle cx={x} cy={y} r={r || 60} fill={'url(#' + id + ')'} className={pulse === false ? undefined : 'lxaPulse'} />
    </g>
  );
}

function ArtTree({ x, y, s, kind, sway }) {
  const k = s || 1, id = kind === 'pine' ? 'pine' : kind === 'apple' ? 'apple-tree' : 'tree';
  return (
    <g style={lxaNone}>
      <ArtShadow x={x + 6 * k} y={y - 1} w={120 * k} h={9 * k + 1} />
      <g className={sway === false ? undefined : 'lxaSway'} style={{ '--lxa-deg': '0.8deg', animationDuration: (4 + (Math.abs(x) % 3)) + 's' }}><ArtPiece id={id} x={x} y={y + 3 * k} h={208 * k} /></g>
    </g>
  );
}

function ArtBush({ x, y, s, color, berries }) {
  const k = s || 1, own = color && !/^#(22c55e|16a34a|15803d|4ade80)$/i.test(color);
  return (
    <g style={lxaNone}>
      <ArtShadow x={x + 3 * k} y={y - 1} w={96 * k} h={7 * k} />
      <g style={own ? { filter: 'saturate(0.85) brightness(1.08)' } : undefined}><ArtPiece id={berries ? 'berry-bush' : 'bush'} x={x} y={y + 3 * k} w={104 * k} /></g>
    </g>
  );
}

/** The modelled flowers, by kind and colour. Any other colour is painted, so a flower is always the colour asked for. */
const ART_FLOWERS = { 'daisy#f472b6': 'pink-daisy', 'daisy#ffffff': 'white-daisy', 'daisy#fff': 'white-daisy', 'tulip#fde047': 'yellow-tulip', 'tulip#fb7185': 'red-tulip', 'tulip#ef4444': 'red-tulip', 'tulip#c084fc': 'purple-tulip' };
function ArtFlower({ x, y, s, color, kind, sway }) {
  const made = ART_FLOWERS[(kind || 'daisy') + String(color || '#f472b6').toLowerCase()];
  if (made) return <g className={sway === false ? undefined : 'lxaSway'} style={{ ...lxaNone, '--lxa-deg': '4deg', animationDuration: (2.6 + (Math.abs(x) % 2)) + 's' }}><ArtPiece id={made} x={x} y={y} h={60 * (s || 1)} /></g>;
  const k = s || 1, c = color || '#f472b6';
  const head = kind === 'tulip'
    ? <path d="M -11 -4 Q -14 -22 -6 -26 L 0 -16 L 6 -26 Q 14 -22 11 -4 Q 0 4 -11 -4 Z" fill={c} stroke="#0f172a" strokeOpacity="0.2" />
    : <g>{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="0" cy="-8" rx="4.5" ry="8" fill={c} transform={'rotate(' + (i * 45) + ')'} />)}<circle r="5" fill="#fde047" stroke="#ca8a04" strokeWidth="1" /></g>;
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'} style={lxaNone}>
      <g className={sway === false ? undefined : 'lxaSway'} style={{ '--lxa-deg': '5deg', animationDuration: (2.6 + (Math.abs(x) % 2)) + 's' }}>
        <path d="M 0 0 Q -3 -20 0 -40" stroke="#16a34a" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M 0 -16 Q 10 -24 14 -16 Q 8 -10 0 -16 Z" fill="#22c55e" />
        <g transform="translate(0 -42)">{head}</g>
      </g>
    </g>
  );
}

function ArtFence({ x, y, w, color, h }) {
  const H = h || 64, id = !color || /^#(f|e)/i.test(color) ? 'white-fence' : 'wood-fence', p = ART_PIECES[id], W = w || 300, n = Math.max(1, Math.round(W / ((H * p.w) / p.h))), t = W / n;
  return (
    <g style={lxaNone}>
      <rect x={x} y={y - 3} width={W} height="6" fill="#0f2318" opacity="0.25" filter="url(#lxaSoft)" />
      {Array.from({ length: n }, (_, k) => <ArtPiece key={k} id={id} x={x + (k + 0.5) * t} y={y} w={t + 0.8} h={H} />)}
    </g>
  );
}

function ArtRock({ x, y, s, color }) {
  const k = s || 1;
  return (
    <g style={lxaNone}>
      <ArtShadow x={x + 2 * k} y={y} w={74 * k} h={6 * k} />
      <g style={color ? { filter: 'sepia(0.4) brightness(1.1)' } : undefined}><ArtPiece id="rock" x={x} y={y + 4 * k} w={74 * k} /></g>
    </g>
  );
}

const ART_PROPS = { plate: 'plate', cloth: 'cloth', nest: 'nest', hippo: 'hippo-eater', bear: 'bear-eater', bunny: 'bunny-eater' };
/** A modelled thing for the child's work to happen on or beside, standing on (x, y). */
function ArtProp({ kind, x, y, w, h }) {
  const id = ART_PROPS[kind];
  return id ? <ArtPiece id={id} x={x} y={y} w={w} h={h || (w ? undefined : 100)} /> : null;
}

function ArtButterfly({ x, y, color }) {
  const c = color || '#c084fc';
  return (
    <g className="lxaFly" style={{ ...lxaNone, animationDuration: (9 + (x % 5)) + 's' }}>
      <g transform={'translate(' + x + ' ' + y + ')'}>
        <ellipse className="lxaWing" cx="-7" cy="-4" rx="8" ry="10" fill={c} /><ellipse className="lxaWing" cx="7" cy="-4" rx="8" ry="10" fill={c} />
        <ellipse className="lxaWing" cx="-7" cy="-4" rx="8" ry="10" fill="url(#lxaSheen)" /><ellipse className="lxaWing" cx="7" cy="-4" rx="8" ry="10" fill="url(#lxaSheen)" />
        <rect x="-1.5" y="-10" width="3" height="14" rx="1.5" fill="#3b0764" />
      </g>
    </g>
  );
}

function ArtWindow({ x, y, w, h, time, curtains }) {
  const W2 = w || 140, H2 = h || 104, t = time || 'day', id = 'lxaWin' + Math.round(x) + '-' + Math.round(y);
  return (
    <g style={lxaNone}>
      <defs><clipPath id={id}><rect x={x} y={y} width={W2} height={H2} /></clipPath></defs>
      <g clipPath={'url(#' + id + ')'}>
        <rect x={x} y={y} width={W2} height={H2} fill={'url(#lxaSky' + (t === 'night' ? 'Night' : t === 'dusk' ? 'Dusk' : 'Day') + ')'} />
        {t === 'night' ? <g><ArtMoon x={x + W2 * 0.7} y={y + H2 * 0.32} r={H2 * 0.16} /><circle cx={x + W2 * 0.2} cy={y + H2 * 0.2} r="2" fill="#fff" /><circle cx={x + W2 * 0.4} cy={y + H2 * 0.45} r="1.6" fill="#fff" /><circle cx={x + W2 * 0.15} cy={y + H2 * 0.6} r="1.8" fill="#fff" /></g>
          : <g><circle cx={x + W2 * 0.72} cy={y + H2 * 0.35} r={H2 * 0.15} fill="url(#lxaSunBall)" /><ArtCloud x={x + W2 * 0.3} y={y + H2 * 0.3} s={0.35} /></g>}
        <path d={'M ' + x + ' ' + (y + H2 * 0.8) + ' Q ' + (x + W2 * 0.3) + ' ' + (y + H2 * 0.62) + ' ' + (x + W2 * 0.55) + ' ' + (y + H2 * 0.78) + ' T ' + (x + W2) + ' ' + (y + H2 * 0.74) + ' V ' + (y + H2) + ' H ' + x + ' Z'} fill={'url(#lxaHill' + t + 'mid)'} />
        <rect x={x} y={y} width={W2} height={H2} fill="url(#lxaGlass)" />
      </g>
      <rect x={x - 6} y={y - 3} width={W2 + 16} height={H2 + 14} rx="6" fill="none" stroke="#0f172a" strokeOpacity="0.22" strokeWidth="11" filter="url(#lxaSoft)" />
      <rect x={x - 6} y={y - 6} width={W2 + 12} height={H2 + 12} rx="6" fill="none" stroke="#dfe5ee" strokeWidth="11" /><rect x={x - 7.5} y={y - 7.5} width={W2 + 13} height={H2 + 13} rx="6" fill="none" stroke="#ffffff" strokeWidth="5" />
      <path d={'M ' + (x + W2 / 2) + ' ' + y + ' V ' + (y + H2) + ' M ' + x + ' ' + (y + H2 / 2) + ' H ' + (x + W2)} stroke="#f8fafc" strokeWidth="6" />
      <rect x={x - 14} y={y + H2 + 4} width={W2 + 28} height="10" rx="3" fill="#e2e8f0" />
      {curtains !== false && [-1, 1].map(d => <path key={d} d={d < 0 ? 'M ' + (x - 22) + ' ' + (y - 16) + ' H ' + (x + 14) + ' Q ' + (x - 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + 6) + ' ' + (y + H2 + 18) + ' H ' + (x - 22) + ' Z' : 'M ' + (x + W2 + 22) + ' ' + (y - 16) + ' H ' + (x + W2 - 14) + ' Q ' + (x + W2 + 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + W2 - 6) + ' ' + (y + H2 + 18) + ' H ' + (x + W2 + 22) + ' Z'} fill={curtains || '#f472b6'} />)}
      {curtains !== false && [-1, 1].map(d => <path key={'f' + d} d={d < 0 ? 'M ' + (x - 22) + ' ' + (y - 16) + ' H ' + (x + 14) + ' Q ' + (x - 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + 6) + ' ' + (y + H2 + 18) + ' H ' + (x - 22) + ' Z' : 'M ' + (x + W2 + 22) + ' ' + (y - 16) + ' H ' + (x + W2 - 14) + ' Q ' + (x + W2 + 2) + ' ' + (y + H2 * 0.5) + ' ' + (x + W2 - 6) + ' ' + (y + H2 + 18) + ' H ' + (x + W2 + 22) + ' Z'} fill="url(#lxaFolds)" />)}
      {curtains !== false && <rect x={x - 30} y={y - 22} width={W2 + 60} height="8" rx="4" fill="url(#lxaWood)" />}
    </g>
  );
}

function ArtRug({ x, y, rx, ry, color }) {
  const c = color || '#c4b5fd';
  return (
    <g style={lxaNone}>
      <ellipse cx={x} cy={y + 4} rx={rx || 220} ry={(ry || 44) + 2} fill="#0f172a" opacity="0.18" filter="url(#lxaSoft)" />
      <ellipse cx={x} cy={y + 5} rx={rx || 220} ry={ry || 44} fill={c} /><ellipse cx={x} cy={y + 5} rx={rx || 220} ry={ry || 44} fill="#000" opacity="0.28" />
      <ellipse cx={x} cy={y} rx={rx || 220} ry={ry || 44} fill={c} /><ellipse cx={x} cy={y} rx={rx || 220} ry={ry || 44} fill="url(#lxaShade)" opacity="0.6" />
      <ellipse cx={x} cy={y} rx={(rx || 220) - 18} ry={(ry || 44) - 9} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="4" strokeDasharray="14 10" />
      <ellipse cx={x} cy={y} rx={(rx || 220) * 0.5} ry={(ry || 44) * 0.45} fill="#fff" opacity="0.12" />
    </g>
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
      <g style={lxaNone}>
        <defs><linearGradient id={'lxaWall' + P} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={wall[0]} /><stop offset="1" stopColor={wall[1]} /></linearGradient></defs>
        <rect width={W} height={G} fill={'url(#lxaWall' + P + ')'} />
        <rect width={W} height={G} fill="url(#lxaShade)" opacity="0.4" />
        <ellipse cx={W * 0.36} cy={G * 0.3} rx={W * 0.5} ry={G * 0.7} fill="url(#lxaPool)" />
        {P === 'kitchen'
          ? <g>
              <rect y={G - 84} width={W} height="84" fill="#ccfbf1" />
              {Array.from({ length: Math.ceil(W / 28) * 3 }, (_, i) => <rect key={i} x={(i % Math.ceil(W / 28)) * 28 + (Math.floor(i / Math.ceil(W / 28)) % 2 ? 14 : 0) - 14 + 1.5} y={G - 84 + Math.floor(i / Math.ceil(W / 28)) * 28 + 1.5} width="25" height="25" rx="3" fill={i % 5 === 2 ? '#5eead4' : '#f0fdfa'} />)}
              <rect y={G - 88} width={W} height="6" fill="#0d9488" opacity="0.5" />
            </g>
          : Array.from({ length: Math.ceil(W / 88) * Math.ceil(G / 84) }, (_, i) => { const cols = Math.ceil(W / 88), r = Math.floor(i / cols), px = (i % cols) * 88 + (r % 2 ? 60 : 24), py = r * 84 + 30; return py > G - 20 ? null : P === 'bedroom'
            ? <path key={i} transform={'translate(' + px + ' ' + py + ')'} d="M 0 -6 L 2 -2 L 6 0 L 2 2 L 0 6 L -2 2 L -6 0 L -2 -2 Z" fill="#fff" opacity="0.35" />
            : <circle key={i} cx={px} cy={py} r="4" fill="#fff" opacity="0.4" />; })}
        {winAt && T === 'day' && <path d={'M ' + winAt.x + ' ' + (winAt.y + winAt.h) + ' L ' + (winAt.x + winAt.w) + ' ' + (winAt.y + winAt.h) + ' L ' + (winAt.x + winAt.w + 90) + ' ' + (G + 90) + ' L ' + (winAt.x - 40) + ' ' + (G + 90) + ' Z'} fill="url(#lxaBeam)" className="lxaPulse" />}
        {winAt && <ArtWindow x={winAt.x} y={winAt.y} w={winAt.w} h={winAt.h} time={T} curtains={P === 'kitchen' ? '#fca5a5' : P === 'bedroom' ? '#a78bfa' : '#f472b6'} />}
        <path d={'M 0 ' + G + ' H ' + W + ' V ' + H + ' H 0 Z'} fill={P === 'kitchen' ? '#fff7ed' : 'url(#lxaWoodLight)'} />
        {P === 'kitchen'
          ? <g>{Array.from({ length: 4 }, (_, r) => { const y0 = G + (H - G) * [0, 0.16, 0.36, 0.62][r], y1 = G + (H - G) * [0.16, 0.36, 0.62, 1][r]; const f = (yy) => (yy - vpY) / (H - vpY); return Array.from({ length: 14 }, (_, c) => (c + r) % 2 ? null : <path key={r + '-' + c} d={'M ' + (vpX + ((c - 7) * W / 7 - 0) * f(y0) / 1) + ' ' + y0 + ' L ' + (vpX + ((c - 6) * W / 7) * f(y0)) + ' ' + y0 + ' L ' + (vpX + ((c - 6) * W / 7) * f(y1)) + ' ' + y1 + ' L ' + (vpX + ((c - 7) * W / 7) * f(y1)) + ' ' + y1 + ' Z'} fill="#f87171" opacity="0.55" />); })}</g>
          : <g stroke="#78350f" strokeOpacity="0.3" strokeWidth="2">
              {[0.12, 0.3, 0.55, 0.85].map(f => <path key={f} d={'M 0 ' + (G + (H - G) * f) + ' H ' + W} />)}
              {Array.from({ length: 11 }, (_, i) => { const bx = (i - 5) * (W / 7) + vpX; const tx = vpX + (bx - vpX) * ((G - vpY) / (H - vpY)); return <path key={i} d={'M ' + tx + ' ' + G + ' L ' + bx + ' ' + H} />; })}
            </g>}
        <rect y={G} width={W} height={(H - G) * 0.5} fill="url(#lxaEdge)" opacity={T === 'night' ? 0.15 : 0.5} />{T === 'night' && <rect y={G} width={W} height={H - G} fill="#1b1f4a" opacity="0.32" />}<rect y={G - 4} width={W} height="14" fill="#1c1208" opacity="0.3" filter="url(#lxaSoft)" />
        <rect y={G - 12} width={W} height="15" fill="#e3e8ef" /><rect y={G - 12} width={W} height="4" fill="#fff" />
        {winAt && T === 'day' && showLife && [0, 1, 2, 3].map(i => <circle key={i} className="lxaMote" style={{ animationDelay: (i * 1.6) + 's' }} cx={winAt.x + 20 + i * 34} cy={winAt.y + winAt.h + 30 + (i % 2) * 40} r="2" fill="#fff" />)}
        {rug && <ArtRug x={W / 2} y={G + (H - G) * 0.55} rx={W * 0.36} ry={(H - G) * 0.3} color={typeof rug === 'string' ? rug : (P === 'bedroom' ? '#c4b5fd' : '#fda4af')} />}
      </g>
    );
  } else if (flat) {
    // Seen from above: a wooden tabletop, or a lawn. No sky; things lie anywhere on it.
    back = P === 'table'
      ? <g style={lxaNone}>
          <rect width={W} height={H} fill="#c98b52" />
          {Array.from({ length: Math.ceil(H / 56) }, (_, i) => <g key={i}><rect y={i * 56} width={W} height="56" fill={i % 2 ? '#c4844a' : '#cf9459'} /><path d={'M 0 ' + (i * 56 + 20) + ' Q ' + (W * 0.3) + ' ' + (i * 56 + 12 + (i % 3) * 6) + ' ' + (W * 0.6) + ' ' + (i * 56 + 24) + ' T ' + W + ' ' + (i * 56 + 18)} stroke="#9a5b2a" strokeOpacity="0.28" strokeWidth="2" fill="none" /><rect y={i * 56 + 54} width={W} height="2" fill="#7c4a1e" opacity="0.35" /></g>)}
          {[[0.18, 0.3], [0.72, 0.68]].map(([fx, fy]) => <ellipse key={fx} cx={W * fx} cy={H * fy} rx="26" ry="9" fill="none" stroke="#8a4f22" strokeOpacity="0.3" strokeWidth="2" />)}
          <ellipse cx={W * 0.3} cy={H * 0.2} rx={W * 0.7} ry={H * 0.7} fill="url(#lxaPool)" opacity="0.7" /><rect width={W} height={H} fill="url(#lxaShade)" opacity="0.3" />
        </g>
      : <g style={lxaNone}>
          <rect width={W} height={H} fill="url(#lxaGroundDay)" />
          {Array.from({ length: 90 }, (_, i) => { const x = rnd() * W, y = rnd() * H; return <path key={i} d={'M ' + x + ' ' + y + ' l 3 -9 l 3 9 l 3 -7 l 2 7'} fill={i % 3 ? '#3f8a35' : '#a5d873'} opacity="0.6" />; })}
          {Array.from({ length: 12 }, (_, i) => <ellipse key={'p' + i} cx={rnd() * W} cy={rnd() * H} rx={30 + rnd() * 40} ry={14 + rnd() * 16} fill={i % 2 ? 'url(#lxaPool)' : 'url(#lxaDip)'} opacity="0.6" />)}
          {decorOn && [[0.04, 0.08], [0.95, 0.1], [0.06, 0.92], [0.93, 0.9], [0.5, 0.05]].map(([fx, fy], i) => <g key={'d' + i} transform={'translate(' + (W * fx) + ' ' + (H * fy) + ')'}>{Array.from({ length: 6 }, (_, k) => <ellipse key={k} cx="0" cy="-6" rx="3.5" ry="6" fill="#fff" transform={'rotate(' + (k * 60) + ')'} />)}<circle r="3.5" fill="#fde047" /></g>)}
          <ellipse cx={W * 0.35} cy={H * 0.25} rx={W * 0.7} ry={H * 0.7} fill="url(#lxaPool)" opacity="0.7" />
        </g>;
  } else if (P === 'underwater') {
    // Under the sea: light from the surface, rays, a sand floor at ground, weed that sways, bubbles that rise.
    back = (
      <g style={lxaNone}>
        <defs><linearGradient id="lxaDeep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" /><stop offset="0.5" stopColor="#0ea5e9" /><stop offset="1" stopColor="#075985" /></linearGradient></defs>
        <rect width={W} height={H} fill="url(#lxaDeep)" />
        <path d={'M 0 10 Q ' + (W * 0.25) + ' 0 ' + (W * 0.5) + ' 10 T ' + W + ' 10 V 0 H 0 Z'} fill="#e0f2fe" opacity="0.6" />
        <g className="lxaPulse">{[0.12, 0.3, 0.52, 0.74, 0.9].map((f, i) => <path key={f} d={'M ' + (W * f) + ' 0 L ' + (W * f + 40 + i * 6) + ' 0 L ' + (W * f + 120) + ' ' + G + ' L ' + (W * f + 60) + ' ' + G + ' Z'} fill="#fff" opacity={0.08 + (i % 2) * 0.04} />)}</g>
        <path d={'M 0 ' + G + ' Q ' + (W * 0.3) + ' ' + (G - 14) + ' ' + (W * 0.6) + ' ' + G + ' T ' + W + ' ' + (G - 4) + ' V ' + H + ' H 0 Z'} fill="url(#lxaSand)" />
        {[0.08, 0.2, 0.62, 0.93].map((f, i) => <ArtRock key={f} x={W * f} y={G + 16 + (i % 2) * 10} s={0.5 + (i % 2) * 0.2} color="#a8a29e" />)}
        {decorOn && [0.04, 0.15, 0.27, 0.71, 0.84, 0.96].map((f, i) => <g key={'w' + f} className="lxaSway" style={{ '--lxa-deg': '6deg', animationDuration: (2.6 + i * 0.4) + 's' }}><path d={'M ' + (W * f) + ' ' + (G + 12) + ' q -14 -30 0 -60 q 14 -30 0 -' + (40 + (i % 3) * 18)} stroke={i % 2 ? '#2f7d3a' : '#4a9a3c'} strokeWidth="9" fill="none" strokeLinecap="round" /><path d={'M ' + (W * f) + ' ' + (G + 12) + ' q -14 -30 0 -60 q 14 -30 0 -' + (40 + (i % 3) * 18)} transform="translate(-1.8 0)" stroke="#c8f08e" strokeOpacity="0.6" strokeWidth="2.6" fill="none" strokeLinecap="round" /></g>)}
        {showLife && Array.from({ length: 10 }, (_, i) => <circle key={'b' + i} className="lxaBubble" style={{ animationDelay: (-rnd() * 6).toFixed(2) + 's', animationDuration: (5 + rnd() * 4).toFixed(1) + 's' }} cx={rnd() * W} cy={G} r={3 + rnd() * 5} fill="none" stroke="#e0f2fe" strokeWidth="2" opacity="0.8" />)}
      </g>
    );
  } else if (P === 'space') {
    back = (
      <g style={lxaNone}>
        <rect width={W} height={H} fill="url(#lxaSkyNight)" />
        <ArtStars w={W} h={G} n={46} seed={seed || 11} dots={!decorOn} />
        <circle cx={W * 0.18} cy={H * 0.22} r="34" fill="#f97316" /><circle cx={W * 0.18} cy={H * 0.22} r="34" fill="url(#lxaSheen)" />
        <ellipse cx={W * 0.18} cy={H * 0.22} rx="56" ry="12" fill="none" stroke="#fde68a" strokeWidth="4" transform={'rotate(-18 ' + (W * 0.18) + ' ' + (H * 0.22) + ')'} />
        <ArtHills y={G} w={W} h={H} color="url(#lxaMoonGround)" amp={10} n={4} />
        {[[0.2, 14], [0.55, 10], [0.8, 18]].map(([f, r]) => <ellipse key={f} cx={W * f} cy={G + (H - G) * 0.5} rx={r * 2} ry={r * 0.6} fill="#334155" opacity="0.6" />)}
      </g>
    );
  } else {
    const groundFill = P === 'snow' ? 'url(#lxaSnowGround)' : P === 'beach' ? 'url(#lxaSand)' : 'url(#lxaGround' + tn + ')';
    const lit = { filter: ART_LIGHT[T] };
    back = (
      <g style={lxaNone}>
        <ArtSky w={W} h={H} time={T} />
        {T === 'night' && <ArtStars w={W} h={G - 60} seed={seed || 5} />}
        {T === 'night' ? (moon !== false && <ArtMoon x={(moon && moon.x) || W - 90} y={(moon && moon.y) || 70} />)
          : showSun && <ArtSun x={sunAt.x} y={sunAt.y} r={T === 'dusk' ? 40 : 34} />}
        {rain && <rect width={W} height={H} fill="#334155" opacity="0.5" />}
        {!rain && Array.from({ length: cloudN }, (_, i) => <ArtCloud key={i} x={70 + ((i * 0.37 + rnd() * 0.2) % 1) * (W - 260)} y={46 + (i % 2) * 34} s={0.8 + (i % 2) * 0.25} opacity={T === 'night' ? 0.25 : 0.95} tint={T === 'dusk' ? '#f9a8d4' : rain ? '#64748b' : undefined} />)}
        {rain && Array.from({ length: 3 }, (_, i) => <g key={'rc' + i} transform={'translate(' + (W * (0.12 + i * 0.36)) + ' ' + (30 + (i % 2) * 18) + ') scale(1.4)'} opacity="0.95"><circle cx="-26" cy="6" r="20" fill="#64748b" /><circle cx="0" cy="-6" r="28" fill="#64748b" /><circle cx="28" cy="4" r="22" fill="#64748b" /><rect x="-46" y="4" width="96" height="22" rx="11" fill="#475569" /></g>)}
        {showLife && T === 'day' && P !== 'snow' && !rain && <g className="lxaBird" style={{ animationDuration: '30s' }}>{[0, 1].map(i => <path key={i} className="lxaFlapV" d={'M ' + (i * 26) + ' ' + (110 + i * 12) + ' q 6 -7 12 0 q 6 -7 12 0'} stroke="#334155" strokeWidth="2.5" fill="none" strokeLinecap="round" />)}</g>}
        {P === 'beach'
          ? <g>
              <rect y={G - 46} width={W} height="50" fill="url(#lxaSea)" />
              <g className="lxaWave">{Array.from({ length: Math.ceil(W / 60) + 2 }, (_, i) => <path key={i} d={'M ' + (i * 60) + ' ' + (G - 24) + ' q 15 -8 30 0 t 30 0'} stroke="#e0f2fe" strokeWidth="3" fill="none" opacity="0.7" />)}</g>
              <path d={'M 0 ' + (G + 4) + ' Q ' + (W * 0.3) + ' ' + (G - 10) + ' ' + (W * 0.6) + ' ' + (G + 2) + ' T ' + W + ' ' + (G - 2) + ' V ' + (G + 8) + ' H 0 Z'} fill="#f0f9ff" opacity="0.85" />
            </g>
          : <g>
              <g filter="url(#lxaHaze)" opacity="0.9">{lxaMounds({ w: W, y: G + 6, tall: Math.min(G * 0.62, 92), n: 3, fill: P === 'snow' ? 'url(#lxaHillSnow)' : 'url(#lxaHill' + T + 'far)', seed: 3 })}</g>
              {lxaMounds({ w: W, y: G + 6, tall: Math.min(G * 0.36, 52), n: 4, fill: P === 'snow' ? 'url(#lxaHillSnow)' : 'url(#lxaHill' + T + 'mid)', seed: 8 })}
            </g>}
        <g style={lit}>
        {P === 'forest' && [0.06, 0.2, 0.33, 0.68, 0.8, 0.94].map((f, i) => <ArtTree key={f} x={W * f} y={G - 14 + (i % 2) * 8} s={0.55 + (i % 3) * 0.08} kind={i % 2 ? 'round' : 'pine'} />)}
        {P === 'park' && [0.08, 0.92].map((f, i) => <ArtTree key={f} x={W * f} y={G + 6} s={0.8} kind={i && decorOn ? 'apple' : 'round'} />)}
        {P === 'farm' && <g>
          <ArtPiece id="barn" x={W * 0.15} y={G + 1} h={Math.min(G * 0.86, 124)} />
          <ArtFence x={W * 0.3} y={G + 1} w={W * 0.72} color="#d6a36a" h={42} />
        </g>}
        {P === 'garden' && <ArtFence x={W * 0.02} y={G + 2} w={W * 0.96} h={56} />}
        </g>
        <path d={'M 0 ' + G + ' Q ' + (W * 0.25) + ' ' + (G - 8) + ' ' + (W * 0.5) + ' ' + G + ' T ' + W + ' ' + G + ' V ' + H + ' H 0 Z'} fill={groundFill} />
        <path d={'M 0 ' + G + ' Q ' + (W * 0.25) + ' ' + (G - 8) + ' ' + (W * 0.5) + ' ' + G + ' T ' + W + ' ' + G + ' V ' + (G + 34) + ' H 0 Z'} fill="url(#lxaEdge)" />
        <ellipse cx={W * 0.32} cy={G + (H - G) * 0.36} rx={W * 0.52} ry={(H - G) * 0.42} fill="url(#lxaPool)" opacity={T === 'day' ? 0.9 : 0.35} />
        {[[0.1, 0.8, 0.3], [0.66, 0.95, 0.44]].map(([fx, fy, fr]) => <ellipse key={fx} cx={W * fx} cy={G + (H - G) * fy} rx={W * fr} ry={(H - G) * 0.2} fill="url(#lxaDip)" opacity={P === 'snow' || P === 'beach' ? 0.25 : 0.5} />)}
        <g style={lit}>
        {decorOn && (P === 'meadow' || P === 'garden' || P === 'park') && [0.05, 0.16, 0.85, 0.95].map((f, i) => <ArtFlower key={f} x={W * f} y={G + 22 + (i % 2) * 14} s={0.8} color={['#f472b6', '#fde047', '#ffffff', '#fb7185'][i]} kind={i % 2 ? 'tulip' : 'daisy'} />)}
        {P !== 'snow' && P !== 'beach' && <ArtGrass x={0} y={H + 2} w={W} seed={seed || 9} />}
        </g>
        {showLife && decorOn && T === 'day' && P !== 'snow' && P !== 'beach' && !rain && <ArtButterfly x={W * 0.7} y={G - 90} />}
        {showLife && T === 'night' && Array.from({ length: 7 }, (_, i) => <circle key={i} className="lxaFirefly" style={{ animationDelay: (i * 0.7) + 's' }} cx={40 + rnd() * (W - 80)} cy={G - 40 + rnd() * 80} r="3" fill="#fef08a" />)}
      </g>
    );
  }

  return (
    <g>
      <ArtDefs />
      <defs><clipPath id={clip}><rect width={W} height={H} rx="14" /></clipPath></defs>
      <rect width={W} height={H} fill="#0f172a" style={lxaNone} />
      <g clipPath={'url(#' + clip + ')'}>
        {back}
        {children}
        {rain && <g style={lxaNone}>{Array.from({ length: 46 }, (_, i) => <path key={i} className="lxaRain" style={{ animationDelay: (-rnd()).toFixed(2) + 's' }} d={'M ' + (rnd() * (W + 40)) + ' ' + (rnd() * H) + ' l -5 16'} stroke="#e0f2fe" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />)}</g>}
        {snowing && <g style={lxaNone}>{Array.from({ length: 22 }, (_, i) => <circle key={i} className="lxaSnow" style={{ animationDelay: (-rnd() * 9).toFixed(2) + 's', animationDuration: (7 + rnd() * 5).toFixed(1) + 's' }} cx={rnd() * W} cy="0" r={2 + rnd() * 2.5} fill="#fff" opacity="0.9" />)}</g>}
        {front && !indoor && !flat && P !== 'underwater' && P !== 'snow' && P !== 'beach' && P !== 'space' && <g style={{ filter: ART_LIGHT[T] }}><ArtGrass x={-6} y={H + 3} w={W + 12} seed={(seed || 1) + 4} /></g>}
        {vignette !== false && <rect width={W} height={H} fill="url(#lxaVignette)" style={lxaNone} />}
      </g>
    </g>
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
  if (shape === 'star') return <path d={'M 0 ' + (-r * 1.6) + ' L ' + (r * 0.45) + ' ' + (-r * 0.45) + ' L ' + (r * 1.6) + ' 0 L ' + (r * 0.45) + ' ' + (r * 0.45) + ' L 0 ' + (r * 1.6) + ' L ' + (-r * 0.45) + ' ' + (r * 0.45) + ' L ' + (-r * 1.6) + ' 0 L ' + (-r * 0.45) + ' ' + (-r * 0.45) + ' Z'} fill={c} />;
  if (shape === 'puff') return <circle r={r * 1.6} fill={c} opacity="0.75" />;
  if (shape === 'drop') return <path d={'M 0 ' + (-r * 1.4) + ' Q ' + r + ' 0 0 ' + r + ' Q ' + (-r) + ' 0 0 ' + (-r * 1.4) + ' Z'} fill={c} />;
  if (shape === 'heart') return <path d={'M 0 ' + (r * 1.2) + ' C ' + (-r * 2.4) + ' ' + (-r * 0.4) + ' ' + (-r * 0.8) + ' ' + (-r * 2) + ' 0 ' + (-r * 0.6) + ' C ' + (r * 0.8) + ' ' + (-r * 2) + ' ' + (r * 2.4) + ' ' + (-r * 0.4) + ' 0 ' + (r * 1.2) + ' Z'} fill={c} />;
  if (shape === 'note') return <g fill={c}><ellipse cx="0" cy="0" rx={r * 0.9} ry={r * 0.7} transform="rotate(-20)" /><rect x={r * 0.6} y={-r * 3} width={r * 0.35} height={r * 3} /><path d={'M ' + (r * 0.6) + ' ' + (-r * 3) + ' q ' + (r * 1.4) + ' ' + (r * 0.5) + ' ' + (r * 1.2) + ' ' + (r * 1.6)} stroke={c} strokeWidth={r * 0.35} fill="none" /></g>;
  if (shape === 'leaf') return <path d={'M 0 ' + (-r * 1.5) + ' Q ' + (r * 1.2) + ' 0 0 ' + (r * 1.5) + ' Q ' + (-r * 1.2) + ' 0 0 ' + (-r * 1.5) + ' Z'} fill={c} />;
  return <circle r={r} fill={c} />;
}

/** Art.Burst({ x, y, kind: 'pop'|'sparkle'|'dust'|'splash'|'hearts'|'notes'|'leaves', play, color, size }) */
function ArtBurst({ x, y, kind, play, color, size }) {
  if (play == null || play === false || play === 0) return null;
  const k = ART_BURSTS[kind] || ART_BURSTS.sparkle, s = size || 1, c = color || ART_BURST_COLOR[kind] || '#fde047';
  const rnd = lxaRand(String(play).length * 31 + (Number(play) % 97 || 3));
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} style={lxaNone}>
      <g key={String(play)}>
        {k.ring && <circle className="lxaRing" r={k.dist * 0.6 * s} fill="none" stroke={c} strokeWidth="4" />}
        {Array.from({ length: k.n }, (_, i) => {
          const a = k.up ? -Math.PI / 2 + (i / (k.n - 1 || 1) - 0.5) * (kind === 'hearts' || kind === 'notes' ? 1.2 : 2.4) : (i / k.n) * Math.PI * 2 + rnd() * 0.4;
          const d = k.dist * s * (0.7 + rnd() * 0.5);
          const dx = Math.cos(a) * d, dy = k.flat ? -Math.abs(Math.sin(a)) * d * 0.35 : Math.sin(a) * d;
          return <g key={i} className={k.anim} style={{ '--dx': dx.toFixed(1) + 'px', '--dy': dy.toFixed(1) + 'px', animationDelay: (k.anim === 'lxaUp' ? i * 0.12 : rnd() * 0.06).toFixed(2) + 's', opacity: k.anim === 'lxaUp' ? 0 : 1 }}>
            {lxaShape(k.shape, i % 3 === 2 && kind === 'sparkle' ? '#fff' : c, (kind === 'dust' ? 7 : kind === 'hearts' || kind === 'notes' ? 8 : 5) * s * (0.75 + rnd() * 0.5))}
          </g>;
        })}
      </g>
    </g>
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
  return <g ref={ref} style={{ transformBox: 'fill-box', transformOrigin: kind === 'pop-in' || kind === 'shake' ? '50% 50%' : '50% 100%' }}>{children}</g>;
}

/** Art.Float({ amp, s, children }): a slow idle bob (a balloon, a boat, a bubble). */
function ArtFloat({ amp, s, delay, children }) {
  return <g className="lxaFloat" style={{ '--lxa-amp': (-(amp == null ? 8 : amp)) + 'px', animationDuration: (s || 3) + 's', animationDelay: (delay || 0) + 's' }}>{children}</g>;
}

/** Art.Sway({ deg, s, children }): a slow idle sway from the bottom (a plant, a flag, a sleepy head). */
function ArtSway({ deg, s, delay, children }) {
  return <g className="lxaSway" style={{ '--lxa-deg': (deg == null ? 4 : deg) + 'deg', animationDuration: (s || 3.4) + 's', animationDelay: (delay || 0) + 's' }}>{children}</g>;
}

const Art = {
  Scene: ArtScene, Defs: ArtDefs, Sky: ArtSky, Sun: ArtSun, Moon: ArtMoon, Stars: ArtStars, Cloud: ArtCloud, Hills: ArtHills,
  Grass: ArtGrass, Shadow: ArtShadow, Glow: ArtGlow, Tree: ArtTree, Bush: ArtBush, Flower: ArtFlower, Fence: ArtFence,
  Rock: ArtRock, Butterfly: ArtButterfly, Prop: ArtProp, Window: ArtWindow, Rug: ArtRug,
  Burst: ArtBurst, Bounce: ArtBounce, Float: ArtFloat, Sway: ArtSway,
  fill: ART_FILL, filter: ART_FILTER,
  places: ['meadow', 'garden', 'farm', 'forest', 'park', 'beach', 'snow', 'space', 'room', 'bedroom', 'kitchen', 'table', 'lawn', 'underwater'],
};
`;

/** What the authoring agent is told about the art kit (appended to SDK_REFERENCE). */
export const ART_REFERENCE = `- Art: the painted world every canvas can stand in, so all canvases share one sky, one light and one set of places. Use it inside an <svg>; nothing in it takes a tap.
- Art.Scene({ w, h, place, time, ground, sun, moon, clouds, life, window, rug, front, children }): a whole place in layers, filling the svg (draw it as the svg's first child and put your own things inside it as children; it draws the dark stage rect and rounds the corners for you). place: 'meadow' | 'garden' (picket fence) | 'farm' (barn, wooden fence) | 'forest' (trees on the hills) | 'park' (two trees at the sides) | 'beach' (sea and sand) | 'snow' (falling snow) | 'space' (stars, a planet, moon ground) | 'room' | 'bedroom' | 'kitchen' (indoors: wall, window with the sky outside, light from it, wooden or tiled floor) | 'underwater' (sea with light rays, sand floor at ground, swaying weed, rising bubbles) | 'table' | 'lawn' (seen from above: a wooden tabletop or a grass lawn filling the svg, no sky, for things laid out on it: beads, puzzles, bugs). time: 'day' | 'dusk' | 'night' (stars, moon, fireflies; a bedroom is night unless you say day). ground: the y where the ground or floor starts (default 72% down outdoors, 60% indoors): stand your things on it. sun: false or { x, y }; clouds: how many (default 2); life: false stops the butterfly, birds, fireflies and snow; decor: false leaves out the place's loose flowers and the butterfly (use it when the child must count, find or match colours); weather: 'rain' (grey sky, no sun, falling rain) or 'snow'; wall: a colour for an indoor wall; window: false, an x for its middle, or { x, y, w, h }; rug: true or a colour (indoors); front: true adds grass tufts over the bottom edge.
- Pieces for drawing a place yourself: Art.Sky({ w, h, time }), Art.Sun({ x, y, r }) (glow and turning rays), Art.Moon({ x, y, r }), Art.Stars({ w, h, n }), Art.Cloud({ x, y, s, drift }), Art.Hills({ y, w, h, color, amp, n, haze }), Art.Grass({ x, y, w, color }), Art.Tree({ x, y, s, kind: 'round'|'pine'|'apple' }) (stands on x, y), Art.Bush({ x, y, s, color, berries }), Art.Flower({ x, y, s, color, kind: 'daisy'|'tulip' }), Art.Fence({ x, y, w, h, color }), Art.Rock({ x, y, s }), Art.Prop({ kind: 'plate'|'cloth'|'nest'|'hippo'|'bear'|'bunny', x, y, w }) (a modelled thing standing on x, y, w wide: a big plate, a picnic cloth, an empty nest, or an animal sitting with its mouth open, to be fed), Art.Window({ x, y, w, h, time, curtains }), Art.Rug({ x, y, rx, ry, color }), Art.Shadow({ x, y, w }) (a soft shadow on the ground under a thing), Art.Glow({ x, y, r, color }) (soft light: a lamp, a torch, a firefly), Art.Butterfly({ x, y, color }). Without an Art.Scene, draw <Art.Defs /> once first.
- Materials, for things you draw: fill={Art.fill.shade} over a flat shape gives it light on top and dark below (draw the shape twice: its colour, then the shade); Art.fill.sheen for a round thing (a ball, a bubble, a fruit), Art.fill.cylinder for a pipe, trunk or can, and Art.fill.wood, woodLight, clay, metal, glass, water, soil, gold, glow and beam as materials; filter={Art.filter.soft} blurs a shadow. Give every solid thing a soft Art.Shadow where it meets the ground.
- Juice, the world's reply to what the child did, the same for a right and a wrong try (never a sign of being right): Art.Burst({ x, y, kind: 'pop'|'sparkle'|'dust'|'splash'|'hearts'|'notes'|'leaves', play, color, size }) plays once each time play changes (pass a count or Date.now() from the tap; null shows nothing): a bubble pops, a block lands in dust, water splashes, a fed friend shows hearts. Art.Bounce({ play, kind: 'squash'|'hop'|'wobble'|'pop-in'|'shake', children }) moves what it wraps once when play changes (a thing that lands squashes, a toy that is tapped hops); its children keep their state. Art.Float({ amp, s, children }) bobs gently forever (a balloon, a boat); Art.Sway({ deg, s, children }) sways from the bottom (a plant, a flag).`;
