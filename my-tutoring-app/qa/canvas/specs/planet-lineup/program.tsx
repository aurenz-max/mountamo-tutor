function Display({ params, lumina }) {
  // The Sun at the left edge and the planets' paths around it, drawn as arcs. Each planet has its own path, in order
  // out from the Sun: Mercury, Venus, Earth, Mars, (the asteroid belt), Jupiter, Saturn, Uranus, Neptune.
  // A planet dropped near a path sits on it; dropped anywhere else it goes back to the tray.
  // params.paths: how many paths are drawn (4 = the rocky planets only, 8 = all); params.placed: planets already on
  // their paths (not movable); params.tray: the planets the child places; params.belt: draw the asteroid belt.
  const ORDER = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
  const paths = params?.paths === 4 ? 4 : 8;
  const placed = (Array.isArray(params?.placed) ? params.placed : []).filter((n) => ORDER.includes(n));
  const tray = (Array.isArray(params?.tray) && params.tray.length ? params.tray : ['Earth']).filter((n) => ORDER.includes(n));
  const belt = params?.belt !== false && paths === 8;

  const W = 680, H = 540, SX = -70, SY = 215, SKY = 420;
  const RADII = paths === 4 ? [180, 270, 360, 450] : [150, 210, 270, 330, 425, 500, 575, 650];
  const LOOK = {
    Mercury: { r: 9, fill: '#a8a29e' }, Venus: { r: 13, fill: '#fcd34d' }, Earth: { r: 14, fill: '#3b82f6' },
    Mars: { r: 11, fill: '#ef4444' }, Jupiter: { r: 29, fill: '#d6a46b' }, Saturn: { r: 23, fill: '#eab308' },
    Uranus: { r: 18, fill: '#67e8f9' }, Neptune: { r: 18, fill: '#3b5bdb' },
  };

  // where: { name: { path (1-based), ang (degrees from the Sun, 0 = straight right) } }
  // Keep a planet and its name inside the sky: the widest angle on a path depends on how big the path is.
  const clampAng = (path, ang) => {
    const r = RADII[path - 1];
    const up = (Math.asin(Math.min(1, (SY - 40) / r)) * 180) / Math.PI;
    const down = (Math.asin(Math.min(1, (SKY - 50 - SY) / r)) * 180) / Math.PI;
    return Math.max(-Math.min(60, up), Math.min(Math.min(60, down), ang));
  };
  const startWhere = {};
  placed.forEach((n, k) => { const path = ORDER.indexOf(n) + 1; startWhere[n] = { path, ang: clampAng(path, k % 2 === 0 ? -22 : 22) }; });
  const [where, setWhere] = useState(startWhere);
  const [drag, setDrag] = useState(null);

  const rad = (d) => (d * Math.PI) / 180;
  const onPath = (path, ang) => ({ x: SX + RADII[path - 1] * Math.cos(rad(ang)), y: SY + RADII[path - 1] * Math.sin(rad(ang)) });
  const trayX = (i) => W / 2 + (i - (tray.length - 1) / 2) * Math.min(80, 600 / tray.length);
  const TRAY_Y = 474;

  useEffect(() => {
    const met = tray.every((n) => where[n] && where[n].path === ORDER.indexOf(n) + 1);
    lumina.goal(met);
    const onPaths = {};
    for (let p = 1; p <= paths; p++) {
      const here = Object.keys(where).filter((n) => where[n].path === p);
      onPaths['path ' + p + ' from the Sun'] = here.length ? here.join(' and ') : 'empty';
    }
    lumina.scene({
      view: 'the Sun at the left and ' + paths + ' paths around it, one after another going out' + (belt ? '; a band of small rocks between path 4 and path 5' : ''),
      paths: onPaths,
      inTray: tray.filter((n) => !where[n]),
    });
  }, [where]);

  const dropAt = (name) => (p) => {
    setDrag(null);
    const d = Math.hypot(p.x - SX, p.y - SY);
    let best = 0, gap = Infinity;
    RADII.forEach((r, i) => { if (Math.abs(d - r) < gap) { gap = Math.abs(d - r); best = i + 1; } });
    if (p.y > SKY || gap > 32) { setWhere((w) => { const n = { ...w }; delete n[name]; return n; }); return; }
    const ang = clampAng(best, (Math.atan2(p.y - SY, p.x - SX) * 180) / Math.PI);
    setWhere((w) => ({ ...w, [name]: { path: best, ang } }));
  };

  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Earth: ['#1d5fd0', '#9cc9ff'], Mercury: ['#958a80', '#ddd3c8'], Venus: ['#d9a94e', '#ffe9b0'], Mars: ['#c04a28', '#ffb596'],
    Jupiter: ['#dcb88c', '#ffe8c8'], Saturn: ['#dfbd6c', '#fff0c0'], Uranus: ['#7fd6dd', '#dcfbfd'], Neptune: ['#3557cf', '#a9bfff'],
  };
  const FACE3 = {
    Earth: <g><path d="M -62 -52 Q -34 -78 -8 -66 Q 10 -46 -12 -34 Q -20 -14 -38 -18 Q -46 -4 -32 6 Q -8 8 -6 30 Q -14 60 -30 76 Q -46 52 -52 24 Q -70 0 -76 -20 Z M 20 -46 Q 46 -60 66 -42 Q 80 -14 70 12 Q 52 40 36 22 Q 30 0 18 -6 Q 6 -26 20 -46 Z M 52 50 q 14 -8 22 0 q -8 14 -20 12 Z" fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="2.4" strokeLinejoin="round" /><path d="M -40 -94 Q 0 -78 40 -94 L 0 -110 Z M -34 96 Q 0 84 34 96 L 0 110 Z" fill="#f1f7ff" /><path d="M -84 10 Q -62 2 -44 14 M 4 44 Q 30 34 56 40 M -14 -52 Q 10 -62 30 -58" stroke="#fff" strokeOpacity="0.6" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
    Mercury: <g fill="#786e66" stroke="#c4b9ad" strokeWidth="3"><circle cx="-34" cy="-28" r="22" /><circle cx="28" cy="-46" r="13" /><circle cx="36" cy="20" r="24" /><circle cx="-22" cy="40" r="15" /><circle cx="-66" cy="12" r="10" /><circle cx="12" cy="70" r="11" /></g>,
    Venus: <g fill="none" strokeLinecap="round"><path d="M -100 -48 Q -40 -70 10 -46 T 100 -54 M -100 34 Q -44 12 6 36 T 100 24" stroke="#fbe3a6" strokeOpacity="0.8" strokeWidth="15" /><path d="M -100 -8 Q -40 -30 14 -6 T 100 -16 M -80 68 Q -20 52 30 70 T 90 60" stroke="#b9822d" strokeOpacity="0.6" strokeWidth="11" /></g>,
    Mars: <g><path d="M -92 -10 Q -52 -34 -16 -12 Q 20 -2 46 -22 Q 72 -26 96 -8 Q 70 18 34 14 Q 6 30 -26 18 Q -62 26 -92 -10 Z M -30 52 Q 6 38 40 54 Q 14 70 -30 52 Z" fill="#7f2d18" fillOpacity="0.75" /><path d="M -38 -92 Q 0 -72 38 -92 L 0 -112 Z M -24 97 Q 0 86 24 97 L 0 110 Z" fill="#fff4ec" /><circle cx="-34" cy="-46" r="9" fill="#a13a1e" stroke="#ef9270" strokeWidth="3" /></g>,
    Jupiter: <g><g fill="none"><path d="M -100 -58 Q 0 -48 100 -58" stroke="#b5794a" strokeWidth="13" /><path d="M -100 -26 Q 0 -14 100 -26" stroke="#96502b" strokeWidth="18" /><path d="M -100 6 Q 0 18 100 6" stroke="#f6dfbd" strokeWidth="13" /><path d="M -100 34 Q 0 48 100 34" stroke="#a65d31" strokeWidth="16" /><path d="M -100 66 Q 0 80 100 66" stroke="#c08a5a" strokeWidth="10" /></g><ellipse cx="36" cy="38" rx="20" ry="12" fill="#c43d22" stroke="#ffd9bd" strokeWidth="4" /></g>,
    Saturn: <g fill="none"><path d="M -100 -52 Q 0 -42 100 -52" stroke="#b98f3c" strokeOpacity="0.8" strokeWidth="13" /><path d="M -100 -20 Q 0 -8 100 -20" stroke="#fae4a4" strokeWidth="14" /><path d="M -100 22 Q 0 34 100 22" stroke="#b98f3c" strokeOpacity="0.8" strokeWidth="13" /><path d="M -100 56 Q 0 68 100 56" stroke="#cda550" strokeWidth="11" /></g>,
    Uranus: <g fill="none"><path d="M -100 -30 Q 0 -18 100 -30" stroke="#b9f1f3" strokeOpacity="0.8" strokeWidth="18" /><path d="M -100 40 Q 0 52 100 40" stroke="#59b7c4" strokeOpacity="0.7" strokeWidth="14" /></g>,
    Neptune: <g fill="none" strokeLinecap="round"><path d="M -100 -34 Q 0 -22 100 -34 M -100 40 Q 0 52 100 40" stroke="#2440a0" strokeWidth="15" /><ellipse cx="-30" cy="6" rx="22" ry="12" fill="#1c3486" /><path d="M 10 -56 Q 30 -50 50 -56 M 20 20 Q 44 28 66 20" stroke="#e6eeff" strokeWidth="6" /></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  const drawPlanet = (n) => {
    const L = LOOK[n];
    return (
      <g>
        {n === 'Saturn' && <path d={'M ' + -(L.r + 16) + ' 0 A ' + (L.r + 16) + ' 7 0 0 1 ' + (L.r + 16) + ' 0'} fill="none" stroke="#c9a65a" strokeWidth="3.4" />}
        {ball3(n, L.r)}
        {n === 'Saturn' && <path d={'M ' + -(L.r + 16) + ' 0 A ' + (L.r + 16) + ' 7 0 0 0 ' + (L.r + 16) + ' 0'} fill="none" stroke="#fdeeb5" strokeWidth="3.4" />}
        <text x="0" y={L.r + (n === 'Saturn' ? 22 : 18)} fill="#e2e8f0" fontSize="14" fontWeight="600" textAnchor="middle">{n}</text>
      </g>
    );
  };

  const rocks = [];
  if (belt) for (let k = 0; k < 46; k++) {
    const a = -70 + k * 3.1, rr = 377 + ((k * 37) % 17) - 8;
    rocks.push({ k, x: SX + rr * Math.cos(rad(a)), y: SY + rr * Math.sin(rad(a)) });
  }

  return (
    <Panel title="Planets Around the Sun" caption="Drag a planet onto a path. Drag it off to move it back.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <clipPath id="sky-clip"><rect x="0" y="0" width={W} height={SKY} /></clipPath>
        </defs>
        {space3(W, H)}
        {[[120, 30], [300, 410], [470, 60], [640, 300], [560, 430], [230, 70], [610, 120], [400, 20]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="1.6" fill="#e2e8f0" opacity="0.6" />
        ))}
        <g clipPath="url(#sky-clip)">
          {RADII.map((r, i) => (
            <circle key={i} cx={SX} cy={SY} r={r} fill="none" stroke="#8fb4e8" strokeOpacity="0.6" strokeWidth="2.5" strokeDasharray="6 5" />
          ))}
          {rocks.map((s) => <circle key={s.k} cx={s.x} cy={s.y} r={s.k % 3 === 0 ? 2.6 : 1.8} fill="#a89c90" stroke="#ded3c6" strokeWidth="0.6" />)}
          {sunBall(SX, SY, 118)}
        </g>
        <text x="6" y={SY + 6} fill="#78350f" fontSize="16" fontWeight="700">Sun</text>
        {RADII.map((r, i) => {
          const p = onPath(i + 1, 0);
          return <circle key={'spot' + i} id={'path-' + (i + 1)} cx={p.x} cy={p.y} r="1" fill="transparent" pointerEvents="none" />;
        })}

        <rect x="16" y={SKY + 14} width={W - 32} height={H - SKY - 26} rx="14" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" />

        {placed.map((n) => {
          const p = onPath(where[n] ? where[n].path : ORDER.indexOf(n) + 1, where[n] ? where[n].ang : 0);
          return <g key={n} transform={'translate(' + p.x + ' ' + p.y + ')'} pointerEvents="none">{drawPlanet(n)}</g>;
        })}
        {tray.map((n, i) => {
          const p = drag && drag.name === n && drag.x !== undefined ? drag : where[n] ? onPath(where[n].path, where[n].ang) : { x: trayX(i), y: TRAY_Y };
          return (
            <Handle key={n} id={'planet-' + n.toLowerCase()} x={p.x} y={p.y} r={Math.max(LOOK[n].r, 24)}
              onDrag={(q) => setDrag({ name: n, x: q.x, y: q.y })} onDrop={dropAt(n)}>
              {drawPlanet(n)}
            </Handle>
          );
        })}
      </svg>
    </Panel>
  );
}
