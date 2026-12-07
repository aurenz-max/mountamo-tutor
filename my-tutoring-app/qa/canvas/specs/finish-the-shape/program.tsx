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
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect x={OX - 36} y={OY - 34} width={(COLS - 1) * S + 72} height={(ROWS - 1) * S + 68} rx="14" fill="#a16207" stroke="#78350f" strokeWidth="3" />
        {fold !== null && <line x1={X(fold)} x2={X(fold)} y1={OY - 30} y2={Y(ROWS - 1) + 30} stroke="#fef3c7" strokeWidth="2.5" strokeDasharray="8 6" />}
        {Array.from({ length: COLS * ROWS }, (_, k) => {
          const c = k % COLS, r = Math.floor(k / COLS), key = c + ',' + r;
          if (pegs.includes(key)) return null;
          return <g key={key} id={`hole-${c}-${r}`} onClick={() => tapHole(c, r)} style={{ cursor: 'pointer' }}>
            <circle cx={X(c)} cy={Y(r)} r="23" fill="transparent" />
            <circle cx={X(c)} cy={Y(r)} r="6" fill="#422006" />
          </g>;
        })}
        {hull.length >= 2 && <path d={hull.map((p, i) => `${i ? 'L' : 'M'} ${X(p[0])} ${Y(p[1])}`).join(' ') + (hull.length >= 3 ? ' Z' : '')}
          fill="none" stroke="#22d3ee" strokeWidth="6" strokeLinejoin="round" style={{ pointerEvents: 'none' }} />}
        {pegs.map(k => {
          const [c, r] = k.split(',').map(Number);
          const fixed = given.includes(k) && !removable;
          return <g key={k} id={`peg-${c}-${r}`} onClick={() => tapPeg(k)} style={{ cursor: fixed ? 'default' : 'pointer' }}>
            <circle cx={X(c)} cy={Y(r)} r="23" fill="transparent" />
            <circle cx={X(c)} cy={Y(r)} r="11" fill={fixed ? '#94a3b8' : '#e2e8f0'} stroke="#1e293b" strokeWidth="3" />
          </g>;
        })}
        <rect x="518" y="34" width="144" height="160" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <g transform={`translate(590, 112) rotate(${Number(card.turn) || 0})`}>
          <path d={cardPath} fill="none" stroke="#22d3ee" strokeWidth="4" strokeLinejoin="round" />
        </g>
        {fold !== null && <line x1="590" x2="590" y1="52" y2="176" stroke="#fef3c7" strokeWidth="1.5" strokeDasharray="5 4" />}
      </svg>
    </Panel>
  );
}
