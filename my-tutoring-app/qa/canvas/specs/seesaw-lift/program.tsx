function Display({ params, lumina }) {
  // A seesaw seen from the side. The plank has 17 notch marks (0..16). The load sits on notch 0 at the left end and
  // the kid on the right. The child drags the pivot (or, when the pivot is stuck, the kid) along the plank; both snap
  // to a notch. The heavy end goes up when the kid's weight x notches from the pivot is MORE than the load's weight x
  // its notches from the pivot. Tapping the kid (when params.test) makes the kid push down and the plank tips.
  // params.seesaws: [{ load: 'dog' | 'cow' | 'elephant', pivot, kid, move: 'pivot' | 'kid' }] (1 or 2).
  // params.test: a tap on the kid tries the push.
  const LOADS = {
    dog: { weight: 3, name: 'a big dog', emoji: '🐕', size: 54 },
    cow: { weight: 5, name: 'a cow', emoji: '🐄', size: 66 },
    elephant: { weight: 8, name: 'an elephant', emoji: '🐘', size: 80 },
  };
  const KID = 1, LAST = 16;
  const test = params.test === true;
  const init = (Array.isArray(params.seesaws) && params.seesaws.length ? params.seesaws : [{ load: 'dog', pivot: 8, kid: 16, move: 'pivot' }])
    .slice(0, 2)
    .map(s => {
      const kid = Math.max(2, Math.min(LAST, Number(s && s.kid) || LAST));
      return {
        load: s && LOADS[s.load] ? s.load : 'dog',
        kid,
        pivot: Math.max(1, Math.min(kid - 1, Number(s && s.pivot) || 8)),
        move: s && s.move === 'kid' ? 'kid' : 'pivot',
      };
    });

  const [rigs, setRigs] = useState(init);
  const [drag, setDrag] = useState(null); // { s, x } while a pivot or kid is being dragged
  const dragRef = useRef(null); // { s, sx, moved }
  const [tryN, setTryN] = useState(0);
  const [t, setT] = useState(0);
  const svgRef = useRef(null);

  const lifts = r => KID * (r.kid - r.pivot) > LOADS[r.load].weight * r.pivot;
  const tip = r => Math.sign(KID * (r.kid - r.pivot) - LOADS[r.load].weight * r.pivot);
  // params.farthest: the pivot must be the farthest notch from the load that still lifts it (one notch farther fails).
  const farthest = params.farthest === true;
  const done = r => lifts(r) && (!farthest || r.move !== 'pivot' || !lifts({ ...r, pivot: r.pivot + 1 }));
  const goalMet = rigs.every(done);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      seesaws: rigs.map(r => ({
        load: LOADS[r.load].name + ' on the left end (notch 0)',
        pivotUnderNotch: r.pivot,
        kidOnNotch: r.kid,
        notchesFromPivotToLoad: r.pivot,
        notchesFromPivotToKid: r.kid - r.pivot,
        childMoves: r.move === 'kid' ? 'the kid (the pivot is stuck)' : 'the pivot',
      })),
      plankHasNotches: LAST + 1,
      tryPush: test ? 'tapping the kid makes the kid push down' : 'no try push',
      task: farthest ? 'the pivot as far from the animal as it can go while the kid still lifts it' : 'the kid lifts the animal',
    });
  }, [goalMet, rigs]);

  useEffect(() => {
    if (!tryN) return;
    let raf, start;
    const step = ts => {
      if (start === undefined) start = ts;
      const k = Math.min(1, (ts - start) / 900);
      setT(k);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [tryN]);

  // ---------- layout ----------
  const W = 680, ROW = 236, X0 = 60, STEP = 35, H = 24 + ROW * rigs.length;
  const nx = n => X0 + STEP * n;
  const plankY = s => 24 + ROW * s + 160;
  const toNotch = x => Math.round((x - X0) / STEP);

  const onDown = (s, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = svgPoint(svgRef.current, e);
    dragRef.current = { s, sx: pt.x, moved: false };
  };
  const onMove = e => {
    const d = dragRef.current;
    if (!d || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    if (Math.abs(pt.x - d.sx) > 6) d.moved = true;
    if (d.moved && (!d.kidTap || rigs[d.s].move === 'kid')) {
      if (tryN) { setTryN(0); setT(0); }
      setDrag({ s: d.s, x: Math.max(X0, Math.min(nx(LAST), pt.x)) });
    }
  };
  const onUp = e => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d || !svgRef.current) return;
    if (!d.moved) {
      if (test && d.kidTap) { setT(0); setTryN(n => n + 1); }
      return;
    }
    if (d.kidTap && rigs[d.s].move !== 'kid') return;
    const n = toNotch(svgPoint(svgRef.current, e).x);
    setRigs(rs => rs.map((r, i) => {
      if (i !== d.s) return r;
      if (r.move === 'pivot') return { ...r, pivot: Math.max(1, Math.min(r.kid - 1, n)) };
      return { ...r, kid: Math.max(r.pivot + 1, Math.min(LAST, n)) };
    }));
  };
  const kidDown = (s, e) => {
    onDown(s, e);
    dragRef.current.kidTap = true;
  };

  // ---------- pictures ----------
  const ease = 1 - (1 - t) * (1 - t);
  const shown = tryN > 0 && !drag;

  const seesaw = (r, s) => {
    const y = plankY(s), ground = y + 50;
    const dragging = drag && drag.s === s;
    const px = dragging && r.move === 'pivot' ? drag.x : nx(r.pivot);
    const kx = dragging && r.move === 'kid' ? drag.x : nx(r.kid);
    // The low end stops on the ground: the tilt is the angle that drops that end by the pivot's height.
    const dir = tip(r), reach = (dir > 0 ? nx(LAST) + 18 - px : px - (X0 - 18));
    // ...and the high end stays in the picture: it rises at most 100 above the plank's level line.
    const high = (dir > 0 ? px - (X0 - 18) : nx(LAST) + 18 - px);
    const deg = a => (Math.asin(Math.min(1, a)) * 180) / Math.PI;
    const full = Math.min(20, deg(40 / Math.max(40, reach)), deg(100 / Math.max(100, high)));
    // Balanced: the plank wobbles and settles level, so a near miss reads differently from a load that stays down.
    const angle = !shown ? 0 : dir ? full * dir * ease : 4 * Math.sin(t * Math.PI * 3) * (1 - t);
    const L = LOADS[r.load];
    return (
      <g key={s}>
        <line x1="20" y1={ground} x2={W - 20} y2={ground} stroke="#3f6212" strokeWidth="4" />
        <g transform={`rotate(${angle}, ${px}, ${y})`}>
          <rect x={X0 - 18} y={y - 8} width={nx(LAST) - X0 + 36} height="16" rx="6" fill="#a16207" stroke="#713f12" strokeWidth="2" />
          {Array.from({ length: LAST + 1 }, (_, n) => (
            <rect key={n} id={`notch-${s}-${n}`} x={nx(n) - 1.5} y={y - 8} width="3" height="16" fill="#713f12" />
          ))}
          <text x={nx(0)} y={y - 12} textAnchor="middle" fontSize={L.size} style={{ pointerEvents: 'none' }}>{L.emoji}</text>
          <g id={`kid-${s}`} onPointerDown={e => kidDown(s, e)} style={{ cursor: r.move === 'kid' ? 'grab' : test ? 'pointer' : 'default', touchAction: 'none' }}
            transform={`translate(${kx}, 0)`}>
            <circle cx="0" cy={y - 32} r="28" fill="transparent" />
            {r.move === 'kid' && <circle cx="0" cy={y - 32} r="26" fill="#334155" stroke="#64748b" strokeWidth="2" />}
            <text x="0" y={y - 12} textAnchor="middle" fontSize="40">🧒</text>
          </g>
        </g>
        <g id={`pivot-${s}`} onPointerDown={e => r.move === 'pivot' && onDown(s, e)}
          style={{ cursor: r.move === 'pivot' ? 'grab' : 'default', touchAction: 'none' }} transform={`translate(${px}, 0)`}>
          <rect x="-30" y={y + 4} width="60" height={ground - y} fill="transparent" />
          <path d={`M 0 ${y + 8} L -26 ${ground} L 26 ${ground} Z`} fill={r.move === 'pivot' ? '#22d3ee' : '#64748b'} stroke={r.move === 'pivot' ? '#0e7490' : '#475569'} strokeWidth="2" />
          {r.move !== 'pivot' && <path d={`M -14 ${ground - 4} h 28`} stroke="#334155" strokeWidth="3" />}
        </g>
      </g>
    );
  };

  const moves = rigs.some(r => r.move === 'kid') ? 'Drag the kid along the plank.' : 'Drag the pivot along under the plank.';
  return (
    <Panel title="Seesaw Lift" caption={test ? moves + ' Tap the kid to push down.' : moves}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {rigs.map(seesaw)}
      </svg>
    </Panel>
  );
}
