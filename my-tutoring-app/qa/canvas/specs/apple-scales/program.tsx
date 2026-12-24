function Display({ params, lumina }) {
  const left = params?.left ?? [5, 3]; // baskets already on the left pan
  const right = params?.right ?? []; // baskets already on the right pan
  const tray = params?.tray ?? [3, 5, 8, 9];
  const needLeft = params?.needLeft ?? null; // how many baskets the left pan must hold in the end
  const needRight = params?.needRight ?? null;
  const use = params?.use ?? null; // how many tray baskets go on the scale (when the pans have no counts)
  const showApples = params?.showApples ?? false;

  const [at, setAt] = useState(() => tray.map(() => 'tray')); // 'tray' | 'L' | 'R'
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const onPan = (side) => tray.map((v, i) => (at[i] === side ? v : null)).filter((v) => v !== null);
  const L = left.concat(onPan('L')), Rt = right.concat(onPan('R'));
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);

  useEffect(() => {
    const placed = at.filter((a) => a !== 'tray').length;
    const counts = (needLeft === null || L.length === needLeft) && (needRight === null || Rt.length === needRight) && (use === null || placed === use);
    lumina.goal(counts && L.length > 0 && Rt.length > 0 && sum(L) === sum(Rt));
    lumina.scene({
      leftPanBaskets: L,
      rightPanBaskets: Rt,
      basketsLeftInTray: tray.filter((_, i) => at[i] === 'tray'),
      applesDrawnInBaskets: showApples,
      scaleIsHeldLevelByAPegUntilCheck: true,
    });
  }, [at]);

  const PAN = { L: { x: 160, y: 236 }, R: { x: 520, y: 236 } };
  const panSlot = (side, k) => ({ x: PAN[side].x + (k - 1) * 68, y: PAN[side].y - 34 });
  const trayX = (i) => 340 + (i - (tray.length - 1) / 2) * 92;
  const TRAY_Y = 372;

  const grab = (i, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ i, x: p.x, y: p.y });
  };
  const move = (e) => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    const i = drag.i;
    setDrag(null);
    let to = 'tray';
    for (const side of ['L', 'R']) {
      if (Math.abs(p.x - PAN[side].x) < 130 && p.y > 120 && p.y < 290) {
        const already = (side === 'L' ? left.length : right.length) + at.filter((a, k) => a === side && k !== i).length;
        if (already < 3) to = side;
      }
    }
    setAt((a) => a.map((v, k) => (k === i ? to : v)));
  };

  const basket = (n, x, y) => (
    <g>
      <path d={`M${x - 30} ${y - 6} L${x + 30} ${y - 6} L${x + 24} ${y + 26} L${x - 24} ${y + 26} Z`} fill={Art.fill.wood} stroke="#fdba74" strokeWidth="1.8" />
      {[1, 2].map((k) => <path key={k} d={`M${x - 29 + k * 1.6} ${y - 6 + k * 10} H${x + 29 - k * 1.6}`} stroke="#431407" strokeWidth="1.5" opacity="0.55" />)}
      <path d={`M${x - 22} ${y - 6} Q${x} ${y - 34} ${x + 22} ${y - 6}`} fill="none" stroke="#fdba74" strokeWidth="3" />
      {showApples
        ? Array.from({ length: n }, (_, k) => <circle key={k} cx={x - 18 + (k % 5) * 9} cy={y - 12 - Math.floor(k / 5) * 9} r="5" fill="#ef4444" stroke="#fecaca" strokeWidth="1" />)
        : null}
      <rect x={x - 15} y={y + 2} width="30" height="20" rx="4" fill="#fef3c7" />
      <text x={x} y={y + 13} textAnchor="middle" dominantBaseline="middle" fontSize="17" fontWeight="800" fill="#422006">{n}</text>
    </g>
  );

  const where = (i) => {
    if (drag && drag.i === i) return { x: drag.x, y: drag.y };
    const side = at[i];
    if (side === 'tray') return { x: trayX(i), y: TRAY_Y };
    const fixed = side === 'L' ? left.length : right.length;
    const k = fixed + tray.map((_, j) => j).filter((j) => at[j] === side).indexOf(i);
    return panSlot(side, k);
  };

  const pan = (side) => (
    <g id={'pan-' + (side === 'L' ? 'left' : 'right')}>
      <line x1={PAN[side].x - 100} y1={PAN[side].y - 4} x2={PAN[side].x} y2="96" stroke="#94a3b8" strokeWidth="2" />
      <line x1={PAN[side].x + 100} y1={PAN[side].y - 4} x2={PAN[side].x} y2="96" stroke="#94a3b8" strokeWidth="2" />
      <path d={`M${PAN[side].x - 112} ${PAN[side].y - 4} Q${PAN[side].x} ${PAN[side].y + 40} ${PAN[side].x + 112} ${PAN[side].y - 4} Z`} fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="2" />
      <rect x={PAN[side].x - 112} y={PAN[side].y - 110} width="224" height="110" fill="transparent" />
    </g>
  );

  const order = drag ? tray.map((_, i) => i).filter((i) => i !== drag.i).concat(drag.i) : tray.map((_, i) => i);

  return (
    <Panel title="Apple Scales" caption="Drag a basket onto a pan, or back to the tray.">
      <svg ref={svgRef} viewBox="0 0 680 420" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="420" fill="#0f172a" /><Art.Defs />
        <path d="M300 316 L340 104 L380 316 Z" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="2" />
        <rect x="280" y="306" width="120" height="14" rx="4" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="150" y="88" width="380" height="14" rx="6" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="340" cy="95" r="10" fill={Art.fill.gold} stroke="#fde68a" strokeWidth="2" />
        <rect x="333" y="104" width="14" height="26" rx="3" fill={Art.fill.wood} />
        {pan('L')}{pan('R')}
        {left.map((n, k) => { const s = panSlot('L', k); return <g key={'l' + k} id={'given-left-' + k}>{basket(n, s.x, s.y)}</g>; })}
        {right.map((n, k) => { const s = panSlot('R', k); return <g key={'r' + k} id={'given-right-' + k}>{basket(n, s.x, s.y)}</g>; })}
        <rect x="24" y="334" width="632" height="78" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="40" y="354" fontSize="15" fill="#cbd5e1">tray</text>
        {order.map((i) => { const p = where(i); return (
          <g key={i} id={'basket-' + i} onPointerDown={(e) => grab(i, e)} onPointerUp={(e) => { e.stopPropagation(); drop(e); }} style={{ cursor: 'grab', touchAction: 'none' }}>
            <rect x={p.x - 34} y={p.y - 34} width="68" height="62" fill="transparent" />
            {basket(tray[i], p.x, p.y)}
          </g>); })}
      </svg>
    </Panel>
  );
}
