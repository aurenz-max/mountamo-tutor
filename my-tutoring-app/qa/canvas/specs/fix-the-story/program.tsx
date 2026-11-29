function Display({ params, lumina }) {
  // A picture story in three frames. In 'fix' problems the story stops at its problem: the last frame is open and
  // the child drags one thing from the tray into it. In 'find' problems the whole story is shown and the child taps
  // the frame where the problem starts. The story never plays on, so nothing shows whether the thing helps.
  // params.mode: 'fix' | 'find'.
  // params.panels: [{ pics: [{ pic, x, y, size, rot }], says, problem }] (x, y inside a 208 by 170 frame;
  //   problem marks the frame a 'find' problem keys on and is never drawn or put in the scene).
  // params.tray: [{ id, pic, name, solves }] (solves is never drawn or put in the scene).
  const mode = params.mode === 'find' ? 'find' : 'fix';
  const panels = (Array.isArray(params.panels) ? params.panels : [
    { pics: [{ pic: '🧒', x: 70, y: 110, size: 54 }, { pic: '🪁', x: 140, y: 50, size: 44 }], says: 'Sam flies a kite.' },
    { pics: [{ pic: '🌳', x: 120, y: 90, size: 90 }, { pic: '🪁', x: 120, y: 36, size: 36 }], says: 'The kite is stuck in the tree.' },
    { pics: [{ pic: '🌳', x: 140, y: 90, size: 90 }], says: '' },
  ]).slice(0, 3);
  const tray = (Array.isArray(params.tray) ? params.tray : [{ id: 'ladder', pic: '🪜', name: 'ladder', solves: true }, { id: 'cookie', pic: '🍪', name: 'cookie', solves: false }]).slice(0, 4);

  const [used, setUsed] = useState(null);   // tray id dropped into the open frame
  const [marked, setMarked] = useState(null); // frame index tapped ('find')
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const goalMet = mode === 'fix' ? !!(tray.find(t => t.id === used) || {}).solves : marked !== null && !!panels[marked].problem;

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene(mode === 'fix' ? {
      story: panels.map((p, i) => 'frame ' + (i + 1) + ': ' + (i === panels.length - 1 ? 'open, the story stops here' : p.says)),
      thingsOnTray: tray.filter(t => t.id !== used).map(t => t.name),
      thingPutIntoTheStory: used ? tray.find(t => t.id === used).name : 'nothing yet',
    } : {
      story: panels.map((p, i) => 'frame ' + (i + 1) + ': ' + p.says),
      frameMarked: marked === null ? 'none yet' : 'frame ' + (marked + 1),
    });
  }, [used, marked, goalMet]);

  const W = 680, FW = 208, FH = 170, FY = 14, TY = 246, H = mode === 'fix' ? 358 : 250;
  const fx = i => 16 + i * (FW + 12);
  const last = panels.length - 1;
  const SLOT = { x: fx(last) + 62, y: FY + 104 };
  const trayXY = k => ({ x: W / 2 + (k - (tray.length - 1) / 2) * 132, y: TY + 50 });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    const inFrame = p.x >= fx(last) - 6 && p.x <= fx(last) + FW + 6 && p.y >= FY - 6 && p.y <= FY + FH + 40;
    if (inFrame) setUsed(id); else if (used === id) setUsed(null);
  };
  const wrap = (s, n) => { const out = ['']; String(s || '').split(' ').forEach(w => { if ((out[out.length - 1] + ' ' + w).trim().length > n) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); }); return out.slice(0, 2); };

  const frame = (p, i) => {
    const x = fx(i), open = mode === 'fix' && i === last, on = mode === 'find' && marked === i;
    return <g key={i} id={'frame-' + (i + 1)} style={mode === 'find' ? { cursor: 'pointer' } : undefined} onClick={mode === 'find' ? () => setMarked(i) : undefined}>
      <rect x={x} y={FY} width={FW} height={FH} rx="14" fill={open ? '#0f172a' : '#1e3a5f'} stroke={on ? '#22d3ee' : open ? '#64748b' : '#475569'} strokeWidth={on ? 5 : 2.5} strokeDasharray={open || on ? '8 6' : undefined} />
      {(p.pics || []).map((q, k) => <text key={k} x={x + q.x} y={FY + q.y + 2} textAnchor="middle" dominantBaseline="middle" fontSize={q.size || 48}
        transform={q.rot ? `rotate(${q.rot} ${x + q.x} ${FY + q.y})` : undefined} style={{ pointerEvents: 'none' }}>{q.pic}</text>)}
      <circle cx={x + 22} cy={FY + 22} r="14" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
      <text x={x + 22} y={FY + 23} textAnchor="middle" dominantBaseline="middle" fontSize="15" fontWeight="700" fill="#e2e8f0">{i + 1}</text>
      {open && !used && <circle cx={SLOT.x} cy={SLOT.y} r="40" fill="none" stroke="#475569" strokeWidth="2.5" strokeDasharray="6 5" />}
      {wrap(p.says, 26).map((line, n) => <text key={n} x={x + FW / 2} y={FY + FH + 22 + n * 19} textAnchor="middle" fontSize="15" fill="#e2e8f0">{line}</text>)}
    </g>;
  };
  const thing = (t, k) => {
    const held = drag && drag.id === t.id, inStory = used === t.id && !held;
    const p = held ? drag : inStory ? SLOT : trayXY(k);
    return <g key={t.id} id={'thing-' + t.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(t.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x="-56" y="-44" width="112" height={inStory ? 88 : 96} rx="14" fill={inStory ? 'transparent' : held ? '#334155' : '#1e293b'} stroke={inStory ? 'none' : '#64748b'} strokeWidth="2" />
      <text y={inStory ? 2 : -6} textAnchor="middle" dominantBaseline="middle" fontSize={inStory ? 60 : 46}>{t.pic}</text>
      {!inStory && <text y="40" textAnchor="middle" fontSize="15" fill="#e2e8f0">{t.name}</text>}
    </g>;
  };
  const order = tray.map((t, k) => [t, k]).sort((a, b) => (drag && drag.id === a[0].id ? 1 : drag && drag.id === b[0].id ? -1 : 0));

  return (
    <Panel title="Fix the Story" caption={mode === 'fix' ? 'Drag one thing from the tray into the open picture. Drag it back to change it.' : 'Tap a picture to mark it.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {panels.map(frame)}
        {mode === 'fix' && order.map(([t, k]) => thing(t, k))}
      </svg>
    </Panel>
  );
}
