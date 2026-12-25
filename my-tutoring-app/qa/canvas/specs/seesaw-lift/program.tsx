function Display({ params, lumina }) {
  // A seesaw seen from the side. The plank has 17 notch marks (0..16). The load sits on notch 0 at the left end and
  // the kid on the right. The child drags the pivot (or, when the pivot is stuck, the kid) along the plank; both snap
  // to a notch. The heavy end goes up when the kid's weight x notches from the pivot is MORE than the load's weight x
  // its notches from the pivot. Tapping the kid (when params.test) makes the kid push down and the plank tips.
  // params.seesaws: [{ load: 'dog' | 'cow' | 'elephant', pivot, kid, move: 'pivot' | 'kid' }] (1 or 2).
  // params.test: a tap on the kid tries the push.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // Ground cut open: dark earth with stones in it, and grass along the top.
  const earth = (x, y, w, h, o = {}) => (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} fill={o.color || '#3c281b'} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: Math.floor((w * h) / 2600) }, (_, i) => { const hash = k => { const v = Math.sin((i + 1) * k + x) * 43758.5; return v - Math.floor(v); }, px = x + 9 + hash(12.98) * (w - 20), py = y + 15 + hash(78.23) * Math.max(1, h - 22), r = 2 + hash(37.7) * 3; return <path key={i} d={`M ${px - r} ${py} l ${r * 0.7} ${-r * 0.8} h ${r * 0.8} l ${r * 0.8} ${r * 0.8} l ${-r * 0.6} ${r * 0.7} h ${-r} Z`} fill={o.stone || '#6b5a4c'} stroke={Art.line(o.stone || '#6b5a4c')} strokeOpacity="0.45" strokeWidth="0.8" />; })}
      {o.grass === false ? null : <g><path d={`M ${x} ${y} H ${x + w} V ${y + 6} ${Array.from({ length: Math.floor(w / 9) }, (_, i) => `L ${x + w - i * 9 - 4.5} ${y + (i % 3 ? 9 : 12)} L ${x + w - i * 9 - 9} ${y + 6}`).join(' ')} L ${x} ${y + 6} Z`} fill="#22733f" /><path d={`M ${x} ${y} H ${x + w}`} stroke="#7be38f" strokeWidth="2" /></g>}
    </g>
  );
  // A length of timber from (x1, y1) to (x2, y2), w thick, with its grain.
  const timber = (x1, y1, x2, y2, w, key) => {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return (
      <g key={key} transform={`translate(${x1} ${y1}) rotate(${a})`} style={{ pointerEvents: 'none' }}>
        <rect x={-w / 3} y={-w / 2} width={L + w * 0.66} height={w} rx={w * 0.22} fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.6" />
        <path d={`M ${w * 0.2} ${-w * 0.14} H ${L * 0.6} M ${L * 0.3} ${w * 0.16} H ${L - w * 0.2}`} stroke="#4e270b" strokeWidth={Math.max(0.8, w * 0.09)} strokeLinecap="round" />
        <path d={`M 0 ${-w * 0.32} H ${L}`} stroke="#ffd9a8" strokeOpacity="0.45" strokeWidth={Math.max(0.8, w * 0.1)} strokeLinecap="round" />
      </g>
    );
  };

  const LOADS = {
    dog: { weight: 3, name: 'a big dog', emoji: '🐕', size: 100 },
    cow: { weight: 5, name: 'a cow', emoji: '🐄', size: 118 },
    elephant: { weight: 8, name: 'an elephant', emoji: '🐘', size: 138 },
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
  const W = 680, ROW = rigs.length > 1 ? 300 : 370, X0 = 102, STEP = 32.5, H = ROW * rigs.length;
  const nx = n => X0 + STEP * n;
  const plankY = s => ROW * (s + 1) - 102;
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
    const y = plankY(s), ground = y + 70;
    const dragging = drag && drag.s === s;
    const px = dragging && r.move === 'pivot' ? drag.x : nx(r.pivot);
    const kx = dragging && r.move === 'kid' ? drag.x : nx(r.kid);
    // The low end stops on the ground: the tilt is the angle that drops that end by the pivot's height.
    const dir = tip(r), reach = (dir > 0 ? nx(LAST) + 18 - px : px - (X0 - 18));
    // ...and the high end stays in the picture: it rises at most 90 above the plank's level line.
    const high = (dir > 0 ? px - (X0 - 18) : nx(LAST) + 18 - px);
    const deg = a => (Math.asin(Math.min(1, a)) * 180) / Math.PI;
    const full = Math.min(20, deg(56 / Math.max(56, reach)), deg(90 / Math.max(90, high)));
    // Balanced: the plank wobbles and settles level, so a near miss reads differently from a load that stays down.
    const angle = !shown ? 0 : dir ? full * dir * ease : 4 * Math.sin(t * Math.PI * 3) * (1 - t);
    const L = LOADS[r.load];
    return (
      <g key={s}>
        {earth(20, ground, W - 40, 32)}
        <g transform={`rotate(${angle}, ${px}, ${y})`}>
          {timber(X0 - 13, y, nx(LAST) + 13, y, 24)}
          {Array.from({ length: LAST + 1 }, (_, n) => (
            <rect key={n} id={`notch-${s}-${n}`} x={nx(n) - 1.5} y={y - 12} width="3" height="24" fill="#4e270b" />
          ))}
          <Drawn x={nx(0)} y={y - 16} textAnchor="middle" fontSize={L.size * 1.25} lift style={{ pointerEvents: 'none' }}>{L.emoji}</Drawn>
          <g id={`kid-${s}`} onPointerDown={e => kidDown(s, e)} style={{ cursor: r.move === 'kid' ? 'grab' : test ? 'pointer' : 'default', touchAction: 'none' }}
            transform={`translate(${kx}, 0)`}>
            <circle cx="0" cy={y - 48} r="58" fill="transparent" />
            {r.move === 'kid' && <circle cx="0" cy={y - 48} r="66" fill="#334155" stroke="#64748b" strokeWidth="2" />}
            <Drawn thing="child-sitting" x="0" y={y - 40} textAnchor="middle" dominantBaseline="middle" fontSize="108" lift />
          </g>
        </g>
        <g id={`pivot-${s}`} onPointerDown={e => r.move === 'pivot' && onDown(s, e)}
          style={{ cursor: r.move === 'pivot' ? 'grab' : 'default', touchAction: 'none' }} transform={`translate(${px}, 0)`}>
          <rect x="-42" y={y + 4} width="84" height={ground - y} fill="transparent" />
          {paint(r.move === 'pivot' ? '#0e93ad' : '#475569', <path d={`M 0 ${y + 12} L -38 ${ground} L 38 ${ground} Z`} />)}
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
        <Art.Defs />
        {night(W, H, plankY(0) + 70)}{rigs.length > 1 ? <g><clipPath id="second"><rect y={ROW} width={W} height={H} /></clipPath><g clipPath="url(#second)"><rect width={W} height={H} fill="#0b1224" />{night(W, H, plankY(1) + 70, 0)}</g></g> : null}
        {rigs.map(seesaw)}
      </svg>
    </Panel>
  );
}
