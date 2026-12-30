// How many in all, when some are hidden (K math). Some things stand on the table and some are under a cloth. A tap lifts
// the cloth for a moment, then it falls again, so the child has to hold that number in mind and count on.
// params.thing: an emoji. params.seen: how many stand in the open. params.hidden: how many are under the cloth.
// params.cards: the numbers to choose from. params.hold: how long the cloth stays up, in milliseconds.
// Goal: the box holds how many there are in all. The cloth can be lifted as often as the child likes.
function Display({ params, lumina }) {
  const thing = params.thing || '🍓', seen = Number(params.seen) || 3, hidden = Number(params.hidden) || 2, cards = (Array.isArray(params.cards) ? params.cards : [3, 4, 5, 6]).map(Number).slice(0, 5), hold = Number(params.hold) || 1600;
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const W = 680, H = 400, svgRef = useRef(null), timer = useRef(null), zones = { 'how-many': { x: W - 136, y: 286, w: 108, h: 100 } };
  const dd = useDragDrop({ svgRef, zones, reach: 24, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const [up, setUp] = useState(false), [looks, setLooks] = useState(0);
  const card = dd.inZone('how-many').map(x => cards[Number(x.slice(5)) - 1])[0] ?? null, met = card === seen + hidden;
  useEffect(() => { lumina.goal(met); lumina.scene({ onTheTable: seen, underTheCloth: up ? hidden : 'covered', timesLifted: looks, numberInTheBox: card ?? 'none yet' }); }, [dd.at, up, met]);
  const inHand = dd.held || dd.picked;
  useEffect(() => { if (inHand) lumina.say(WORDS[cards[Number(inHand.slice(5)) - 1]]); }, [inHand]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const lift = () => { clearTimeout(timer.current); playSound('whoosh', { loud: 0.4 }); setUp(true); setLooks(l => l + 1); timer.current = setTimeout(() => setUp(false), hold); };
  const lay = (v, cx, cy) => Array.from({ length: v }, (_, i) => { const cols = v <= 3 ? v : v === 4 ? 2 : 3, r = Math.floor(i / cols), n = Math.min(cols, v - r * cols), R = Math.ceil(v / cols); return <Drawn key={i} lift x={cx + ((i % cols) - (n - 1) / 2) * 66} y={cy + (r - (R - 1) / 2) * 62} textAnchor="middle" dominantBaseline="middle" fontSize="54">{thing}</Drawn>; });
  return (
    <Panel title="Under the Cloth" caption="Tap the cloth to peek. Drag a number to the box.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs /><rect x="8" y="8" width={W - 16} height="262" rx="16" fill="#8a5a34" /><rect x="8" y="8" width={W - 16} height="262" rx="16" fill={Art.fill.shade} />
        {lay(seen, 186, 138)}
        <g id="cloth" onClick={lift} style={{ cursor: 'pointer' }}><rect x="368" y="26" width="284" height="226" rx="16" fill="#5b3a20" fillOpacity="0.5" />{up && lay(hidden, 510, 146)}
          <g style={{ transform: up ? 'translate(0px, -4px)' : 'none' }}>{up ? <g><path d="M 368 34 Q 510 78 652 34 V 22 H 368 Z" fill="#7c3aed" /><path d="M 368 34 Q 510 78 652 34 V 22 H 368 Z" fill={Art.fill.shade} stroke="#c4b5fd" strokeWidth="2" /></g>
            : <g><path d="M 380 36 Q 510 18 640 36 L 652 236 Q 628 254 604 240 Q 576 258 548 242 Q 520 258 492 242 Q 462 258 434 240 Q 402 256 368 236 Z" fill="#7c3aed" /><path d="M 380 36 Q 510 18 640 36 L 652 236 Q 628 254 604 240 Q 576 258 548 242 Q 520 258 492 242 Q 462 258 434 240 Q 402 256 368 236 Z" fill={Art.fill.shade} stroke="#c4b5fd" strokeWidth="2" />{[[440, 90], [560, 80], [500, 150], [600, 170], [420, 180]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="9" fill="#ddd6fe" opacity="0.6" />)}</g>}</g></g>
        <rect x="8" y="280" width={W - 16} height="112" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <rect {...dd.zone('how-many')} x={W - 136} y="292" width="108" height="88" rx="12" fill={dd.hover === 'how-many' ? '#24344f' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />
        {cards.map((v, k) => { const id = 'card-' + (k + 1), z = dd.at[id], p = dd.pos(id, z ? { x: W - 82, y: 336 } : { x: 72 + k * 98, y: 336 }); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-38" y="-36" width="76" height="72" rx="12" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize="42" fontWeight="800" fill="#e2e8f0">{v}</text></g>); })}
      </svg>
    </Panel>
  );
}
