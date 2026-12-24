function Display({ params, lumina }) {
  // Domino match (ready for kindergarten): two groups put together make one number. A domino or a numeral stands on the shelf, and the
  // child brings the one from the table that is just as many altogether. params.show and each of params.choices: a numeral (3) or a
  // domino ([2, 1], dots on each half). Four choices.
  const W = 680, H = 440, total = v => (Array.isArray(v) ? v[0] + v[1] : Number(v)), say = v => (Array.isArray(v) ? `a domino with ${v[0]} and ${v[1]}` : `the numeral ${v}`);
  const show = params.show ?? [2, 1], choices = (Array.isArray(params.choices) ? params.choices : [2, 3, 4, 5]).slice(0, 4);
  const svgRef = useRef(null), dnd = useDragDrop({ svgRef, zones: { place: { x: 362, y: 62, w: 196, h: 124 } }, reach: 44 }), ids = choices.map((_, i) => 'card-' + i), list = dnd.inZone('place'), top = list[list.length - 1] || null, on = top ? choices[ids.indexOf(top)] : null;
  useEffect(() => { lumina.goal(on !== null && total(on) === total(show)); lumina.scene({ onTheShelf: say(show), besideIt: on === null ? 'an empty place' : say(on), onTheTable: choices.filter((_, i) => ids[i] !== top).map(say) }); }, [top]);
  const PIPS = { 0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] };
  const tile = v => <g style={{ pointerEvents: 'none' }}>{Array.isArray(v) ? <g><rect x="-72" y="-34" width="150" height="80" rx="14" fill="#000" opacity="0.2" /><rect x="-75" y="-40" width="150" height="80" rx="14" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="4" /><path d="M 0 -32 V 32" stroke="#1e293b" strokeWidth="4" />{v.map((n, h) => PIPS[n].map(([x, y], i) => <circle key={h + '-' + i} cx={(h ? 37.5 : -37.5) + x * 20} cy={y * 21} r="8" fill={h ? '#2563eb' : '#dc2626'} />))}</g>
    : <g><rect x="-45" y="-40" width="96" height="92" rx="14" fill="#000" opacity="0.2" /><rect x="-48" y="-46" width="96" height="92" rx="14" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="5" /><text y="3" textAnchor="middle" dominantBaseline="central" fontSize="76" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#1e3a8a">{v}</text></g>}</g>;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="doWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="doView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#doView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#7a4a23" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 80 + 20} width="36" height="290" fill="#f5d3b3" opacity="0.07" />)}<path d="M 130 208 v 34 l 34 -34 Z M 550 208 v 34 l -34 -34 Z" fill="#8a5a2b" /><rect x="84" y="206" width="520" height="8" fill="#000" opacity="0.14" /><rect x="80" y="186" width="520" height="22" rx="6" fill="url(#doWood)" stroke="#7a4a1f" strokeWidth="3" /><path d="M 0 300 L 16 280 H 664 L 680 300 V 440 H 0 Z" fill="url(#doWood)" /><path d="M 0 300 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" />
            <g transform={`translate(218 ${Array.isArray(show) ? 144 : 138})`}>{tile(show)}</g></g>
          <g {...dnd.zone('place')}><rect x="370" y="82" width="180" height="102" rx="18" fill="#fff" fillOpacity="0.1" stroke="#cbd5e1" strokeWidth="4" strokeDasharray="10 8" /></g>
          {ids.map((id, i) => { const held = dnd.held === id, p = dnd.pos(id, id === top ? { x: 460, y: 134 } : { x: 340 + (i - (ids.length - 1) / 2) * 164, y: 366 }); return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x="-78" y="-48" width="156" height="96" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <rect x="-81" y="-53" width="162" height="106" rx="18" fill="none" stroke="#0891b2" strokeWidth="5" strokeDasharray="8 6" />}{tile(choices[i])}</g>; })}
        </g>
      </svg>
    </Panel>
  );
}
