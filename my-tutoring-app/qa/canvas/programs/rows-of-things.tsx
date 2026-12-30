// Count things that stand in rows, or put out the number you are asked for (K math, up to 20).
// params.thing: an emoji. params.per: how many fit in one row (5 or 10). params.places: how many places there are (up to 20).
// params.mode: 'count' (params.have things stand in the rows; a tap marks one as counted; the number goes in the box) or
//   'take' (the rows are empty; a tap on a place puts one there or takes it away; the child puts out params.want).
// params.gaps: places (from 1) left empty in 'count', so the rows are not always full.
// params.cards: the numbers to choose from in 'count'.
// Goal: the box holds how many there are; or exactly the wanted number is out. No count is ever shown.
function Display({ params, lumina }) {
  const thing = params.thing || '🥚', per = Number(params.per) || 5, places = Math.min(20, Number(params.places) || 10), take = params.mode === 'take', have = Number(params.have) || 0, want = Number(params.want) || 0, gaps = (params.gaps || []).map(Number), cards = (Array.isArray(params.cards) ? params.cards : []).map(Number).slice(0, 5);
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const rows = Math.ceil(places / per), W = 680, S = per > 5 ? 62 : 74, FH = rows * S + 40, H = FH + (take ? 12 : 116), svgRef = useRef(null), zones = take ? {} : { 'how-many': { x: W - 140, y: FH + 8, w: 112, h: 100 } };
  const dd = useDragDrop({ svgRef, zones, reach: 20, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const full = k => !gaps.includes(k) && k - gaps.filter(g => g < k).length <= have;
  const [out, setOut] = useState({}), n = Object.values(out).filter(Boolean).length, card = take ? null : dd.inZone('how-many').map(x => cards[Number(x.slice(5)) - 1])[0] ?? null;
  const met = take ? n === want : card === have;
  useEffect(() => { lumina.goal(met); lumina.scene(take ? { rowsOf: per, thingsOut: n } : { rowsOf: per, markedAsCounted: n, numberInTheBox: card ?? 'none yet' }); }, [out, dd.at, met]);
  const inHand = dd.held || dd.picked; useEffect(() => { if (inHand) lumina.say(WORDS[cards[Number(inHand.slice(5)) - 1]]); }, [inHand]);
  const tap = k => { playSound('pop'); setOut(o => ({ ...o, [k]: !o[k] })); };
  return (
    <Panel title={take ? 'Put Them Out' : 'Count the Rows'} caption={take ? 'Tap a place to put one there. Tap it again to take it away.' : 'Tap each one as you count it. Drag the number to the box.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <rect x={W / 2 - (per * S) / 2 - 14} y="6" width={per * S + 28} height={rows * S + 28} rx="16" fill="#8a5a34" /><rect x={W / 2 - (per * S) / 2 - 14} y="6" width={per * S + 28} height={rows * S + 28} rx="16" fill={Art.fill.shade} />
        {Array.from({ length: places }, (_, i) => i + 1).map(k => { const x = W / 2 + (((k - 1) % per) - (per - 1) / 2) * S, y = 20 + S / 2 + Math.floor((k - 1) / per) * S, there = take ? !!out[k] : full(k); return (
          <g key={k} id={'spot-' + k} {...(take || there ? { onClick: () => tap(k), style: { cursor: 'pointer' } } : {})} transform={`translate(${x}, ${y})`}><rect x={-S / 2 + 3} y={-S / 2 + 3} width={S - 6} height={S - 6} rx="12" fill={!take && out[k] ? '#0369a1' : '#3b2412'} fillOpacity={!take && out[k] ? 0.9 : 0.5} stroke={!take && out[k] ? '#e0f2fe' : 'none'} strokeWidth="2.5" />
            {there && <Drawn lift textAnchor="middle" dominantBaseline="middle" fontSize={S * 0.72}>{thing}</Drawn>}</g>); })}
        {!take && <g><rect x="16" y={FH + 4} width={W - 32} height="108" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" /><rect {...dd.zone('how-many')} x={W - 140} y={FH + 14} width="112" height="88" rx="12" fill={dd.hover === 'how-many' ? '#24344f' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />
          {cards.map((v, k) => { const id = 'card-' + (k + 1), z = dd.at[id], p = dd.pos(id, z ? { x: W - 84, y: FH + 58 } : { x: 78 + k * 98, y: FH + 58 }); return <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-38" y="-35" width="76" height="70" rx="12" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize="40" fontWeight="800" fill="#e2e8f0">{v}</text></g>; })}</g>}
      </svg>
    </Panel>
  );
}
