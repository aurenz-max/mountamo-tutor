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

  // A hollow log lying down: bark with ridges, sawn ends with rings, and a dark way through.
  const logArt = (x, y, half, r) => <g><rect x={x - half} y={y - r} width={half * 2} height={r * 2} rx={r * 0.3} fill="#7a4a25" /><path d={[-0.62, -0.25, 0.15, 0.55].map((f, k) => `M ${x - half + 16} ${y + r * f} q ${half * 0.4} ${k % 2 ? 5 : -5} ${half * 0.8} 0 t ${half - 8} 0`).join(' ')} fill="none" stroke="#4a2a12" strokeWidth="2.2" /><rect x={x - half} y={y - r} width={half * 2} height={r * 2} rx={r * 0.3} fill={Art.fill.shade} stroke="#d69a62" strokeWidth="1.8" />
    {[-1, 1].map(s => <g key={s}><ellipse cx={x + s * half} cy={y} rx={r * 0.42} ry={r} fill="#d6b37a" stroke="#ffe3b3" strokeWidth="1.8" /><ellipse cx={x + s * half} cy={y} rx={r * 0.33} ry={r * 0.8} fill="none" stroke="#9a6f3c" strokeWidth="1.5" /><ellipse cx={x + s * half} cy={y} rx={r * 0.24} ry={r * 0.62} fill="#0b0d14" /></g>)}</g>;
  const stoneArt = (x, y, rx, ry) => <g><ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#7487a6" /><ellipse cx={x} cy={y} rx={rx} ry={ry} fill={Art.fill.shade} stroke="#dbe6fb" strokeWidth="1.5" /></g>;
  // A paw print: one pad and four toes.
  const pawArt = (x, y, s, color) => <g fill={color} style={{ pointerEvents: 'none' }}><path d={`M ${x} ${y - s * 0.06} C ${x + s * 0.2} ${y - s * 0.06} ${x + s * 0.34} ${y + s * 0.2} ${x + s * 0.27} ${y + s * 0.34} C ${x + s * 0.2} ${y + s * 0.44} ${x + s * 0.1} ${y + s * 0.34} ${x} ${y + s * 0.34} C ${x - s * 0.1} ${y + s * 0.34} ${x - s * 0.2} ${y + s * 0.44} ${x - s * 0.27} ${y + s * 0.34} C ${x - s * 0.34} ${y + s * 0.2} ${x - s * 0.2} ${y - s * 0.06} ${x} ${y - s * 0.06} Z`} />{[[-0.36, -0.03, -24], [-0.14, -0.27, -8], [0.14, -0.27, 8], [0.36, -0.03, 24]].map(([a, b, r]) => <ellipse key={a} cx={x + s * a} cy={y + s * b} rx={s * 0.1} ry={s * 0.145} transform={`rotate(${r} ${x + s * a} ${y + s * b})`} />)}</g>;
  const thing = (t, i) => {
    const x = thingX(i);
    if (view === 'side') {
      if (t === 'bridge') return <g key={i}>
        <path d={`M ${x - 110} ${GY} h 220 l -12 58 q -4 12 -18 12 h -160 q -14 0 -18 -12 z`} fill="#124b80" /><path d={`M ${x - 110} ${GY} h 220 l -12 58 q -4 12 -18 12 h -160 q -14 0 -18 -12 z`} fill={Art.fill.water} fillOpacity="0.45" stroke="#8fd4ff" strokeWidth="1.8" /><path d={`M ${x - 80} ${GY + 20} q 10 -7 20 0 t 20 0 M ${x + 30} ${GY + 30} q 10 -7 20 0 t 20 0`} fill="none" stroke="#d8f3ff" strokeOpacity="0.8" strokeWidth="1.8" />
        {/* an arched wooden bridge: planks seen from the side, a bright edge, and a hand rail on posts */}
        <path d={`M ${x - 120} ${GY} Q ${x} ${GY - 130} ${x + 120} ${GY}`} fill="none" stroke="#8a5226" strokeWidth="17" /><path d={`M ${x - 120} ${GY} Q ${x} ${GY - 130} ${x + 120} ${GY}`} fill="none" stroke="#4a2a12" strokeWidth="17" strokeDasharray="2 13" />
        <path d={`M ${x - 122} ${GY - 8} Q ${x} ${GY - 139} ${x + 122} ${GY - 8}`} fill="none" stroke="#ffcf96" strokeWidth="2.5" /><path d={`M ${x - 116} ${GY + 6} Q ${x} ${GY - 121} ${x + 116} ${GY + 6}`} fill="none" stroke="#d69a62" strokeWidth="1.5" />
      </g>;
      return <g key={i}>
        {stoneArt(x - 60, GY - 13, 19, 16)}{stoneArt(x + 60, GY - 13, 19, 16)}{logArt(x, GY - 53, 100, 25)}
      </g>;
    }
    if (t === 'pond') return <g key={i}>
      <ellipse cx={x} cy={GY} rx="80" ry="70" fill="#124b80" /><ellipse cx={x} cy={GY} rx="80" ry="70" fill={Art.fill.water} fillOpacity="0.45" stroke="#8fd4ff" strokeWidth="2.5" /><path d={`M ${x - 40} ${GY - 38} q 10 -7 20 0 t 20 0 M ${x - 4} ${GY + 42} q 10 -7 20 0 t 20 0`} fill="none" stroke="#d8f3ff" strokeOpacity="0.8" strokeWidth="1.8" />
      {[-45, -15, 15, 45].map(dx => <g key={dx}>{stoneArt(x + dx, GY + (dx % 30 ? 8 : -8), 13, 9)}</g>)}
    </g>;
    if (t === 'hill') return <g key={i}>
      <ellipse cx={x} cy={GY} rx="70" ry="90" fill="#7d5a3c" /><ellipse cx={x} cy={GY} rx="70" ry="90" fill={Art.fill.shade} stroke="#e6bd92" strokeWidth="3" />{[[52, 68], [32, 43]].map(([a, b]) => <ellipse key={a} cx={x} cy={GY} rx={a} ry={b} fill="none" stroke="#e6bd92" strokeOpacity="0.45" strokeWidth="1.6" />)}
      <rect x={x - 70} y={GY - 18} width={140} height={36} fill="#0b0d14" /><path d={`M ${x - 70} ${GY - 18} h 140 M ${x - 70} ${GY + 18} h 140`} stroke="#c4cddd" strokeWidth="5" strokeDasharray="12 3" />
    </g>;
    return <g key={i}>{logArt(x, GY, 75, 28)}</g>;
  };

  const rabbit = hop || [SX, GY];
  return (
    <Panel title="Pick the Path" caption="Tap a paw to pick that path. The rabbit hops along it.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        {view === 'side' ? <Art.Scene w={W} h={H} place="meadow" time="day" ground={GY} sun={false} clouds={2} life={false} decor={false} />
          : <g><rect width={W} height={H} rx="12" fill="#14432f" /><Art.Defs /><path d={Array.from({ length: 60 }, (_, k) => `M ${14 + (k * 113) % (W - 40)} ${20 + (k * 67) % (H - 30)} l 3 -8 l 2 8 l 4 -6`).join(' ')} fill="none" stroke="#4fae80" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" /></g>}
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
            {pawArt(fx, fy, 30, '#0b1220')}
          </g>;
        })}
        <Drawn x={EX + 18} y={GY - 40} textAnchor="middle" dominantBaseline="central" fontSize="90" style={{ pointerEvents: 'none' }}>🌳</Drawn>
        <Drawn x={rabbit[0]} y={rabbit[1] - 22} textAnchor="middle" dominantBaseline="central" lift fontSize="60" style={{ pointerEvents: 'none' }}>🐇</Drawn>
      </svg>
    </Panel>
  );
}
