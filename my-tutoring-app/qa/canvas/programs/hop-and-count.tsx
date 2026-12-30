// Add or take away with a frame of counters or a frog on a number line, then say how many (K math).
// params.op: '+' or '-'. params.start, params.by: the numbers. params.max: 5 or 10.
// params.show: 'frame' (counters in a five or ten frame: a tap takes one off or puts one in) or 'line' (a frog on a line
//   from 0 to max: drag it to a number and it leaves one arc for each hop).
// params.cards: the numbers to choose from for the box.
// Goal: the frame or the frog shows start and by, and the box holds the answer.
function Display({ params, lumina }) {
  const op = params.op === '+' ? '+' : '-', start = Number(params.start) || 0, by = Number(params.by) || 1, max = Number(params.max) === 5 ? 5 : 10, show = params.show === 'line' ? 'line' : 'frame';
  const cards = (Array.isArray(params.cards) ? params.cards : [1, 2, 3, 4]).map(Number).slice(0, 5), end = op === '+' ? start + by : start - by;
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const W = 680, FH = show === 'line' ? 190 : max === 5 ? 140 : 236, H = FH + 122, svgRef = useRef(null), GAP = max === 5 ? 108 : 60, nx = v => 40 + (W - 80) * (v / max), LY = 132;
  const zones = { 'how-many': { x: W - 134, y: FH + 14, w: 104, h: 96 } };
  if (show === 'line') Array.from({ length: max + 1 }, (_, v) => { zones['num-' + v] = { x: nx(v) - GAP / 2, y: 0, w: GAP, h: FH }; });
  const dd = useDragDrop({ svgRef, zones, reach: 12, onDrop: (id, z) => { if (z && (id === 'frog') !== z.startsWith('num-')) dd.move(id, null); else if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const [cells, setCells] = useState(() => Array.from({ length: max }, (_, k) => k < start));
  const frog = dd.at.frog && dd.at.frog.startsWith('num-') ? Number(dd.at.frog.slice(4)) : start;
  const card = dd.inZone('how-many').filter(x => x !== 'frog').map(x => cards[Number(x.slice(5)) - 1])[0] ?? null;
  const changed = cells.filter((v, k) => v !== k < start).length, only = cells.every((v, k) => (op === '+' ? k >= start || v : k < start || !v));
  const shown = show === 'line' ? frog === end : changed === by && only, met = shown && card === end;
  useEffect(() => { lumina.goal(met); lumina.scene({ ...(show === 'line' ? { frogStarted: start, frogIsOn: frog } : { startedWith: start, countersNow: cells.filter(Boolean).length }), numberInTheBox: card ?? 'none yet' }); }, [dd.at, cells, met]);
  const inHand = dd.held || dd.picked;
  useEffect(() => { if (inHand && inHand !== 'frog') lumina.say(WORDS[cards[Number(inHand.slice(5)) - 1]]); }, [inHand]);
  const tap = k => { playSound('pop'); setCells(c => c.map((v, i) => (i === k ? !v : v))); };
  const dir = frog > start ? 1 : -1, arcs = Array.from({ length: Math.abs(frog - start) }, (_, k) => [start + k * dir, start + (k + 1) * dir]);
  const S = 88, fx = k => W / 2 + ((k % 5) - 2) * (S + 6), fy = k => 24 + S / 2 + Math.floor(k / 5) * (S + 8);
  return (
    <Panel title={op === '+' ? 'Put Together' : 'Take Away'} caption={show === 'line' ? 'Drag the frog along the line. Drag a number to the box.' : 'Tap a circle to put one in or take one off. Drag a number to the box.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {show === 'frame' ? cells.map((on, k) => <g key={k} id={'cell-' + (k + 1)} onClick={() => tap(k)} transform={`translate(${fx(k)}, ${fy(k)})`} style={{ cursor: 'pointer' }}>
          <rect x={-S / 2} y={-S / 2} width={S} height={S} rx="10" fill="#16223a" stroke="#64748b" strokeWidth="2" />
          {on ? <g><circle r="32" fill={k < start ? '#fbbf24' : '#38bdf8'} /><circle r="32" fill={Art.fill.ball || Art.fill.shade} opacity="0.6" stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="1.5" /></g> : k < start ? <circle r="30" fill="none" stroke="#fbbf24" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="6 6" /> : null}</g>)
          : <g><path d={`M ${nx(0) - 14} ${LY} H ${nx(max) + 14}`} stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
            {Array.from({ length: max + 1 }, (_, v) => <g key={v}><rect {...dd.zone('num-' + v)} x={nx(v) - GAP / 2 + 2} y="8" width={GAP - 4} height={FH - 14} rx="10" fill={dd.hover === 'num-' + v ? '#24344f' : 'transparent'} /><path d={`M ${nx(v)} ${LY - 9} v 18`} stroke="#94a3b8" strokeWidth="3" style={{ pointerEvents: 'none' }} /><text x={nx(v)} y={LY + 36} textAnchor="middle" fontSize="28" fontWeight="800" fill={v === start ? '#fbbf24' : '#e2e8f0'} style={{ pointerEvents: 'none' }}>{v}</text></g>)}
            {arcs.map(([a, b]) => <path key={a} d={`M ${nx(a)} ${LY - 8} Q ${(nx(a) + nx(b)) / 2} ${LY - 74} ${nx(b)} ${LY - 8}`} fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" style={{ pointerEvents: 'none' }} />)}</g>}
        <rect x="16" y={FH + 10} width={W - 32} height="104" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <rect {...dd.zone('how-many')} x={W - 134} y={FH + 20} width="104" height="84" rx="12" fill={dd.hover === 'how-many' ? '#24344f' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />
        {cards.map((v, k) => { const id = 'card-' + (k + 1), z = dd.at[id] === 'how-many', p = dd.pos(id, z ? { x: W - 82, y: FH + 62 } : { x: 76 + k * 96, y: FH + 62 }); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-36" y="-34" width="72" height="68" rx="12" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize="40" fontWeight="800" fill="#e2e8f0">{v}</text></g>); })}
        {show === 'line' && (() => { const p = dd.pos('frog', { x: nx(frog), y: LY - 34 }); return <g {...dd.item('frog')} transform={`translate(${p.x}, ${p.y})`}><circle r="28" fill={dd.picked === 'frog' ? '#475569' : 'transparent'} /><Drawn lift textAnchor="middle" dominantBaseline="middle" fontSize="50" {...(op === '+' ? { transform: 'scale(-1, 1)' } : {})}>🐸</Drawn></g>; })()}
      </svg>
    </Panel>
  );
}
