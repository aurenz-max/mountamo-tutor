function Display({ params, lumina }) {
  // A row of picture frames in time order. Some frames hold a picture; the others are empty. The child drags a card
  // from the tray into each empty frame to show what happened then. Nothing plays and nothing shows a right card.
  // params.frames: [{ pics: [{ pic, x, y, size }], ground, name }  (a picture frame; x, y inside a 208 by 170 box)
  //               | { takes: <card id> }]                          (an empty frame; takes is never drawn or in the scene)
  // params.tray: [{ id, pic, name }]
  const frames = (Array.isArray(params.frames) ? params.frames : [
    { pics: [{ pic: '🥚', x: 104, y: 86, size: 72 }], name: 'an egg' },
    { takes: 'hatch' },
    { pics: [{ pic: '🐥', x: 104, y: 86, size: 72 }], name: 'a chick' },
  ]).slice(0, 4);
  const tray = (Array.isArray(params.tray) ? params.tray : [{ id: 'hatch', pic: '🐣', name: 'a chick breaking out of its egg' }, { id: 'flower', pic: '🌷', name: 'a flower' }]).slice(0, 4);

  const [placed, setPlaced] = useState({}); // frame number (from 0) -> card id
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const open = frames.map((f, i) => (f.pics ? -1 : i)).filter(i => i >= 0);
  const goalMet = open.every(i => placed[i] === frames[i].takes);
  const cardOf = id => tray.find(t => t.id === id);
  const whereIs = id => open.find(i => placed[i] === id);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      frames: frames.map((f, i) => 'frame ' + (i + 1) + ': ' + (f.pics ? f.name : placed[i] ? 'holds the card "' + cardOf(placed[i]).name + '"' : 'empty')),
      cardsOnTray: tray.filter(t => whereIs(t.id) === undefined).map(t => t.name),
    });
  }, [placed, goalMet]);

  const W = 680, n = frames.length, FY = 14, FH = 170, FW = (W - 32 - (n - 1) * 14) / n, TY = 212, H = 330, K = FW / 208;
  const fx = i => 16 + i * (FW + 14);
  const trayXY = k => ({ x: W / 2 + (k - (tray.length - 1) / 2) * 136, y: TY + 54 });
  const slotXY = i => ({ x: fx(i) + FW / 2, y: FY + FH / 2 + 6 });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    const hit = open.find(i => p.x >= fx(i) - 7 && p.x <= fx(i) + FW + 7 && p.y >= FY - 10 && p.y <= FY + FH + 16);
    setPlaced(m => { const next = {}; open.forEach(i => { if (m[i] && m[i] !== id) next[i] = m[i]; }); if (hit !== undefined) next[hit] = id; return next; });
  };

  const frame = (f, i) => {
    const x = fx(i);
    return <g key={i} id={'frame-' + (i + 1)}>
      <rect x={x} y={FY} width={FW} height={FH} rx="14" fill={f.pics ? '#1e3a5f' : '#0f172a'} stroke={f.pics ? '#475569' : '#e2e8f0'} strokeWidth="2.5" strokeDasharray={f.pics ? undefined : '8 6'} />
      {f.ground && <rect x={x + 3} y={FY + FH - 34} width={FW - 6} height="31" rx="10" fill="#78350f" />}
      {(f.pics || []).map((q, k) => <text key={k} x={x + q.x * K} y={FY + q.y + 2} textAnchor="middle" dominantBaseline="middle" fontSize={(q.size || 60) * Math.max(K, 0.8)} style={{ pointerEvents: 'none' }}>{q.pic}</text>)}
      <circle cx={x + 22} cy={FY + 22} r="14" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
      <text x={x + 22} y={FY + 23} textAnchor="middle" dominantBaseline="middle" fontSize="15" fontWeight="700" fill="#e2e8f0">{i + 1}</text>
      {i < n - 1 && <path d={`M ${x + FW + 2} ${FY + FH / 2} h 10 m -5 -5 l 5 5 l -5 5`} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />}
    </g>;
  };
  const card = (t, k) => {
    const held = drag && drag.id === t.id, at = whereIs(t.id), inFrame = at !== undefined && !held;
    const p = held ? drag : inFrame ? slotXY(at) : trayXY(k);
    const glyphs = Array.from(String(t.pic)).filter(c => c !== '️').length;
    return <g key={t.id} id={'card-' + t.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(t.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x="-58" y="-44" width="116" height="88" rx="14" fill={inFrame ? 'transparent' : held ? '#334155' : '#1e293b'} stroke={inFrame ? 'none' : '#64748b'} strokeWidth="2" />
      <text y="2" textAnchor="middle" dominantBaseline="middle" fontSize={(inFrame ? 68 : 50) / (glyphs > 1 ? 1.5 : 1)}>{t.pic}</text>
    </g>;
  };
  const order = tray.map((t, k) => [t, k]).sort((a, b) => (drag && drag.id === a[0].id ? 1 : drag && drag.id === b[0].id ? -1 : 0));

  return (
    <Panel title="What Came Between?" caption="Drag a card into an empty frame. Drag it back to the tray to take it out.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {frames.map(frame)}
        {order.map(([t, k]) => card(t, k))}
      </svg>
    </Panel>
  );
}
