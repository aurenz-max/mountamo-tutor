// Fit for Here (grade 1-2 science: an animal's outside parts help it live in its place). A plain animal stands on a mat
// beside a place (a pond, a tree, a snowfield) with its food drawn in it. The child drags feet, a mouth and a coat from
// the trays onto the animal, and may drag the animal into the place to see it try: it floats or sinks, climbs or
// slips, digs or stands, eats or misses, stays warm or shivers. Check judges the parts, never the try.
// Params: place (pond | tree | snow) or places (all three, for choosing a place), given ({ feet, mouth, coat } fixed
// parts), start ({ feet, mouth, coat } parts already on, which the child may change), fewest (count changes from start),
// choose (the parts are fixed and the child puts the animal in the place it fits), react (show the try, default true).
function Display({ params, lumina }) {
  const PARTS = {
    feet: ['hoofed', 'webbed', 'clawed'],
    mouth: ['teeth', 'longbeak', 'flatbill'],
    coat: ['feathers', 'scales', 'fur'],
  };
  const NAMES = { hoofed: 'hooves', webbed: 'webbed feet', clawed: 'clawed feet', teeth: 'sharp teeth', longbeak: 'a long thin beak', flatbill: 'a flat bill', feathers: 'feathers', scales: 'scales', fur: 'thick fur' };
  const FITS = {
    pond: { feet: ['webbed'], mouth: ['flatbill'], coat: ['feathers', 'scales'] },
    tree: { feet: ['clawed'], mouth: ['longbeak'], coat: ['feathers', 'scales', 'fur'] },
    snow: { feet: ['clawed'], mouth: ['teeth'], coat: ['fur'] },
  };
  const PLACE_WORDS = {
    pond: 'a pond; pond weed grows under the water',
    tree: 'a tall tree; a bug hides in a hole in the bark, high up the trunk',
    snow: 'a snowfield, cold and snowing; a mouse is in a tunnel under the snow',
  };
  const SLOTS = ['feet', 'mouth', 'coat'];
  const choose = !!params.choose;
  const places = choose ? ['pond', 'tree', 'snow'] : [FITS[params.place] ? params.place : 'pond'];
  const pick = (o, k) => (o && PARTS[k].includes(o[k]) ? o[k] : null);
  const given = { feet: pick(params.given, 'feet'), mouth: pick(params.given, 'mouth'), coat: pick(params.given, 'coat') };
  const start = { feet: pick(params.start, 'feet') || given.feet, mouth: pick(params.start, 'mouth') || given.mouth, coat: pick(params.start, 'coat') || given.coat };
  const fewest = !!params.fewest;
  const react = params.react !== false && !choose;
  const trays = choose ? [] : SLOTS.filter(k => !given[k]);

  const [parts, setParts] = useState(start);
  const [where, setWhere] = useState('mat');
  const [drag, setDrag] = useState(null); // { kind: 'part' | 'animal', slot?, part?, x?, y? }
  const svgRef = useRef(null);

  const fitsIn = (pl, ps) => SLOTS.every(k => ps[k] && FITS[pl][k].includes(ps[k]));
  const bestPlace = ['pond', 'tree', 'snow'].find(pl => fitsIn(pl, start)) || 'pond';

  useEffect(() => {
    if (!choose) return;
    const score = pl => SLOTS.filter(k => start[k] && FITS[pl][k].includes(start[k])).length;
    const near = ['pond', 'tree', 'snow'].filter(pl => pl !== bestPlace).sort((a, b) => score(b) - score(a))[0];
    lumina.answer(bestPlace, [{ says: near, because: 'thinks one part that fits the place is enough' }], ['pond', 'tree', 'snow']);
  }, []);

  const needed = SLOTS.filter(k => !(start[k] && FITS[places[0]][k].includes(start[k]))).length;
  const changed = SLOTS.filter(k => parts[k] !== start[k]).length;
  const met = choose ? where === bestPlace : fitsIn(places[0], parts) && (!fewest || changed <= needed);

  const inPlace = where !== 'mat';
  const pl = inPlace ? where : null;
  const reached = pl === 'pond' ? parts.feet === 'webbed' : pl ? parts.feet === 'clawed' : false;
  const ate = reached && pl && parts.mouth === FITS[pl].mouth[0];
  const cold = pl === 'snow' && parts.coat !== 'fur';
  const soaked = pl === 'pond' && parts.coat === 'fur';
  const tryWords = () => {
    if (!inPlace) return null;
    if (!react) return 'standing in the ' + pl;
    const w = [];
    if (pl === 'pond') w.push(reached ? 'floats on top of the water and paddles to the pond weed' : 'sinks under the water and cannot paddle');
    if (pl === 'tree') w.push(reached ? 'climbs up the trunk to the hole' : 'slips down the trunk and stays on the ground');
    if (pl === 'snow') w.push(reached ? 'digs down through the snow to the tunnel' : 'stands on top of the snow and cannot dig');
    if (reached) w.push(ate ? 'gets the food' : 'cannot get the food with its mouth');
    if (cold) w.push('shivers in the cold');
    if (soaked) w.push('its fur gets soaked and heavy');
    return w.join('; ');
  };

  useEffect(() => {
    lumina.goal(met);
    const scene = {
      animal: SLOTS.reduce((o, k) => { o[k] = parts[k] ? NAMES[parts[k]] : 'none yet'; return o; }, {}),
      animalIs: inPlace ? 'in the ' + pl : 'on the mat',
      places: places.map(p => PLACE_WORDS[p]),
    };
    if (trays.length) scene.partsInTrays = trays.reduce((o, k) => { o[k] = PARTS[k].filter(p => parts[k] !== p).map(p => NAMES[p]); return o; }, {});
    const t = tryWords();
    if (t) scene.whatHappens = t;
    lumina.scene(scene);
  }, [JSON.stringify([parts, where])]);

  // ---------- layout ----------
  const W = 680, H = 470;
  const MAT = choose ? { x: 190, y: 204, w: 300, h: 254 } : { x: 16, y: 16, w: 288, h: 284 };
  const MAT_AT = { x: MAT.x + MAT.w / 2 - 22, y: MAT.y + MAT.h / 2 + 2, s: 1 };
  const PANEL = choose
    ? { pond: { x: 16, y: 16, s: 0.6 }, tree: { x: 236, y: 16, s: 0.6 }, snow: { x: 456, y: 16, s: 0.6 } }
    : { [places[0]]: { x: 316, y: 16, s: 1 } };
  const PW = 348, PH = 284;
  const traysY = 316;
  const trayW = trays.length ? (648 - (trays.length - 1) * 12) / trays.length : 0;
  const trayBox = t => ({ x: 16 + t * (trayW + 12), y: traysY, w: trayW, h: 140 });
  const itemAt = (t, j) => { const b = trayBox(t); return { x: b.x + (b.w / 3) * (j + 0.5), y: b.y + 70 }; };
  const CS = Math.min(72, Math.floor(trayW / 3) - 8);

  // Where the animal stands inside a place (local place coordinates), from the try.
  const poseIn = p => {
    if (!react) return { pond: { x: 62, y: 80 }, tree: { x: 110, y: 212 }, snow: { x: 110, y: 132 } }[p];
    if (p === 'pond') return reached ? { x: 214, y: 132 } : { x: 140, y: 200 };
    if (p === 'tree') return reached ? { x: 187, y: 165, r: -35 } : { x: 110, y: 212 };
    return reached ? { x: 172, y: 178 } : { x: 110, y: 132 };
  };
  const animalT = () => {
    if (!inPlace) return MAT_AT;
    const P = PANEL[pl], q = poseIn(pl), s = 0.62 * P.s;
    return { x: P.x + q.x * P.s, y: P.y + q.y * P.s, s, r: q.r || 0 };
  };
  const animalBox = () => { const t = animalT(); return { x0: t.x - 80 * t.s, x1: t.x + 130 * t.s, y0: t.y - 70 * t.s, y1: t.y + 76 * t.s }; };

  const grab = (d, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(d);
  };
  const move = e => {
    if (!drag || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null));
  };
  const drop = e => {
    if (!drag || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    const d = drag;
    setDrag(null);
    if (d.kind === 'part') {
      const b = animalBox();
      if (p.x >= b.x0 - 24 && p.x <= b.x1 + 24 && p.y >= b.y0 - 24 && p.y <= b.y1 + 24) setParts(ps => ({ ...ps, [d.slot]: d.part }));
      return;
    }
    let hit = null;
    Object.keys(PANEL).forEach(k => {
      const P = PANEL[k];
      if (p.x >= P.x && p.x <= P.x + PW * P.s && p.y >= P.y && p.y <= P.y + PH * P.s) hit = k;
    });
    if (hit) setWhere(hit);
    else if (p.x >= MAT.x && p.x <= MAT.x + MAT.w && p.y >= MAT.y && p.y <= MAT.y + MAT.h) setWhere('mat');
  };

  // ---------- parts ----------
  const LEGS = [-30, 26];
  const foot = (kind, lx) => {
    if (kind === 'webbed') return (
      <g key={lx}>
        <path d={`M ${lx - 17} 63 L ${lx} 50 L ${lx + 19} 63 Q ${lx + 12} 67 ${lx + 6} 63 Q ${lx + 1} 68 ${lx - 5} 63 Q ${lx - 11} 67 ${lx - 17} 63 Z`} fill="#f97316" stroke="#9a3412" strokeWidth="1.5" />
        <path d={`M ${lx} 52 L ${lx - 11} 63 M ${lx} 52 L ${lx + 1} 64 M ${lx} 52 L ${lx + 12} 63`} stroke="#9a3412" strokeWidth="1.2" />
      </g>
    );
    if (kind === 'clawed') return (
      <g key={lx}>
        <ellipse cx={lx + 2} cy="58" rx="14" ry="7" fill="#57534e" stroke="#292524" strokeWidth="1.5" />
        {[0, 1, 2].map(k => <path key={k} d={`M ${lx + 9} ${53 + k * 4} q 9 -1 12 6`} stroke="#f8fafc" strokeWidth="2.6" fill="none" strokeLinecap="round" />)}
      </g>
    );
    return (
      <g key={lx}>
        <rect x={lx - 11} y="48" width="22" height="6" rx="3" fill="#78716c" />
        <path d={`M ${lx - 13} 66 Q ${lx - 13} 53 ${lx - 1.5} 53 V 66 Z`} fill="#3f2a1d" stroke="#1c1917" strokeWidth="1.5" />
        <path d={`M ${lx + 1.5} 53 Q ${lx + 13} 53 ${lx + 13} 66 H ${lx + 1.5} Z`} fill="#3f2a1d" stroke="#1c1917" strokeWidth="1.5" />
      </g>
    );
  };
  const mouth = kind => {
    if (kind === 'longbeak') return (
      <g>
        <path d="M 86 -36 L 150 -27 L 86 -20 Z" fill="#facc15" stroke="#a16207" strokeWidth="1.5" />
        <path d="M 88 -28 L 146 -27" stroke="#a16207" strokeWidth="1.2" />
      </g>
    );
    if (kind === 'flatbill') return (
      <g>
        <path d="M 84 -38 H 110 Q 126 -38 126 -29 Q 126 -19 110 -19 H 84 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.5" />
        <path d="M 86 -28 H 122" stroke="#9a3412" strokeWidth="1.5" />
        <circle cx="104" cy="-33" r="1.8" fill="#7c2d12" />
      </g>
    );
    return (
      <g>
        <path d="M 82 -44 H 112 Q 122 -44 122 -34 V -14 H 82 Z" fill="#78716c" stroke="#44403c" strokeWidth="1.5" />
        <circle cx="117" cy="-40" r="4" fill="#1c1917" />
        <path d="M 84 -26 H 121" stroke="#1c1917" strokeWidth="2" />
        <path d="M 88 -26 l 4 7 l 4 -7 l 4 7 l 4 -7 l 4 7 l 4 -7 l 4 7 l 4 -7" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
        <path d="M 88 -26 l 4 -6 l 4 6 l 4 -6 l 4 6 l 4 -6 l 4 6 l 4 -6 l 4 6" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
      </g>
    );
  };
  const texture = kind => {
    if (kind === 'fur') {
      const pts = [];
      for (let k = 0; k < 40; k += 1) { const a = (k / 40) * Math.PI * 2, r = k % 2 ? 1 : 1.12; pts.push(`${(Math.cos(a) * 64 * r).toFixed(1)},${(Math.sin(a) * 40 * r).toFixed(1)}`); }
      return (
        <g>
          <polygon points={pts.join(' ')} fill="#8b5a2b" />
          {[-40, -24, -8, 8, 24, 40].map(x => <path key={x} d={`M ${x} -20 q 4 8 0 14 M ${x + 8} 4 q 4 8 0 14`} stroke="#5c3a1a" strokeWidth="2.2" fill="none" />)}
        </g>
      );
    }
    const base = kind === 'feathers' ? '#e7e5e4' : '#4d7c0f';
    const line = kind === 'feathers' ? '#a8a29e' : '#365314';
    const step = kind === 'feathers' ? 18 : 12;
    const rows = [];
    for (let y = -44; y <= 44; y += step * 0.75) {
      for (let x = -76 + ((Math.round((y + 44) / (step * 0.75)) % 2) * step) / 2; x <= 76; x += step) {
        rows.push(<path key={x + ',' + y} d={`M ${x} ${y} q ${step / 2} ${step * 0.7} ${step} 0`} stroke={line} strokeWidth="1.8" fill="none" />);
      }
    }
    return (
      <g>
        <ellipse cx="0" cy="0" rx="66" ry="42" fill={base} />
        <g clipPath="url(#bodyClip)">{rows}</g>
      </g>
    );
  };

  const animalShape = (ps, opts) => {
    const o = opts || {};
    return (
      <g>
        {o.noShadow ? null : <ellipse cx="14" cy="70" rx="78" ry="9" fill="rgba(0,0,0,.35)" />}
        {LEGS.map(lx => <rect key={lx} x={lx - 6} y="24" width="12" height="30" rx="4" fill="#8b8580" />)}
        {LEGS.map(lx => (ps.feet ? foot(ps.feet, lx) : <rect key={lx} x={lx - 15} y="50" width="30" height="18" rx="5" fill="none" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="5 4" />))}
        <ellipse cx="0" cy="0" rx="62" ry="38" fill="#a8a29e" />
        {ps.coat ? texture(ps.coat) : <ellipse cx="0" cy="0" rx="70" ry="46" fill="none" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="6 5" />}
        <ellipse cx="0" cy="0" rx="64" ry="40" fill="url(#shade)" />
        <path d="M 44 -18 Q 56 -40 66 -50" stroke="#a8a29e" strokeWidth="24" strokeLinecap="round" fill="none" />
        <circle cx="66" cy="-34" r="26" fill="#a8a29e" />
        <circle cx="66" cy="-34" r="26" fill="url(#shade)" />
        <circle cx="74" cy="-42" r="6" fill="#f8fafc" />
        <circle cx="76" cy="-42" r="3.2" fill="#0f172a" />
        {ps.mouth ? mouth(ps.mouth) : <rect x="86" y="-44" width="40" height="28" rx="6" fill="none" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="5 4" />}
        {o.cold ? (
          <g stroke="#0369a1" strokeWidth="3" fill="none">
            <path d="M -84 -20 l -6 6 l 6 6 l -6 6 l 6 6" /><path d="M -96 -14 l -6 6 l 6 6 l -6 6" />
            <path d="M 70 6 l 6 6 l -6 6 l 6 6" />
          </g>
        ) : null}
        {o.bubbles ? (
          <g fill="none" stroke="#bfdbfe" strokeWidth="2">
            <circle cx="110" cy="-66" r="5" /><circle cx="120" cy="-86" r="7" /><circle cx="104" cy="-104" r="4" />
          </g>
        ) : null}
        {o.soaked ? (
          <g fill="#7dd3fc">
            {[-40, -10, 22, 48].map(x => <path key={x} d={`M ${x} 46 q 4 8 0 12 q -4 -4 0 -12 Z`} />)}
          </g>
        ) : null}
      </g>
    );
  };

  const icon = (slot, part) => {
    if (slot === 'feet') return <g transform="scale(1.6) translate(-2, -58)">{foot(part, 0)}</g>;
    if (slot === 'mouth') return <g transform={{ longbeak: 'scale(0.85) translate(-118, 28)', flatbill: 'translate(-105, 28)', teeth: 'translate(-102, 29)' }[part]}>{mouth(part)}</g>;
    return (
      <g>
        <g clipPath="url(#swatchClip)"><g transform="scale(0.5)">{texture(part)}</g></g>
        <circle r="26" fill="none" stroke="#64748b" strokeWidth="1.5" />
      </g>
    );
  };

  // ---------- places (local 348 x 284) ----------
  const placeArt = (p, showTry) => {
    const eaten = showTry && ate;
    if (p === 'pond') return (
      <g>
        <rect width={PW} height={PH} fill="url(#skyDay)" />
        <path d="M 0 96 Q 120 70 348 92 V 140 H 0 Z" fill="#4d7c0f" opacity="0.55" />
        <rect x="0" y="118" width="96" height="30" fill="#65a30d" />
        <rect x="0" y="118" width="96" height="6" fill="#84cc16" />
        <rect x="0" y="140" width={PW} height={PH - 140} fill="#1e6aa0" />
        {[60, 150, 260].map(x => <path key={x} d={`M ${x} 150 q 10 -5 20 0 q 10 5 20 0`} stroke="#93c5fd" strokeWidth="2" fill="none" />)}
        {[14, 30, 46].map(x => <path key={x} d={`M ${x} 140 V 62`} stroke="#3f6212" strokeWidth="3" />)}
        {[14, 30, 46].map(x => <ellipse key={'c' + x} cx={x} cy="66" rx="4" ry="12" fill="#78350f" />)}
        <g id="food-pond">
          {(eaten ? [0] : [0, 1, 2, 3, 4]).map(k => (
            <path key={k} d={`M ${248 + k * 14} 284 q ${k % 2 ? 12 : -12} -30 0 ${eaten ? -16 : -60 - (k % 3) * 10}`} stroke="#22c55e" strokeWidth="5" fill="none" strokeLinecap="round" />
          ))}
        </g>
      </g>
    );
    if (p === 'tree') return (
      <g>
        <rect width={PW} height={PH} fill="url(#skyDay)" />
        <ellipse cx="260" cy="10" rx="120" ry="60" fill="#166534" />
        <ellipse cx="170" cy="0" rx="80" ry="40" fill="#15803d" />
        <rect x="0" y="250" width={PW} height="34" fill="#4d7c0f" />
        <rect x="0" y="250" width={PW} height="5" fill="#65a30d" />
        <rect x="212" y="20" width="84" height="236" fill="#6b4226" />
        <rect x="212" y="20" width="84" height="236" fill="url(#shadeSide)" />
        {[50, 80, 130, 160, 200, 228].map((y, k) => <path key={y} d={`M ${222 + (k % 3) * 18} ${y} q 6 10 0 22`} stroke="#3f2614" strokeWidth="2.5" fill="none" />)}
        <ellipse cx="254" cy="98" rx="16" ry="20" fill="#1c1209" />
        {eaten ? null : (
          <g id="food-tree">
            <ellipse cx="254" cy="104" rx="9" ry="6" fill="#fef3c7" />
            <path d="M 248 104 h 12 M 249 100 h 10" stroke="#d6b77a" strokeWidth="1.2" />
            <circle cx="262" cy="103" r="2.5" fill="#92400e" />
          </g>
        )}
        {showTry && !reached ? <g stroke="#e7d3b0" strokeWidth="2.5"><path d="M 206 150 v 30 M 198 160 v 30" /></g> : null}
        <ellipse cx="254" cy="256" rx="60" ry="6" fill="rgba(0,0,0,.3)" />
      </g>
    );
    return (
      <g>
        <rect width={PW} height={PH} fill="url(#skyCold)" />
        <path d="M 0 120 L 70 70 L 130 110 L 200 60 L 290 112 L 348 90 V 170 H 0 Z" fill="#cbd5e1" />
        <rect x="0" y="168" width={PW} height={PH - 168} fill="#f1f5f9" />
        <rect x="0" y="168" width={PW} height="8" fill="#ffffff" />
        <path d="M 150 250 Q 250 212 344 250 Q 250 284 150 250 Z" fill="#64748b" />
        <path d="M 150 250 Q 250 212 344 250" stroke="#94a3b8" strokeWidth="3" fill="none" />
        {eaten ? null : (
          <g id="food-snow" transform="translate(262, 252) scale(1.9)">
            <ellipse cx="0" cy="0" rx="13" ry="8" fill="#a8a29e" />
            <circle cx="12" cy="-6" r="6" fill="#a8a29e" />
            <circle cx="10" cy="-12" r="3.5" fill="#e7e5e4" />
            <circle cx="15" cy="-6" r="1.5" fill="#0f172a" />
            <path d="M -13 2 q -10 2 -14 -4" stroke="#78716c" strokeWidth="1.5" fill="none" />
          </g>
        )}
        {showTry && reached ? <path d="M 226 170 Q 232 200 238 234 L 268 234 Q 272 200 270 170 Z" fill="#64748b" /> : null}
        {[[30, 30], [90, 50], [150, 24], [210, 46], [300, 30], [320, 140], [40, 150], [120, 140]].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="3" fill="#ffffff" />)}
      </g>
    );
  };
  const placeFront = p => {
    if (p === 'pond') return <rect x="0" y="140" width={PW} height={PH - 140} fill="#1e6aa0" opacity="0.55" />;
    if (p === 'snow' && react && reached) return (
      <g>
        <ellipse cx="170" cy="214" rx="76" ry="16" fill="#f1f5f9" />
        {[[110, 196], [126, 186], [222, 190], [236, 182], [246, 196]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="#ffffff" />)}
      </g>
    );
    return null;
  };

  const animalDragging = drag && drag.kind === 'animal' && drag.x !== undefined;
  const animalItem = () => {
    const t = animalDragging ? { x: drag.x, y: drag.y, s: 0.8 } : animalT();
    const o = inPlace && !animalDragging ? (react ? { cold, soaked, noShadow: pl === 'pond' || (pl === 'tree' && reached) || (pl === 'snow' && reached), bubbles: pl === 'pond' && !reached } : { noShadow: pl === 'pond' }) : {};
    return (
      <g id="animal" transform={`translate(${t.x}, ${t.y}) rotate(${t.r || 0}) scale(${t.s})`} onPointerDown={e => grab({ kind: 'animal' }, e)} onPointerCancel={() => setDrag(null)}
        style={{ cursor: 'grab', touchAction: 'none' }}>
        <rect x="-80" y="-70" width="210" height="146" fill="transparent" />
        {animalShape(parts, o)}
      </g>
    );
  };

  const placePanel = p => {
    const P = PANEL[p];
    const here = pl === p && !animalDragging;
    return (
      <g key={p}>
        <g id={'place-' + p} transform={`translate(${P.x}, ${P.y}) scale(${P.s})`}>
          <clipPath id={'clip-' + p}><rect width={PW} height={PH} rx="14" /></clipPath>
          <g clipPath={`url(#clip-${p})`}>
            {placeArt(p, here && react)}
          </g>
          <rect width={PW} height={PH} rx="14" fill="none" stroke="#475569" strokeWidth={2 / P.s} />
        </g>
      </g>
    );
  };
  const placeFrontLayer = p => {
    const P = PANEL[p];
    if (!(pl === p && !animalDragging)) return null;
    return <g key={'f' + p} transform={`translate(${P.x}, ${P.y}) scale(${P.s})`} clipPath={`url(#clip-${p})`} pointerEvents="none">{placeFront(p)}</g>;
  };

  return (
    <Panel title="Fit for Here" caption={choose ? 'Drag the animal into a place.' : 'Drag parts onto the animal. Drag the animal into the place to let it try.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={drop}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="shadeSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#000" stopOpacity="0.3" />
            <stop offset="0.4" stopColor="#fff" stopOpacity="0.12" />
            <stop offset="1" stopColor="#000" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#bae6fd" />
          </linearGradient>
          <linearGradient id="skyCold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#64748b" />
            <stop offset="1" stopColor="#cbd5e1" />
          </linearGradient>
          <clipPath id="bodyClip"><ellipse cx="0" cy="0" rx="66" ry="42" /></clipPath>
          <clipPath id="swatchClip"><circle cx="0" cy="0" r="26" /></clipPath>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect id="mat" x={MAT.x} y={MAT.y} width={MAT.w} height={MAT.h} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {places.map(placePanel)}
        {trays.map((slot, t) => {
          const b = trayBox(t);
          return (
            <g key={slot}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              {PARTS[slot].map((part, j) => {
                const q = itemAt(t, j);
                const on = parts[slot] === part;
                const dragging = drag && drag.kind === 'part' && drag.part === part;
                if (on) return <rect key={part} x={q.x - CS / 2} y={q.y - CS / 2} width={CS} height={CS} rx="12" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />;
                return (
                  <g key={part} id={'part-' + part} transform={`translate(${q.x}, ${q.y})`} opacity={dragging ? 0.3 : 1}
                    onPointerDown={e => grab({ kind: 'part', slot, part }, e)} onPointerCancel={() => setDrag(null)} style={{ cursor: 'grab', touchAction: 'none' }}>
                    <rect x={-CS / 2} y={-CS / 2} width={CS} height={CS} rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
                    <g transform={`scale(${CS / 72})`}>{icon(slot, part)}</g>
                  </g>
                );
              })}
            </g>
          );
        })}
        {animalItem()}
        {places.map(placeFrontLayer)}
        {drag && drag.kind === 'part' && drag.x !== undefined ? (
          <g transform={`translate(${drag.x}, ${drag.y})`} pointerEvents="none">
            <rect x="-36" y="-36" width="72" height="72" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" opacity="0.9" />
            {icon(drag.slot, drag.part)}
          </g>
        ) : null}
      </svg>
    </Panel>
  );
}
