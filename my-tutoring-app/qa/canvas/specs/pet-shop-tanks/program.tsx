function Display({ params, lumina }) {
  // Fish tanks in a pet shop and a sign the tanks must match. The child drags fish from one tank to another.
  // params.tanks: one string per tank, 's' a small fish and 'b' a big fish ("ssssss"). Tanks are blue, green, orange.
  // params.rule: 'same' (every tank the same number of fish) or 'more' (the blue tank has params.more more than green).
  // params.layout: 'rows' (fish rest in rows of the same spacing in every tank) or 'loose' (scattered).
  // params.fewest: the goal also needs the fewest fish moved (counted as fish no longer in the tank they started in).
  // With params.fewest, a fish outside the tank it started in sits on a ring in its first tank's rim colour, so the
  // child can count the fish they moved and send one back. The ring marks the child's own moves, never the verdict.
  // Nothing shows whether the tanks match the sign: the lesson's Check does that.
  const tanks = (Array.isArray(params.tanks) && params.tanks.length ? params.tanks : ['ssssss', 'ssss']).slice(0, 3).map(String);
  const nT = tanks.length;
  const rule = params.rule === 'more' ? 'more' : 'same';
  const more = Number(params.more) || 2;
  const rows = params.layout === 'rows';
  const fewest = !!params.fewest;
  const TANK = [
    { name: 'blue', water: '#0c4a6e', rim: '#38bdf8' },
    { name: 'green', water: '#14532d', rim: '#4ade80' },
    { name: 'orange', water: '#7c2d12', rim: '#fb923c' },
  ];
  const fish = [];
  tanks.forEach((s, k) => s.split('').forEach(c => fish.push({ big: c === 'b', home: k })));

  // Cells in a tank. Rows: left to right, top to bottom. Loose: the same cells in a fixed shuffled order, jittered.
  const W = 680;
  const TW = nT === 2 ? 290 : 200, TG = nT === 2 ? 40 : 20, TY = 120;
  const COLS = nT === 2 ? 5 : 4, PITCH = nT === 2 ? 56 : 46, ROWH = nT === 2 ? 56 : 48;
  const NROW = nT === 2 ? 4 : 5;
  const TH = NROW * ROWH + 30;
  const H = TY + TH + 24;
  const tankX = k => (W - (nT * TW + (nT - 1) * TG)) / 2 + k * (TW + TG);
  const cells = Array.from({ length: COLS * NROW }, (_, c) => c);
  const hash = c => ((c * 37 + 11) * 2654435761) % 4294967296;
  const looseOrder = cells.slice().sort((a, b) => hash(a) - hash(b));
  const order = rows ? cells : looseOrder;
  const cellXY = (k, c) => {
    const col = c % COLS, row = Math.floor(c / COLS);
    const jx = rows ? 0 : ((hash(c + 5) % 15) - 7), jy = rows ? 0 : ((hash(c + 9) % 13) - 6);
    const x0 = tankX(k) + (TW - (COLS - 1) * PITCH) / 2;
    return { x: x0 + col * PITCH + jx, y: TY + 44 + row * ROWH + jy };
  };

  const firstCells = () => {
    const used = tanks.map(() => 0);
    return fish.map(f => order[used[f.home]++]);
  };
  const [at, setAt] = useState(() => fish.map((f, i) => ({ tank: f.home, cell: firstCells()[i] })));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const count = k => at.filter(a => a.tank === k).length;
  const counts = tanks.map((_, k) => count(k));
  const total = fish.length;
  const moved = at.filter((a, i) => a.tank !== fish[i].home).length;
  const targets = rule === 'same'
    ? tanks.map(() => total / nT)
    : tanks.map((_, k) => (k === 0 ? (total + more) / 2 : (total - more) / 2));
  const fewestMoves = tanks.reduce((s, str, k) => s + Math.max(0, str.length - targets[k]), 0);
  const holds = counts.every((c, k) => c === targets[k]);
  const goalMet = holds && (!fewest || moved === fewestMoves);

  const signText = rule === 'same' ? 'the same' : `${more} more in blue`;
  useEffect(() => {
    lumina.goal(goalMet);
    const says = k => {
      const here = at.map((a, i) => ({ a, f: fish[i] })).filter(o => o.a.tank === k);
      const b = here.filter(o => o.f.big).length, s = here.length - b;
      const parts = [];
      if (b) parts.push(`${b} big fish`);
      if (s) parts.push(`${s} small fish`);
      return `${TANK[k].name} tank: ${parts.join(' and ') || 'no fish'}`;
    };
    lumina.scene({
      sign: signText,
      tanks: tanks.map((_, k) => says(k)).join('; '),
      fishLayout: rows ? 'resting in rows' : 'swimming loose',
      fishMovedFromTheirFirstTank: moved,
    });
  }, [at, goalMet]);

  const tankAt = p => tanks.findIndex((_, k) => p.x >= tankX(k) && p.x <= tankX(k) + TW && p.y >= TY - 20 && p.y <= TY + TH);
  const grab = (i, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); setDrag({ i, x: p.x, y: p.y }); };
  const onMove = e => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), i = drag.i, k = tankAt(p);
    setDrag(null);
    if (k < 0 || k === at[i].tank) return;
    setAt(A => {
      const taken = new Set(A.filter((a, j) => j !== i && a.tank === k).map(a => a.cell));
      const cell = order.find(c => !taken.has(c));
      if (cell === undefined) return A;
      return A.map((a, j) => (j === i ? { tank: k, cell } : a));
    });
  };

  const posOf = i => (drag && drag.i === i ? { x: drag.x, y: drag.y } : cellXY(at[i].tank, at[i].cell));
  const drawOrder = fish.map((_, i) => i).sort((a, b) => (drag && a === drag.i ? 1 : drag && b === drag.i ? -1 : 0));

  return (
    <Panel title="Pet Shop" caption="Drag a fish into another tank.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <path d={`M${W / 2 - 60} 0 L${W / 2 - 50} 22 M${W / 2 + 60} 0 L${W / 2 + 50} 22`} stroke="#64748b" strokeWidth="2" />
        <rect id="sign" x={W / 2 - 110} y="22" width="220" height="56" rx="10" fill={Art.fill.wood} stroke="#fdba74" strokeWidth="2.5" />
        <text x={W / 2} y="58" textAnchor="middle" fontSize="24" fontWeight="600" fill="#fef3c7">{signText}</text>
        {tanks.map((_, k) => {
          const x = tankX(k), t = TANK[k];
          return <g key={'t' + k}>
            <rect id={'tank-' + k} x={x} y={TY} width={TW} height={TH} rx="12" fill={t.water} fillOpacity="0.55" stroke={t.rim} strokeWidth="3" />
            <path d={`M${x + 6} ${TY + 14} q ${TW / 8} -8 ${TW / 4} 0 t ${TW / 4} 0 t ${TW / 4} 0 t ${TW / 4 - 12} 0`} stroke={t.rim} strokeOpacity="0.5" strokeWidth="2" fill="none" />
            <rect x={x + 10} y={TY + TH - 14} width={TW - 20} height="8" rx="4" fill="#c9a26b" stroke="#fde68a" strokeWidth="1" opacity="0.8" />
          </g>;
        })}
        {drawOrder.map(i => {
          const p = posOf(i), big = fish[i].big, away = fewest && at[i].tank !== fish[i].home;
          return <g key={'f' + i} id={'fish-' + i} transform={`translate(${p.x}, ${p.y})`} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
            <circle r={big ? 27 : 22} fill="transparent" />
            {away && <circle r={big ? 25 : 19} fill="none" stroke={TANK[fish[i].home].rim} strokeWidth="3" style={{ pointerEvents: 'none' }} />}
            <Drawn textAnchor="middle" dominantBaseline="central" lift fontSize={big ? 50 : 36} style={{ pointerEvents: 'none' }}>🐟</Drawn>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
