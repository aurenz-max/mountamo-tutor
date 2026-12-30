// Count by twos, by fives, or back by ones, with real groups (K math). Boxes in a row each hold a group of things, and
// under each box goes the number counted so far.
// params.step: 2 or 5 adds that many in each box; -1 shows one thing fewer in each box (counting back).
// params.start: the number before the first box (the first one shown when step is -1). params.boxes: 3 to 10.
// params.thing: an emoji for one thing. params.whole: true when one picture stands for the whole group (a hand of five).
// params.missing: which boxes (from 1) have no number yet. params.cards: the numbers to choose from.
// Goal: every missing number is in its place. A tap on a card says its number word.
function Display({ params, lumina }) {
  const step = Number(params.step) || 2, start = Number(params.start) || 0, boxes = Math.max(3, Math.min(11, Number(params.boxes) || 5));
  const thing = params.thing || '🧦', whole = params.whole === true, missing = (Array.isArray(params.missing) ? params.missing : [2, 4]).map(Number), cards = (Array.isArray(params.cards) ? params.cards : [4, 8, 6]).map(Number).slice(0, 7);
  const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty'];
  const word = v => (v < 20 ? ONES[v] : TENS[Math.floor(v / 10)] + (v % 10 ? '-' + ONES[v % 10] : ''));
  const totals = Array.from({ length: boxes }, (_, k) => (step < 0 ? start - k : start + step * (k + 1)));
  const per = boxes > 6 ? Math.ceil(boxes / 2) : boxes, rows = Math.ceil(boxes / per), W = 680, CW = Math.min(150, (W - 24) / per), RH = 164, H = rows * RH + 112, svgRef = useRef(null);
  const at = k => ({ x: W / 2 + ((k % per) - (Math.min(per, boxes - Math.floor(k / per) * per) - 1) / 2) * CW, y: 8 + Math.floor(k / per) * RH });
  const zones = {}; missing.forEach(k => { const p = at(k - 1); zones['place-' + k] = { x: p.x - 36, y: p.y + 96, w: 72, h: 58 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 30, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const inPlace = k => { const c = dd.inZone('place-' + k)[0]; return c ? cards[Number(c.slice(5)) - 1] : null; };
  const met = missing.every(k => inPlace(k) === totals[k - 1]);
  useEffect(() => { lumina.goal(met); lumina.scene({ countedSoFar: totals.map((v, k) => (missing.includes(k + 1) ? inPlace(k + 1) ?? 'empty place' : v)).join(', '), inEachBox: step < 0 ? 'one fewer each time' : step }); }, [dd.at, met]);
  const inHand = dd.held || dd.picked;
  useEffect(() => { if (inHand) lumina.say(word(cards[Number(inHand.slice(5)) - 1])); }, [inHand]);
  const group = v => (whole ? <Drawn lift textAnchor="middle" dominantBaseline="middle" fontSize="58">{thing}</Drawn>
    : Array.from({ length: v }, (_, i) => { const cols = v <= 2 ? 2 : v <= 5 ? 3 : 4, r = Math.floor(i / cols), n = Math.min(cols, v - r * cols), R = Math.ceil(v / cols), g = Math.min(v <= 2 ? 46 : v <= 5 ? 34 : 27, (CW - 18) / cols); return <Drawn key={i} lift x={((i % cols) - (n - 1) / 2) * g} y={(r - (R - 1) / 2) * g * 0.98} textAnchor="middle" dominantBaseline="middle" fontSize={g * 0.94}>{thing}</Drawn>; }));
  return (
    <Panel title={step < 0 ? 'Count Back' : 'Count the Groups'} caption="Drag a number to an empty place. Tap a number to hear it.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {totals.map((v, k) => { const p = at(k), z = 'place-' + (k + 1), gap = missing.includes(k + 1); return <g key={k}>
          <g transform={`translate(${p.x}, ${p.y + 45})`}><rect x={-CW / 2 + 4} y="-43" width={CW - 8} height="88" rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />{group(step < 0 ? v : step)}</g>
          {gap ? <rect {...dd.zone(z)} x={p.x - 34} y={p.y + 97} width="68" height="56" rx="10" fill={dd.hover === z ? '#334155' : '#0b1220'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />
            : <text x={p.x} y={p.y + 126} textAnchor="middle" dominantBaseline="central" fontSize="34" fontWeight="800" fill="#e2e8f0">{v}</text>}</g>; })}
        <rect x="16" y={H - 100} width={W - 32} height="90" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {cards.map((v, k) => { const id = 'card-' + (k + 1), z = zones[dd.at[id]], p = dd.pos(id, z ? { x: z.x + 36, y: z.y + 29 } : { x: W / 2 + (k - (cards.length - 1) / 2) * 90, y: H - 55 }); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-33" y="-27" width="66" height="54" rx="10" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize="34" fontWeight="800" fill="#e2e8f0">{v}</text></g>); })}
      </svg>
    </Panel>
  );
}
