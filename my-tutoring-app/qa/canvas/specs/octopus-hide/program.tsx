function Display({ params, lumina }) {
  // Octopus hides (preschool, age 3): in, on and under. On the sea floor stand an open treasure chest and a rock like a
  // table. The child drags the octopus in the chest, on the rock or under it. It turns the colour of the place where it
  // lands and peeps out, the same for every place, and it can be moved again.
  // params.want: 'in' | 'on' | 'under'. params.start: 'sand' | 'in' | 'on' | 'under'. params.crab: true when a crab that
  // can be moved too stands by; it must stay where it is.
  // It stands in the kit's Art.Scene, with the sea drawn over it (the kit has no place under water); whatever is put down
  // squashes and lands in a puff of sand, the same for every place.
  const W = 680, H = 460;
  const AT = { in: { x: 166, y: 236 }, on: { x: 500, y: 118 }, under: { x: 500, y: 288 }, sand: { x: 316, y: 388 } }, CRAB = { x: 96, y: 402 };
  const HUE = { in: ['#fbbf24', '#b45309'], on: ['#a3b18a', '#4d5d3a'], under: ['#818cf8', '#3730a3'], sand: ['#f472b6', '#9d174d'] };
  const [at, setAt] = useState(AT[params.start] ? params.start : 'sand');
  const [crab, setCrab] = useState('home');
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState(null); // { n, who, x, y }: the last thing put down, for the juice
  const svgRef = useRef(null);
  const SAY = { in: 'in the chest', on: 'on the rock', under: 'under the rock', sand: 'out on the sand', home: 'where it was' };

  useEffect(() => { lumina.goal(at === params.want && crab === 'home'); lumina.scene({ octopus: SAY[at], ...(params.crab ? { crab: SAY[crab] } : {}) }); }, [at, crab]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (who, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ who, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), who = drag.who; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const to = p.x < 300 && p.y < 340 ? 'in' : p.x > 360 && p.y < 196 ? 'on' : p.x > 360 && p.y < 344 ? 'under' : who === 'crab' ? 'home' : 'sand';
    if (who === 'crab') { setCrab(to); if (to === at) setAt('sand'); } else { setAt(to); if (to === crab) setCrab('home'); }
    const q = to === 'home' ? CRAB : AT[to];
    setLand(l => ({ n: (l ? l.n : 0) + 1, who, x: q.x, y: q.y }));
  };
  const held = who => !!drag && drag.who === who;
  const bump = who => (land && land.who === who ? land.n : 0);

  const octopus = () => {
    const p = held('octopus') ? drag : AT[at], [c, d] = HUE[held('octopus') ? 'sand' : at];
    return <g id="octopus" onPointerDown={e => grab('octopus', e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held('octopus') ? 'none' : 'transform .35s ease-out' }}>
      <rect x="-54" y="-54" width="108" height="108" fill="transparent" /><Art.Bounce play={bump('octopus')} kind="squash">{[-38, -22, -7, 8, 23, 38].map((x, i) => <path key={x} d={`M ${x * 0.7} 12 Q ${x * 1.1} 34 ${x * 1.15 + (i < 3 ? -9 : 9)} 44`} fill="none" stroke={d} strokeWidth="15" strokeLinecap="round" />)}{[-38, -22, -7, 8, 23, 38].map((x, i) => <path key={x} d={`M ${x * 0.7} 12 Q ${x * 1.1} 34 ${x * 1.15 + (i < 3 ? -9 : 9)} 44`} fill="none" stroke={c} strokeWidth="10" strokeLinecap="round" style={{ transition: 'stroke .4s' }} />)}
      <path d="M -38 12 Q -46 -50 0 -52 Q 46 -50 38 12 Q 20 24 0 22 Q -20 24 -38 12 Z" fill={c} stroke={Art.line(c)} strokeWidth="3" style={{ transition: 'fill .4s' }} /><ellipse cx="-14" cy="-38" rx="12" ry="6" fill="#fff" opacity="0.4" transform="rotate(-18 -14 -38)" />{[-15, 15].map(x => <g key={x}><circle cx={x} cy="-14" r="11" fill="#fff" stroke={d} strokeWidth="2" /><circle cx={x} cy="-13" r="5.5" fill="#1c1917" /><circle cx={x + 2} cy="-16" r="2" fill="#fff" /></g>)}<path d="M -9 5 Q 0 12 9 5" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" /></Art.Bounce></g>;
  };
  const crabby = () => { const p = held('crab') ? drag : crab === 'home' ? CRAB : AT[crab]; return <g id="crab" onPointerDown={e => grab('crab', e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held('crab') ? 'none' : 'transform .35s ease-out' }}><rect x="-46" y="-44" width="92" height="88" fill="transparent" /><Art.Bounce play={bump('crab')} kind="squash"><Drawn lift textAnchor="middle" dominantBaseline="central" fontSize="100">🦀</Drawn></Art.Bounce></g>; };
  const inChest = [at === 'in' && !held('octopus') && 'octopus', crab === 'in' && !held('crab') && 'crab'].filter(Boolean);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="ohSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#216073" /><stop offset="1" stopColor="#132f40" /></linearGradient><linearGradient id="ohRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a8b39a" /><stop offset="1" stopColor="#65705c" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="beach" ground={346} sun={false} clouds={0} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the sea over the kit's beach: water, light from above, sand, weed and bubbles */}
          <rect width={W} height={H} fill="url(#ohSea)" /><Art.Glow x={340} y={-40} r={300} color="#e0f7ff" />{[[60, 150], [230, 330], [420, 560]].map(([a, b]) => <path key={a} d={`M ${a} 0 H ${a + 60} L ${b + 60} 350 H ${b - 30} Z`} fill="#fff" opacity="0.09" />)}
          <path d={`M 0 346 Q 170 326 340 344 T ${W} 340 V ${H} H 0 Z`} fill="#4a4030" /><path d={`M 0 346 Q 170 326 340 344 T ${W} 340 V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.55" />{[[240, 404], [470, 420], [600, 396], [40, 430]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="16" ry="4" fill="#8a7a50" opacity="0.6" />)}
          {[[334, 346], [652, 350], [30, 346]].map(([x, y], i) => <Art.Sway key={x} deg={6} s={3 + i * 0.6}><path d={`M ${x} ${y} q -20 -40 2 -78 q 22 36 -2 78 M ${x + 20} ${y} q -10 -28 7 -54 q 14 28 -7 54`} fill="#2f9e6e" stroke="#6effc0" strokeWidth="2" /></Art.Sway>)}
          {[[334, 70], [350, 44], [326, 24], [36, 130], [50, 100], [640, 60]].map(([x, y], i) => <Art.Float key={x + ',' + y} amp={6} s={2.4 + (i % 3) * 0.5} delay={-i * 0.4}><circle cx={x} cy={y} r={6 + (i % 3) * 3} fill="#fff" fillOpacity="0.15" stroke="#e0f7ff" strokeWidth="3" /></Art.Float>)}
          {/* the rock: two legs and a flat top, dark underneath */}
          <Art.Shadow x={500} y={348} w={280} h={9} /><path d="M 408 206 H 594 V 344 H 408 Z" fill="#123a5c" /><path d="M 376 186 Q 372 160 406 160 Q 500 148 596 160 Q 628 162 626 188 Q 624 208 604 210 L 624 346 H 572 L 566 226 Q 566 212 552 212 H 450 Q 436 212 436 226 L 428 346 H 376 L 398 210 Q 378 208 376 186 Z" fill="url(#ohRock)" stroke="#3f4a38" strokeWidth="4" strokeLinejoin="round" /><path d="M 396 176 Q 500 162 604 176" fill="none" stroke="#d3dcc6" strokeWidth="7" strokeLinecap="round" opacity="0.8" />
          {/* the chest, lid open behind */}
          <Art.Shadow x={166} y={352} w={250} h={12} /><path d="M 62 226 L 74 146 Q 166 112 258 146 L 270 226 Z" fill={Art.fill.wood} stroke="#4a260c" strokeWidth="4" strokeLinejoin="round" /><path d="M 78 222 L 88 158 Q 166 130 244 158 L 254 222 Z" fill="#4a260c" /><path d="M 62 226 H 270 V 262 H 62 Z" fill="#2c1505" />
        </g>
        {inChest.includes('octopus') && octopus()}{inChest.includes('crab') && crabby()}
        <g style={{ pointerEvents: 'none' }}><path d="M 56 258 H 276 L 266 350 H 66 Z" fill={Art.fill.wood} stroke="#4a260c" strokeWidth="4" strokeLinejoin="round" /><path d="M 56 258 H 276 L 266 350 H 66 Z" fill={Art.fill.shade} />{[100, 232].map(x => <path key={x} d={`M ${x - 8} 258 H ${x + 8} V 350 H ${x - 8} Z`} fill="#fbbf24" stroke="#ffd76e" strokeWidth="2" />)}<rect x="148" y="250" width="36" height="38" rx="6" fill="#fbbf24" stroke="#ffd76e" strokeWidth="3" /><rect x="148" y="250" width="36" height="38" rx="6" fill={Art.fill.gold} opacity="0.6" /><circle cx="166" cy="266" r="5" fill="#4a260c" /><path d="M 166 266 v 12" stroke="#4a260c" strokeWidth="4" /></g>
        {['in', 'on', 'under'].map(k => <rect key={k} id={'place-' + k} x={AT[k].x - 8} y={AT[k].y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {params.crab && !inChest.includes('crab') && !held('crab') && crabby()}{!inChest.includes('octopus') && !held('octopus') && octopus()}{held('crab') && crabby()}{held('octopus') && octopus()}
        {land && <Art.Burst x={land.x} y={land.y + 40} kind="dust" play={land.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
