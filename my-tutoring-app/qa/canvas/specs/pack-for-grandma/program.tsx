function Display({ params, lumina }) {
  // Pack for Grandma (preschool, age 4): listen for a short list and do all of it. A friend stands by an open suitcase.
  // Four or five things lie on the rug. The child puts things in the case (drag, or tap the thing and then the case) and
  // may take any of them out again. The case takes whatever is put in it.
  // params.friend: a Buddy kind. params.things: 4-5 of 'emoji|name', left to right. params.pack: the names asked for.
  // params.wall, params.rug: colours. It stands in the kit's Art.Scene (a room with that wall); every drop lands in a puff.
  const W = 680, H = 470, things = (Array.isArray(params.things) && params.things.length ? params.things : ['📕|book', '👟|shoe', '🍎|apple', '⚽|ball']).slice(0, 5).map(s => s.split('|')), pack = Array.isArray(params.pack) ? params.pack : [];
  const svgRef = useRef(null), CASE = { x: 236, y: 92, w: 404, h: 210 }, ids = things.map((_, i) => 'thing-' + i);
  const [puff, setPuff] = useState({ n: 0, x: 0, y: 0 });
  const dnd = useDragDrop({ svgRef, zones: { case: CASE }, reach: 36, onDrop: (id, z) => { playSound('pop'); const i = ids.indexOf(id); setPuff(q => ({ n: q.n + 1, x: z ? 438 : W / 2 + (i - (things.length - 1) / 2) * (things.length > 4 ? 130 : 156), y: z ? 270 : 426 })); } });
  const inside = dnd.inZone('case'), names = inside.map(id => things[ids.indexOf(id)][1]);

  useEffect(() => { lumina.goal(names.length === pack.length && pack.every(p => names.includes(p))); lumina.scene({ friend: params.friend, inTheSuitcase: names.length ? names : 'nothing yet', onTheRug: things.map(t => t[1]).filter(t => !names.includes(t)) }); }, [dnd.at]);

  const SLOT = [[300, 252], [438, 252], [576, 252], [368, 252], [506, 252]], gap = things.length > 4 ? 130 : 156;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="pgCase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b433d" /><stop offset="1" stopColor="#0f2d28" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="room" ground={292} wall={params.wall || '#fbe3c0'} window={{ x: 46, y: 30, w: 104, h: 84 }}>
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx="340" cy="404" rx="336" ry="64" fill="#000" opacity="0.18" filter={Art.filter.soft} />
          <ellipse cx="340" cy="398" rx="334" ry="62" fill={params.rug || '#7c9be0'} stroke="#fff" strokeWidth="5" /><ellipse cx="340" cy="398" rx="334" ry="62" fill={Art.fill.shade} opacity="0.5" /><ellipse cx="340" cy="398" rx="331" ry="59" fill="#0b1224" opacity="0.5" /><ellipse cx="340" cy="398" rx="306" ry="48" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="14 10" opacity="0.7" />
          <Buddy kind={params.friend || 'bear'} x={130} y={330} size={params.friend === 'bunny' ? 0.98 : 1.14} act={inside.length ? 'nod' : null} actKey={inside.length} />
        </g>
        <g {...dnd.zone('case')} style={{ cursor: dnd.picked ? 'pointer' : 'default' }}>
          <rect x={CASE.x} y={CASE.y} width={CASE.w} height={CASE.h} fill="transparent" />
          <path d="M 246 206 L 262 88 Q 264 74 280 74 H 596 Q 612 74 614 88 L 630 206 Z" fill="url(#pgCase)" stroke="#123c36" strokeWidth="5" strokeLinejoin="round" /><path d="M 246 206 L 262 88 Q 264 74 280 74 H 596 Q 612 74 614 88 L 630 206 Z" fill={Art.fill.shade} style={{ pointerEvents: 'none' }} /><path d="M 270 196 L 282 96 H 594 L 606 196 Z" fill="#fde9c8" /><path d="M 300 110 L 520 186 M 576 110 L 356 186" stroke="#e9b98a" strokeWidth="9" strokeLinecap="round" />
          <rect x="236" y="204" width="404" height="98" rx="14" fill="#f6d7a8" stroke="#ffc56e" strokeWidth="5" /></g>
        {things.map(([e, name], i) => ({ e: / book$/.test(name) ? '📕' : e, hue: { 'red book': 'hue-rotate(150deg) saturate(1.3)', 'green book': 'hue-rotate(-95deg)' }[name], i, id: ids[i] })).sort((a, b) => (dnd.held === a.id) - (dnd.held === b.id)).map(({ e, hue, i, id }) => { const it = dnd.item(id), k = inside.indexOf(id), held = dnd.held === id, home = k >= 0 ? { x: inside.length > 3 ? 290 + k * 74 : SLOT[inside.length === 2 ? 3 + k : inside.length === 1 ? 1 : k][0], y: 250 } : { x: W / 2 + (i - (things.length - 1) / 2) * gap, y: 396 }, p = dnd.pos(id, home); return <g key={id} {...it} style={{ ...it.style, transform: `translate(${p.x}px, ${p.y}px)`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><circle r="42" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <circle r="46" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="8 6" />}<ellipse cy="32" rx="30" ry="6" fill="#000" opacity="0.2" /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="76" style={hue && { filter: hue }}>{e}</Drawn></g>; })}
        <g style={{ pointerEvents: 'none' }}><Art.Shadow x={438} y={318} w={420} /><path d="M 234 272 H 642 V 296 Q 642 316 622 316 H 254 Q 234 316 234 296 Z" fill="url(#pgCase)" stroke="#123c36" strokeWidth="5" /><path d="M 396 292 q 0 24 42 24 q 42 0 42 -24" fill="none" stroke="#123c36" strokeWidth="9" /></g>
        <Art.Burst x={puff.x} y={puff.y} kind="dust" play={puff.n || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
