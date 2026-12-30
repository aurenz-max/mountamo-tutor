// Number sentences with an empty place (K math). Each strip is a number sentence with one or more dashed places; the
// child drags number cards into them until every sentence is true.
// params.strips: [[3, '+', null, '=', 5], ...] (1 to 4 strips; null is an empty place). params.cards: the number cards.
// params.picture: { kind: 'frame', cells, full, apart } a frame of cells with counters: full of them drawn cyan, the
//   next apart of them amber. A tap on a cell adds or takes a counter, to think with; it is never judged.
//   { kind: 'family', a, b } a bar of a cyan and b amber counters, the two parts of one whole (cannot be changed).
// params.title: the name over the picture.
// params.different: true asks for a fact family: facts that are all different and all use the same three numbers.
// Goal: every sentence is true. Nothing shows whether one is.
function Display({ params, lumina }) {
  const strips = (Array.isArray(params.strips) ? params.strips : [[3, '+', null, '=', 5]]).slice(0, 4);
  const cards = (Array.isArray(params.cards) ? params.cards : [1, 2, 3, 4]).map(Number).slice(0, 8);
  const pic = params.picture || null, different = params.different === true;
  const cells = pic && pic.kind === 'frame' ? Math.min(20, Number(pic.cells) || 10) : 0;
  const [on, setOn] = useState(() => Array.from({ length: cells }, (_, k) => k < (Number(pic.full) || 0) + (Number(pic.apart) || 0)));
  const W = 680, n = strips.length, pair = n > 2, SH = n === 1 ? 104 : 88, PH = pic ? (cells > 10 ? 128 : cells ? (cells > 5 ? 128 : 80) : 76) : 0;
  const stripRows = pair ? Math.ceil(n / 2) : n, SY = 12 + PH, H = SY + stripRows * SH + 112;
  const TW = pair ? 54 : 78, OW = pair ? 32 : 44, FS = pair ? 32 : 44;
  const svgRef = useRef(null);
  const spots = strips.map((s, i) => { const widths = s.map(t => (typeof t === 'string' ? OW : TW)), total = widths.reduce((x, y) => x + y, 0), mid = pair ? (i % 2 ? 508 : 172) : W / 2; let x = mid - total / 2; const y = SY + (pair ? Math.floor(i / 2) : i) * SH + SH / 2; return s.map((t, k) => { const c = x + widths[k] / 2; x += widths[k]; return { t, x: c, y, id: 'place-' + (i + 1) + '-' + (k + 1) }; }); });
  const zones = {};
  spots.flat().filter(s => s.t === null).forEach(s => { zones[s.id] = { x: s.x - TW / 2, y: s.y - 34, w: TW, h: 68 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 26, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const inPlace = id => { const l = dd.inZone(id); return l.length === 1 ? cards[Number(l[0].split('-')[1]) - 1] : null; };
  const filled = spots.map(s => s.map(p => (p.t === null ? inPlace(p.id) : p.t)));
  const side = ts => { let v = ts[0]; for (let k = 1; k < ts.length; k += 2) v = ts[k] === '+' ? v + ts[k + 1] : v - ts[k + 1]; return v; };
  const isTrue = s => { if (s.some(t => t === null)) return false; const e = s.indexOf('='); return side(s.slice(0, e)) === side(s.slice(e + 1)); };
  const met = filled.every(isTrue) && (!different || (new Set(filled.map(s => s.join(' '))).size === filled.length && new Set(filled.map(s => s.filter(t => typeof t === 'number').sort().join())).size === 1));
  const blanks = spots.flat().filter(s => s.t === null).length;
  useEffect(() => {
    if (n !== 1 || blanks !== 1) return;
    const s = strips[0], k = s.indexOf(null), want = Array.from({ length: 21 }, (_, v) => v).find(v => isTrue(s.map((t, j) => (j === k ? v : t))));
    const nums = s.filter(t => typeof t === 'number'), sum = nums[0] + nums[1], gap = Math.abs(nums[0] - nums[1]);
    const rules = [{ says: Math.max(...nums), because: 'copies the biggest number that is there' }, { says: want === sum ? gap : sum, because: want === sum ? 'takes away the two numbers that are there' : 'adds the two numbers that are there' }, { says: Math.min(...nums), because: 'copies the smaller number that is there' }];
    lumina.answer(want, rules.filter((r, i, a) => r.says !== want && r.says >= 0 && a.findIndex(x => x.says === r.says) === i));
  }, []);
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ numberSentences: filled.map(s => s.map(t => (t === null ? 'empty place' : t)).join(' ')), cardsLeft: cards.filter((_, k) => !dd.at['card-' + (k + 1)]),
      ...(cells ? { countersInTheFrame: on.filter(Boolean).length, frameHolds: cells } : pic ? { bar: `${pic.a} blue counters and ${pic.b} yellow counters` } : {}) });
  }, [dd.at, on, met]);
  const counter = (x, y, c, r) => <g><circle cx={x} cy={y} r={r} fill={c} /><circle cx={x} cy={y} r={r} fill={Art.fill.sheen} opacity="0.7" stroke={Art.line(c)} strokeWidth="1.5" /></g>;
  const C = 52;
  const frame = () => { const wide = cells > 10; return Array.from({ length: cells }, (_, k) => { const f = Math.floor(k / 10), c = k % 5, r = Math.floor((k % 10) / 5), perF = 5 * C, total = wide ? 2 * perF + 40 : perF, x = (W - total) / 2 + f * (perF + 40) + c * C, y = 14 + r * C, amber = k >= (Number(pic.full) || 0) && pic.apart; return (
    <g key={k} id={'cell-' + (k + 1)} onClick={() => { playSound('pop', { loud: 0.4 }); setOn(o => o.map((v, j) => (j === k ? !v : v))); }} style={{ cursor: 'pointer' }}><rect x={x} y={y} width={C} height={C} fill="#16223a" stroke="#64748b" strokeWidth="2" />{on[k] && counter(x + C / 2, y + C / 2, amber || wide && f === 1 ? '#fbbf24' : '#22d3ee', 19)}</g>); }); };
  const bar = () => { const t = pic.a + pic.b, w = 56, x0 = (W - t * w) / 2; return <g><rect x={x0 - 8} y="10" width={t * w + 16} height="60" rx="30" fill="#1e293b" stroke="#475569" strokeWidth="2" />{Array.from({ length: t }, (_, k) => <g key={k}>{counter(x0 + (k + 0.5) * w, 40, k < pic.a ? '#22d3ee' : '#fbbf24', 21)}</g>)}</g>; };
  return (
    <Panel title={params.title || 'Finish the Number Sentence'} caption={cells ? 'Drag a number to the empty place. Tap the boxes to use counters.' : 'Drag a number to an empty place.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {cells ? frame() : pic ? bar() : null}
        {strips.map((_, i) => { const s = spots[i], x0 = s[0].x - TW / 2 - 12, x1 = s[s.length - 1].x + TW / 2 + 12; return <rect key={i} x={x0} y={s[0].y - 41} width={x1 - x0} height="82" rx="16" fill="#14203a" stroke="#334155" strokeWidth="1.5" />; })}
        {spots.flat().map((s, k) => (s.t === null
          ? <rect key={k} {...dd.zone(s.id)} x={s.x - TW / 2 + 3} y={s.y - 32} width={TW - 6} height="64" rx="12" fill={dd.hover === s.id ? '#334155' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />
          : <text key={k} x={s.x} y={s.y + 2} textAnchor="middle" dominantBaseline="central" fontSize={FS} fontWeight="800" fill={typeof s.t === 'string' ? '#94a3b8' : '#e2e8f0'}>{s.t === '-' ? '−' : s.t}</text>))}
        <rect x="16" y={H - 98} width={W - 32} height="90" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {cards.map((v, k) => { const id = 'card-' + (k + 1), z = zones[dd.at[id]], home = z ? { x: z.x + z.w / 2, y: z.y + z.h / 2 } : { x: W / 2 + (k - (cards.length - 1) / 2) * Math.min(98, 630 / cards.length), y: H - 53 }, p = dd.pos(id, home), hw = z ? TW / 2 - 5 : 31; return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x={-hw} y="-31" width={2 * hw} height="62" rx="12" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize={z ? FS - 4 : 36} fontWeight="800" fill="#e2e8f0">{v}</text></g>); })}
      </svg>
    </Panel>
  );
}
