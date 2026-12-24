function Display({ params, lumina }) {
  // 'pens': put a sheep in every pen that will keep it. 'sort': move each closed pen into the yard for its corners.
  const mode = params?.mode ?? 'pens';
  const pens = params?.pens ?? [
    { kind: 'triangle', color: '#f59e0b' },
    { kind: 'square', color: '#e2e8f0' },
    { kind: 'square', color: '#ef4444', gap: 0.3 },
  ];
  const yards = params?.yards ?? [3, 4];

  const SHAPES = {
    triangle: [[0, -1], [0.95, 0.75], [-0.95, 0.75]],
    thin: [[0, -1.15], [0.38, 0.9], [-0.38, 0.9]],
    square: [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]],
    rectangle: [[-1.1, -0.6], [1.1, -0.6], [1.1, 0.6], [-1.1, 0.6]],
    trapezoid: [[-0.5, -0.7], [0.5, -0.7], [1.05, 0.7], [-1.05, 0.7]],
    pentagon: [[0, -1], [0.95, -0.3], [0.6, 0.85], [-0.6, 0.85], [-0.95, -0.3]],
    hexagon: [[-0.5, -0.87], [0.5, -0.87], [1, 0], [0.5, 0.87], [-0.5, 0.87], [-1, 0]],
  };
  const corners = (p) => SHAPES[p.kind].length;

  const [sheepAt, setSheepAt] = useState(() => pens.map(() => null)); // sheep i -> pen index or null
  const [penAt, setPenAt] = useState(() => pens.map(() => null)); // pen i -> yard corners or null
  const [night, setNight] = useState(false);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    if (mode === 'pens') {
      const held = pens.map((_, i) => sheepAt.some((s) => s === i));
      lumina.goal(pens.every((p, i) => (p.gap ? !held[i] : held[i])));
      lumina.scene({
        pens: pens.map((p, i) => ({ pen: i + 1, fenceColour: p.color, fenceHasAGap: !!p.gap, sheepInside: sheepAt.filter((s) => s === i).length })),
        sheepStillInTheField: sheepAt.filter((s) => s === null).length,
        isNight: night,
      });
    } else {
      lumina.goal(pens.every((p, i) => (p.gap ? penAt[i] === null : penAt[i] === corners(p))));
      lumina.scene({
        yardSigns: yards.map((y) => y + ' corners'),
        pens: pens.map((p, i) => ({ pen: i + 1, fenceColour: p.color, fenceHasAGap: !!p.gap, inYard: penAt[i] === null ? 'still in the field' : penAt[i] + ' corners' })),
      });
    }
  }, [sheepAt, penAt, night]);

  // Pens mode layout
  const penCentre = (i) => ({ x: 680 / (pens.length + 1) * (i + 1), y: 150 });
  const sheepHome = (i) => ({ x: 120 + i * 80, y: 338 });
  // Sort mode layout
  const YW = (680 - 48 - (yards.length - 1) * 16) / yards.length;
  const yardRect = (k) => ({ x: 24 + k * (YW + 16), y: 214, w: YW, h: 170 });
  const fieldSpot = (i) => ({ x: 680 / (pens.length + 1) * (i + 1), y: 100 });
  const inYardSpot = (i) => {
    const k = yards.indexOf(penAt[i]);
    const r = yardRect(k);
    const mates = pens.map((_, j) => j).filter((j) => penAt[j] === penAt[i]);
    const m = mates.indexOf(i), per = Math.max(1, Math.floor(r.w / 74));
    return { x: r.x + 44 + (m % per) * 74, y: r.y + 84 + Math.floor(m / per) * 56 };
  };

  const inside = (p, r) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;

  const grab = (what, i, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ what, i, x: p.x, y: p.y });
  };
  const move = (e) => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    const { what, i } = drag;
    setDrag(null);
    if (what === 'sheep') {
      const hit = pens.findIndex((_, j) => { const c = penCentre(j); return Math.abs(p.x - c.x) < 70 && Math.abs(p.y - c.y) < 70; });
      setSheepAt((s) => s.map((v, k) => (k === i ? (hit >= 0 ? hit : null) : v)));
      setNight(false);
    } else {
      const k = yards.findIndex((_, j) => inside(p, yardRect(j)));
      setPenAt((s) => s.map((v, j) => (j === i ? (k >= 0 ? yards[k] : null) : v)));
    }
  };

  const outline = (pen, cx, cy, r, key) => {
    const rot = ((pen.turn ?? 0) * Math.PI) / 180;
    const pts = SHAPES[pen.kind].map(([x, y]) => [cx + r * (x * Math.cos(rot) - y * Math.sin(rot)), cy + r * (x * Math.sin(rot) + y * Math.cos(rot))]);
    const n = pts.length;
    let d = '';
    if (pen.gap) {
      // The first side is broken in the middle by a gap of the given share of the side.
      const [a, b] = [pts[0], pts[1]];
      const g0 = 0.5 - pen.gap / 2, g1 = 0.5 + pen.gap / 2;
      const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const s = at(g1);
      d = 'M' + s[0] + ' ' + s[1] + ' L' + b[0] + ' ' + b[1];
      for (let k = 2; k <= n; k += 1) d += ' L' + pts[k % n][0] + ' ' + pts[k % n][1];
      const e = at(g0);
      d += ' L' + e[0] + ' ' + e[1];
    } else {
      d = 'M' + pts.map((q) => q[0] + ' ' + q[1]).join(' L') + ' Z';
    }
    return (
      <g key={key}>
        <path d={d} fill="none" stroke="#020617" strokeWidth={r > 30 ? 9 : 7} strokeLinejoin="round" strokeLinecap="round" opacity="0.5" transform="translate(2,3)" />
        <path d={d} fill="none" stroke={pen.color} strokeWidth={r > 30 ? 6 : 5} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((q, k) => <circle key={k} cx={q[0]} cy={q[1]} r={r > 30 ? 4.5 : 3.5} fill={pen.color} />)}
      </g>
    );
  };

  if (mode === 'pens') {
    const sheepPos = (i) => {
      if (drag && drag.what === 'sheep' && drag.i === i) return { x: drag.x, y: drag.y };
      const at = sheepAt[i];
      if (at === null) return sheepHome(i);
      const c = penCentre(at);
      const mates = sheepAt.map((v, k) => (v === at ? k : -1)).filter((k) => k >= 0);
      return { x: c.x + (mates.indexOf(i) - (mates.length - 1) / 2) * 30, y: c.y + 8 };
    };
    return (
      <Panel title="Sheep Pens" caption="Drag a sheep into a pen or back to the grass. Tap the moon to see the night.">
        <svg ref={svgRef} viewBox="0 0 680 390" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
          <rect width="680" height="390" fill="#0f172a" /><Art.Defs />
          <rect x="12" y="40" width="656" height="338" rx="18" fill={night ? '#0c2a20' : '#14532d'} stroke="#34d399" strokeOpacity="0.45" strokeWidth="2" />
          {pens.map((p, i) => { const c = penCentre(i); return (
            <g key={i} id={'pen-' + i}>
              <rect x={c.x - 70} y={c.y - 70} width="140" height="140" fill="transparent" />
              {outline(p, c.x, c.y, 58, 'o')}
            </g>); })}
          <text x="40" y="306" fontSize="15" fill="#e2e8f0">sheep</text>
          {pens.map((_, i) => { const p = sheepPos(i); return (
            <g key={i} id={'sheep-' + i} transform={'translate(' + p.x + ',' + p.y + ')'} onPointerDown={(e) => grab('sheep', i, e)} onPointerUp={drop} style={{ cursor: 'grab', touchAction: 'none' }}>
              <rect x="-24" y="-24" width="48" height="48" fill="transparent" />
              <Drawn textAnchor="middle" dominantBaseline="middle" fontSize="42" lift>🐑</Drawn>
            </g>); })}
          <g id="night" onClick={() => { setSheepAt((s) => s.map((v) => (v !== null && pens[v].gap ? null : v))); setNight((n) => !n); }} style={{ cursor: 'pointer' }}>
            <rect x="590" y="310" width="62" height="56" rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
            <Drawn x="621" y="340" textAnchor="middle" dominantBaseline="middle" fontSize="40">{night ? '☀️' : '🌙'}</Drawn>
          </g>
          <text x="24" y="26" fontSize="15" fill="#cbd5e1">{night ? 'night' : 'day'}</text>
        </svg>
      </Panel>
    );
  }

  const penPos = (i) => {
    if (drag && drag.what === 'pen' && drag.i === i) return { x: drag.x, y: drag.y, r: 34 };
    if (penAt[i] === null) return { ...fieldSpot(i), r: 46 };
    return { ...inYardSpot(i), r: 26 };
  };
  return (
    <Panel title="Sheep Pens" caption="Drag a pen into a yard or back to the field.">
      <svg ref={svgRef} viewBox="0 0 680 396" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="396" fill="#0f172a" /><Art.Defs />
        <rect x="12" y="20" width="656" height="170" rx="18" fill="#14532d" stroke="#34d399" strokeOpacity="0.45" strokeWidth="2" />
        <text x="28" y="42" fontSize="15" fill="#e2e8f0">field</text>
        {yards.map((y, k) => { const r = yardRect(k); return (
          <g key={y} id={'yard-' + y}>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
            <rect x={r.x + 10} y={r.y + 8} width="112" height="28" rx="6" fill={Art.fill.wood} stroke="#fdba74" strokeWidth="1.5" />
            <text x={r.x + 66} y={r.y + 23} textAnchor="middle" dominantBaseline="middle" fontSize="16" fontWeight="700" fill="#fef3c7">{y + ' corners'}</text>
          </g>); })}
        {pens.map((p, i) => { const q = penPos(i); return (
          <g key={i} id={'pen-' + i} onPointerDown={(e) => grab('pen', i, e)} onPointerUp={drop} style={{ cursor: 'grab', touchAction: 'none' }}>
            <rect x={q.x - q.r - 8} y={q.y - q.r - 8} width={2 * q.r + 16} height={2 * q.r + 16} fill="transparent" />
            {outline(p, q.x, q.y, q.r * (p.size ?? 1), 'o')}
          </g>); })}
      </svg>
    </Panel>
  );
}
