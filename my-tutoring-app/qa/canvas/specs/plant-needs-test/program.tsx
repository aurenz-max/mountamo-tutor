// Window or Cupboard (K-1 science: what a plant needs, and a fair test). A room with a sunny window on the left, a dark
// cupboard on the right and a potting bench below. The child drags pots onto the window sill or the cupboard shelf and
// drags watering cans onto pots. Once every pot is placed, a calendar on the wall can be tapped to pass a week, and each
// plant grows, goes pale or wilts from its own light and water. Check judges the set-up, never the calendar.
// Params: pots (1-4), start (spot per pot: w0 w1 = window, c0 c1 = cupboard, b0-b3 = bench), cans (0-3),
// canStart (pot index per can, or null for the bench), fixed (pots and cans cannot move), test (water | light | all |
// star | tag), markers ([] | ['star'] | ['water', 'light']), calendar (show it), startWeek (weeks already passed).
function Display({ params, lumina }) {
  const nPots = Math.max(1, Math.min(4, Number(params.pots) || 2));
  const SPOTS = ['w0', 'w1', 'c0', 'c1', 'b0', 'b1', 'b2', 'b3'];
  const startAt = Array.from({ length: nPots }, (_, i) => {
    const s = Array.isArray(params.start) ? params.start[i] : null;
    return SPOTS.includes(s) ? s : 'b' + i;
  });
  const nCans = Math.max(0, Math.min(3, params.cans == null ? 2 : Number(params.cans)));
  const canStart = Array.from({ length: nCans }, (_, j) => {
    const v = Array.isArray(params.canStart) ? params.canStart[j] : null;
    return v == null || v >= nPots ? null : Number(v);
  });
  const fixed = !!params.fixed;
  const test = ['water', 'light', 'all', 'star', 'tag'].includes(params.test) ? params.test : 'water';
  const markers = (Array.isArray(params.markers) ? params.markers : []).filter(m => ['star', 'water', 'light'].includes(m));
  const showCalendar = params.calendar !== false;
  const startWeek = Math.max(0, Math.min(3, Number(params.startWeek) || 0));

  const [at, setAt] = useState(startAt);
  const [canOn, setCanOn] = useState(canStart);
  const [markOn, setMarkOn] = useState(() => markers.map(() => null));
  const [week, setWeek] = useState(startWeek);
  const [turned, setTurned] = useState(false);
  const [drag, setDrag] = useState(null); // { kind: 'pot' | 'can' | 'mark', i, x?, y? }
  const svgRef = useRef(null);

  const lit = i => at[i][0] === 'w';
  const placed = i => at[i][0] === 'w' || at[i][0] === 'c';
  const wet = i => canOn.includes(i);
  const allPlaced = at.every((_, i) => placed(i));
  const markLocked = test === 'star' && turned;

  // The said answer (problem 5 only): what the drooping pot is missing, from params alone.
  useEffect(() => {
    if (test !== 'tag') return;
    const s0 = startAt[0][0] === 'w';
    const w0 = canStart.includes(0);
    const key = !w0 ? 'water' : !s0 ? 'light' : 'water';
    const other = key === 'water' ? 'light' : 'water';
    lumina.answer(key, [{ says: other, because: other === 'light' ? 'thinks a drooping plant needs more sun' : 'thinks a drooping plant always needs more water' }], ['water', 'light']);
  }, []);

  const idx = Array.from({ length: nPots }, (_, i) => i);
  let met = false;
  if (test === 'water') met = nPots === 2 && allPlaced && lit(0) && lit(1) && wet(0) !== wet(1);
  else if (test === 'light') met = nPots === 2 && allPlaced && wet(0) && wet(1) && lit(0) !== lit(1);
  else if (test === 'all') met = allPlaced && new Set(idx.map(i => (lit(i) ? 'L' : 'D') + (wet(i) ? 'W' : 'N'))).size === 4;
  else if (test === 'star') { const s = markOn[markers.indexOf('star')]; met = s != null && lit(s) && wet(s); }
  else if (test === 'tag') {
    const need = !wet(0) ? 'water' : 'light';
    const k = markers.indexOf(need);
    met = k >= 0 && markOn[k] === 0 && markers.every((m, j) => m === need || markOn[j] !== 0);
  }

  const lookWords = i => {
    if (week === 0) return 'a small seedling';
    if (lit(i) && wet(i)) return 'tall, green and leafy';
    if (!lit(i) && wet(i)) return week >= 3 ? 'very tall, thin and pale yellow, starting to lean' : 'tall, thin and pale yellow';
    return week >= 2 ? 'drooping, with brown leaves' : 'a little droopy';
  };
  const placeWords = i => (lit(i) ? 'on the sunny window sill' : placed(i) ? 'in the dark cupboard' : 'on the bench');

  useEffect(() => {
    lumina.goal(met);
    const scene = {
      room: 'a sunny window on the left, a dark cupboard on the right, a bench below',
      pots: idx.map(i => {
        const p = { pot: 'pot ' + (i + 1), where: placeWords(i), water: wet(i) ? 'has a watering can' : 'no water, dry soil', plant: lookWords(i) };
        markers.forEach((m, j) => { if (markOn[j] === i) p.tag = m === 'star' ? 'star' : m + ' tag'; });
        return p;
      }),
      wateringCansOnBench: canOn.filter(v => v == null).length,
      calendar: calShown ? (week === 0 ? 'the first day' : 'week ' + week) : 'not shown',
    };
    if (markers.length) scene.tagsOnBench = markers.filter((_, j) => markOn[j] == null).map(m => (m === 'star' ? 'star' : m + ' tag'));
    if (test === 'star') scene.starLocked = markLocked;
    lumina.scene(scene);
  }, [JSON.stringify([at, canOn, markOn, week, turned])]);

  // ---------- layout ----------
  const W = 680, H = 452;
  const SILL = 238, BENCH = 432;
  const SPOT_XY = {
    w0: { x: 92, y: SILL }, w1: { x: 212, y: SILL },
    c0: { x: 456, y: SILL }, c1: { x: 576, y: SILL },
    b0: { x: 62, y: BENCH }, b1: { x: 152, y: BENCH }, b2: { x: 242, y: BENCH }, b3: { x: 332, y: BENCH },
  };
  const CAN_SLOT = j => ({ x: 420 + j * 62, y: BENCH - 6 });
  const MARK_SLOT = j => ({ x: markers.length === 1 ? 630 : 596 + j * 56, y: BENCH - 30 });
  const potXY = i => SPOT_XY[at[i]];
  const canXY = j => (canOn[j] == null ? CAN_SLOT(j) : { x: potXY(canOn[j]).x + 46, y: potXY(canOn[j]).y - 4 });
  const markXY = j => (markOn[j] == null ? MARK_SLOT(j) : { x: potXY(markOn[j]).x, y: potXY(markOn[j]).y - 20 });

  const resetWeek = () => { if (test !== 'star' && test !== 'tag') setWeek(startWeek); };

  const grab = (kind, i, e) => {
    if (kind !== 'mark' && fixed) return;
    if (kind === 'mark' && markLocked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ kind, i });
  };
  const move = e => {
    if (!drag || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null));
  };
  const potUnder = p => {
    let best = null;
    idx.forEach(i => {
      const q = potXY(i);
      if (Math.abs(p.x - q.x) <= 44 && p.y >= q.y - 120 && p.y <= q.y + 14) best = i;
    });
    return best;
  };
  const drop = e => {
    if (!drag || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    const d = drag;
    setDrag(null);
    if (d.kind === 'pot') {
      let hit = null, bestD = 1e9;
      SPOTS.forEach(s => {
        const q = SPOT_XY[s];
        const dist = Math.hypot(p.x - q.x, p.y - (q.y - 56));
        if (dist < 80 && dist < bestD && (s[0] !== 'b' || Number(s[1]) < Math.max(nPots, 1))) { bestD = dist; hit = s; }
      });
      if (!hit || hit === at[d.i]) return;
      setAt(a => {
        const next = a.slice();
        const other = next.indexOf(hit);
        if (other >= 0) next[other] = next[d.i];
        next[d.i] = hit;
        return next;
      });
      resetWeek();
    } else if (d.kind === 'can') {
      const t = potUnder(p);
      setCanOn(c => {
        const next = c.slice();
        if (t != null) { const other = next.indexOf(t); if (other >= 0 && other !== d.i) next[other] = null; }
        next[d.i] = t;
        return next;
      });
      resetWeek();
    } else {
      const t = potUnder(p);
      setMarkOn(m => {
        const next = m.slice();
        if (t != null) next.forEach((v, j) => { if (v === t && j !== d.i) next[j] = null; });
        next[d.i] = t;
        return next;
      });
    }
  };
  const turnPage = () => {
    if (!allPlaced) return;
    setTurned(true);
    setWeek(w => (w >= 3 ? 0 : w + 1));
  };

  // ---------- pictures ----------
  const look = i => {
    const L = lit(i), Wt = wet(i);
    if (week === 0) return { h: 26, stem: '#4ade80', leaf: '#4ade80', droop: 0, n: 1, s: 1 };
    if (L && Wt) return { h: 26 + 28 * week, stem: '#16a34a', leaf: '#22c55e', droop: 0, n: 1 + week, s: 1 + 0.12 * week };
    if (!L && Wt) return { h: 26 + 32 * week, stem: '#e5e7a1', leaf: '#eef2b5', droop: week >= 3 ? 0.35 : 0, n: week, s: 0.7 };
    if (L && !Wt) return { h: week >= 2 ? 50 : 36, stem: week >= 2 ? '#92400e' : '#84cc16', leaf: week >= 2 ? '#b45309' : '#a3a635', droop: week >= 2 ? 0.9 : 0.45, n: 2, s: 1 };
    return { h: week >= 2 ? 44 : 34, stem: '#bfae7a', leaf: week >= 2 ? '#a8a29e' : '#d6d3a0', droop: week >= 2 ? 0.9 : 0.5, n: 2, s: 0.8 };
  };
  const bez = (a, c, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
  const plant = (x, top, L) => {
    const tx = x + L.droop * L.h * 0.8, ty = top - L.h * (1 - L.droop * 0.6);
    const cx = x, cy = top - L.h;
    const leaves = [];
    const aR = -30 + L.droop * 75;
    for (let k = 1; k <= L.n; k += 1) {
      const t = k / (L.n + 1);
      const lx = bez(x, cx, tx, t), ly = bez(top, cy, ty, t);
      const right = k % 2 === 0;
      const rx = 13 * L.s;
      leaves.push(<ellipse key={k} cx={lx + rx} cy={ly} rx={rx} ry={5.5 * L.s} fill={L.leaf} stroke="rgba(0,0,0,.25)" strokeWidth="1"
        transform={`rotate(${right ? aR : 180 - aR} ${lx} ${ly})`} />);
    }
    const tipA = -55 + L.droop * 105;
    return (
      <g>
        <path d={`M ${x} ${top} Q ${cx} ${cy} ${tx} ${ty}`} stroke={L.stem} strokeWidth={L.s < 0.8 ? 3 : 4.5} fill="none" strokeLinecap="round" />
        {leaves}
        <ellipse cx={tx + 10 * L.s} cy={ty} rx={10 * L.s} ry={5.5 * L.s} fill={L.leaf} stroke="rgba(0,0,0,.25)" transform={`rotate(${180 - tipA} ${tx} ${ty})`} />
        <ellipse cx={tx + 10 * L.s} cy={ty} rx={10 * L.s} ry={5.5 * L.s} fill={L.leaf} stroke="rgba(0,0,0,.25)" transform={`rotate(${tipA} ${tx} ${ty})`} />
      </g>
    );
  };
  const potShape = (x, base, i) => {
    const w = wet(i);
    const dry = !w && week >= 2;
    return (
      <g>
        <ellipse cx={x} cy={base + 2} rx="34" ry="6" fill="rgba(0,0,0,.4)" />
        <path d={`M ${x - 26} ${base - 36} L ${x + 26} ${base - 36} L ${x + 20} ${base} L ${x - 20} ${base} Z`} fill="#c2410c" />
        <path d={`M ${x - 26} ${base - 36} L ${x + 26} ${base - 36} L ${x + 20} ${base} L ${x - 20} ${base} Z`} fill="url(#shade)" />
        <rect x={x - 31} y={base - 46} width="62" height="12" rx="3" fill="#ea580c" />
        <rect x={x - 31} y={base - 46} width="62" height="12" rx="3" fill="url(#shade)" />
        <ellipse cx={x} cy={base - 46} rx="28" ry="5" fill={w ? '#3b2312' : '#9a7650'} />
        {dry ? <path d={`M ${x - 14} ${base - 47} l 6 2 l 4 -2 M ${x + 4} ${base - 45} l 5 -2 l 4 2`} stroke="#5b4228" strokeWidth="1.5" fill="none" /> : null}
      </g>
    );
  };
  const potItem = i => {
    const dragging = drag && drag.kind === 'pot' && drag.i === i && drag.x !== undefined;
    const q = dragging ? { x: drag.x, y: drag.y + 56 } : potXY(i);
    const inDark = !dragging && placed(i) && !lit(i);
    return (
      <g key={'pot' + i} id={'pot-' + i} onPointerDown={e => grab('pot', i, e)} onPointerCancel={() => setDrag(null)}
        style={{ cursor: fixed ? 'default' : 'grab', touchAction: 'none' }}>
        <rect x={q.x - 40} y={q.y - 120} width="80" height="132" fill="transparent" />
        {plant(q.x, q.y - 46, look(i))}
        {potShape(q.x, q.y, i)}
        {inDark ? <rect x={q.x - 40} y={q.y - 190} width="80" height="190" fill="rgba(2,6,23,.38)" pointerEvents="none" /> : null}
      </g>
    );
  };
  const can = (x, y) => (
    <g>
      <ellipse cx={x} cy={y + 2} rx="20" ry="4" fill="rgba(0,0,0,.35)" />
      <path d={`M ${x + 12} ${y - 14} L ${x + 30} ${y - 30}`} stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
      <rect x={x + 26} y={y - 36} width="9" height="7" rx="2" fill="#cbd5e1" transform={`rotate(-40 ${x + 30} ${y - 32})`} />
      <rect x={x - 16} y={y - 26} width="30" height="26" rx="4" fill="#64748b" />
      <rect x={x - 16} y={y - 26} width="30" height="26" rx="4" fill="url(#shade)" />
      <rect x={x - 16} y={y - 30} width="30" height="6" rx="3" fill="#94a3b8" />
      <path d={`M ${x - 12} ${y - 28} Q ${x - 1} ${y - 46} ${x + 10} ${y - 28}`} stroke="#94a3b8" strokeWidth="3.5" fill="none" />
      <path d={`M ${x - 9} ${y - 14} h 18`} stroke="#475569" strokeWidth="1.5" />
    </g>
  );
  const canItem = j => {
    const dragging = drag && drag.kind === 'can' && drag.i === j && drag.x !== undefined;
    const q = dragging ? { x: drag.x, y: drag.y + 16 } : canXY(j);
    return (
      <g key={'can' + j} id={'can-' + j} onPointerDown={e => grab('can', j, e)} onPointerCancel={() => setDrag(null)}
        style={{ cursor: fixed ? 'default' : 'grab', touchAction: 'none' }}>
        <rect x={q.x - 24} y={q.y - 44} width="54" height="50" fill="transparent" />
        {can(q.x, q.y)}
        {!dragging && canOn[j] != null ? (
          <g fill="#38bdf8">
            <circle cx={q.x - 30} cy={q.y - 52} r="2.5" /><circle cx={q.x - 36} cy={q.y - 44} r="2.5" />
          </g>
        ) : null}
      </g>
    );
  };
  const markItem = j => {
    const m = markers[j];
    const dragging = drag && drag.kind === 'mark' && drag.i === j && drag.x !== undefined;
    const q = dragging ? { x: drag.x, y: drag.y } : markXY(j);
    return (
      <g key={'mk' + j} id={'tag-' + m} onPointerDown={e => grab('mark', j, e)} onPointerCancel={() => setDrag(null)}
        style={{ cursor: markLocked ? 'default' : 'grab', touchAction: 'none' }}>
        <circle cx={q.x} cy={q.y} r="25" fill="#334155" stroke="#64748b" strokeWidth="2.5" />
        <text x={q.x} y={q.y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="28">{m === 'star' ? '⭐' : m === 'water' ? '💧' : '☀️'}</text>
      </g>
    );
  };
  const spotOutline = s => {
    if (fixed || s[0] === 'b' || at.includes(s)) return null;
    const q = SPOT_XY[s];
    return <path key={'o' + s} d={`M ${q.x - 30} ${q.y - 46} L ${q.x + 30} ${q.y - 46} L ${q.x + 22} ${q.y} L ${q.x - 22} ${q.y} Z`} fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="6 5" />;
  };

  // The star problem shows the calendar only once the star is on a pot: a page turned first would lock the star off every pot.
  const calShown = showCalendar && allPlaced && (test !== 'star' || markOn[0] != null);
  const calendar = () => {
    if (!calShown) return null;
    return (
      <g id="calendar" onClick={turnPage} style={{ cursor: 'pointer' }}>
        <rect x="300" y="44" width="84" height="104" rx="8" fill="transparent" />
        <rect x="304" y="54" width="76" height="92" rx="6" fill="#f8fafc" />
        <rect x="304" y="54" width="76" height="24" rx="6" fill="#e11d48" />
        <rect x="304" y="70" width="76" height="8" fill="#e11d48" />
        <circle cx="322" cy="54" r="4" fill="#475569" /><circle cx="362" cy="54" r="4" fill="#475569" />
        <text x="342" y="71" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">{week === 0 ? 'DAY' : 'WEEK'}</text>
        <text x="342" y="122" textAnchor="middle" fontSize="40" fontWeight="800" fill="#1e293b">{week === 0 ? 1 : week}</text>
        <path d="M 380 146 L 380 128 L 362 146 Z" fill="#cbd5e1" />
      </g>
    );
  };

  return (
    <Panel title="Window or Cupboard" caption={markers.length && fixed ? (markers.includes('star') ? 'Drag the star onto a pot.' : 'Drag a tag onto the pot.') + (calShown ? ' Tap the calendar to pass a week.' : '') : 'Drag pots and watering cans.' + (calShown ? ' Tap the calendar to pass a week.' : '')}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={drop}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="1" stopColor="#000" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#bae6fd" />
          </linearGradient>
          <linearGradient id="beam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fde68a" stopOpacity="0.32" />
            <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        {/* the wall */}
        <rect x="0" y="0" width={W} height="282" fill="#2b3650" />
        <rect x="0" y="0" width={W} height="282" fill="url(#shade)" opacity="0.5" />
        {/* the window */}
        <rect x="20" y="16" width="276" height="212" rx="6" fill="#e7d3b0" />
        <rect x="32" y="28" width="252" height="192" fill="url(#sky)" />
        <circle cx="236" cy="70" r="26" fill="#fde047" />
        <circle cx="236" cy="70" r="38" fill="#fde047" opacity="0.25" />
        <path d="M 60 110 q 14 -16 30 -4 q 14 -12 26 4 z" fill="#f8fafc" opacity="0.9" />
        <rect x="155" y="28" width="6" height="192" fill="#e7d3b0" />
        <rect x="32" y="120" width="252" height="6" fill="#e7d3b0" />
        <path d="M 32 220 L 284 220 L 296 238 L 20 238 Z" fill="url(#beam)" />
        {/* the sill */}
        <rect x="12" y={SILL} width="292" height="12" rx="3" fill="#f1e4c8" />
        <rect x="16" y={SILL - 6} width="284" height="8" fill="#fbf3e2" />
        {/* the cupboard */}
        <rect x="392" y="12" width="276" height="252" rx="6" fill="#7c4a22" />
        <rect x="392" y="12" width="276" height="252" rx="6" fill="url(#shade)" />
        <rect x="404" y="24" width="228" height="226" fill="#04070e" />
        <rect x="404" y="24" width="228" height="20" fill="#000" opacity="0.6" />
        <rect x="404" y={SILL} width="228" height="12" fill="#3f2512" />
        <rect x="404" y={SILL - 5} width="228" height="6" fill="#57351a" />
        <path d="M 634 24 L 666 6 L 666 274 L 634 250 Z" fill="#8a5528" />
        <path d="M 634 24 L 666 6 L 666 274 L 634 250 Z" fill="url(#shade)" />
        <circle cx="654" cy="140" r="4" fill="#fbbf24" />
        {/* the bench */}
        <rect x="0" y="282" width={W} height={H - 282} fill="#7a4b26" />
        <rect x="0" y="282" width={W} height="10" fill="#9a6232" />
        <path d="M 0 330 H 680 M 0 380 H 680" stroke="#6a3f1f" strokeWidth="2" />
        {SPOTS.map(sp => <rect key={'id' + sp} id={'spot-' + sp} x={SPOT_XY[sp].x - 40} y={SPOT_XY[sp].y - 112} width="80" height="112" fill="none" />)}
        {SPOTS.map(spotOutline)}
        {calendar()}
        {idx.filter(i => !(drag && drag.kind === 'pot' && drag.i === i)).map(potItem)}
        {canOn.map((_, j) => canItem(j))}
        {markers.map((_, j) => markItem(j))}
        {drag && drag.kind === 'pot' ? potItem(drag.i) : null}
      </svg>
    </Panel>
  );
}
