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

  const drawPlanet = (n) => {
    const L = LOOK[n];
    return (
      <g>
        {n === 'Saturn' && <ellipse cx="0" cy="0" rx={L.r + 16} ry="7" fill="none" stroke="#fde68a" strokeWidth="3" />}
        <circle cx="0" cy="0" r={L.r} fill={L.fill} stroke="#0f172a" strokeWidth="1.5" />
        {n === 'Earth' && <path d="M -5 -8 q 7 2 6 9 q -5 3 -8 -2 Z" fill="#4ade80" />}
        {n === 'Jupiter' && <line x1={-L.r + 3} y1="-7" x2={L.r - 3} y2="-7" stroke="#92400e" strokeWidth="3" />}
        {n === 'Jupiter' && <line x1={-L.r + 2} y1="6" x2={L.r - 2} y2="6" stroke="#b45309" strokeWidth="3" />}
        {n === 'Saturn' && <path d={'M ' + -(L.r + 16) + ' 0 A ' + (L.r + 16) + ' 7 0 0 0 ' + (L.r + 16) + ' 0'} fill="none" stroke="#fde68a" strokeWidth="3" />}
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
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y="0" width={W} height={SKY} fill="#020617" />
        {[[120, 30], [300, 410], [470, 60], [640, 300], [560, 430], [230, 70], [610, 120], [400, 20]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="1.6" fill="#e2e8f0" opacity="0.6" />
        ))}
        <g clipPath="url(#sky-clip)">
          {RADII.map((r, i) => (
            <circle key={i} cx={SX} cy={SY} r={r} fill="none" stroke="#64748b" strokeOpacity="0.8" strokeWidth="2.5" strokeDasharray="6 5" />
          ))}
          {rocks.map((s) => <circle key={s.k} cx={s.x} cy={s.y} r={s.k % 3 === 0 ? 2.6 : 1.8} fill="#78716c" />)}
          <circle cx={SX} cy={SY} r="118" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
        </g>
        <text x="6" y={SY + 6} fill="#78350f" fontSize="16" fontWeight="700">Sun</text>
        {RADII.map((r, i) => {
          const p = onPath(i + 1, 0);
          return <circle key={'spot' + i} id={'path-' + (i + 1)} cx={p.x} cy={p.y} r="1" fill="transparent" pointerEvents="none" />;
        })}

        <rect x="16" y={SKY + 14} width={W - 32} height={H - SKY - 26} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />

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
