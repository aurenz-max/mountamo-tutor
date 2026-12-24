function Display({ params, lumina }) {
  // Jupiter and its four big moons (Io, Europa, Ganymede, Callisto), seen two ways. Top: from far above, each moon on
  // its own round path; Earth is far away toward the bottom of the picture. Bottom: what a telescope on Earth sees,
  // looking at the paths edge-on: every moon is a dot in a line beside Jupiter, at the same left-right place it has
  // in the top view. A moon on the far side of its path, right behind Jupiter, cannot be seen.
  // params.at: { moon: path angle } (degrees counter-clockwise from the right; 90 = far side, 270 = side nearest
  // Earth); params.move: moons the child drags; params.live: draw the telescope view of the model;
  // params.drawing: [{ moon, x }] dots in Galileo's drawing (x = px left or right of Jupiter's middle), or
  // { moon, hidden: true } for a moon the drawing does not show.
  const MOONS = {
    Io: { r: 55, size: 8, fill: '#facc15' }, Europa: { r: 82, size: 7, fill: '#e0f2fe' },
    Ganymede: { r: 114, size: 11, fill: '#a8a29e' }, Callisto: { r: 150, size: 10, fill: '#57534e' },
  };
  const names = Object.keys(MOONS);
  const START = { Io: 270, Europa: 30, Ganymede: 200, Callisto: 120 };
  const given = params?.at && typeof params.at === 'object' ? params.at : {};
  const move = (Array.isArray(params?.move) && params.move.length ? params.move : ['Io']).filter((n) => names.includes(n));
  const live = params?.live !== false;
  const drawing = (Array.isArray(params?.drawing) && params.drawing.length ? params.drawing : [{ moon: 'Io', x: 40 }]).filter((d) => names.includes(d.moon));

  // params.guides: a faint line runs up from each of Galileo's dots into the view from above (the strip and the top
  // view share one left-right scale), for problems with no telescope view. params.near: how close a moon must be to
  // its dot, as a share of its path (default 0.12); a wider match comes with at least 12 px.
  const guides = params?.guides === true;
  const near = Number(params?.near) > 0 ? Number(params.near) : 0;
  const W = 680, H = 520, CX = 340, CY = 180, JR = 28, SY = 450;
  const [ang, setAng] = useState(() => { const a = {}; names.forEach((n) => { a[n] = typeof given[n] === 'number' ? given[n] : START[n]; }); return a; });
  const rad = (d) => (d * Math.PI) / 180;
  const dx = (n) => MOONS[n].r * Math.cos(rad(ang[n]));
  const far = (n) => Math.sin(rad(ang[n])) > 0.05;
  const hidden = (n) => far(n) && Math.abs(dx(n)) < JR - 3;
  const pt = (n, a) => ({ x: CX + MOONS[n].r * Math.cos(rad(a)), y: CY - MOONS[n].r * Math.sin(rad(a)) });

  const sideWords = (v) => (Math.abs(v) < 6 ? 'right in line with Jupiter' : (Math.abs(v) < 70 ? 'a little to the ' : Math.abs(v) < 120 ? 'to the ' : 'far to the ') + (v < 0 ? 'left' : 'right'));

  useEffect(() => {
    const met = drawing.every((d) => (d.hidden ? hidden(d.moon) : !hidden(d.moon) && Math.abs(dx(d.moon) - d.x) <= (near ? Math.max(12, MOONS[d.moon].r * near) : Math.max(6, MOONS[d.moon].r * 0.12))));
    lumina.goal(met);
    const model = {};
    names.forEach((n) => { model[n] = (far(n) ? 'on the far side of its path' : 'on the side of its path nearest Earth') + ', ' + sideWords(dx(n)) + ' of Jupiter'; });
    lumina.scene({
      view: 'top: Jupiter and its four moons on round paths, seen from above, with Earth far off toward the bottom; bottom: a strip showing ' + (live ? 'what a telescope on Earth sees, and ' : '') + "Galileo's drawing of the moons as dots beside Jupiter",
      fromAbove: model,
      telescope: live ? names.filter((n) => !hidden(n)).sort((a, b) => dx(a) - dx(b)).map((n) => n + ' ' + sideWords(dx(n))) : undefined,
      galileoDrawing: drawing.filter((d) => !d.hidden).map((d) => d.moon + ' ' + sideWords(d.x)),
    });
  }, [ang]);

  const drag = (n) => (p) => {
    if (Math.hypot(p.x - CX, p.y - CY) < 12) return;
    const a = (Math.atan2(CY - p.y, p.x - CX) * 180) / Math.PI;
    setAng((s) => ({ ...s, [n]: (a + 360) % 360 }));
  };

  const drawMoon = (n) => (
    <g>
      <circle r={MOONS[n].size} fill={MOONS[n].fill} />
      {n === 'Io' && <g><circle cx="-2" cy="-2" r="2.2" fill="#ea580c" /><circle cx="3" cy="3" r="1.4" fill="#b45309" /></g>}
      {n === 'Europa' && <path d="M -5 -3 Q 0 0 5 -4 M -5 3 Q 0 0 4 4" stroke="#b08968" strokeWidth="1" fill="none" />}
      {n === 'Ganymede' && <path d="M -8 -2 Q -2 -8 4 -4 Q 0 2 -8 -2 Z M 2 5 q 4 -3 6 0 q -3 4 -6 0 Z" fill="#6b625b" />}
      {n === 'Callisto' && <g fill="#c9c1b8"><circle cx="3" cy="2" r="2.2" /><circle cx="-4" cy="-3" r="1.4" /><circle cx="-2" cy="5" r="1.1" /></g>}
      <circle r={MOONS[n].size} fill={Art.fill.sheen} opacity="0.7" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.3" />
    </g>
  );
  const drawJupiter = (r) => (
    <g>
      {ball3('Jupiter', r)}
    </g>
  );

  const spots = [];
  move.forEach((n) => { for (let a = 0; a < 360; a += 15) spots.push({ id: n.toLowerCase() + '-at-' + a, ...pt(n, a) }); });

  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Jupiter: ['#dcb88c', '#ffe8c8'], 
  };
  const FACE3 = {
    Jupiter: <g><g fill="none"><path d="M -100 -58 Q 0 -48 100 -58" stroke="#b5794a" strokeWidth="13" /><path d="M -100 -26 Q 0 -14 100 -26" stroke="#96502b" strokeWidth="18" /><path d="M -100 6 Q 0 18 100 6" stroke="#f6dfbd" strokeWidth="13" /><path d="M -100 34 Q 0 48 100 34" stroke="#a65d31" strokeWidth="16" /><path d="M -100 66 Q 0 80 100 66" stroke="#c08a5a" strokeWidth="10" /></g><ellipse cx="36" cy="38" rx="20" ry="12" fill="#c43d22" stroke="#ffd9bd" strokeWidth="4" /></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  return (
    <Panel title="Jupiter's Moons" caption="Drag a moon along its path.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        {space3(W, H)}
        {[[40, 60], [120, 200], [640, 60], [560, 180], [90, 340], [500, 40], [220, 30], [640, 240]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.1 + (k % 3) * 0.4} fill="#fff" opacity="0.45" />)}
        <text x="20" y="30" fill="#cbd5e1" fontSize="15" fontWeight="600">From above</text>
        {names.map((n) => <circle key={'o' + n} cx={CX} cy={CY} r={MOONS[n].r} fill="none" stroke="#8fb4e8" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="6 5" />)}
        <g transform={'translate(' + CX + ' ' + CY + ')'}>{drawJupiter(JR)}</g>
        <path d={'M 600 300 L 600 352'} stroke="#94a3b8" strokeWidth="3" />
        <path d="M 592 344 L 600 358 L 608 344 Z" fill="#94a3b8" />
        <text x="600" y="290" fill="#cbd5e1" fontSize="14" textAnchor="middle">to Earth</text>
        {guides && drawing.filter((d) => !d.hidden).map((d) => (
          <line key={'g' + d.moon} x1={CX + d.x} y1="376" x2={CX + d.x} y2="18" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="3 5" pointerEvents="none" />
        ))}
        {spots.map((s) => <circle key={s.id} id={s.id} cx={s.x} cy={s.y} r="1" fill="transparent" pointerEvents="none" />)}
        {names.map((n) => {
          const p = pt(n, ang[n]);
          // A still moon's name steps aside when a moon the child moves comes close, so two names never sit on each other.
          const crowded = !move.includes(n) && move.some((m) => { const q = pt(m, ang[m]); return Math.hypot(q.x - p.x, q.y - p.y) < 40; });
          const label = crowded ? null : <text x={p.x} y={p.y - MOONS[n].size - 7} fill="#e2e8f0" fontSize="14" fontWeight="600" textAnchor="middle" pointerEvents="none">{n}</text>;
          if (!move.includes(n)) return <g key={n}><g transform={'translate(' + p.x + ' ' + p.y + ')'}>{drawMoon(n)}</g>{label}</g>;
          return <g key={n}><Handle id={n.toLowerCase()} x={p.x} y={p.y} r={22} onDrag={drag(n)} onDrop={drag(n)}>{drawMoon(n)}</Handle>{label}</g>;
        })}

        <rect x="20" y="382" width={W - 40} height="126" rx="14" fill="#0b1736" stroke="#8fb4e8" strokeWidth="2" />
        <text x="36" y="404" fill="#cbd5e1" fontSize="14" fontWeight="600">{live ? "Telescope view and Galileo's drawing" : "Galileo's drawing"}</text>
        <g transform={'translate(' + CX + ' ' + SY + ')'}>{drawJupiter(JR)}</g>
        {drawing.filter((d) => !d.hidden).map((d) => (
          <g key={'d' + d.moon}>
            <circle cx={CX + d.x} cy={SY} r={MOONS[d.moon].size + 5} fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
            <circle cx={CX + d.x} cy={SY} r="3.5" fill="#cbd5e1" />
            <text x={CX + d.x} y={SY + 36} fill="#cbd5e1" fontSize="14" textAnchor="middle">{d.moon}</text>
          </g>
        ))}
        {live && names.filter((n) => !hidden(n)).map((n) => (
          <g key={'s' + n} transform={'translate(' + (CX + dx(n)) + ' ' + SY + ')'} pointerEvents="none">{drawMoon(n)}</g>
        ))}
      </svg>
    </Panel>
  );
}
