function Display({ params, lumina }) {
  // Two rows of picture cards: one day for two children who live in different places. Each top card has a string
  // with a peg; the child pulls the peg down onto the bottom card that is for the same thing (eating, getting to
  // school, playing, washing, a home). Nothing shows whether a string joins the right pair.
  // params.top, params.bottom: [{ id, pic, name, need }] (need is never drawn or put in the scene; a top card whose
  //   need no bottom card has must be left unjoined).
  // params.kids: [{ pic, name }, { pic, name }] the child for the top row and for the bottom row.
  const top = (Array.isArray(params.top) ? params.top : [{ id: 'rice', pic: '🍚', name: 'eats rice', need: 'eat' }, { id: 'kite', pic: '🪁', name: 'flies a kite', need: 'play' }]).slice(0, 4);
  const bottom = (Array.isArray(params.bottom) ? params.bottom : [{ id: 'ball', pic: '⚽', name: 'plays football', need: 'play' }, { id: 'toast', pic: '🍞', name: 'eats toast', need: 'eat' }]).slice(0, 4);
  const kids = Array.isArray(params.kids) && params.kids.length === 2 ? params.kids : [{ pic: '👧', name: 'Mai' }, { pic: '👦', name: 'Tom' }];

  const [join, setJoin] = useState({}); // top id -> bottom id
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const needOf = id => (bottom.find(b => b.id === id) || {}).need;
  const goalMet = top.every(t => (bottom.some(b => b.need === t.need) ? needOf(join[t.id]) === t.need : !join[t.id]));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      topRow: kids[0].name + ': ' + top.map(t => t.name + (join[t.id] ? ' (string goes to "' + bottom.find(b => b.id === join[t.id]).name + '")' : ' (string not joined)')).join('; '),
      bottomRow: kids[1].name + ': ' + bottom.map(b => b.name).join('; '),
    });
  }, [join, goalMet]);

  const W = 680, H = 356, CW = 124, CH = 96, TY = 16, BY = 244, X0 = 96;
  const cx = (k, n) => X0 + (W - X0 - 16) / 2 + (k - (n - 1) / 2) * 142;
  const home = k => ({ x: cx(k, top.length), y: TY + CH + 26 });
  const land = k => ({ x: cx(k, bottom.length), y: BY - 2 });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    const k = bottom.findIndex((_, i) => Math.abs(p.x - cx(i, bottom.length)) <= CW / 2 + 8 && p.y >= BY - 34 && p.y <= BY + CH + 12);
    setJoin(m => { const next = {}; Object.keys(m).forEach(t => { if (t !== id && (k < 0 || m[t] !== bottom[k].id)) next[t] = m[t]; }); if (k >= 0) next[id] = bottom[k].id; return next; });
  };

  const card = (c, x, y, id) => <g key={id} id={id}>
    <rect x={x - CW / 2} y={y} width={CW} height={CH} rx="14" fill="#142b52" stroke="#475569" strokeWidth="2.5" />
    <Drawn x={x} y={y + CH / 2 + 3} textAnchor="middle" dominantBaseline="middle" lift fontSize="70" style={{ pointerEvents: 'none' }}>{c.pic}</Drawn>
  </g>;
  const kid = (k, y) => <g>
    <Drawn x="50" y={y + CH / 2 - 8} textAnchor="middle" dominantBaseline="middle" fontSize="64">{k.pic}</Drawn>
    <text x="50" y={y + CH - 4} textAnchor="middle" fontSize="17" fontWeight="700" fill="#e2e8f0">{k.name}</text>
  </g>;
  const peg = (t, k) => {
    const held = drag && drag.id === t.id, h = home(k), bi = bottom.findIndex(b => b.id === join[t.id]);
    const p = held ? drag : bi >= 0 ? land(bi) : h;
    return <g key={t.id}>
      <line x1={h.x} y1={TY + CH} x2={p.x} y2={p.y} stroke="#22d3ee" strokeWidth="4" strokeLinecap="round" style={{ pointerEvents: 'none' }} />
      <g id={'peg-' + t.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => grab(t.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
        <circle r="26" fill="transparent" />
        <circle r="15" fill="#22a7c9" /><circle r="15" fill={Art.fill.sheen} stroke="#a5f3fc" strokeWidth="2" />
      </g>
    </g>;
  };
  const order = top.map((t, k) => [t, k]).sort((a, b) => (drag && drag.id === a[0].id ? 1 : drag && drag.id === b[0].id ? -1 : 0));

  return (
    <Panel title="Pen Pal Day" caption="Pull a blue dot down onto a card in the bottom row. Pull it away to undo the string.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        {kid(kids[0], TY)}{kid(kids[1], BY)}
        {top.map((c, k) => card(c, cx(k, top.length), TY, 'top-' + c.id))}
        {bottom.map((c, k) => card(c, cx(k, bottom.length), BY, 'card-' + c.id))}
        {order.map(([t, k]) => peg(t, k))}
      </svg>
    </Panel>
  );
}
