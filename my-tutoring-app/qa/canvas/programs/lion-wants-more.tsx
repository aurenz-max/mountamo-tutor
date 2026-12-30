function Display({ params, lumina }) {
  // Lion wants more (ready for kindergarten): which numeral is more, however big it is printed. A friend waits with a plate and the child
  // brings the number asked for. params.numbers: 3 or 4 numerals, 1-5. params.want: the number that fits. params.friend: who is hungry.
  // params.berries: true draws that many berries under each numeral. params.sizes: how big each numeral is printed, 1 is usual.
  const W = 680, H = 450, numbers = (Array.isArray(params.numbers) ? params.numbers : [2, 5, 3]).map(Number).slice(0, 4), want = Number(params.want) || 5, kind = params.friend || 'lion', berries = !!params.berries, sizes = Array.isArray(params.sizes) ? params.sizes : [];
  const svgRef = useRef(null), dnd = useDragDrop({ svgRef, zones: { plate: { x: 300, y: 70, w: 230, h: 180 } }, reach: 34 }), ids = numbers.map((_, i) => 'card-' + i), list = dnd.inZone('plate'), top = list[list.length - 1] || null, on = top ? numbers[ids.indexOf(top)] : null;
  useEffect(() => { lumina.goal(on === want); lumina.scene({ hungryFriend: kind, onThePlate: on === null ? 'nothing yet' : `the numeral ${on}`, onTheTable: numbers.filter((_, i) => ids[i] !== top).map(v => `the numeral ${v}`), berriesDrawnUnderTheNumerals: berries }); }, [on]);
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="lwWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="lwView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#lwView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#774923" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={30 + i * 58} cy={26 + (i % 3) * 46} r="9" fill="#f9c98a" opacity="0.7" />)}<path d="M 0 214 H 680 V 450 H 0 Z" fill="url(#lwWood)" /><path d="M 0 214 H 680" stroke="#f0c894" strokeWidth="8" /><path d="M 0 290 H 680" stroke="#8a5a2b" strokeWidth="4" opacity="0.5" />
            <Buddy kind={kind} x={160} y={250} size={1.12} mood="happy" act={on ? 'nod' : null} actKey={list.length} /></g>
          <g {...dnd.zone('plate')}><ellipse cx="416" cy="206" rx="112" ry="52" fill="#000" opacity="0.18" /><ellipse cx="416" cy="196" rx="112" ry="52" fill="#f8fafc" stroke="#94a3b8" strokeWidth="5" /><ellipse cx="416" cy="192" rx="78" ry="34" fill="#e2e8f0" /></g>
          {ids.map((id, i) => { const v = numbers[i], held = dnd.held === id, p = dnd.pos(id, id === top ? { x: 416, y: 146 } : { x: 340 + (i - (ids.length - 1) / 2) * 152, y: 370 }); return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x="-52" y="-54" width="110" height="122" rx="16" fill="#000" opacity="0.2" /><rect x="-56" y="-60" width="112" height="122" rx="16" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="5" />{held && !dnd.dragging && <rect x="-64" y="-68" width="128" height="138" rx="20" fill="none" stroke="#0891b2" strokeWidth="5" strokeDasharray="8 6" />}<g style={{ pointerEvents: 'none' }}><text y={berries ? -16 : 4} textAnchor="middle" dominantBaseline="central" fontSize={(berries ? 70 : 80) * (Number(sizes[i]) || 1)} fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#7c2d12">{v}</text>{berries && Array.from({ length: v }, (_, k) => <circle key={k} cx={(k - (v - 1) / 2) * 20} cy="42" r="8.5" fill="#6366f1" stroke="#6e71ff" strokeWidth="2" />)}</g></g>; })}
        </g>
      </svg>
    </Panel>
  );
}
