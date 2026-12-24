function Display({ params, lumina }) {
  // One or two time lines running from long ago (left) to now (right). Each line is for one job (giving light,
  // getting around, writing). Versions of the tool lie on a tray; the child drags each onto a place on its line.
  // Nothing shows whether a place holds the right version.
  // params.lines: [{ order: [thing ids, oldest first] (never drawn or put in the scene beyond the fixed ones),
  //   fixed: [place numbers from 0 that are filled at the start] }]
  // params.tray: [thing ids]. params.things: { <id>: { pic, name } }
  const things = params.things && typeof params.things === 'object' ? params.things : { fire: { pic: '🔥', name: 'a fire' }, bulb: { pic: '💡', name: 'a light bulb' } };
  const lines = (Array.isArray(params.lines) ? params.lines : [{ order: ['fire', 'bulb'], fixed: [] }]).slice(0, 2).map(l => ({ order: (l.order || []).slice(0, 4), fixed: Array.isArray(l.fixed) ? l.fixed : [] }));
  const tray = (Array.isArray(params.tray) ? params.tray : ['bulb', 'fire']).filter(id => things[id]).slice(0, 5);

  const [at, setAt] = useState({}); // 'line-place' -> thing id
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const open = []; lines.forEach((l, li) => l.order.forEach((_, i) => { if (!l.fixed.includes(i)) open.push({ li, i, key: li + '-' + i }); }));
  const goalMet = open.every(s => at[s.key] === lines[s.li].order[s.i]);
  const nameOf = id => (things[id] ? things[id].name : 'empty');
  const keyOf = id => Object.keys(at).find(k => at[k] === id);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      lines: lines.map((l, li) => 'line ' + (li + 1) + ', from long ago to now: ' + l.order.map((id, i) => (l.fixed.includes(i) ? nameOf(id) + ' (already there)' : nameOf(at[li + '-' + i]))).join(', ')),
      onTray: tray.filter(id => !keyOf(id)).map(nameOf),
    });
  }, [at, goalMet]);

  const W = 680, RH = 124, SW = 92, SH = 88, GAP = 114, TOP = 10, TY = TOP + lines.length * RH + 8, H = TY + 104;
  const sxy = (li, i) => ({ x: W / 2 + (i - (lines[li].order.length - 1) / 2) * GAP, y: TOP + li * RH + 52 });
  const trayXY = k => ({ x: W / 2 + (k - (tray.length - 1) / 2) * 112, y: TY + 52 });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    const hit = open.find(s => { const c = sxy(s.li, s.i); return Math.abs(p.x - c.x) <= GAP / 2 && Math.abs(p.y - c.y) <= SH / 2 + 14; });
    setAt(m => { const next = {}; Object.keys(m).forEach(k => { if (m[k] !== id) next[k] = m[k]; }); if (hit) next[hit.key] = id; return next; });
  };

  const linePic = (l, li) => {
    const y = TOP + li * RH, n = l.order.length, x0 = sxy(li, 0).x - SW / 2, x1 = sxy(li, n - 1).x + SW / 2;
    return <g key={li}>
      <rect x="16" y={y} width={W - 32} height={RH - 8} rx="14" fill="#111c33" stroke="#334155" strokeWidth="2" />
      <text x={(16 + x0) / 2} y={y + 56} textAnchor="middle" fontSize="16" fontWeight="700" fill="#e2e8f0">long ago</text>
      <text x={(x1 + W - 16) / 2} y={y + 56} textAnchor="middle" fontSize="16" fontWeight="700" fill="#e2e8f0">now</text>
      <path d={`M ${x0} ${y + 106} H ${x1} m -9 -6 l 9 6 l -9 6`} fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
      {l.order.map((id, i) => { const c = sxy(li, i), fx = l.fixed.includes(i); return <g key={i} id={'slot-' + (li + 1) + '-' + (i + 1)}>
        <rect x={c.x - SW / 2} y={c.y - SH / 2} width={SW} height={SH} rx="12" fill={fx ? '#142b52' : '#0f172a'} stroke={fx ? '#475569' : '#e2e8f0'} strokeWidth="2.5" strokeDasharray={fx ? undefined : '8 6'} />
        {fx && <Drawn x={c.x} y={c.y + 3} textAnchor="middle" dominantBaseline="middle" lift fontSize="60" style={{ pointerEvents: 'none' }}>{things[id] ? things[id].pic : ''}</Drawn>}
      </g>; })}
    </g>;
  };
  const card = (id, k) => {
    const held = drag && drag.id === id, key = keyOf(id);
    const p = held ? drag : key ? sxy(Number(key.split('-')[0]), Number(key.split('-')[1])) : trayXY(k);
    return <g key={id} id={'card-' + id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x={-SW / 2 + 4} y={-SH / 2 + 4} width={SW - 8} height={SH - 8} rx="12" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
      <Drawn y="3" textAnchor="middle" dominantBaseline="middle" lift fontSize="60">{things[id].pic}</Drawn>
    </g>;
  };
  const order = tray.map((id, k) => [id, k]).sort((a, b) => (drag && drag.id === a[0] ? 1 : drag && drag.id === b[0] ? -1 : 0));

  return (
    <Panel title="How It Changed" caption="Drag a picture onto an empty place on a line. Drag it back to the tray to take it off.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {lines.map(linePic)}
        <rect x="16" y={TY} width={W - 32} height="100" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {order.map(([id, k]) => card(id, k))}
      </svg>
    </Panel>
  );
}
