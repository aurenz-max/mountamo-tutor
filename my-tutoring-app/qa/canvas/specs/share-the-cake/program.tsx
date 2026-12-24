function Display({ params, lumina }) {
  const cakeShape = params?.cake ?? 'square'; // 'square' | 'long' | 'round'
  const friends = params?.friends ?? 2;
  const knives = params?.knives ?? ['h', 'v'];

  const C = { x: 250, y: 200 };
  const DIM = cakeShape === 'long' ? { w: 400, h: 150 } : cakeShape === 'round' ? { w: 260, h: 260 } : { w: 240, h: 240 };
  const ANGLE = { h: 0, v: 90, d1: -45, d2: 45 };
  const STEPS = 12;

  const [cuts, setCuts] = useState([]); // { knife, k }
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const geom = (knife) => {
    const a = (ANGLE[knife] * Math.PI) / 180;
    const u = { x: Math.cos(a), y: Math.sin(a) };
    const n = { x: -u.y, y: u.x };
    const extent = cakeShape === 'round' ? DIM.w : Math.abs(n.x) * DIM.w + Math.abs(n.y) * DIM.h;
    return { u, n, step: extent / STEPS, extent };
  };
  const inCake = (x, y) => (cakeShape === 'round'
    ? (x - C.x) ** 2 + (y - C.y) ** 2 <= (DIM.w / 2) ** 2
    : Math.abs(x - C.x) <= DIM.w / 2 && Math.abs(y - C.y) <= DIM.h / 2);
  const snapK = (knife, p) => {
    const g = geom(knife);
    const d = g.n.x * (p.x - C.x) + g.n.y * (p.y - C.y);
    const lim = STEPS / 2 - 1;
    return Math.max(-lim, Math.min(lim, Math.round(d / g.step)));
  };

  // Pieces: sample the cake and group the samples by which side of each cut they lie on.
  const pieces = useMemo(() => {
    const sizes = {};
    const lines = cuts.map((c) => { const g = geom(c.knife); return { n: g.n, d: c.k * g.step }; });
    for (let x = C.x - DIM.w / 2 + 1; x < C.x + DIM.w / 2; x += 2) {
      for (let y = C.y - DIM.h / 2 + 1; y < C.y + DIM.h / 2; y += 2) {
        if (!inCake(x, y)) continue;
        const key = lines.map((l) => (l.n.x * (x - C.x) + l.n.y * (y - C.y) > l.d ? '1' : '0')).join('');
        sizes[key] = (sizes[key] || 0) + 1;
      }
    }
    return Object.values(sizes);
  }, [cuts]);

  useEffect(() => {
    const total = pieces.reduce((a, b) => a + b, 0);
    const big = Math.max(...pieces), small = Math.min(...pieces);
    lumina.goal(cuts.length > 0 && pieces.length === friends && big <= small * 1.08 && small > total * 0.02);
    const word = { h: 'across', v: 'up and down', d1: 'slanted up to the right', d2: 'slanted down to the right' };
    lumina.scene({
      cake: cakeShape,
      friendsAtTable: friends,
      knivesOnRack: knives.map((k) => word[k]),
      cutsMade: cuts.map((c) => word[c.knife]),
      piecesOnCake: pieces.length,
    });
  }, [cuts]);

  const grab = (knife, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ knife, x: p.x, y: p.y });
  };
  const move = (e) => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    const knife = drag.knife;
    setDrag(null);
    if (!inCake(p.x, p.y)) return;
    const k = snapK(knife, p);
    setCuts((cs) => (cs.some((c) => c.knife === knife && c.k === k) ? cs : cs.concat({ knife, k })));
  };

  const lineAt = (knife, k) => {
    const g = geom(knife);
    const px = C.x + g.n.x * k * g.step, py = C.y + g.n.y * k * g.step;
    const L = Math.hypot(DIM.w, DIM.h) / 2 + 2;
    return { x1: px - g.u.x * L, y1: py - g.u.y * L, x2: px + g.u.x * L, y2: py + g.u.y * L, px, py };
  };

  const cakeBody = (props) => (cakeShape === 'round'
    ? <circle cx={C.x} cy={C.y} r={DIM.w / 2} {...props} />
    : <rect x={C.x - DIM.w / 2} y={C.y - DIM.h / 2} width={DIM.w} height={DIM.h} rx="6" {...props} />);

  const knifeIcon = (knife, x, y) => {
    const g = geom(knife);
    return (
      <g>
        <line x1={x - g.u.x * 22} y1={y - g.u.y * 22} x2={x + g.u.x * 10} y2={y + g.u.y * 10} stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
        <line x1={x + g.u.x * 10} y1={y + g.u.y * 10} x2={x + g.u.x * 24} y2={y + g.u.y * 24} stroke="#c2703a" strokeWidth="8" strokeLinecap="round" />
      </g>
    );
  };

  const seats = Array.from({ length: friends }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / friends + (friends === 2 ? Math.PI / 2 : Math.PI / 4);
    return { x: C.x + Math.cos(a) * (cakeShape === 'long' ? 250 : 175), y: C.y + Math.sin(a) * 170 };
  });
  const FACES = ['🧒', '👧', '👦', '🧒🏽'];

  const preview = drag && inCake(drag.x, drag.y) ? lineAt(drag.knife, snapK(drag.knife, drag)) : null;

  return (
    <Panel title="Share the Cake" caption="Drag a knife onto the cake to cut. Tap a cut to take it away.">
      <svg ref={svgRef} viewBox="0 0 680 400" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="400" fill="#0f172a" /><Art.Defs />
        <defs>
          <clipPath id="cake-clip">{cakeBody({})}</clipPath>
        </defs>
        <ellipse cx={C.x} cy={C.y + 6} rx={DIM.w / 2 + 40} ry={DIM.h / 2 + 34} fill="#cbd5e1" stroke="#f8fafc" strokeWidth="2" />
        {seats.map((s, i) => <Drawn key={i} x={Math.max(30, Math.min(470, C.x + (s.x - C.x) * 1.14))} y={Math.max(30, Math.min(375, C.y + (s.y - C.y) * 1.14))} textAnchor="middle" dominantBaseline="middle" fontSize="48">{FACES[i]}</Drawn>)}
        <g id="cake">
          {cakeBody({ fill: '#ec6fae', stroke: '#fbcfe8', strokeWidth: 3 })}
        {cakeBody({ fill: Art.fill.shade, opacity: 0.7, pointerEvents: 'none' })}
          {cakeBody({ fill: 'none', stroke: '#fdf2f8', strokeWidth: 2, strokeDasharray: '3 9', opacity: 0.6, transform: 'translate(0,0)' })}
        </g>
        <g clipPath="url(#cake-clip)">
          {cuts.map((c, i) => { const l = lineAt(c.knife, c.k); return (
            <g key={i} id={'cut-' + i} onClick={() => setCuts((cs) => cs.filter((_, j) => j !== i))} style={{ cursor: 'pointer' }}>
              <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="transparent" strokeWidth="22" />
              <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke="#3b0a20" strokeWidth="4" />
            </g>); })}
          {preview ? <line x1={preview.x1} y1={preview.y1} x2={preview.x2} y2={preview.y2} stroke="#22d3ee" strokeWidth="3" strokeDasharray="8 6" /> : null}
        </g>
        {knives.flatMap((knife) => Array.from({ length: STEPS - 1 }, (_, j) => {
          const k = j - (STEPS / 2 - 1); const l = lineAt(knife, k);
          return <circle key={knife + k} id={'spot-' + knife + '-' + k} cx={l.px} cy={l.py} r="2" fill="transparent" pointerEvents="none" />;
        }))}

        <rect x="510" y="20" width="150" height="360" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="585" y="46" textAnchor="middle" fontSize="15" fill="#cbd5e1">knives</text>
        {knives.map((knife, i) => (
          <g key={knife} id={'knife-' + knife} onPointerDown={(e) => grab(knife, e)} onPointerUp={drop} style={{ cursor: 'grab', touchAction: 'none' }}>
            <rect x="540" y={64 + i * 76} width="90" height="64" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            {knifeIcon(knife, 585, 96 + i * 76)}
          </g>
        ))}
      </svg>
    </Panel>
  );
}
