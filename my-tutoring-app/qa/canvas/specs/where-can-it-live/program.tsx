function Display({ params, lumina }) {
  // Where Can It Live? (kindergarten, grade 1): four places side by side, the ice, the desert, the ocean and the jungle,
  // and animals waiting below. The child drags each animal into a place, and the animal answers the place at once, by
  // one rule for all: a sea animal out of the water flops and gasps, a land animal in the ocean splashes and sinks, an
  // animal of the ice pants and drips in the heat, a warm-land animal shivers on the ice, a jungle animal droops in the
  // dry desert, and an animal in a place it can live is content. Some animals can live in two places. Animals live
  // where their bodies fit the place.
  // params.places: which places show, left to right (2-4): 'ice' | 'desert' | 'ocean' | 'jungle'.
  // params.animals: the animals waiting (2-4): 'polarbear' | 'penguin' | 'camel' | 'lizard' | 'fish' | 'octopus' | 'seal' | 'monkey' | 'parrot' | 'frog'.
  // params.say: true asks where the first animal can live (it must have one place).
  const W = 680, H = 460;
  const ALL = ['ice', 'desert', 'ocean', 'jungle'];
  const places = (Array.isArray(params.places) ? params.places.filter(p => ALL.includes(p)) : []).slice(0, 4);
  const shown = places.length >= 2 ? places : ['ice', 'desert'];
  const A = {
    polarbear: { e: '🐻‍❄️', name: 'polar bear', lives: ['ice'], kind: 'cold' },
    penguin: { e: '🐧', name: 'penguin', lives: ['ice'], kind: 'cold' },
    camel: { e: '🐪', name: 'camel', lives: ['desert'], kind: 'warm' },
    lizard: { e: '🦎', name: 'lizard', lives: ['desert', 'jungle'], kind: 'warm' },
    fish: { e: '🐠', name: 'fish', lives: ['ocean'], kind: 'sea' },
    octopus: { e: '🐙', name: 'octopus', lives: ['ocean'], kind: 'sea' },
    seal: { e: '🦭', name: 'seal', lives: ['ice', 'ocean'], kind: 'cold' },
    monkey: { e: '🐒', name: 'monkey', lives: ['jungle'], kind: 'wet' },
    parrot: { e: '🦜', name: 'parrot', lives: ['jungle'], kind: 'wet' },
    frog: { e: '🐸', name: 'frog', lives: ['jungle'], kind: 'wet' },
  };
  const animals = (Array.isArray(params.animals) ? params.animals.filter(a => A[a]) : []).slice(0, 4);
  const list = animals.length ? animals : ['polarbear', 'camel'];

  const COL = (W - 40) / shown.length, TOP = 18, BOTTOM = 318;
  const colX = i => 20 + i * COL;
  const svgRef = useRef(null);
  const ZONES = Object.fromEntries(shown.map((p, i) => [p, { x: colX(i) + 4, y: TOP, w: COL - 8, h: BOTTOM - TOP }]));
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 20, onDrop: (item, zone) => { if (zone) playSound(zone === 'ocean' ? 'splash' : 'pop', { loud: 0.4 }); } });

  // How an animal fares in a place: the same rule for every animal.
  const fare = (a, p) => {
    const k = A[a].kind;
    if (A[a].lives.includes(p)) return 'home';
    if (k === 'sea') return 'gasp';
    if (p === 'ocean') return 'sink';
    if (k === 'cold') return 'hot';
    if (p === 'ice') return 'cold';
    return 'dry';
  };
  const FARE_WORDS = { home: 'content and at ease', gasp: 'flopping and gasping out of the water', sink: 'splashing and sinking in the deep water', hot: 'panting and dripping in the heat', cold: 'shivering with frost on it', dry: 'drooping and thirsty in the dry heat' };
  const placed = list.map(a => dnd.at[a] && dnd.held !== a ? dnd.at[a] : null);

  const key = params.say && A[list[0]].lives.length === 1 ? A[list[0]].lives[0] : null;
  const WORD = { ice: 'ice', desert: 'desert', ocean: 'ocean', jungle: 'jungle' };
  useEffect(() => {
    if (!key) return;
    const other = { ice: { says: 'ocean', because: 'thinks any cold place with water is the same home' }, desert: { says: 'jungle', because: 'thinks any hot place suits a desert animal' },
      ocean: { says: 'jungle', because: 'thinks a water animal can live anywhere wet' }, jungle: { says: 'desert', because: 'thinks any hot place suits a jungle animal' } }[key];
    lumina.answer(WORD[key], [other], shown.map(p => WORD[p]));
  }, []);

  useEffect(() => {
    lumina.goal(list.every((a, i) => placed[i] && A[a].lives.includes(placed[i])));
    lumina.scene({
      places: shown.map(p => ({ ice: 'the icy snowy north', desert: 'the hot dry desert', ocean: 'the deep salty ocean', jungle: 'the warm rainy jungle' }[p])),
      animals: list.map((a, i) => placed[i] ? `the ${A[a].name} is in the ${placed[i]}, ${FARE_WORDS[fare(a, placed[i])]}` : `the ${A[a].name} is still waiting`),
    });
  }, [placed.join()]);

  // Each place drawn as its own world, clipped to its column.
  const world = (p, i) => {
    const x = colX(i), w = COL, cx = x + w / 2;
    let art;
    if (p === 'ice') art = <g>
      <rect x={x} y={TOP} width={w} height={BOTTOM - TOP} fill="url(#wlIce)" />
      <path className="wlHeat" d={`M ${x} 70 Q ${x + w * 0.3} 40 ${x + w * 0.55} 72 T ${x + w} 56`} stroke="#5eead4" strokeOpacity="0.45" strokeWidth="10" fill="none" />
      <path d={`M ${x - 10} 202 L ${x + w * 0.3} 90 L ${x + w * 0.55} 170 L ${x + w * 0.8} 110 L ${x + w + 10} 202 Z`} fill="#3c6ea3" stroke="#a5d2ff" strokeWidth="2" strokeLinejoin="round" />
      <path d={`M ${x + w * 0.3} 90 L ${x + w * 0.22} 122 l ${w * 0.05} -5 l ${w * 0.04} 9 l ${w * 0.07} -8 Z M ${x + w * 0.8} 110 L ${x + w * 0.72} 138 l ${w * 0.05} -5 l ${w * 0.04} 8 l ${w * 0.07} -7 Z`} fill="#f1f8ff" />
      <rect x={x} y="200" width={w} height="40" fill="#0f4c81" /><path d={`M ${x} 201 h ${w} M ${x + w * 0.1} 214 h ${w * 0.2} M ${x + w * 0.55} 218 h ${w * 0.28}`} stroke="#8fd0ff" strokeOpacity="0.8" strokeWidth="2" />
      <path d={`M ${x} 236 Q ${cx} 222 ${x + w} 236 V ${BOTTOM} H ${x} Z`} fill="#a9c9ea" /><path d={`M ${x} 236 Q ${cx} 222 ${x + w} 236 V ${BOTTOM} H ${x} Z`} fill={Art.fill.shade} stroke="#fff" strokeWidth="2.5" />
      <path d={`M ${x + 14} 262 q ${w * 0.2} -8 ${w * 0.36} 0 M ${x + w * 0.5} 290 q ${w * 0.18} -8 ${w * 0.34} 0`} stroke="#fff" strokeOpacity="0.7" strokeWidth="3" fill="none" strokeLinecap="round" />
      {Array.from({ length: 10 }, (_, k) => <circle key={k} className="wlSnow" cx={x + ((k * 37) % w)} cy={TOP} r={2 + (k % 3)} fill="#fff" style={{ animationDelay: `-${(k * 0.6) % 5}s` }} />)}
    </g>;
    if (p === 'desert') art = <g>
      <rect x={x} y={TOP} width={w} height={BOTTOM - TOP} fill="url(#wlDesert)" />
      <Art.Sun x={x + w * 0.7} y={78} r={24} />
      <path d={`M ${x - 10} 206 Q ${x + w * 0.2} 176 ${x + w * 0.45} 200 T ${x + w + 10} 186 V ${BOTTOM} H ${x - 10} Z`} fill="#7a3d1c" />
      <path d={`M ${x - 10} 222 Q ${x + w * 0.35} 172 ${x + w * 0.7} 216 T ${x + w + 10} 202 V ${BOTTOM} H ${x - 10} Z`} fill="#b86a24" stroke="#ffc88a" strokeWidth="2" />
      <path d={`M ${x - 10} 262 Q ${x + w * 0.45} 228 ${x + w + 10} 264 V ${BOTTOM} H ${x - 10} Z`} fill="#cf8330" /><path d={`M ${x - 10} 262 Q ${x + w * 0.45} 228 ${x + w + 10} 264 V ${BOTTOM} H ${x - 10} Z`} fill={Art.fill.shade} stroke="#ffd9a3" strokeWidth="2" />
      <path d={`M ${x + 16} 288 q ${w * 0.15} -8 ${w * 0.3} 0 M ${x + w * 0.52} 276 q ${w * 0.15} -8 ${w * 0.3} 0`} stroke="#ffd9a3" strokeOpacity="0.6" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <g transform={`translate(${x + w * 0.22} 226)`} strokeLinecap="round" strokeLinejoin="round"><path d="M 0 4 V -44 M 0 -18 H -19 V -36 M 0 -26 H 19 V -42" stroke="#9df0b4" strokeWidth="15.5" fill="none" /><path d="M 0 4 V -44 M 0 -18 H -19 V -36 M 0 -26 H 19 V -42" stroke="#1f7a45" strokeWidth="12" fill="none" /><path d="M -2 0 V -44 M 3 0 V -44" stroke="#5fd08a" strokeOpacity="0.6" strokeWidth="1.4" /></g>
      <g className="wlHeat" stroke="#ffe3c2" strokeWidth="2.5" fill="none" opacity="0.6">{[0.3, 0.6].map(f => <path key={f} d={`M ${x + w * f} 190 q 6 -8 0 -16 q -6 -8 0 -16`} />)}</g>
    </g>;
    if (p === 'ocean') art = <g>
      <rect x={x} y={TOP} width={w} height={BOTTOM - TOP} fill="url(#wlSea)" />
      <path d={`M ${x} ${TOP + 26} q 20 -8 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0`} stroke="#bae6fd" strokeWidth="3.5" fill="none" />
      {[0.25, 0.55, 0.8].map(f => <path key={f} d={`M ${x + w * f} ${TOP} L ${x + w * f - 26} ${BOTTOM} H ${x + w * f - 6} Z`} fill="#bfe6ff" opacity="0.1" />)}
      <path d={`M ${x} 290 Q ${cx} 276 ${x + w} 292 V ${BOTTOM} H ${x} Z`} fill="#b98c4a" stroke="#ffe0a8" strokeWidth="2" />
      <g transform={`translate(${x + w * 0.2} 292)`} strokeLinecap="round" fill="none"><path d="M 0 0 v -40 M 0 -24 l -14 -12 M 0 -16 l 12 -14 M 0 -34 l 8 -10" stroke="#ffc2cd" strokeWidth="9.5" /><path d="M 0 0 v -40 M 0 -24 l -14 -12 M 0 -16 l 12 -14 M 0 -34 l 8 -10" stroke="#d9466a" strokeWidth="6.5" /></g>
      <g className="wlKelp" style={{ transformOrigin: `${x + w * 0.85}px 292px` }}><path d={`M ${x + w * 0.85} 292 q -12 -30 0 -60 q 12 -30 0 -60`} stroke="#7be38f" strokeWidth="9.5" fill="none" strokeLinecap="round" /><path d={`M ${x + w * 0.85} 292 q -12 -30 0 -60 q 12 -30 0 -60`} stroke="#1f7a45" strokeWidth="6.5" fill="none" strokeLinecap="round" /></g>
      {Array.from({ length: 6 }, (_, k) => <circle key={k} className="wlBubble" cx={x + 20 + ((k * 41) % (w - 40))} cy={BOTTOM} r={3 + (k % 3) * 2} fill="none" stroke="#e0f2fe" strokeWidth="2" style={{ animationDelay: `-${k * 0.7}s` }} />)}
    </g>;
    if (p === 'jungle') art = <g>
      <rect x={x} y={TOP} width={w} height={BOTTOM - TOP} fill="url(#wlJungle)" />
      {[0.08, 0.36, 0.9].map((f, k) => <rect key={'tr' + k} x={x + w * f} y={TOP} width="9" height="240" fill="#0b2a22" />)}
      <rect x={x + w * 0.62} y={TOP} width="20" height="256" fill={Art.fill.wood} stroke="#e0a26a" strokeOpacity="0.7" strokeWidth="1.6" />
      {[[0.1, 40, 50], [0.5, 20, 56], [0.9, 50, 48], [0.3, 100, 40], [0.75, 120, 44]].map(([f, y, r], k) => <g key={k}><circle cx={x + w * f} cy={TOP + y} r={r} fill={k % 2 ? '#1c6b41' : '#175336'} /><circle cx={x + w * f} cy={TOP + y} r={r} fill={Art.fill.sheen} opacity="0.45" stroke="#6ee79a" strokeOpacity="0.55" strokeWidth="1.8" /><path d={[[-0.5, -0.1], [0.1, -0.4], [0.35, 0.15], [-0.15, 0.4]].map(([a, b]) => `M ${x + w * f + a * r} ${TOP + y + b * r} q 7 -8 14 0 q -7 6 -14 0`).join(' ')} fill="#3fb56f" opacity="0.7" /></g>)}
      {[0.2, 0.45, 0.85].map((f, k) => <path key={k} className="wlVine" style={{ animationDelay: `${k * 0.6}s`, transformOrigin: `${x + w * f}px ${TOP + 60}px` }} d={`M ${x + w * f} ${TOP + 60} q 8 50 0 110`} stroke="#8fbf4a" strokeWidth="3.5" fill="none" strokeLinecap="round" />)}
      <path d={`M ${x} 270 Q ${cx} 254 ${x + w} 270 V ${BOTTOM} H ${x} Z`} fill="#1c5c3c" stroke="#7be38f" strokeWidth="2" />
      {[0.12, 0.4, 0.88].map((f, k) => <path key={k} d={`M ${x + w * f} 276 q -26 -40 -6 -70 q 10 30 6 70 q 26 -40 6 -70 q -12 30 -6 70`} fill="#1f9d4d" stroke="#a7f3c5" strokeWidth="1.5" strokeLinejoin="round" />)}
      {Array.from({ length: 8 }, (_, k) => <path key={k} className="wlRain" d={`M ${x + ((k * 29) % w)} ${TOP} l -4 14`} stroke="#bfdbfe" strokeWidth="2" opacity="0.7" style={{ animationDelay: `-${k * 0.3}s` }} />)}
    </g>;
    return <g key={p}>
      <clipPath id={'wlClip' + i}><rect x={x + 4} y={TOP} width={w - 8} height={BOTTOM - TOP} rx="14" /></clipPath>
      <g clipPath={`url(#wlClip${i})`} style={{ pointerEvents: 'none' }}>{art}</g>
      <rect x={x + 4} y={TOP} width={w - 8} height={BOTTOM - TOP} rx="14" fill="none" stroke={dnd.hover === p ? '#ffffff' : '#8fb4e8'} strokeWidth={dnd.hover === p ? 4 : 2} style={{ pointerEvents: 'none' }} />
      <rect {...dnd.zone(p)} x={x + 4} y={TOP} width={w - 8} height={BOTTOM - TOP} fill="transparent" />
      <g style={{ pointerEvents: 'none' }}><rect x={cx - 40} y={TOP + 8} width="80" height="24" rx="12" fill="#0f172a" opacity="0.7" /><text x={cx} y={TOP + 25} textAnchor="middle" fontSize="15" fontWeight="700" fill="#e2e8f0">{{ ice: 'Ice', desert: 'Desert', ocean: 'Ocean', jungle: 'Jungle' }[p]}</text></g>
    </g>;
  };

  // Where an animal stands: in its place, or waiting in the row below.
  const homeOf = (a, i) => {
    const z = placed[i];
    if (!z) { const n = list.length; return { x: W / 2 + (i - (n - 1) / 2) * 120, y: 390 }; }
    const here = dnd.inZone(z).filter(id => dnd.held !== id), k = Math.max(0, here.indexOf(a)), c = shown.indexOf(z), cx = colX(c) + COL / 2;
    const spots = [[0, 250], [-COL * 0.25, 170], [COL * 0.25, 190], [0, 110]];
    const [dx, y] = spots[k % 4];
    return { x: cx + dx, y };
  };
  const animal = (a, i) => {
    const p = dnd.pos(a, homeOf(a, i)), held = dnd.held === a, f = placed[i] ? fare(a, placed[i]) : null;
    return <g key={a} {...dnd.item(a)} transform={`translate(${p.x} ${p.y})`} aria-label={A[a].name}>
      {!placed[i] && !held && <rect x="-46" y="-40" width="92" height="80" rx="16" fill="#1b2a4c" stroke="#8fb4e8" strokeWidth="2" />}
      <rect x="-46" y="-40" width="92" height="80" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>
        <ellipse cx="0" cy="30" rx="28" ry="6" fill="#000" opacity={placed[i] ? 0.25 : 0} />
        <g className={held ? '' : { home: 'wlHappy', gasp: 'wlFlop', sink: 'wlSink', hot: '', cold: 'wlShiver', dry: 'wlDroop' }[f] || ''}>
          <Drawn y="0" textAnchor="middle" dominantBaseline="middle" fontSize={held ? 72 : 64}>{A[a].e}</Drawn>
        </g>
        {f === 'hot' && <g fill="#7dd3fc" stroke="#0369a1" strokeWidth="1.2" className="wlDrip"><path d="M 26 -22 q 5 8 0 12 q -5 -4 0 -12 Z" /><path d="M -28 -12 q 5 8 0 12 q -5 -4 0 -12 Z" /><path d="M 18 -34 q 4 7 0 10 q -4 -3 0 -10 Z" /></g>}
        {f === 'cold' && <g stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round"><path d="M -34 -24 l -8 -6 M -36 -12 l -10 0 M 34 -24 l 8 -6 M 36 -12 l 10 0" /><path d="M -20 -30 q 20 -10 40 0" stroke="#fff" strokeWidth="6" /></g>}
        {f === 'gasp' && <g fill="none" stroke="#f8fafc" strokeWidth="2.5"><circle cx="30" cy="-26" r="5" /><circle cx="38" cy="-40" r="7" /></g>}
        {f === 'sink' && <g fill="#e0f2fe" opacity="0.9"><ellipse cx="0" cy="22" rx="40" ry="7" /><circle cx="-34" cy="10" r="5" /><circle cx="34" cy="6" r="6" /><circle cx="22" cy="-8" r="4" /></g>}
        {f === 'dry' && <g stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" fill="none"><path d="M -30 -30 q 6 6 0 12" /><path d="M 30 -30 q -6 6 0 12" /></g>}
        {f === 'home' && <g className="wlSpark" fill="#fef9c3"><circle cx="-32" cy="-26" r="3" /><circle cx="34" cy="-18" r="2.5" /></g>}
      </g>
    </g>;
  };

  return (
    <Panel title="Animal Homes" caption="Drag each animal into a place. Drag it again to move it.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="wlIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f2c57" /><stop offset="1" stopColor="#3b82b8" /></linearGradient>
          <linearGradient id="wlDesert" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#47204f" /><stop offset="0.45" stopColor="#a8452f" /><stop offset="0.7" stopColor="#e08a3c" /></linearGradient>
          <linearGradient id="wlSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1577ad" /><stop offset="1" stopColor="#0b1f5c" /></linearGradient>
          <linearGradient id="wlJungle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a2a24" /><stop offset="1" stopColor="#1b6b48" /></linearGradient>
        </defs>
        <style>{`.wlSnow{animation:wlSnow 5s linear infinite}@keyframes wlSnow{to{transform:translateY(300px)}}
.wlBubble{animation:wlBub 4s linear infinite}@keyframes wlBub{to{transform:translateY(-280px);opacity:0}}
.wlRain{animation:wlRain 1.2s linear infinite}@keyframes wlRain{to{transform:translateY(300px)}}
.wlKelp{animation:wlKelp 3s ease-in-out infinite alternate}@keyframes wlKelp{to{transform:rotate(6deg)}}
.wlVine{animation:wlKelp 4s ease-in-out infinite alternate}
.wlHeat{animation:wlHeat 1.6s ease-in-out infinite alternate}@keyframes wlHeat{to{transform:translateY(-6px);opacity:.2}}
.wlHappy{animation:wlHappy 1.4s ease-in-out infinite alternate}@keyframes wlHappy{to{transform:translateY(-6px)}}
.wlFlop{animation:wlFlop .5s ease-in-out infinite alternate}@keyframes wlFlop{from{transform:rotate(-24deg)}to{transform:rotate(24deg) translateY(-8px)}}
.wlSink{animation:wlSink 1.2s ease-in-out infinite alternate}@keyframes wlSink{to{transform:translateY(14px)}}
.wlShiver{animation:wlShiver .1s linear infinite alternate}@keyframes wlShiver{from{transform:translateX(-2px)}to{transform:translateX(2px)}}
.wlDroop{transform-box:fill-box;transform-origin:50% 100%;animation:wlDroop 2s ease-in-out infinite alternate}@keyframes wlDroop{to{transform:rotate(14deg) scaleY(.92)}}
.wlDrip{animation:wlDrip 1s ease-in infinite}@keyframes wlDrip{to{transform:translateY(10px);opacity:.3}}
.wlSpark{animation:wlSpark 1.2s ease-in-out infinite alternate}@keyframes wlSpark{from{opacity:.2}}`}</style>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {shown.map(world)}
        <rect x="20" y="338" width={W - 40} height="104" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {list.map((a, i) => (dnd.held === a ? null : animal(a, i)))}
        {list.map((a, i) => (dnd.held === a ? animal(a, i) : null))}
      </svg>
    </Panel>
  );
}
