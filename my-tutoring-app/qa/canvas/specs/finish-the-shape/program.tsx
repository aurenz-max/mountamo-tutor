function Display({ params, lumina }) {
  // A pegboard with a rubber band stretched round every peg on it (the band is the convex hull of the pegs, so a peg
  // inside the band is not a corner). Some pegs are already in. The child taps a hole to put a peg in and taps a peg
  // they placed to take it out. A picture card shows the whole shape small and turned.
  // params.shape: 'square' | 'triangle' | 'rectangle' | 'mirror'. params.corners: corners the shape has.
  // params.given: [[col, row], ...] pegs already in. params.removable: true lets the child take given pegs out too.
  // params.fold: the column of a fold line (mirror). params.card: { pts: [[x, y], ...], turn: degrees } the picture.
  // Nothing shows whether the band makes the shape: the lesson's Check does that.
  const COLS = 9, ROWS = 6, S = 50, OX = 56, OY = 48;
  const shape = String(params.shape || 'square');
  const corners = Number(params.corners) || (shape === 'triangle' ? 3 : shape === 'mirror' ? 5 : 4);
  const given = (Array.isArray(params.given) ? params.given : [[2, 1], [5, 1], [5, 4]]).map(p => p[0] + ',' + p[1]);
  const removable = params.removable === true;
  const fold = params.fold === undefined ? null : Number(params.fold);
  const card = params.card && Array.isArray(params.card.pts) ? params.card : { pts: [[0, 0], [1, 0], [1, 1], [0, 1]], turn: 30 };

  const [pegs, setPegs] = useState(given);
  const pts = pegs.map(k => k.split(',').map(Number));

  // Convex hull (monotone chain), collinear points dropped: the band's corners.
  const hull = (() => {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (p.length < 3) return p;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.slice().reverse()) { while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    const h = lo.slice(0, -1).concat(hi.slice(0, -1));
    return h.length >= 3 ? h : p.length ? [p[0], p[p.length - 1]] : [];
  })();

  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const sides = hull.length >= 3 ? hull.map((a, i) => d2(a, hull[(i + 1) % hull.length])) : [];
  const rightAngles = hull.length >= 3 && hull.every((b, i) => {
    const a = hull[(i + hull.length - 1) % hull.length], c = hull[(i + 1) % hull.length];
    return (a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1]) === 0;
  });
  const givenPts = given.map(k => k.split(',').map(Number));
  const hasSide = (a, b) => hull.some((p, i) => { const q = hull[(i + 1) % hull.length]; return (d2(p, a) === 0 && d2(q, b) === 0) || (d2(p, b) === 0 && d2(q, a) === 0); });

  const goalMet = (() => {
    if (hull.length !== corners) return false;
    if (shape === 'triangle') return true;
    if (shape === 'square') return rightAngles && sides.every(s => s === sides[0]);
    if (shape === 'rectangle') return rightAngles && !sides.every(s => s === sides[0]) && givenPts.length >= 2 && hasSide(givenPts[0], givenPts[1]) && d2(givenPts[0], givenPts[1]) === Math.max(...sides);
    if (shape === 'mirror') {
      if (fold === null) return false;
      const key = p => p[0] + ',' + p[1];
      const set = new Set(hull.map(key));
      return hull.every(p => set.has(key([2 * fold - p[0], p[1]])));
    }
    return false;
  })();

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      pegs: pts.map(p => `(${p[0]}, ${p[1]})`).join(' ') + ' (column, row; row 0 is the top)',
      bandGoesRound: hull.length >= 3 ? `${hull.length} pegs: ` + hull.map(p => `(${p[0]}, ${p[1]})`).join(' ') : 'a straight line',
      pictureCard: shape === 'mirror' ? 'a house shape' : shape,
      foldLine: fold === null ? 'none' : `down column ${fold}`,
    });
  }, [pegs, goalMet]);

  const tapHole = (c, r) => setPegs(p => [...p, c + ',' + r]);
  const tapPeg = k => { if (removable || !given.includes(k)) setPegs(p => p.filter(x => x !== k)); };

  const X = c => OX + c * S, Y = r => OY + r * S;
  const W = 680, H = 340;

  // The picture card: the target drawn small, turned.
  const cp = card.pts, minX = Math.min(...cp.map(p => p[0])), maxX = Math.max(...cp.map(p => p[0])), minY = Math.min(...cp.map(p => p[1])), maxY = Math.max(...cp.map(p => p[1]));
  const sc = 70 / Math.max(maxX - minX, maxY - minY, 1);
  const cardPath = cp.map((p, i) => `${i ? 'L' : 'M'} ${(p[0] - (minX + maxX) / 2) * sc} ${(p[1] - (minY + maxY) / 2) * sc}`).join(' ') + ' Z';

  return (
    <Panel title="Pegboard" caption={removable ? 'Tap a peg to take it out. Tap a hole to put a peg in.' : 'Tap a hole to put a peg in. Tap a peg you put in to take it out.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="table" life={false} decor={false} />
        <rect x={OX - 28} y={OY - 22} width={(COLS - 1) * S + 72} height={(ROWS - 1) * S + 66} rx="14" fill="#000" opacity="0.45" /><rect x={OX - 36} y={OY - 34} width={(COLS - 1) * S + 72} height={(ROWS - 1) * S + 68} rx="12" fill="#8a5a2c" /><rect x={OX - 36} y={OY - 34} width={(COLS - 1) * S + 72} height={(ROWS - 1) * S + 68} rx="12" fill={Art.fill.shade} opacity="0.7" />
        {/* long grain between the rows of holes, and a lit rim */}
        {Array.from({ length: ROWS - 1 }, (_, r) => <path key={r} d={`M ${OX - 32} ${Y(r) + 24} Q ${OX + 130} ${Y(r) + 17 + (r % 3) * 5} ${OX + 230} ${Y(r) + 25} T ${OX + 432} ${Y(r) + 22}`} fill="none" stroke="#3b2210" strokeOpacity="0.35" strokeWidth="2" style={{ pointerEvents: 'none' }} />)}<rect x={OX - 35} y={OY - 33} width={(COLS - 1) * S + 70} height={(ROWS - 1) * S + 66} rx="11" fill="none" stroke="#e8b883" strokeOpacity="0.75" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {fold !== null && <line x1={X(fold)} x2={X(fold)} y1={OY - 30} y2={Y(ROWS - 1) + 30} stroke="#fef3c7" strokeWidth="2.5" strokeDasharray="8 6" />}
        {Array.from({ length: COLS * ROWS }, (_, k) => {
          const c = k % COLS, r = Math.floor(k / COLS), key = c + ',' + r;
          if (pegs.includes(key)) return null;
          return <g key={key} id={`hole-${c}-${r}`} onClick={() => tapHole(c, r)} style={{ cursor: 'pointer' }}>
            <circle cx={X(c)} cy={Y(r)} r="23" fill="transparent" />
            <circle cx={X(c)} cy={Y(r)} r="6.5" fill="#1d0f05" /><path d={`M ${X(c) - 6} ${Y(r) + 2.5} A 6.5 6.5 0 0 0 ${X(c) + 6} ${Y(r) + 2.5}`} fill="none" stroke="#f0c48e" strokeOpacity="0.75" strokeWidth="1.6" />
          </g>;
        })}
        {/* the rubber band: its shadow on the board, the band, and the light along it */}
        {hull.length >= 2 && [['#1a0f05', 7, 0.5, 4], ['#0e7f96', 8, 1, 0], ['#22d3ee', 5.5, 1, 0], ['#c5f7ff', 1.6, 0.85, -1]].map(([col, w, o, dy]) => <path key={w} transform={`translate(${dy > 0 ? 3 : 0} ${dy})`} d={hull.map((p, i) => `${i ? 'L' : 'M'} ${X(p[0])} ${Y(p[1])}`).join(' ') + (hull.length >= 3 ? ' Z' : '')}
          fill="none" stroke={col} strokeOpacity={o} strokeWidth={w} strokeLinejoin="round" style={{ pointerEvents: 'none' }} />)}
        {pegs.map(k => {
          const [c, r] = k.split(',').map(Number);
          const fixed = given.includes(k) && !removable;
          return <g key={k} id={`peg-${c}-${r}`} onClick={() => tapPeg(k)} style={{ cursor: fixed ? 'default' : 'pointer' }}>
            <circle cx={X(c)} cy={Y(r)} r="23" fill="transparent" />
            <g style={{ pointerEvents: 'none' }}><ellipse cx={X(c) + 4} cy={Y(r) + 6} rx="12" ry="10" fill="#120a03" opacity="0.5" /><circle cx={X(c)} cy={Y(r)} r="12" fill={fixed ? '#7c8a9d' : '#e2e8f0'} /><circle cx={X(c)} cy={Y(r)} r="12" fill={Art.fill.sheen} opacity="0.8" /><circle cx={X(c)} cy={Y(r)} r="11.2" fill="none" stroke={fixed ? '#cbd5e1' : '#ffffff'} strokeWidth="1.8" /></g>
          </g>;
        })}
        <path d="M 526 42 H 670 V 204 Q 600 212 526 202 Z" fill="#000" opacity="0.4" /><rect x="518" y="34" width="144" height="160" rx="5" fill="#233452" /><rect x="518" y="34" width="144" height="160" rx="5" fill={Art.fill.shade} opacity="0.5" /><rect x="519" y="35" width="142" height="158" rx="4" fill="none" stroke="#8fb0e6" strokeWidth="2" />
        <g transform={`translate(590, 112) rotate(${Number(card.turn) || 0})`}>
          <path d={cardPath} fill="none" stroke="#22d3ee" strokeWidth="4" strokeLinejoin="round" />
        </g>
        {fold !== null && <line x1="590" x2="590" y1="52" y2="176" stroke="#fef3c7" strokeWidth="1.5" strokeDasharray="5 4" />}
      </svg>
    </Panel>
  );
}
