function Display({ params, lumina }) {
  // Pick the Path: a position word names the shape of a route, not where it ends. Every route starts at the rabbit
  // and ends at the same tree, so only the way it passes each thing (over, under, through, around, across) can be
  // right. The child taps a route's paw flag; the rabbit hops along it.
  // params.view: 'side' (a ground line: over or under one thing) or 'top' (a map: through, across or around, one or
  //   two things in a row).
  // params.things: the things on the way, left to right: 'log', 'bridge' (side view); 'log', 'hill', 'pond' (top view).
  // params.routes: [{ id, via: [one relation per thing] }]. Side: 'over', 'under', 'through' (a hollow log). Top: 'through' (log, hill),
  //   'across' (pond), 'around-n' or 'around-s' (around it, on the top or bottom side of the map).
  // params.want: the relations the sentence names, one per thing ('around' matches both around sides). Read by the
  //   goal only; never drawn or put in the scene.
  const view = params.view === 'side' ? 'side' : 'top';
  const things = (Array.isArray(params.things) && params.things.length ? params.things : ['log']).slice(0, 2);
  const routes = (Array.isArray(params.routes) && params.routes.length ? params.routes : [
    { id: 'a', via: ['through'] }, { id: 'b', via: ['around-n'] },
  ]).slice(0, 4);
  const want = Array.isArray(params.want) ? params.want : [];

  const [chosen, setChosen] = useState(null);
  const [hop, setHop] = useState(null);
  const pathRefs = useRef({});
  const anim = useRef(0);

  const rel = v => (String(v).startsWith('around') ? 'around' : v);
  const goalMet = chosen !== null && (() => { const r = routes.find(q => q.id === chosen); return !!r && want.length === r.via.length && r.via.every((v, i) => rel(v) === want[i]); })();

  const W = 700, H = 400, SX = 70, EX = 630;
  const GY = view === 'side' ? 300 : 200;
  const thingX = i => (things.length === 1 ? 350 : view === 'side' ? (i === 0 ? 230 : 480) : i === 0 ? 260 : 450);
  const COLORS = ['#f59e0b', '#ec4899', '#84cc16', '#a78bfa'];

  // Waypoints for one route, then a smooth curve through them.
  const points = r => {
    const pts = [[SX, GY]];
    things.forEach((t, i) => {
      const x = thingX(i), v = r.via[i];
      if (view === 'side') {
        if (v === 'over') pts.push([x - 70, GY - 70], [x, t === 'bridge' ? 205 : 160], [x + 70, GY - 70]);
        else if (v === 'through') pts.push([x - 120, GY - 53], [x, GY - 53], [x + 120, GY - 53]);
        else pts.push([x - 70, GY + 10], [x, GY + (t === 'bridge' ? 50 : 12)], [x + 70, GY + 10]);
      } else {
        if (v === 'around-n') pts.push([x - 60, 120], [x, 72], [x + 60, 120]);
        else if (v === 'around-s') pts.push([x - 60, 280], [x, 328], [x + 60, 280]);
        else pts.push([x - 50, GY], [x, GY], [x + 50, GY]);
      }
    });
    pts.push([EX, GY]);
    return pts;
  };
  const curve = pts => {
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
    }
    return d;
  };
  // A flag sits where this route is unlike every other route, so each flag is its own place to tap.
  const flagAt = (r, k) => {
    const key = (q, i) => q.via[i];
    // At the point just before the thing, so the paw never covers the thing itself.
    const at = i => (view === 'side' && r.via[i] !== 'through' ? points(r)[2 + i * 3] : points(r)[1 + i * 3]);
    for (let i = 0; i < things.length; i++) if (routes.every((q, j) => j === k || key(q, i) !== key(r, i))) return at(i);
    return at(0);
  };

  const say = r => r.via.map((v, i) => `${rel(v)} the ${things[i]}`).join(', then ');
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      view: view === 'side' ? 'side view, a ground line' : 'a map seen from above',
      things: things.join(' then '),
      routes: routes.map((r, k) => `route ${k + 1} (${['orange', 'pink', 'green', 'purple'][k]}): ${say(r)}`).join('; '),
      chosen: chosen === null ? 'none yet' : `route ${routes.findIndex(q => q.id === chosen) + 1}`,
    });
  }, [chosen, goalMet]);

  const choose = id => {
    setChosen(id);
    cancelAnimationFrame(anim.current);
    const el = pathRefs.current[id];
    if (!el) return;
    const len = el.getTotalLength(), t0 = performance.now();
    const step = now => { const f = Math.min(1, (now - t0) / 1400), p = el.getPointAtLength(f * len); setHop([p.x, p.y]); if (f < 1) anim.current = requestAnimationFrame(step); };
    anim.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(anim.current), []);

  const thing = (t, i) => {
    const x = thingX(i);
    if (view === 'side') {
      if (t === 'bridge') return <g key={i}>
        <rect x={x - 110} y={GY} width={220} height={70} fill="#1d4ed8" opacity="0.8" />
        <path d={`M ${x - 120} ${GY} Q ${x} ${GY - 130} ${x + 120} ${GY}`} fill="none" stroke="#a16207" strokeWidth="16" />
        <path d={`M ${x - 120} ${GY} Q ${x} ${GY - 130} ${x + 120} ${GY}`} fill="none" stroke="#ca8a04" strokeWidth="6" />
      </g>;
      return <g key={i}>
        <circle cx={x - 60} cy={GY - 12} r="16" fill="#64748b" /><circle cx={x + 60} cy={GY - 12} r="16" fill="#64748b" />
        <rect x={x - 100} y={GY - 78} width={200} height={50} rx="25" fill="#92400e" stroke="#451a03" strokeWidth="3" />
        <ellipse cx={x + 100} cy={GY - 53} rx="10" ry="25" fill="#d6b37a" stroke="#451a03" strokeWidth="3" />
        <ellipse cx={x + 100} cy={GY - 53} rx="5" ry="15" fill="#1c1917" />
        <ellipse cx={x - 100} cy={GY - 53} rx="10" ry="25" fill="#d6b37a" stroke="#451a03" strokeWidth="3" />
        <ellipse cx={x - 100} cy={GY - 53} rx="5" ry="15" fill="#1c1917" />
      </g>;
    }
    if (t === 'pond') return <g key={i}>
      <ellipse cx={x} cy={GY} rx="80" ry="70" fill="#1d4ed8" opacity="0.85" />
      {[-45, -15, 15, 45].map(dx => <ellipse key={dx} cx={x + dx} cy={GY + (dx % 30 ? 8 : -8)} rx="12" ry="8" fill="#94a3b8" />)}
    </g>;
    if (t === 'hill') return <g key={i}>
      <ellipse cx={x} cy={GY} rx="70" ry="90" fill="#a16207" stroke="#fde68a" strokeWidth="3" />
      <rect x={x - 70} y={GY - 18} width={140} height={36} fill="#1c1917" />
    </g>;
    return <g key={i}>
      <rect x={x - 75} y={GY - 30} width={150} height={60} rx="28" fill="#92400e" stroke="#451a03" strokeWidth="3" />
      <ellipse cx={x - 75} cy={GY} rx="12" ry="26" fill="#d6b37a" stroke="#451a03" strokeWidth="3" /><ellipse cx={x - 75} cy={GY} rx="6" ry="16" fill="#1c1917" />
      <ellipse cx={x + 75} cy={GY} rx="12" ry="26" fill="#d6b37a" stroke="#451a03" strokeWidth="3" /><ellipse cx={x + 75} cy={GY} rx="6" ry="16" fill="#1c1917" />
    </g>;
  };

  const rabbit = hop || [SX, GY];
  return (
    <Panel title="Pick the Path" caption="Tap a paw to pick that path. The rabbit hops along it.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect width={W} height={H} fill={view === 'side' ? '#0c4a6e' : '#166534'} />
        {view === 'side' && <rect x="0" y={GY} width={W} height={H - GY} fill="#3f6212" />}
        {things.map(thing)}
        {routes.map((r, k) => {
          const d = curve(points(r)), on = chosen === r.id;
          return <g key={r.id}>
            <path ref={el => { pathRefs.current[r.id] = el; }} d={d} fill="none" stroke={COLORS[k]} strokeWidth={on ? 9 : 6} strokeDasharray={on ? undefined : '12 9'} strokeLinecap="round" opacity={chosen && !on ? 0.45 : 1} />
          </g>;
        })}
        {view === 'side' && things.map((t, i) => (t === 'log' ? <g key={'front' + i} style={{ pointerEvents: 'none' }}>{thing(t, i)}</g> : null))}
        {routes.map((r, k) => {
          const [fx, fy] = flagAt(r, k), on = chosen === r.id;
          return <g key={'f' + r.id} id={'route-' + r.id} onClick={() => choose(r.id)} style={{ cursor: 'pointer' }}>
            <circle cx={fx} cy={fy} r="24" fill={COLORS[k]} stroke={on ? '#f8fafc' : '#0f172a'} strokeWidth={on ? 5 : 3} />
            <text x={fx} y={fy + 1} textAnchor="middle" dominantBaseline="central" fontSize="22" style={{ pointerEvents: 'none' }}>🐾</text>
          </g>;
        })}
        <text x={EX + 18} y={GY - 34} textAnchor="middle" dominantBaseline="central" fontSize="70" style={{ pointerEvents: 'none' }}>🌳</text>
        <text x={rabbit[0]} y={rabbit[1] - 22} textAnchor="middle" dominantBaseline="central" fontSize="46" style={{ pointerEvents: 'none' }}>🐇</text>
      </svg>
    </Panel>
  );
}
