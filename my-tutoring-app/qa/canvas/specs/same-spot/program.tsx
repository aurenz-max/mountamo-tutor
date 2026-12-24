function Display({ params, lumina }) {
  // Each row starts with a model picture: a small thing above, below or beside a big thing, with no word on it.
  // Then come pairs with the small thing loose in a tray under its card. The child drags each small thing to where
  // it sits against its big thing the way the model's does.
  // params.rows: [{ model: { big, small, bigName, smallName, rel: 'above' | 'below' | 'beside' },
  //                 pairs: [{ id, big, small, bigName, smallName, bigSize }] }]
  const rows = (Array.isArray(params.rows) ? params.rows : [{
    model: { big: '🌳', small: '🐦', bigName: 'tree', smallName: 'bird', rel: 'above' },
    pairs: [{ id: 'star', big: '🏠', small: '⭐', bigName: 'house', smallName: 'star' }],
  }]).slice(0, 2);

  const [at, setAt] = useState({}); // pair id -> { x, y } in the svg; absent = in its tray
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const CW = 158, CH = 150, TRAY = 58, ROW = CH + TRAY + 14, W = 680, H = 12 + rows.length * ROW;
  const cardBox = (r, k) => ({ x: 16 + k * (CW + 8), y: 12 + r * ROW }); // k = 0 is the model
  const centre = (r, k) => { const b = cardBox(r, k); return { x: b.x + CW / 2, y: b.y + CH / 2 }; };
  const homeOf = (r, k) => { const b = cardBox(r, k); return { x: b.x + CW / 2, y: b.y + CH + TRAY / 2 + 2 }; };
  // The relation of a small thing at p to the big thing at c: by direction (more up-and-down than sideways, or not).
  const relOf = (p, c) => {
    if (!p) return null;
    const dx = p.x - c.x, dy = p.y - c.y;
    if (Math.hypot(dx, dy) < 22) return 'on top of it';
    const deg = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI;
    return deg > 45 ? (dy < 0 ? 'above' : 'below') : 'beside';
  };
  const all = rows.flatMap((row, r) => row.pairs.map((p, k) => ({ ...p, r, k: k + 1, want: row.model.rel })));
  const goalMet = all.every(p => relOf(at[p.id], centre(p.r, p.k)) === p.want);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      rows: rows.map((row, r) => ({
        modelPicture: 'the ' + row.model.smallName + ' is ' + row.model.rel + ' the ' + row.model.bigName,
        pairs: row.pairs.map((p, k) => { const rel = relOf(at[p.id], centre(r, k + 1)); return 'the ' + p.smallName + ' is ' + (rel ? (rel === 'on top of it' ? rel + ' (' + p.bigName + ')' : rel + ' the ' + p.bigName) : 'in its tray, not placed'); }),
      })),
    });
  }, [at, goalMet]);

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id, pair = all.find(q => q.id === id), b = cardBox(pair.r, pair.k);
    setDrag(null);
    const inside = p.x >= b.x && p.x <= b.x + CW && p.y >= b.y && p.y <= b.y + CH;
    setAt(m => { const n = { ...m }; if (inside) n[id] = { x: Math.max(b.x + 22, Math.min(b.x + CW - 22, p.x)), y: Math.max(b.y + 22, Math.min(b.y + CH - 22, p.y)) }; else delete n[id]; return n; });
  };

  const OFF = { above: [0, -48], below: [0, 48], beside: [52, 0] };
  const em = (x, y, pic, size, key) => <Drawn key={key} x={x} y={y + 2} lift textAnchor="middle" dominantBaseline="middle" fontSize={size} style={{ pointerEvents: 'none' }}>{pic}</Drawn>;
  const rowPic = (row, r) => {
    const mb = cardBox(r, 0), mc = centre(r, 0), off = OFF[row.model.rel] || OFF.above;
    return <g key={r}>
      <rect x={mb.x} y={mb.y} width={CW} height={CH} rx="14" fill="#334155" stroke="#e2e8f0" strokeWidth="3" />
      {em(mc.x, mc.y, row.model.big, 54, 'mb')}{em(mc.x + off[0], mc.y + off[1], row.model.small, 37, 'ms')}
      <text x={mb.x + CW / 2} y={mb.y + CH + 34} textAnchor="middle" fontSize="16" fill="#e2e8f0">like this</text><path d={`M ${mb.x + CW / 2 + 42} ${mb.y + CH + 29} h 20 m -7 -7 l 7 7 l -7 7`} fill="none" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {row.pairs.map((p, k) => { const b = cardBox(r, k + 1), c = centre(r, k + 1); return <g key={p.id}>
        <rect id={'card-' + p.id} x={b.x} y={b.y} width={CW} height={CH} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
        <g id={'big-' + p.id}>{em(c.x, c.y, p.big, (Number(p.bigSize) || 52) * 1.04, 'b')}</g>
        {[['above', 0, -50], ['below', 0, 50], ['left', -54, 0], ['right', 54, 0]].map(q => <circle key={q[0]} id={'place-' + p.id + '-' + q[0]} cx={c.x + q[1]} cy={c.y + q[2]} r="6" fill="transparent" style={{ pointerEvents: 'none' }} />)}
        <rect x={b.x + 30} y={b.y + CH + 6} width={CW - 60} height={TRAY - 8} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
      </g>; })}
    </g>;
  };
  const smallPic = p => {
    const held = drag && drag.id === p.id, pos = held ? drag : at[p.id] || homeOf(p.r, p.k);
    return <g key={p.id} id={'small-' + p.id} transform={`translate(${pos.x}, ${pos.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(p.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <circle r="24" fill="#334155" fillOpacity={at[p.id] && !held ? 0 : 1} stroke="#64748b" strokeWidth={at[p.id] && !held ? 0 : 2} />
      {em(0, 0, p.small, 37, 's')}
    </g>;
  };
  const order = [...all].sort((a, b) => (drag && drag.id === a.id ? 1 : drag && drag.id === b.id ? -1 : 0));

  return (
    <Panel title="Same Spot" caption="Drag each small thing from its tray into the card above it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {rows.map(rowPic)}
        {order.map(smallPic)}
      </svg>
    </Panel>
  );
}
