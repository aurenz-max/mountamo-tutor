function Display({ params, lumina }) {
  // A workshop of machines. Each machine has a box on the left for what goes in (something from the land) and a
  // shelf on the right for what comes out (something people made from it). One side of each machine is filled and
  // the other is empty; the child drags a picture from the tray into each empty side. The machines never run.
  // params.rows: [{ in: <thing id> } (the shelf is empty) | { out: <thing id> } (the box is empty)]
  // params.tray: [thing ids]. A tray picture never runs out.
  // params.things: { <id>: { pic, name } }
  // params.made: { <product id>: <resource id> } (never drawn or put in the scene).
  const things = params.things && typeof params.things === 'object' ? params.things : { wheat: { pic: '🌾', name: 'wheat' }, bread: { pic: '🍞', name: 'bread' }, sheep: { pic: '🐑', name: 'a sheep' } };
  const made = params.made && typeof params.made === 'object' ? params.made : { bread: 'wheat' };
  const rows = (Array.isArray(params.rows) ? params.rows : [{ out: 'bread' }]).slice(0, 3);
  const tray = (Array.isArray(params.tray) ? params.tray : ['sheep', 'wheat']).filter(id => things[id]).slice(0, 5);

  const [put, setPut] = useState({}); // row number -> thing id the child placed in that row's empty side
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const sides = (r, i) => (r.out ? { in: put[i], out: r.out } : { in: r.in, out: put[i] });
  const goalMet = rows.every((r, i) => { const s = sides(r, i); return !!s.in && !!s.out && made[s.out] === s.in; });
  const nameOf = id => (things[id] ? things[id].name : 'nothing yet');

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      machines: rows.map((r, i) => { const s = sides(r, i); return 'machine ' + (i + 1) + ': goes in: ' + nameOf(s.in) + (r.out ? '' : ' (already loaded)') + '; comes out: ' + nameOf(s.out) + (r.out ? ' (the order)' : ''); }),
      tray: tray.map(nameOf),
    });
  }, [put, goalMet]);

  const W = 680, RH = 92, n = rows.length, TOP = 12, TY = TOP + n * (RH + 8) + 6, H = TY + 96, S = 72;
  const rowY = i => TOP + i * (RH + 8);
  const IN_X = 110, OUT_X = 570;
  const slot = (r, i) => ({ x: r.out ? IN_X : OUT_X, y: rowY(i) + RH / 2 });
  const trayXY = k => ({ x: W / 2 + (k - (tray.length - 1) / 2) * 104, y: TY + 48 });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const hit = rows.findIndex((r, i) => { const s = slot(r, i); return Math.abs(p.x - s.x) <= S / 2 + 46 && Math.abs(p.y - s.y) <= RH / 2 + 4; });
    setPut(m => { const next = { ...m }; if (d.from !== undefined) delete next[d.from]; if (hit >= 0) next[hit] = d.id; return next; });
  };

  const pic = (id, x, y, size) => <Drawn x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" lift fontSize={size * 1.22} style={{ pointerEvents: 'none' }}>{things[id] ? things[id].pic : ''}</Drawn>;
  const grabbable = (id, what, body) => <g key={id} id={id} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(what, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>{body}</g>;
  const card = (x, y, id) => <g><rect x={x - S / 2} y={y - S / 2} width={S} height={S} rx="12" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />{pic(id, x, y, 46)}</g>;

  // A cog: a toothed steel wheel with a hub.
  const cog = (gx, cy, k) => <g key={k} style={{ pointerEvents: 'none' }}>
    {Array.from({ length: 10 }, (_, t) => <rect key={t} x={gx - 4} y={cy - 25} width="8" height="9" rx="1.5" fill="#93a4bd" transform={`rotate(${t * 36 + k * 18} ${gx} ${cy})`} />)}
    <circle cx={gx} cy={cy} r="19" fill="#7d8fac" /><circle cx={gx} cy={cy} r="19" fill={Art.fill.sheen} stroke="#dbe6f7" strokeWidth="1.5" />
    {[0, 1, 2, 3].map(t => <circle key={t} cx={gx + Math.cos(t * Math.PI / 2 + 0.78) * 11} cy={cy + Math.sin(t * Math.PI / 2 + 0.78) * 11} r="3.6" fill="#1d2a40" />)}
    <circle cx={gx} cy={cy} r="5" fill="#dbe6f7" /><circle cx={gx} cy={cy} r="2" fill="#3c4c68" /></g>;
  const machine = (r, i) => {
    const y = rowY(i), cy = y + RH / 2, s = slot(r, i), held = drag && drag.from === i;
    return <g key={i}>
      <rect x="16" y={y} width={W - 32} height={RH} rx="14" fill="#111c33" stroke="#334155" strokeWidth="2" />
      <path d={`M ${IN_X + 46} ${cy} H 236 M ${444} ${cy} H ${OUT_X - 46}`} stroke="#5d6f8d" strokeWidth="14" />
      <path d={`M ${IN_X + 46} ${cy - 5} H 236 M ${444} ${cy - 5} H ${OUT_X - 46}`} stroke="#c9d7ee" strokeOpacity="0.8" strokeWidth="2" />
      {[IN_X + 60, 206, 458, OUT_X - 80].map(px => <rect key={px} x={px} y={cy - 10} width="12" height="20" rx="3" fill={Art.fill.metal} stroke="#dbe6f7" strokeWidth="1" />)}
      <rect x="236" y={y + 10} width="208" height={RH - 20} rx="16" fill="#2c4a70" /><rect x="236" y={y + 10} width="208" height={RH - 20} rx="16" fill={Art.fill.shade} stroke="#8fb4e8" strokeWidth="2" />
      <rect x="252" y={cy - 27} width="176" height="54" rx="10" fill="#0c1728" stroke="#5c7eae" strokeWidth="1.5" />
      {[[246, y + 20], [434, y + 20], [246, y + RH - 20], [434, y + RH - 20]].map(([bx, by]) => <circle key={bx + '-' + by} cx={bx} cy={by} r="3" fill="#c9d7ee" />)}
      {[295, 340, 385].map((gx, k) => cog(gx, cy, k))}
      <path d={`M ${OUT_X - 62} ${cy} m -8 -8 l 8 8 l -8 8`} fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
      <rect id={(r.out ? 'in-' : 'out-') + (i + 1)} x={s.x - S / 2} y={cy - S / 2} width={S} height={S} rx="12" fill="#0f172a" stroke={r.out ? '#e2e8f0' : '#fde68a'} strokeWidth="2.5" strokeDasharray="7 6" />
      <g id={(r.out ? 'order-' : 'load-') + (i + 1)}>
        <rect x={(r.out ? OUT_X : IN_X) - S / 2} y={cy - S / 2} width={S} height={S} rx="12" fill="#142b52" stroke="#475569" strokeWidth="2.5" />
        {pic(r.out || r.in, r.out ? OUT_X : IN_X, cy, 48)}
      </g>
      {put[i] && grabbable('placed-' + (i + 1), { id: put[i], from: i }, held ? card(drag.x, drag.y, put[i]) : card(s.x, s.y, put[i]))}
    </g>;
  };

  return (
    <Panel title="Made From" caption="Drag a picture from the tray into an empty box. Drag it back to the tray to take it out.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        {rows.map(machine)}
        <rect x="16" y={TY} width={W - 32} height="96" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {tray.map((id, k) => { const p = trayXY(k); return grabbable('tray-' + id, { id }, card(p.x, p.y, id)); })}
        {drag && drag.from === undefined && <g style={{ pointerEvents: 'none' }}>{card(drag.x, drag.y, drag.id)}</g>}
      </svg>
    </Panel>
  );
}
