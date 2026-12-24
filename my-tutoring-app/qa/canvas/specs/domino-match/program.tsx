function Display({ params, lumina }) {
  // Domino match (ready for kindergarten): two groups put together make one number. A domino or a numeral stands on the shelf, and the
  // child brings the one from the table that is just as many altogether. params.show and each of params.choices: a numeral (3) or a
  // domino ([2, 1], dots on each half). Four choices.
  const W = 680, H = 440, total = v => (Array.isArray(v) ? v[0] + v[1] : Number(v)), say = v => (Array.isArray(v) ? `a domino with ${v[0]} and ${v[1]}` : `the numeral ${v}`);
  const show = params.show ?? [2, 1], choices = (Array.isArray(params.choices) ? params.choices : [2, 3, 4, 5]).slice(0, 4);
  const svgRef = useRef(null), dnd = useDragDrop({ svgRef, zones: { place: { x: 362, y: 62, w: 196, h: 124 } }, reach: 44 }), ids = choices.map((_, i) => 'card-' + i), list = dnd.inZone('place'), top = list[list.length - 1] || null, on = top ? choices[ids.indexOf(top)] : null;
  useEffect(() => { lumina.goal(on !== null && total(on) === total(show)); lumina.scene({ onTheShelf: say(show), besideIt: on === null ? 'an empty place' : say(on), onTheTable: choices.filter((_, i) => ids[i] !== top).map(say) }); }, [top]);
  const PIPS = { 0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] };
  const tile = v => <g style={{ pointerEvents: 'none' }}>{Array.isArray(v) ? <g><rect x="-71" y="-32" width="150" height="80" rx="14" fill="#000" opacity="0.4" /><rect x="-75" y="-36" width="150" height="80" rx="13" fill="#b9ad90" /><rect x="-75" y="-40" width="150" height="79" rx="13" fill="#f7efdc" /><rect x="-75" y="-40" width="150" height="79" rx="13" fill={Art.fill.shade} opacity="0.28" /><rect x="-73" y="-38" width="146" height="75" rx="11.5" fill="none" stroke="#fff" strokeWidth="2.5" /><path d="M 0 -30 V 30" stroke="#3a3226" strokeWidth="4" strokeLinecap="round" /><path d="M 2.8 -30 V 30" stroke="#fff" strokeWidth="1.6" />{v.map((n, h) => PIPS[n].map(([x, y], i) => <g key={h + '-' + i} transform={`translate(${(h ? 37.5 : -37.5) + x * 20} ${y * 21})`}><circle r="8.5" fill={h ? '#143a93' : '#861313'} /><circle cy="1.2" r="7.2" fill={h ? '#2563eb' : '#dc2626'} /><path d="M -5 4.6 Q 0 8.4 5 4.6" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" /></g>))}</g>
    : <g><rect x="-44" y="-38" width="96" height="92" rx="14" fill="#000" opacity="0.4" /><rect x="-48" y="-42" width="96" height="92" rx="13" fill="#b9ad90" /><rect x="-48" y="-46" width="96" height="91" rx="13" fill="#f7efdc" /><rect x="-48" y="-46" width="96" height="91" rx="13" fill={Art.fill.shade} opacity="0.28" /><rect x="-46" y="-44" width="92" height="87" rx="11.5" fill="none" stroke="#fff" strokeWidth="2.5" /><text y="3" textAnchor="middle" dominantBaseline="central" fontSize="76" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#1e3a8a">{v}</text></g>}</g>;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><clipPath id="doView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#doView)">
          <g style={{ pointerEvents: 'none' }}><Art.Scene w={W} h={H} place="room" ground={280} window={false} rug={false} life={false} />
            <path d="M 132 206 v 40 q 4 -30 34 -40 Z M 548 206 v 40 q -4 -30 -34 -40 Z" fill={Art.fill.wood} stroke="#c98f55" strokeOpacity="0.6" strokeWidth="1.5" /><path d="M 90 210 H 594 L 580 228 H 104 Z" fill="#000" opacity="0.35" /><path d="M 92 176 H 588 L 602 188 H 78 Z" fill={Art.fill.woodLight} /><rect x="78" y="188" width="524" height="20" rx="3" fill={Art.fill.wood} /><path d="M 79 188.5 H 601" stroke="#f3cd99" strokeWidth="2" />
            <path d="M 0 300 L 16 276 H 664 L 680 300 V 440 H 0 Z" fill={Art.fill.wood} /><path d="M 0 300 L 16 276 H 664 L 680 300" fill="none" stroke="#e0ab70" strokeOpacity="0.8" strokeWidth="2.5" />{[322, 352, 398, 424].map((y, k) => <path key={y} d={`M 0 ${y} Q ${180 + k * 60} ${y - 9} 360 ${y} T 680 ${y - 3}`} stroke="#2a180b" strokeOpacity="0.4" strokeWidth="2.5" fill="none" />)}
            <g transform={`translate(218 ${Array.isArray(show) ? 144 : 138})`}>{tile(show)}</g></g>
          <g {...dnd.zone('place')}><rect x="370" y="82" width="180" height="102" rx="18" fill="#0b1220" fillOpacity="0.45" stroke="#cbd5e1" strokeWidth="4" strokeDasharray="10 8" /></g>
          {ids.map((id, i) => { const held = dnd.held === id, p = dnd.pos(id, id === top ? { x: 460, y: 134 } : { x: 340 + (i - (ids.length - 1) / 2) * 164, y: 366 }); return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x="-78" y="-48" width="156" height="96" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <rect x="-81" y="-53" width="162" height="106" rx="18" fill="none" stroke="#0891b2" strokeWidth="5" strokeDasharray="8 6" />}{tile(choices[i])}</g>; })}
        </g>
      </svg>
    </Panel>
  );
}
