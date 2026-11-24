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
      <circle cx="0" cy="0" r={MOONS[n].size} fill={MOONS[n].fill} stroke="#0f172a" strokeWidth="1.5" />
      {n === 'Io' && <circle cx="-2" cy="-2" r="2.2" fill="#ea580c" />}
      {n === 'Callisto' && <circle cx="3" cy="2" r="2.2" fill="#a8a29e" />}
    </g>
  );
  const drawJupiter = (r) => (
    <g>
      <circle cx="0" cy="0" r={r} fill="#d6a46b" stroke="#0f172a" strokeWidth="1.5" />
      <line x1={-r + 4} y1={-r * 0.3} x2={r - 4} y2={-r * 0.3} stroke="#92400e" strokeWidth="3" />
      <line x1={-r + 3} y1={r * 0.25} x2={r - 3} y2={r * 0.25} stroke="#b45309" strokeWidth="3" />
      <ellipse cx={r * 0.3} cy={r * 0.45} rx={r * 0.2} ry={r * 0.12} fill="#b91c1c" />
    </g>
  );

  const spots = [];
  move.forEach((n) => { for (let a = 0; a < 360; a += 15) spots.push({ id: n.toLowerCase() + '-at-' + a, ...pt(n, a) }); });

  return (
    <Panel title="Jupiter's Moons" caption="Drag a moon along its path.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <text x="20" y="30" fill="#cbd5e1" fontSize="15" fontWeight="600">From above</text>
        {names.map((n) => <circle key={'o' + n} cx={CX} cy={CY} r={MOONS[n].r} fill="none" stroke="#64748b" strokeOpacity="0.8" strokeWidth="2" strokeDasharray="6 5" />)}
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

        <rect x="20" y="382" width={W - 40} height="126" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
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
