// Many want it, or few want it (K social studies: demand). Children at a stall each think of the thing they want.
// params.kids: 5 to 9 emojis of things, one for each child (what that child wants). params.things: the 3 or 4 things on
// the stall: [{ pic, say }]. params.many: from this many children on, many want it.
// The child puts each thing under "many want it" or "few want it". Goal: every thing is where the crowd says.
function Display({ params, lumina }) {
  const kids = (Array.isArray(params.kids) ? params.kids : ['🪁', '🪁', '🪁', '✏️', '🪁']).slice(0, 9), things = (Array.isArray(params.things) ? params.things : [{ pic: '🪁', say: 'a kite' }, { pic: '✏️', say: 'a pencil' }]).slice(0, 5), many = Number(params.many) || 3;
  const FACES = ['👧🏽', '👦🏻', '👧🏾', '👦🏿', '👧🏻', '👦🏽', '👧🏽', '👦🏻', '👧🏾'], W = 680, H = 480, CW = Math.min(110, (W - 20) / kids.length), svgRef = useRef(null);
  const zones = { 'in-many': { x: 10, y: 178, w: 326, h: 176 }, 'in-few': { x: 344, y: 178, w: 326, h: 176 } };
  const dd = useDragDrop({ svgRef, zones, reach: 16, onDrop: () => playSound('pop') }), id = k => 'thing-' + (k + 1);
  const count = t => kids.filter(k => k === t.pic).length, met = things.every((t, k) => dd.at[id(k)] === (count(t) >= many ? 'in-many' : 'in-few'));
  useEffect(() => { lumina.goal(met); lumina.scene({ childrenWant: kids.map(k => (things.find(t => t.pic === k) || { say: 'something else' }).say), manyWantIt: things.filter((_, k) => dd.at[id(k)] === 'in-many').map(t => t.say), fewWantIt: things.filter((_, k) => dd.at[id(k)] === 'in-few').map(t => t.say) }); }, [dd.at, met]);
  const inHand = dd.held || dd.picked; useEffect(() => { if (inHand) lumina.say(things[Number(inHand.slice(6)) - 1].say); }, [inHand]);
  const pic = (e, x, y, s) => <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s}>{e}</Drawn>;
  return (
    <Panel title="Who Wants It?" caption="Look what each child wants. Drag each thing to many or few.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs /><rect x="8" y="6" width={W - 16} height="164" rx="14" fill="#1b2a4a" />
        {kids.map((k, i) => { const x = W / 2 + (i - (kids.length - 1) / 2) * CW; return <g key={i}><rect x={x - 32} y="14" width="64" height="62" rx="22" fill="#e2e8f0" /><circle cx={x - 6} cy="84" r="5" fill="#e2e8f0" /><circle cx={x - 2} cy="94" r="3" fill="#e2e8f0" />{pic(k, x, 45, 44)}{pic(FACES[i], x, 132, 62)}</g>; })}
        {[['in-many', 'Many want it', 'many want it', 5], ['in-few', 'Few want it', 'only a few want it', 1]].map(([z, label, say, m]) => { const b = zones[z], d = dd.zone(z); return <g key={z}><rect {...d} onClick={e => (dd.picked && d.onClick ? d.onClick(e) : lumina.say(say))} x={b.x} y={b.y + 2} width={b.w} height={b.h - 4} rx="14" fill={dd.hover === z ? '#24344f' : '#16223a'} stroke="#64748b" strokeWidth="2" style={{ cursor: 'pointer' }} />
          <g style={{ pointerEvents: 'none' }}><text x={b.x + 16} y={b.y + 34} fontSize="21" fontWeight="700" fill="#e2e8f0">{label}</text>{Array.from({ length: m }, (_, i) => <g key={i} transform={`translate(${b.x + b.w - 24 - i * 22}, ${b.y + 26})`} fill="#94a3b8"><circle cy="-6" r="6" /><path d="M -9 12 Q 0 -4 9 12 Z" /></g>)}</g></g>; })}
        <rect x="8" y="364" width={W - 16} height="108" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {things.map((t, k) => { const i = id(k), z = zones[dd.at[i]], l = z ? dd.inZone(dd.at[i]) : [], p = dd.pos(i, z ? { x: z.x + z.w * ((l.indexOf(i) + 0.5) / Math.max(2, l.length)), y: z.y + 108 } : { x: W / 2 + (k - (things.length - 1) / 2) * 120, y: 418 }); return <g key={i} {...dd.item(i)} transform={`translate(${p.x}, ${p.y})`}><circle r="42" fill={dd.picked === i ? '#475569' : 'transparent'} />{pic(t.pic, 0, 0, 74)}</g>; })}
      </svg>
    </Panel>
  );
}
