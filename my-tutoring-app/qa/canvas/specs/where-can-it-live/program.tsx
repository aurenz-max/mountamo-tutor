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
      <path d={`M ${x - 10} 200 L ${x + w * 0.3} 90 L ${x + w * 0.55} 170 L ${x + w * 0.8} 110 L ${x + w + 10} 200 Z`} fill="#e0f2fe" />
      <path d={`M ${x + w * 0.3} 90 L ${x + w * 0.22} 120 L ${x + w * 0.38} 118 Z M ${x + w * 0.8} 110 L ${x + w * 0.72} 136 L ${x + w * 0.88} 134 Z`} fill="#fff" />
      <rect x={x} y="200" width={w} height="40" fill="#38bdf8" />
      <path d={`M ${x} 236 Q ${cx} 222 ${x + w} 236 V ${BOTTOM} H ${x} Z`} fill="#f8fafc" />
      <path d={`M ${x + 10} 260 h ${w * 0.4} M ${x + w * 0.5} 288 h ${w * 0.35}`} stroke="#bae6fd" strokeWidth="3" />
      {Array.from({ length: 10 }, (_, k) => <circle key={k} className="wlSnow" cx={x + ((k * 37) % w)} cy={TOP} r={2 + (k % 3)} fill="#fff" style={{ animationDelay: `-${(k * 0.6) % 5}s` }} />)}
    </g>;
    if (p === 'desert') art = <g>
      <rect x={x} y={TOP} width={w} height={BOTTOM - TOP} fill="url(#wlDesert)" />
      <circle cx={x + w * 0.7} cy="70" r="30" fill="#fef08a" /><circle cx={x + w * 0.7} cy="70" r="46" fill="#fef08a" opacity="0.35" />
      <path d={`M ${x - 10} 220 Q ${x + w * 0.35} 170 ${x + w * 0.7} 214 T ${x + w + 10} 200 V ${BOTTOM} H ${x - 10} Z`} fill="#fbbf24" />
      <path d={`M ${x - 10} 260 Q ${x + w * 0.45} 226 ${x + w + 10} 262 V ${BOTTOM} H ${x - 10} Z`} fill="#f59e0b" />
      <g transform={`translate(${x + w * 0.22} 226)`}><rect x="-7" y="-50" width="14" height="56" rx="7" fill="#15803d" /><path d="M -7 -20 h -12 v -18" stroke="#15803d" strokeWidth="11" fill="none" strokeLinecap="round" /><path d="M 7 -30 h 11 v -14" stroke="#15803d" strokeWidth="11" fill="none" strokeLinecap="round" /></g>
      <g className="wlHeat" stroke="#fff7ed" strokeWidth="2.5" fill="none" opacity="0.7">{[0.3, 0.6].map(f => <path key={f} d={`M ${x + w * f} 190 q 6 -8 0 -16 q -6 -8 0 -16`} />)}</g>
    </g>;
    if (p === 'ocean') art = <g>
      <rect x={x} y={TOP} width={w} height={BOTTOM - TOP} fill="url(#wlSea)" />
      <path d={`M ${x} ${TOP + 26} q 20 -8 40 0 t 40 0 t 40 0 t 40 0 t 40 0`} stroke="#bae6fd" strokeWidth="4" fill="none" />
      {[0.25, 0.55, 0.8].map(f => <path key={f} d={`M ${x + w * f} ${TOP} L ${x + w * f - 26} ${BOTTOM} H ${x + w * f - 6} Z`} fill="#e0f2fe" opacity="0.12" />)}
      <path d={`M ${x} 290 Q ${cx} 276 ${x + w} 292 V ${BOTTOM} H ${x} Z`} fill="#fcd34d" />
      <g transform={`translate(${x + w * 0.2} 292)`}><path d="M 0 0 v -40 M 0 -24 l -14 -12 M 0 -16 l 12 -14 M 0 -34 l 8 -10" stroke="#fb7185" strokeWidth="7" strokeLinecap="round" /></g>
      <g className="wlKelp" style={{ transformOrigin: `${x + w * 0.85}px 292px` }}><path d={`M ${x + w * 0.85} 292 q -12 -30 0 -60 q 12 -30 0 -60`} stroke="#16a34a" strokeWidth="8" fill="none" strokeLinecap="round" /></g>
      {Array.from({ length: 6 }, (_, k) => <circle key={k} className="wlBubble" cx={x + 20 + ((k * 41) % (w - 40))} cy={BOTTOM} r={3 + (k % 3) * 2} fill="none" stroke="#e0f2fe" strokeWidth="2" style={{ animationDelay: `-${k * 0.7}s` }} />)}
    </g>;
    if (p === 'jungle') art = <g>
      <rect x={x} y={TOP} width={w} height={BOTTOM - TOP} fill="url(#wlJungle)" />
      <rect x={x + w * 0.62} y={TOP} width="20" height={BOTTOM - TOP} fill="#78350f" />
      {[[0.1, 40, 50], [0.5, 20, 56], [0.9, 50, 48], [0.3, 100, 40], [0.75, 120, 44]].map(([f, y, r], k) => <circle key={k} cx={x + w * f} cy={TOP + y} r={r} fill={k % 2 ? '#15803d' : '#166534'} />)}
      {[0.2, 0.45, 0.85].map((f, k) => <path key={k} className="wlVine" style={{ animationDelay: `${k * 0.6}s`, transformOrigin: `${x + w * f}px ${TOP + 60}px` }} d={`M ${x + w * f} ${TOP + 60} q 8 50 0 110`} stroke="#4d7c0f" strokeWidth="4" fill="none" />)}
      <path d={`M ${x} 270 Q ${cx} 254 ${x + w} 270 V ${BOTTOM} H ${x} Z`} fill="#166534" />
      {[0.12, 0.4, 0.88].map((f, k) => <path key={k} d={`M ${x + w * f} 276 q -26 -40 -6 -70 q 10 30 6 70 q 26 -40 6 -70 q -12 30 -6 70`} fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />)}
      {Array.from({ length: 8 }, (_, k) => <path key={k} className="wlRain" d={`M ${x + ((k * 29) % w)} ${TOP} l -4 14`} stroke="#bfdbfe" strokeWidth="2" opacity="0.7" style={{ animationDelay: `-${k * 0.3}s` }} />)}
    </g>;
    return <g key={p}>
      <clipPath id={'wlClip' + i}><rect x={x + 4} y={TOP} width={w - 8} height={BOTTOM - TOP} rx="14" /></clipPath>
      <g clipPath={`url(#wlClip${i})`} style={{ pointerEvents: 'none' }}>{art}</g>
      <rect x={x + 4} y={TOP} width={w - 8} height={BOTTOM - TOP} rx="14" fill="none" stroke={dnd.hover === p ? '#e2e8f0' : '#475569'} strokeWidth={dnd.hover === p ? 4 : 2} style={{ pointerEvents: 'none' }} />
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
      {!placed[i] && !held && <rect x="-46" y="-40" width="92" height="80" rx="16" fill="#1e293b" stroke="#64748b" strokeWidth="2" />}
      <rect x="-46" y="-40" width="92" height="80" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>
        <ellipse cx="0" cy="30" rx="28" ry="6" fill="#000" opacity={placed[i] ? 0.25 : 0} />
        <g className={held ? '' : { home: 'wlHappy', gasp: 'wlFlop', sink: 'wlSink', hot: '', cold: 'wlShiver', dry: 'wlDroop' }[f] || ''}>
          <text y="22" textAnchor="middle" fontSize={held ? 68 : 62}>{A[a].e}</text>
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
          <linearGradient id="wlIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bae6fd" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient>
          <linearGradient id="wlDesert" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fb923c" /><stop offset="1" stopColor="#fde68a" /></linearGradient>
          <linearGradient id="wlSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0ea5e9" /><stop offset="1" stopColor="#1e3a8a" /></linearGradient>
          <linearGradient id="wlJungle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#14532d" /><stop offset="1" stopColor="#16a34a" /></linearGradient>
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
        <rect width={W} height={H} fill="#0f172a" />
        {shown.map(world)}
        <rect x="20" y="338" width={W - 40} height="104" rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {list.map((a, i) => (dnd.held === a ? null : animal(a, i)))}
        {list.map((a, i) => (dnd.held === a ? animal(a, i) : null))}
      </svg>
    </Panel>
  );
}
