function Display({ params, lumina }) {
  // A row of numbered stepping stones across a stream, read in the frog's walking direction (left to right), with
  // some stones missing. Loose numbered stones lie on the bank. The child drops a loose stone into each gap.
  // params.row: the numerals in walking order (ascending or descending). params.gaps: positions (from 0) that start
  // empty. params.bank: the numerals of the loose stones, in the order they lie on the bank.
  // params.wrong: { position: numeral } stones that sit in the row with the wrong numeral on them, drawn like every other
  //   stone. A loose stone dropped on one covers it; the child finds which stone is wrong.
  // Nothing shows whether a stone is the right one: the lesson's Check does that.
  const row = (Array.isArray(params.row) && params.row.length ? params.row : [1, 2, 3, 4, 5]).map(Number).slice(0, 11);
  const wrong = params.wrong && typeof params.wrong === 'object' ? Object.fromEntries(Object.entries(params.wrong).map(([k, v]) => [Number(k), Number(v)]).filter(([k]) => k >= 0 && k < row.length)) : {};
  const gaps = [...(Array.isArray(params.gaps) ? params.gaps : Object.keys(wrong).length ? [] : [3]).map(Number), ...Object.keys(wrong).map(Number)].filter(i => i >= 0 && i < row.length);
  const bank = (Array.isArray(params.bank) && params.bank.length ? params.bank : [row[gaps[0]] ?? 4, 2, 6]).map(Number).slice(0, 6);

  const [put, setPut] = useState({}); // gap position -> bank index
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const goalMet = gaps.every(i => put[i] !== undefined && bank[put[i]] === row[i]);

  useEffect(() => {
    if (gaps.length === 1) {
      const g = gaps[0], want = row[g];
      const rules = [];
      const before = row[g - 1];
      if (before !== undefined && before !== want) rules.push({ says: before, because: 'copied the stone before the gap' });
      const fromOne = g + 1;
      if (row[0] !== 1 && row[0] !== 0 && fromOne !== want && fromOne !== before) rules.push({ says: fromOne, because: 'counted the stones from one instead of reading them' });
      lumina.answer(want, rules.slice(0, 3));
    }
  }, []);

  useEffect(() => {
    lumina.goal(goalMet);
    const onRow = new Set(Object.values(put));
    lumina.scene({
      stonesInWalkingOrder: row.map((n, i) => (gaps.includes(i) ? (put[i] !== undefined ? String(bank[put[i]]) : wrong[i] !== undefined ? String(wrong[i]) : 'empty') : String(n))).join(', '),
      looseStonesOnBank: bank.filter((_, k) => !onRow.has(k)).join(', ') || 'none',
      frogStarts: 'left bank, walks right',
    });
  }, [put, goalMet]);

  const W = 680, H = 340, R = 25, SY = 150, BY = 282;
  const n = row.length;
  const GAP = Math.min(72, 540 / Math.max(1, n - 1));
  const RX = Math.min(R + 2, GAP / 2 - 3);
  const sx = i => W / 2 + (i - (n - 1) / 2) * GAP;
  const bx = k => W / 2 + (k - (bank.length - 1) / 2) * 78;
  const used = new Set(Object.values(put));

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const near = gaps.filter(i => Math.abs(p.y - SY) <= 50 && Math.abs(p.x - sx(i)) <= Math.max(GAP / 2, 30))
      .sort((a, b) => Math.abs(p.x - sx(a)) - Math.abs(p.x - sx(b)))[0];
    setPut(m => {
      const next = { ...m };
      if (d.from !== undefined) delete next[d.from];
      if (near !== undefined) next[near] = d.k; // a stone already there goes back to the bank
      return next;
    });
  };

  const stone = (x, y, num) => <g style={{ pointerEvents: 'none' }}>
    <ellipse cx={x} cy={y + 4} rx={RX} ry={R - 4} fill="#020617" opacity="0.5" />
    <ellipse cx={x} cy={y} rx={RX} ry={R - 2} fill="#5b6472" stroke="#cbd5e1" strokeWidth="2" />
      <ellipse cx={x} cy={y} rx={RX} ry={R - 2} fill={Art.fill.shade} opacity="0.7" pointerEvents="none" />
    <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="middle" fontSize="22" fontWeight="700" fill="#f8fafc">{num}</text>
  </g>;
  const grabbable = (id, what, x, y, num) => <g key={id} id={id} style={{ cursor: 'grab', touchAction: 'none' }}
    onPointerDown={e => grab(what, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
    <circle cx={x} cy={y} r={R + 6} fill="transparent" />
    {stone(x, y, num)}
  </g>;

  const spot = i => {
    const x = sx(i);
    if (!gaps.includes(i)) return <g key={i} id={'stone-' + i}>{stone(x, SY, row[i])}</g>;
    const k = put[i];
    const held = drag && drag.from === i;
    if (wrong[i] !== undefined) return <g key={i}>
      <g id={'gap-' + i}>{k === undefined || held ? stone(x, SY, wrong[i]) : null}</g>
      {k !== undefined && grabbable('placed-' + i, { k, from: i }, held ? drag.x : x, held ? drag.y : SY, bank[k])}
    </g>;
    return <g key={i}>
      <ellipse id={'gap-' + i} cx={x} cy={SY} rx={RX} ry={R - 2} fill="#0b3a5c" stroke="#7dd3fc" strokeWidth="2.5" strokeDasharray="6 5" />
      {k !== undefined && grabbable('placed-' + i, { k, from: i }, held ? drag.x : x, held ? drag.y : SY, bank[k])}
    </g>;
  };

  return (
    <Panel title="Stepping Stones" caption="Drag a stone from the bank into a gap. Drag it out again to take it back.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        <rect x="0" y="92" width={W} height="116" fill="#0b4a73" />
        <path d={`M 0 112 Q 170 104 340 112 T ${W} 112`} stroke="#38bdf8" strokeWidth="2" fill="none" opacity="0.5" />
        <path d={`M 0 192 Q 170 184 340 192 T ${W} 192`} stroke="#38bdf8" strokeWidth="2" fill="none" opacity="0.5" />
        <rect x="0" y="92" width="34" height="116" fill="#14532d" stroke="#34d399" strokeOpacity="0.5" />
        <rect x={W - 34} y="92" width="34" height="116" fill="#14532d" stroke="#34d399" strokeOpacity="0.5" />
        <Drawn x="30" y="78" textAnchor="middle" fontSize="50" lift>🐸</Drawn>
        <Drawn x={W - 30} y="78" textAnchor="middle" fontSize="48">🪷</Drawn>
        <path d="M 66 60 L 98 60" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <path d="M 90 53 L 99 60 L 90 67" stroke="#94a3b8" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {row.map((_, i) => spot(i))}
        <rect x="20" y="236" width={W - 40} height="94" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {bank.map((num, k) => {
          if (used.has(k)) return null;
          const held = drag && drag.k === k && drag.from === undefined;
          return grabbable('loose-' + k, { k }, held ? drag.x : bx(k), held ? drag.y : BY, num);
        })}
      </svg>
    </Panel>
  );
}
