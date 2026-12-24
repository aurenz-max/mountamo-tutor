function Display({ params, lumina }) {
  // Toy map (ready for kindergarten): a small picture map stands for a real place. The map on the left shows the garden from
  // above, with an X where a toy is under the ground. The child puts the spade on the same spot in the garden on the right.
  // Places are numbered 0-8, left to right, top row first. params.marks: what stands in the garden, [name, place].
  // params.spots: places where the ground is soft. params.x: the place with the X. params.mapShows: the marks drawn on the map.
  const W = 680, H = 450, PIC = { tree: '🌳', house: '🏡', pond: '', flowers: '🌷', mushroom: '🍄', swing: '🎠' };
  const marks = (Array.isArray(params.marks) ? params.marks : [['tree', 0], ['house', 8]]).filter(a => Array.isArray(a) && a[0] in PIC), spots = (Array.isArray(params.spots) ? params.spots : [1, 3, 5, 7]).map(Number), x = Number(params.x) || 0, shows = Array.isArray(params.mapShows) ? params.mapShows : marks.map(a => a[0]);
  const svgRef = useRef(null), gx = i => 316 + (i % 3) * 138, gy = i => 84 + Math.floor(i / 3) * 138, mx = i => 46 + (i % 3) * 62, my = i => 59 + Math.floor(i / 3) * 62;
  const zones = Object.fromEntries(spots.map(i => ['spot-' + i, { x: gx(i) - 46, y: gy(i) - 40, w: 92, h: 80 }]));
  const dnd = useDragDrop({ svgRef, zones, reach: 36, onDrop: (it, z) => { if (z) playSound('pop'); } }), at = dnd.at.spade ? Number(dnd.at.spade.slice(5)) : null;
  const ROW = ['top', 'middle', 'bottom'], COL = ['left', 'middle', 'right'], say = i => `${ROW[Math.floor(i / 3)]} row, ${COL[i % 3]}`;
  useEffect(() => { lumina.goal(at === x); lumina.scene({ theGardenHas: marks.map(([k, i]) => `${k} (${say(i)})`), theMapShows: shows, spadeIsAt: at === null ? 'not in the garden yet' : say(at) }); }, [at]);
  const thing = (k, s) => (k === 'pond' ? <g><ellipse rx={s * 0.56} ry={s * 0.4} fill="#38bdf8" stroke="#6ed2ff" strokeWidth={s * 0.05} /><path d={`M ${-s * 0.28} ${-s * 0.06} q ${s * 0.14} ${-s * 0.1} ${s * 0.28} 0 M ${-s * 0.04} ${s * 0.14} q ${s * 0.14} ${-s * 0.1} ${s * 0.28} 0`} stroke="#e0f2fe" strokeWidth={s * 0.05} fill="none" strokeLinecap="round" /></g> : <Drawn textAnchor="middle" dominantBaseline="central" fontSize={s}>{PIC[k]}</Drawn>);
  const p = dnd.pos('spade', at === null ? { x: 108, y: 348 } : { x: gx(at) + 8, y: gy(at) - 10 }), held = dnd.held === 'spade';
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="tmGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#1a412c" /></linearGradient><clipPath id="tmView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#tmView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#6a411f" />{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M 0 ${i * 40 + 20} H 226`} stroke="#d8bf92" strokeWidth="3" />)}
            <rect x="226" y="0" width="454" height="450" fill="url(#tmGrass)" />{Array.from({ length: 24 }, (_, i) => <path key={i} d={`M ${250 + ((i * 97) % 410)} ${24 + ((i * 61) % 410)} l -4 -9 m 4 9 l 0 -12 m 0 12 l 5 -8`} stroke="#4d9a3a" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />)}
            {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M ${226 - 9} ${i * 32 - 4} h 18 v 24 h -18 Z`} fill="#f8fafc" stroke="#94a3b8" strokeWidth="2.5" />)}
            <g transform="rotate(-3 108 124)"><rect x="12" y="24" width="200" height="206" rx="6" fill="#000" opacity="0.16" /><rect x="8" y="18" width="200" height="206" rx="6" fill="#c9e8b5" stroke="#b08a4e" strokeWidth="5" />{marks.filter(a => shows.includes(a[0])).map(([k, i], n) => <g key={n} transform={`translate(${mx(i)} ${my(i)})`}>{thing(k, 44)}</g>)}<path d={`M ${mx(x) - 15} ${my(x) - 15} l 30 30 m 0 -30 l -30 30`} stroke="#dc2626" strokeWidth="9" strokeLinecap="round" /></g>
            {marks.map(([k, i], n) => <g key={n} transform={`translate(${gx(i)} ${gy(i)})`}><ellipse cy="40" rx="40" ry="8" fill="#000" opacity={k === 'pond' ? 0 : 0.18} />{thing(k, 92)}</g>)}
          </g>
          {spots.map(i => <g key={i} {...dnd.zone('spot-' + i)}><rect x={gx(i) - 46} y={gy(i) - 40} width="92" height="80" fill="#fff" fillOpacity="0.001" /><ellipse cx={gx(i)} cy={gy(i) + 10} rx="42" ry="24" fill="#8a5a2b" stroke="#ffb66e" strokeWidth="3" /><path d={`M ${gx(i) - 24} ${gy(i) + 6} q 10 -8 20 0 M ${gx(i) + 4} ${gy(i) + 14} q 10 -8 20 0`} stroke="#b98a50" strokeWidth="4" fill="none" strokeLinecap="round" /></g>)}
          <g {...dnd.item('spade')} style={{ ...dnd.item('spade').style, transform: `translate(${p.x}px, ${p.y}px) scale(${at !== null && !held ? 0.8 : 1})`, transition: held && dnd.dragging ? 'none' : 'transform .25s ease-out' }}><rect x="-48" y="-78" width="96" height="156" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <rect x="-52" y="-82" width="104" height="164" rx="18" fill="none" stroke="#22d3ee" strokeWidth="5" strokeDasharray="8 6" />}<g style={{ pointerEvents: 'none' }}><path d="M 0 -58 V 14" stroke="#7a4a1f" strokeWidth="17" strokeLinecap="round" /><path d="M 0 -58 V 14" stroke="#d19a55" strokeWidth="10" strokeLinecap="round" /><path d="M -20 -62 H 20" stroke="#7a4a1f" strokeWidth="17" strokeLinecap="round" /><path d="M -20 -62 H 20" stroke="#d19a55" strokeWidth="10" strokeLinecap="round" /><path d="M -28 10 H 28 V 36 Q 28 58 0 72 Q -28 58 -28 36 Z" fill="#cbd5e1" stroke="#cbd5e1" strokeWidth="4" strokeLinejoin="round" /><path d="M -14 20 V 40" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></g></g>
        </g>
      </svg>
    </Panel>
  );
}
