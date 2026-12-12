function Display({ params, lumina }) {
  // Hide by colour (preschool, age 3): the same colour is hard to see. A friend wants to play hide and seek. Three heaps
  // stand in the garden, each of one colour: green leaves, orange pumpkins, white snow. The child drags the friend into a
  // heap (or taps the friend, then the heap). The friend hides there, whichever it is, and can be seen a little or a lot.
  // params.friend: a Buddy kind. params.color: the friend's colour, if not its own. params.heaps: 3 of 'green' | 'orange' |
  // 'brown' | 'white' | 'red' | 'blue' | 'yellow', left to right. params.same: the colour that is the friend's.
  const W = 680, H = 460, heaps = (Array.isArray(params.heaps) && params.heaps.length ? params.heaps : ['orange', 'green', 'red']).slice(0, 3);
  const svgRef = useRef(null), X = [124, 340, 556], TOP = 72;
  const dnd = useDragDrop({ svgRef, zones: Object.fromEntries(heaps.map((_, i) => ['heap-' + i, { x: X[i] - 96, y: TOP, w: 192, h: 200 }])), reach: 40, onDrop: (_, z) => { if (z) playSound('whoosh'); } });
  const zone = dnd.at.friend, at = zone ? Number(zone.slice(5)) : -1;
  const HEAP = { green: ['#4ade80', '#16803c', 'green leaves'], orange: ['#f59e0b', '#a3560a', 'orange pumpkins'], brown: ['#b87a45', '#6b3d1a', 'brown leaves'], white: ['#e2e8f0', '#94a3b8', 'white snow'], red: ['#ef4444', '#8f1f1a', 'red roses'], blue: ['#60a5fa', '#1e4fa3', 'blue flowers'], yellow: ['#fde047', '#a67c0a', 'yellow flowers'] };

  useEffect(() => { lumina.goal(at >= 0 && heaps[at] === params.same); lumina.scene({ friend: params.friend, friendsColour: params.same, heaps: heaps.map(h => HEAP[h][2]), friendIs: at < 0 ? 'on the path' : `in the ${HEAP[heaps[at]][2]}` }); }, [dnd.at]);

  const bit = (k, c, d) => k === 'orange' ? <g><ellipse rx="27" ry="21" fill={c} stroke={d} strokeWidth="3" /><ellipse rx="11" ry="21" fill="none" stroke={d} strokeWidth="2.5" opacity="0.6" /><path d="M 0 -20 q 2 -9 8 -11" stroke="#3f6212" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
    : k === 'white' ? <g><circle r="25" fill={c} stroke={d} strokeWidth="2.5" /><path d="M -14 -8 q 5 -9 14 -9" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
      : k === 'green' || k === 'brown' ? <g transform="rotate(-28)"><path d="M -29 0 Q 0 -27 29 0 Q 0 27 -29 0 Z" fill={c} stroke={d} strokeWidth="3" /><path d="M -22 0 H 22" stroke={d} strokeWidth="2.5" opacity="0.6" /></g>
        : <g>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={15 * Math.cos(a * Math.PI / 180)} cy={15 * Math.sin(a * Math.PI / 180)} r="13" fill={c} stroke={d} strokeWidth="2.5" />)}<circle r="8" fill="#fff7d6" stroke={d} strokeWidth="2" /></g>;
  const BACK = [[0, 0], [-46, 22], [46, 22], [-22, 36], [24, 38], [-72, 66], [72, 66], [-40, 72], [0, 70], [40, 72]], FRONT = [[-76, 112], [-38, 104], [0, 112], [38, 104], [76, 112], [-84, 146], [-48, 142], [-12, 146], [24, 142], [58, 146], [86, 144]];
  const heap = (i, list) => { const k = heaps[i], [c, d] = HEAP[k] || HEAP.green; return list.map(([x, y]) => <g key={x + ',' + y} transform={`translate(${x} ${y})`}>{bit(k, c, d)}</g>); };
  const held = dnd.held === 'friend', p = dnd.pos('friend', at < 0 ? { x: 340, y: 370 } : { x: X[at], y: TOP + 92 }), it = dnd.item('friend');
  const friend = <g {...it} style={{ ...it.style, transform: `translate(${p.x}px, ${p.y}px)`, transition: dnd.dragging ? 'none' : 'transform .3s ease-out' }}><rect x="-56" y="-72" width="112" height="132" fill="transparent" />{held && !dnd.dragging && <ellipse cy="58" rx="56" ry="14" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="8 6" />}<g style={{ pointerEvents: 'none' }}><Buddy kind={params.friend} x={0} y={60} size={params.friend === 'bunny' ? 0.7 : 0.8} {...(params.color ? { color: params.color } : {})} /></g></g>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="hcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0f5" /><stop offset="1" stopColor="#e8f7ff" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#hcSky)" /><circle cx="628" cy="42" r="22" fill="#fde047" /><path d="M 210 46 q -4 -20 17 -18 q 7 -20 27 -12 q 22 -5 24 15 q 17 2 12 15 Z" fill="#fff" />
          {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M ${i * 52 - 6} 214 V 138 L ${i * 52 + 14} 122 L ${i * 52 + 34} 138 V 214 Z`} fill="#fdf6e7" stroke="#cbb892" strokeWidth="3" />)}<path d="M 0 158 H 680 M 0 194 H 680" stroke="#cbb892" strokeWidth="8" />
          <path d={`M 0 206 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#a9d38a" /><path d="M 0 372 Q 170 350 340 366 T 680 360 V 430 Q 510 424 340 436 T 0 434 Z" fill="#ecd9ac" />
          {X.map(x => <ellipse key={x} cx={x} cy={TOP + 168} rx="108" ry="14" fill="#000" opacity="0.14" />)}
        </g>
        {heaps.map((_, i) => <g key={i} {...dnd.zone('heap-' + i)} transform={`translate(${X[i]} ${TOP + 26})`} style={{ cursor: dnd.picked ? 'pointer' : 'default' }}><rect x="-96" y="-26" width="192" height="200" fill="transparent" /><path d="M -92 158 Q -88 84 -44 34 Q 0 -24 44 34 Q 88 84 92 158 Z" fill={(HEAP[heaps[i]] || HEAP.green)[1]} />{heap(i, BACK)}{at !== i && heap(i, FRONT)}</g>)}
        {at >= 0 && !dnd.dragging && friend}
        {at >= 0 && <g transform={`translate(${X[at]} ${TOP + 26})`} style={{ pointerEvents: 'none' }}>{heap(at, FRONT)}</g>}
        {(at < 0 || dnd.dragging) && friend}
      </svg>
    </Panel>
  );
}
