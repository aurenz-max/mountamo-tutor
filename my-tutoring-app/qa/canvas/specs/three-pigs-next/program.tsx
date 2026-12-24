function Display({ params, lumina }) {
  // Three pigs: what comes next (preschool, age 4). A picture book lies open: the left page shows what just happened in the
  // story, the right page is empty. Three loose pictures lie below. The child taps the one that comes next and it slides
  // onto the empty page; another tap swaps it. Every picture goes onto the page alike.
  // It lies on the kit's Art.Scene tabletop seen from above; a tapped picture hops and lands on the page in a puff.
  // params.now: the picture on the left page. params.next: the right one. params.cards: three pictures, left to right.
  // Pictures: strawBlow, sticksBlow, bricksBlow (the wolf blows), strawDown, sticksDown (the house is down, the pig runs),
  // bricksStand (the house stands, the wolf is worn out), roof (the wolf climbs to the chimney), pot (the wolf lands in the pot).
  const W = 680, H = 460;
  const SAY = { strawBlow: 'the wolf blows at the straw house', sticksBlow: 'the wolf blows at the stick house', bricksBlow: 'the wolf blows at the brick house', strawDown: 'the straw house is down and the pig runs', sticksDown: 'the stick house is down and the pig runs', bricksStand: 'the brick house stands and the wolf is worn out', roof: 'the wolf climbs to the chimney', pot: 'the wolf lands in the hot pot' };
  const cards = Array.isArray(params.cards) && params.cards.length === 3 ? params.cards : ['sticksDown', 'strawDown', 'pot'];
  const now = params.now || 'strawBlow', next = params.next || 'strawDown';
  const [pick, setPick] = useState(null);
  const [taps, setTaps] = useState(0), [landed, setLanded] = useState(0);
  const home = i => ({ x: 122 + i * 218, y: 374 }), PAGE = { x: 478, y: 142 };

  useEffect(() => {
    lumina.goal(pick !== null && cards[pick] === next);
    lumina.scene({ leftPage: SAY[now], loosePictures: cards.map(c => SAY[c]), rightPage: pick === null ? 'empty' : SAY[cards[pick]] });
  }, [pick]);

  const FILL = { straw: ['#facc15', '#a16207'], sticks: ['#b5763a', '#5b3410'], bricks: ['#dc6a4a', '#7f1d1d'] };
  // A house 92 wide, its floor on 0,0.
  const house = kind => {
    const [c, d] = FILL[kind];
    return <g><rect x="-44" y="-62" width="88" height="62" fill={c} stroke={Art.line(c)} strokeWidth="2.5" />
      {kind === 'straw' ? Array.from({ length: 11 }, (_, i) => <path key={i} d={`M ${-40 + i * 8} -60 l ${i % 2 ? 3 : -3} 58`} stroke={d} strokeOpacity="0.55" strokeWidth="2" />) : kind === 'sticks' ? [-50, -38, -26, -14].map(y => <path key={y} d={`M -48 ${y} L 48 ${y + 3}`} stroke={d} strokeWidth="3" />) : [-50, -38, -26, -14].map((y, r) => <g key={y} stroke="#fde2d4" strokeWidth="2"><path d={`M -43 ${y} H 43`} />{[-30, -8, 14, 36].map(x => <path key={x} d={`M ${x - (r % 2) * 11} ${y} V ${y + 12}`} />)}</g>)}
      {kind === 'bricks' && <rect x="18" y="-110" width="18" height="36" fill={c} stroke={Art.line(c)} strokeWidth="2.5" />}
      <path d="M -56 -60 L 0 -104 L 56 -60 Z" fill={kind === 'bricks' ? '#475569' : c} stroke={kind === 'bricks' ? '#94a3b8' : d} strokeWidth="3" strokeLinejoin="round" /><path d="M -13 0 V -28 Q 0 -42 13 -28 V 0 Z" fill="#451a03" /></g>;
  };
  const heap = kind => { const [c, d] = FILL[kind]; return <g>{[[-34, -6, 8], [-12, -12, -22], [14, -8, 30], [34, -5, -10], [0, -22, 4], [-24, -20, 40], [24, -20, -35]].map(([x, y, r], i) => <rect key={i} x={x - 24} y={y - 4} width="48" height={kind === 'straw' ? 6 : 9} rx="3" fill={c} stroke={Art.line(c)} strokeWidth="2" transform={`rotate(${r} ${x} ${y})`} />)}</g>; };
  const E = ({ x, y, s, flip, children }) => <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}><Drawn textAnchor="middle" dominantBaseline="central" fontSize={s}>{children}</Drawn></g>;
  const wind = <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"><path d="M -42 -10 H 6 Q 18 -10 16 -20 Q 10 -28 4 -20" /><path d="M -46 4 H 22" /><path d="M -40 18 H 8 Q 18 20 14 28" /></g>;
  // Every picture fills 196 x 150 around 0,0; the ground is at y 44.
  const scene = k => {
    const kind = k.startsWith('straw') ? 'straw' : k.startsWith('sticks') ? 'sticks' : 'bricks';
    const out = <g><rect x="-98" y="-75" width="196" height="150" fill="#123a6e" /><path d="M -98 34 Q -30 22 30 34 T 98 32 V 75 H -98 Z" fill="#1f5a35" /></g>;
    if (k === 'pot') return <g><rect x="-98" y="-75" width="196" height="150" fill="#4a2c1c" /><rect x="-98" y="46" width="196" height="29" fill="#92400e" /><path d="M -70 46 V -40 Q -70 -62 -48 -62 H 48 Q 70 -62 70 -40 V 46 Z" fill="#7f3b26" /><path d="M -52 46 V -26 Q -50 -44 -30 -44 H 30 Q 50 -44 52 -26 V 46 Z" fill="#1c1210" /><path d="M -34 46 q -6 -18 8 -30 q 2 12 10 12 q 0 -16 14 -24 q 2 16 14 20 q 8 -4 8 -12 q 14 16 4 34 Z" fill="#fb923c" /><E x={0} y={-24} s={58}>🐺</E><path d="M -42 -10 H 42 Q 44 32 0 34 Q -44 32 -42 -10 Z" fill="#334155" stroke="#6eaaff" strokeWidth="3" /><rect x="-47" y="-15" width="94" height="10" rx="5" fill="#64748b" /><path d="M -54 -30 q -8 -10 0 -20 M 56 -30 q 8 -10 0 -20" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g>;
    if (k.endsWith('Blow')) return <g>{out}<g transform="translate(42 46)">{house(kind)}</g><E x={-62} y={18} s={58} flip>🐺</E><g transform="translate(-8 -22) scale(.62)">{wind}</g></g>;
    if (k.endsWith('Down')) return <g>{out}<g transform="translate(-40 54) scale(1.05)">{heap(kind)}</g><E x={54} y={26} s={62} flip>🐖</E><g stroke="#fff" strokeWidth="4" strokeLinecap="round"><path d="M 2 12 H 18 M -4 26 H 14 M 2 40 H 18" /></g></g>;
    if (k === 'roof') return <g>{out}<g transform="translate(16 54) scale(1.1)">{house('bricks')}</g><E x={-6} y={-40} s={50} flip>🐺</E><path d="M -66 54 L -44 -22 M -50 58 L -28 -18 M -62 38 L -46 42 M -56 18 L -40 22 M -50 -2 L -34 2" stroke="#d99a5b" strokeWidth="4" strokeLinecap="round" /></g>;
    return <g>{out}<g transform="translate(38 46)">{house('bricks')}</g><E x={-56} y={42} s={56}>🐺</E><g fill="#7dd3fc" stroke="#6ed0ff" strokeWidth="1.5"><path d="M -86 2 q 7 11 0 16 q -7 -5 0 -16 Z M -30 0 q 7 11 0 16 q -7 -5 0 -16 Z M -58 -10 q 7 11 0 16 q -7 -5 0 -16 Z" /></g></g>;
  };
  const card = k => <g><rect x="-98" y="-71" width="200" height="154" rx="10" fill="#000" opacity="0.25" /><rect x="-102" y="-79" width="204" height="158" rx="10" fill="#fff" stroke="#94a3b8" strokeWidth="2" /><g clipPath="url(#tpCard)">{scene(k)}</g></g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <clipPath id="tpCard"><rect x="-98" y="-75" width="196" height="150" rx="7" /></clipPath>
          <linearGradient id="tpPage" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fffbeb" /><stop offset="1" stopColor="#f3e3bd" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="table">
        <g style={{ pointerEvents: 'none' }}>
          <rect x="64" y="28" width="572" height="256" rx="14" fill="#000" opacity="0.3" filter={Art.filter.soft} /><rect x="54" y="16" width="572" height="256" rx="14" fill="#9f1239" /><rect x="54" y="16" width="572" height="256" rx="14" fill={Art.fill.shade} />
          <path d="M 340 36 Q 200 14 68 28 V 258 Q 200 246 340 264 Z" fill="url(#tpPage)" /><path d="M 340 36 Q 480 14 612 28 V 258 Q 480 246 340 264 Z" fill="url(#tpPage)" /><path d="M 340 36 V 264" stroke="#b08d57" strokeWidth="3" />
          <g id="now" transform="translate(202 142)">{card(now)}</g>
          <rect id="page" x={PAGE.x - 102} y={PAGE.y - 79} width="204" height="158" rx="10" fill="#fff" fillOpacity="0.5" stroke="#b08d57" strokeWidth="3" strokeDasharray="12 9" />
        </g>
        {cards.map((c, i) => { const p = pick === i ? PAGE : home(i); return <g key={c} id={'card-' + c} onClick={() => { setPick(i); setTaps(t => t + 1); setTimeout(() => setLanded(n => n + 1), 420); }} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .45s ease-out' }}><rect x="-102" y="-79" width="204" height="158" fill="transparent" /><g style={{ pointerEvents: 'none' }}><Art.Bounce play={pick === i ? taps : 0} kind="hop">{card(c)}</Art.Bounce></g></g>; })}
        <Art.Burst x={PAGE.x} y={PAGE.y + 70} kind="dust" play={landed || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
