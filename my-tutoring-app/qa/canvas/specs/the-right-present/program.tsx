function Display({ params, lumina }) {
  // The right present (preschool, age 4): other people like their own things, and what they have shows what they like. A
  // friend has a birthday. Three things the friend has are on the shelf and go together. Three presents wait on the table.
  // The child gives one to the friend, who takes whatever is given; another one takes its place.
  // params.friend: a Buddy kind. params.shelf: 3 of 'emoji|name'. params.presents: 3 of 'emoji|name', left to right.
  // params.loves: the place of the present that goes with the shelf, from 0. params.wall: the wall's colour.
  // It stands in the kit's Art.Scene (a room by day in the wall's colour); any present given shows hearts over the friend.
  const W = 680, H = 460, read = a => (Array.isArray(a) ? a : []).map(s => String(s).split('|')), shelf = read(params.shelf).slice(0, 3), presents = read(params.presents).slice(0, 3);
  const ids = presents.map((_, i) => 'present-' + i), svgRef = useRef(null);
  const [gifts, setGifts] = useState(0); // juice: hearts for every present given, whichever it is
  const dnd = useDragDrop({ svgRef, zones: { friend: { x: 60, y: 90, w: 230, h: 220 } }, reach: 40, onDrop: (id, z) => { if (z) { playSound('pop'); setGifts(k => k + 1); ids.forEach(o => { if (o !== id) dnd.move(o, null); }); } } });
  const given = dnd.inZone('friend').slice(-1)[0], gi = ids.indexOf(given);

  useEffect(() => { lumina.goal(gi >= 0 && gi === Number(params.loves)); lumina.scene({ friend: params.friend, onTheShelf: shelf.map(s => s[1]), onTheTable: presents.filter((_, i) => i !== gi).map(s => s[1]), friendHolds: gi < 0 ? 'nothing yet' : presents[gi][1] }); }, [dnd.at]);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="rpTable" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#84263f" /><stop offset="1" stopColor="#641f33" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="room" ground={296} window={false} wall={params.wall || '#bfe3f5'}>
        <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 72 + 10} width="24" height="290" fill="#fff" opacity="0.06" />)}
          {/* bunting */}<path d="M 0 14 Q 170 62 340 22 T 680 18" fill="none" stroke="#64748b" strokeWidth="3" />{[[50, 27], [118, 38], [186, 42], [254, 36], [322, 25], [398, 14], [470, 9], [546, 10], [622, 14]].map(([x, y], i) => <path key={x} d={`M ${x - 18} ${y - 2} L ${x + 18} ${y - 2} L ${x} ${y + 30} Z`} fill={['#ef4444', '#facc15', '#3b82f6', '#22c55e'][i % 4]} stroke="#fff" strokeWidth="2" />)}
          {/* the friend's shelf */}<rect x="344" y="100" width="312" height="148" rx="10" fill="#000" opacity="0.18" filter={Art.filter.soft} /><rect x="338" y="92" width="312" height="148" rx="10" fill="#8a5426" stroke="#ffb16e" strokeWidth="5" /><rect x="338" y="92" width="312" height="148" rx="10" fill={Art.fill.wood} opacity="0.7" /><rect x="352" y="106" width="284" height="112" rx="4" fill="#5e3516" /><rect x="352" y="206" width="284" height="14" fill="#c98f58" /><rect x="352" y="206" width="284" height="14" fill={Art.fill.shade} />{shelf.map(([e, name], i) => <Drawn key={i} x={402 + i * 92} y="166" textAnchor="middle" dominantBaseline="central" fontSize="76" style={/^red car/.test(name) ? { filter: 'hue-rotate(138deg) saturate(1.7) brightness(0.8)' } : undefined}>{e}</Drawn>)}
          <Art.Shadow x={172} y={318} w={190} /><Buddy kind={params.friend} x={172} y={318} size={1.2} act={gi < 0 ? null : 'nod'} actKey={gi} /><g transform={`translate(172 ${params.friend === 'bunny' ? 148 : 144})`}><path d="M -24 0 L 0 -50 L 24 0 Q 0 9 -24 0 Z" fill="#facc15" stroke="#ffe26e" strokeWidth="3.5" strokeLinejoin="round" /><circle cx="-6" cy="-10" r="4" fill="#ef4444" /><circle cx="7" cy="-18" r="4" fill="#3b82f6" /><circle cy="-50" r="7" fill="#ef4444" stroke="#ff6e6e" strokeWidth="2.5" /></g>
        </g>
        <rect {...dnd.zone('friend')} x="60" y="90" width="230" height="220" rx="20" fill="#fff" fillOpacity="0.001" style={{ cursor: dnd.picked ? 'pointer' : 'default' }} />
        <g style={{ pointerEvents: 'none' }}><path d={`M 0 344 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#rpTable)" /><path d={`M 0 344 H ${W} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.5" /><path d="M 0 344 H 680" stroke="#fff" strokeWidth="6" opacity="0.8" /></g>
        {presents.map(([e, name], i) => { const id = ids[i], it = dnd.item(id), held = dnd.held === id, p = dnd.pos(id, gi === i ? { x: 172, y: 262 } : { x: W / 2 + (i - 1) * 180, y: 402 }); return <g key={id} {...it} style={{ ...it.style, transform: `translate(${p.x}px, ${p.y}px)`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><circle r="44" fill="transparent" />{gi !== i && !(held && dnd.dragging) && <Art.Shadow x={0} y={38} w={86} />}{held && !dnd.dragging && <circle r="46" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="7 6" />}<Drawn textAnchor="middle" dominantBaseline="central" fontSize="84" style={/^red car/.test(name) ? { filter: 'hue-rotate(138deg) saturate(1.7) brightness(0.8)' } : undefined}>{e}</Drawn></g>; })}
        <Art.Burst x={172} y={120} kind="hearts" play={gifts || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
