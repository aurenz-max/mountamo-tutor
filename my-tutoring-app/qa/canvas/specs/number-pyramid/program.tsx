function Display({ params, lumina }) {
  // A wall of number bricks: every brick holds the sum of the two bricks it sits on. Some bricks are missing; the
  // child drags number bricks from the pile into the gaps. Drag a placed brick off the wall to take it back.
  const rows = params?.rows ?? [[2, 3, 4], [5, 7], [12]]; // bottom row first
  const gaps = params?.gaps ?? [[1, 0], [1, 1], [2, 0]]; // [row, index]
  const pile = params?.pile ?? [5, 6, 7, 9, 12];
  const plus = params?.plus ?? false;
  const say = params?.say ?? false;

  const isGap = (r, i) => gaps.some(([gr, gi]) => gr === r && gi === i);
  const keyOf = (r, i) => r + '-' + i;
  const [placed, setPlaced] = useState({});
  const [held, setHeld] = useState(null);
  const svgRef = useRef(null);

  const valueAt = (r, i) => (isGap(r, i) ? placed[keyOf(r, i)] : rows[r][i]);

  useEffect(() => {
    let ok = gaps.every(([r, i]) => placed[keyOf(r, i)] !== undefined);
    for (let r = 1; ok && r < rows.length; r++) {
      for (let i = 0; i < rows[r].length; i++) {
        if (valueAt(r, i) !== valueAt(r - 1, i) + valueAt(r - 1, i + 1)) ok = false;
      }
    }
    lumina.goal(ok);
    lumina.scene({
      wallRowsBottomToTop: rows.map((row, r) => row.map((_, i) => {
        const v = valueAt(r, i);
        return v === undefined ? 'empty' : isGap(r, i) ? v + ' (placed by the child)' : v;
      })),
      numberBricksInThePile: pile,
    });
  }, [placed]);

  useEffect(() => {
    // One gap: say its number. In the bottom row the answer is a difference, and the wrong rule adds the brick above
    // to the brick beside the gap.
    if (!say || gaps.length !== 1) return;
    const [r, i] = gaps[0];
    const mis = [];
    if (r === 0) {
      [i - 1, i].forEach((j) => {
        if (j < 0 || j >= rows[1].length) return;
        const other = rows[0][j === i ? i + 1 : i - 1];
        const v = rows[1][j] + other;
        if (!mis.some((m) => m.says === v)) mis.push({ says: v, because: 'added the brick above to the brick beside the gap' });
      });
    }
    lumina.answer(rows[r][i], mis.slice(0, 3));
  }, []);

  // The bricks are as wide as the wall's bottom row leaves room for.
  const n0 = rows[0].length;
  const GAPX = plus ? 24 : 6;
  const W = Math.min(124, (420 - (n0 - 1) * GAPX) / n0), H = W > 100 ? 72 : 62;
  const PW = 86, PH = 52; // a brick in the pile
  const wallW = n0 * W + (n0 - 1) * GAPX;
  const pileH = Math.ceil(pile.length / 2) * 62 + 40;
  const X0 = 14 + (428 - wallW) / 2, Y0 = 22 + Math.max(rows.length * (H + 8) + 8, pileH - 12);
  const VH = Y0 + 26;
  const brickPos = (r, i) => ({ x: X0 + r * (W + GAPX) / 2 + i * (W + GAPX), y: Y0 - r * (H + 8) - H });

  const PILE = (k) => ({ x: 470 + (k % 2) * 98, y: 50 + Math.floor(k / 2) * 62 });

  const grabPile = (k, e) => {
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setHeld({ v: pile[k], from: null, x: p.x, y: p.y });
  };
  const grabWall = (key, e) => {
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setHeld({ v: placed[key], from: key, x: p.x, y: p.y });
  };
  const move = (e) => { if (held) { const p = svgPoint(svgRef.current, e); setHeld({ ...held, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!held) return;
    const p = svgPoint(svgRef.current, e);
    const target = gaps.map(([r, i]) => ({ key: keyOf(r, i), b: brickPos(r, i) }))
      .find(({ b }) => p.x > b.x - 10 && p.x < b.x + W + 10 && p.y > b.y - 10 && p.y < b.y + H + 10);
    setPlaced((pl) => {
      const next = { ...pl };
      if (held.from) delete next[held.from];
      if (target) next[target.key] = held.v;
      return next;
    });
    setHeld(null);
  };

  const brick = (x, y, v, kind, extra, key, w = W, h = H) => (
    <g key={key} {...(extra || {})}>
      <rect x={x} y={y} width={w} height={h} rx="7"
        fill={kind === 'given' ? '#6b2410' : kind === 'empty' ? '#0b1222' : '#a3440c'}
        stroke={kind === 'empty' ? '#64748b' : '#fdba74'} strokeWidth="2" strokeDasharray={kind === 'empty' ? '6 5' : undefined} />
      {kind !== 'empty' ? <rect x={x} y={y} width={w} height={h} rx="7" fill={Art.fill.shade} pointerEvents="none" /> : null}
      {v !== undefined ? <text x={x + w / 2} y={y + h / 2 + 2} textAnchor="middle" dominantBaseline="middle" fontSize={h * 0.52} fontWeight="800" fill="#fff7ed">{v}</text> : null}
    </g>
  );

  return (
    <Panel title="Number Wall" caption="Drag a number brick from the pile into a gap. Drag it off the wall to take it back.">
      <svg ref={svgRef} viewBox={`0 0 680 ${VH}`} onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height={VH} fill="#0f172a" /><Art.Defs />
        <rect x="8" y={Y0} width="440" height="12" rx="3" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1.2" />
        {rows.map((row, r) => row.map((_, i) => {
          const { x, y } = brickPos(r, i);
          const key = keyOf(r, i);
          if (!isGap(r, i)) return brick(x, y, rows[r][i], 'given', {}, 'b' + key);
          const v = placed[key];
          const lifted = held && held.from === key;
          if (v === undefined || lifted) return <g key={'b' + key} id={'gap-' + key}>{brick(x, y, undefined, 'empty', {}, 'e' + key)}</g>;
          return <g key={'b' + key} id={'gap-' + key}>{brick(x, y, v, 'placed', { id: 'on-' + key, onPointerDown: (e) => grabWall(key, e), style: { cursor: 'grab', touchAction: 'none' } }, 'p' + key)}</g>;
        }))}
        {plus ? rows.slice(1).map((row, r1) => row.map((_, i) => {
          const a = brickPos(r1, i), b = brickPos(r1, i + 1);
          return <text key={'plus' + r1 + i} x={(a.x + W + b.x) / 2} y={a.y + H / 2 + 2} textAnchor="middle" dominantBaseline="middle" fontSize="26" fontWeight="800" fill="#fbbf24">+</text>;
        })) : null}
        <rect x="458" y="14" width="208" height={pileH} rx="10" fill="#1e293b" stroke="#334155" />
        <text x="472" y="38" fontSize="17" fill="#cbd5e1">brick pile</text>
        {pile.map((v, k) => { const q = PILE(k); return brick(q.x, q.y, v, 'placed', { id: 'pile-' + k, onPointerDown: (e) => grabPile(k, e), style: { cursor: 'grab', touchAction: 'none' } }, 'pile' + k, PW, PH); })}
        {held ? <g pointerEvents="none" opacity="0.9">{brick(held.x - W / 2, held.y - H / 2, held.v, 'placed', {}, 'held')}</g> : null}
      </svg>
    </Panel>
  );
}
