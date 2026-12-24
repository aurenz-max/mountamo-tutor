function Display({ params, lumina }) {
  // A board of day panels in a row, with a sun marker over the panel that is today. The child drags event cards onto
  // the days they happen. In a night problem the cards are already placed and the sun can be dragged to a new day.
  // params.days: how many day panels (3 or 4). params.today: the panel (from 0) the sun starts on.
  // params.sunMoves: true lets the child drag the sun; cards that start on a day are then fixed there. params.todayAfter: the panel the sun must end on.
  // params.cards: [{ id, pic, name, day (the panel it belongs on; never drawn or put in the scene),
  //   at (the panel it starts on; left out: it starts on the tray) }]
  const days = Math.max(3, Math.min(4, Number(params.days) || 3));
  const today0 = Math.max(0, Math.min(days - 1, Number.isInteger(params.today) ? params.today : 1));
  const sunMoves = params.sunMoves === true;
  const todayAfter = Number.isInteger(params.todayAfter) ? params.todayAfter : today0;
  const cards = (Array.isArray(params.cards) ? params.cards : [{ id: 'paint', pic: '🎨', name: 'painting', day: 1 }]).slice(0, 4);

  const [sun, setSun] = useState(today0);
  const [at, setAt] = useState(() => { const m = {}; cards.forEach(c => { if (Number.isInteger(c.at)) m[c.id] = c.at; }); return m; });
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const goalMet = sun === todayAfter && cards.every(c => at[c.id] === c.day);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      board: Array.from({ length: days }, (_, i) => 'day ' + (i + 1) + (i === sun ? ' (the sun marker is here: today)' : '') + ': ' + (cards.filter(c => at[c.id] === i).map(c => c.name).join(' and ') || 'no card')),
      cardsOnTray: cards.filter(c => at[c.id] === undefined).map(c => c.name),
    });
  }, [sun, at, goalMet]);

  const W = 680, DY = 66, DH = 150, DW = (W - 32 - (days - 1) * 12) / days, TY = 232, H = 326, CS = 64;
  const dx = i => 16 + i * (DW + 12);
  const trayXY = k => ({ x: W / 2 + (k - (cards.length - 1) / 2) * 96, y: TY + 44 });
  const inDay = (c, i) => { const here = cards.filter(q => at[q.id] === i), k = here.findIndex(q => q.id === c.id), m = here.length; return { x: dx(i) + DW / 2 + (k - (m - 1) / 2) * (CS + 6), y: DY + DH / 2 + 8 }; };

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const i = Array.from({ length: days }, (_, k) => k).find(k => p.x >= dx(k) - 6 && p.x <= dx(k) + DW + 6 && p.y <= DY + DH + 10);
    if (d.kind === 'sun') { if (i !== undefined) setSun(i); return; }
    setAt(m => { const next = { ...m }; if (i !== undefined && p.y >= DY - 14) next[d.id] = i; else delete next[d.id]; return next; });
  };

  const sunPic = () => {
    const held = drag && drag.kind === 'sun', x = held ? drag.x : dx(sun) + DW / 2, y = held ? drag.y : 34;
    return <g id="sun" transform={`translate(${x}, ${y})`} style={sunMoves ? { cursor: 'grab', touchAction: 'none' } : undefined}
      onPointerDown={sunMoves ? e => grab({ kind: 'sun' }, e) : undefined} onPointerUp={sunMoves ? onUp : undefined} onPointerCancel={() => setDrag(null)}>
      <rect x="-62" y="-26" width="124" height="52" rx="26" fill="#3a2a10" stroke="#ffd970" strokeWidth="3" />
      {sunMoves && [-6, 0, 6].map(k => <circle key={k} cx={50} cy={k * 1.6} r="2.4" fill="#ffd970" style={{ pointerEvents: 'none' }} />)}
      <Drawn x="-34" y="2" textAnchor="middle" dominantBaseline="middle" fontSize="34" style={{ pointerEvents: 'none' }}>☀️</Drawn>
      <text x="16" y="2" textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="700" fill="#fff1c9" style={{ pointerEvents: 'none' }}>today</text>
    </g>;
  };
  const card = (c, k) => {
    const held = drag && drag.kind === 'card' && drag.id === c.id, lock = sunMoves && Number.isInteger(c.at);
    const p = held ? drag : at[c.id] !== undefined ? inDay(c, at[c.id]) : trayXY(k);
    return <g key={c.id} id={'card-' + c.id} transform={`translate(${p.x}, ${p.y})`} style={lock ? undefined : { cursor: 'grab', touchAction: 'none' }}
      onPointerDown={lock ? undefined : e => grab({ kind: 'card', id: c.id }, e)} onPointerUp={lock ? undefined : onUp} onPointerCancel={() => setDrag(null)}>
      <rect x={-CS / 2} y={-CS / 2} width={CS} height={CS} rx="12" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
      <Drawn y="2" textAnchor="middle" dominantBaseline="middle" fontSize="52">{c.pic}</Drawn>
    </g>;
  };
  const order = cards.map((c, k) => [c, k]).sort((a, b) => (drag && drag.id === a[0].id ? 1 : drag && drag.id === b[0].id ? -1 : 0));

  return (
    <Panel title="Yesterday, Today, Tomorrow" caption={sunMoves ? 'Drag the sun to another day.' : 'Drag a card onto a day. Drag it back to the tray to take it off.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {Array.from({ length: days }, (_, i) => <g key={i}>
          <rect id={'day-' + (i + 1)} x={dx(i)} y={DY} width={DW} height={DH} rx="14" fill="#142b52" stroke={i === sun && !(drag && drag.kind === 'sun') ? '#fde68a' : '#475569'} strokeWidth={i === sun && !(drag && drag.kind === 'sun') ? 4 : 2.5} />
          {i < days - 1 && <path d={`M ${dx(i) + DW + 1} ${DY + DH / 2} h 10 m -5 -5 l 5 5 l -5 5`} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />}
        </g>)}
        <rect x="16" y={TY} width={W - 32} height="88" rx="14" fill="#111c33" stroke="#475569" strokeWidth="2" />
        {order.map(([c, k]) => card(c, k))}
        {sunPic()}
      </svg>
    </Panel>
  );
}
