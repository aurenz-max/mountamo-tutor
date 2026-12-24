function Display({ params, lumina }) {
  // One or more paths, each a sender on the left and a far-off receiver on the right, with what lies between them
  // ('clear', 'fog', 'waterfall', 'crowd', 'hill'). The child drags a device from the tray onto each sender.
  // params.sky: 'night' | 'day'. params.paths: [{ between, distance }]. params.tray: device keys, 3-4 of them.
  const sky = params.sky === 'day' ? 'day' : 'night';
  const paths = (Array.isArray(params.paths) && params.paths.length ? params.paths : [{ between: 'clear', distance: 3 }])
    .slice(0, 2)
    .map(p => ({ between: p.between || 'clear', distance: typeof p.distance === 'number' ? p.distance : 3 }));

  // The model. A device has a kind and a power. Light and things that must be seen are stopped by a hill and cut by
  // fog; a flag needs daylight to be seen; a lamp carries further in the dark. Sound goes over a hill and through fog
  // but is drowned by loud noise. A device works on a path when its reach is at least the path's distance.
  const DEVICES = {
    lantern: { kind: 'light', power: 2, label: 'Lantern' },
    lamp: { kind: 'light', power: 3, label: 'Big lamp' },
    flag: { kind: 'seen', power: 3, label: 'Flag' },
    sign: { kind: 'seen', power: 3, label: 'Sign' },
    // Every sound carries the same: only noise stops it, since the picture never shows how loud a thing is.
    whistle: { kind: 'sound', power: 3, label: 'Whistle' },
    drum: { kind: 'sound', power: 3, label: 'Drum' },
    horn: { kind: 'sound', power: 3, label: 'Horn' },
  };
  const FOG_CUT = 5, NOISE_CUT = 3, DARK_BOOST = 2;
  const tray = (Array.isArray(params.tray) ? params.tray : ['flag', 'lantern', 'whistle', 'drum']).filter(k => DEVICES[k]).slice(0, 4);

  const reach = (dev, path) => {
    const noisy = path.between === 'waterfall' || path.between === 'crowd';
    if (dev.kind === 'sound') return dev.power - (noisy ? NOISE_CUT : 0);
    if (path.between === 'hill') return 0;
    let r = dev.kind === 'light' ? dev.power + (sky === 'night' ? DARK_BOOST : 0) : (sky === 'night' ? 0 : dev.power);
    if (path.between === 'fog') r -= FOG_CUT;
    return r;
  };
  const works = (key, path) => !!key && reach(DEVICES[key], path) >= path.distance;

  const [onSender, setOnSender] = useState(() => paths.map(() => null)); // device key held by each sender
  const [drag, setDrag] = useState(null); // { key, x, y }
  const svgRef = useRef(null);

  const goalMet = paths.every((p, i) => works(onSender[i], p));
  const NAMES = { clear: 'clear air', fog: 'thick fog', waterfall: 'a loud waterfall', crowd: 'a loud crowd', hill: 'a big hill' };

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      sky: sky === 'night' ? 'dark night' : 'daytime',
      paths: paths.map((p, i) => ({
        sender: paths.length > 1 ? (i === 0 ? 'top sender' : 'bottom sender') : 'sender',
        between: NAMES[p.between] || p.between,
        holding: onSender[i] ? DEVICES[onSender[i]].label : 'nothing',
      })),
      tray: tray.filter(k => !onSender.includes(k)).map(k => DEVICES[k].label),
    });
  }, [goalMet, onSender]);

  const LANE_H = 190;
  const TRAY_Y = paths.length * LANE_H + 8;
  const H = TRAY_Y + 118;
  const W = 680;
  const hand = i => ({ x: 128, y: i * LANE_H + 104 });
  const slotX = i => (W / (tray.length + 1)) * (i + 1);
  const slot = i => ({ x: slotX(i), y: TRAY_Y + 50 });

  const where = key => {
    if (drag && drag.key === key && drag.x !== undefined) return { x: drag.x, y: drag.y };
    const s = onSender.indexOf(key);
    return s >= 0 ? hand(s) : slot(tray.indexOf(key));
  };

  const onDown = (key, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ key });
  };
  const onMove = e => {
    if (!drag || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    setDrag(d => (d ? { ...d, x: pt.x, y: pt.y } : null));
  };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    let target = -1, best = 70;
    paths.forEach((_, i) => {
      const h = hand(i);
      const d = Math.hypot(h.x - pt.x, h.y - pt.y);
      if (d < best) { best = d; target = i; }
    });
    setOnSender(prev => {
      const next = prev.map(k => (k === drag.key ? null : k));
      if (target >= 0) next[target] = drag.key;
      return next;
    });
    setDrag(null);
  };

  // ---------- pictures ----------
  // A person standing on (x, y). The near hand reaches out to hold a thing, or both arms go up to cheer.
  const person = (x, y, shirt, flip, size, skin, hair, cheer) => {
    const s = size || 1, sk = skin || '#e3ac82', hr = hair || '#5a3418', ink = Art.line(shirt);
    const arm = (d, hx, hy) => <g key={d}><path d={d} fill="none" stroke={ink} strokeWidth="8.4" strokeLinecap="round" /><path d={d} fill="none" stroke={shirt} strokeWidth="6" strokeLinecap="round" /><circle cx={hx} cy={hy} r="3.6" fill={sk} stroke="#ffe2c4" strokeWidth="0.8" /></g>;
    const body = 'M -10 -42 Q 0 -47 10 -42 L 11 -17 Q 0 -14 -11 -17 Z';
    return <g key={x} transform={`translate(${x}, ${y}) scale(${flip ? -s : s}, ${s})`} strokeLinejoin="round">
      <ellipse cy="1" rx="17" ry="3.5" fill="#020617" opacity="0.45" />
      <path d="M -9 -19 L -9 -3 L -2 -3 L 0 -13 L 2 -3 L 9 -3 L 9 -19 Z" fill="#2f4d86" stroke="#8fb4e8" strokeWidth="1.2" />
      <path d="M -10 0 Q -10 -5 -5 -5 L -1 -3 L -1 0 Z M 1 0 L 1 -5 L 6 -5 Q 11 -4 11 0 Z" fill="#8a4a1e" stroke="#e0a26a" strokeWidth="0.9" />
      {cheer ? null : arm('M -8 -38 Q -15 -32 -14 -23', -14, -20)}
      <rect x="-3.5" y="-50" width="7" height="8" fill={sk} />
      <path d={body} fill={shirt} /><path d={body} fill={Art.fill.shade} stroke={ink} strokeWidth="1.3" />
      {cheer ? [arm('M -8 -38 Q -16 -44 -16 -55', -16, -58), arm('M 8 -38 Q 16 -44 16 -55', 16, -58)] : arm('M 8 -39 Q 16 -42 23 -51', 25, -53)}
      <circle cx="0" cy="-58" r="10.5" fill={sk} /><circle cx="0" cy="-58" r="10.5" fill={Art.fill.sheen} opacity="0.6" stroke="#ffe2c4" strokeWidth="0.9" />
      <path d="M -10.5 -56 C -13 -72 9 -74 10.5 -60 C 6 -63 0 -65 -5 -63 C -8 -62 -8 -58 -10.5 -56 Z" fill={hr} stroke="#c99a72" strokeWidth="0.8" />
      <circle cx="1.5" cy="-58" r="1.3" fill="#0f172a" /><circle cx="7" cy="-58" r="1.3" fill="#0f172a" />
      {cheer ? <ellipse cx="4" cy="-52.5" rx="2.6" ry="3" fill="#5b1220" /> : <path d="M 1 -53.5 Q 4 -51.5 7 -53.5" fill="none" stroke="#7a3b22" strokeWidth="1.2" strokeLinecap="round" />}
    </g>;
  };

  const stars = top => [[60, 24], [190, 40], [260, 18], [420, 30], [470, 56], [560, 22], [640, 48], [330, 50]].map(([x, y], i) => (
    <circle key={i} cx={x} cy={top + y} r={i % 3 === 0 ? 2 : 1.4} fill="#e2e8f0" opacity="0.85" />
  ));

  const zig = (x, y, k) => (
    <path key={k} d={`M ${x} ${y} l 8 -8 l 8 8 l 8 -8 l 8 8`} fill="none" stroke="#fde047" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  );

  const between = (kind, top) => {
    const g = top + 160; // ground line
    if (kind === 'fog') return (
      <g>
        <g filter={Art.filter.soft}>{[[260, 74, 88, 38], [380, 64, 98, 44], [320, 122, 128, 42], [470, 117, 78, 42], [230, 132, 68, 30], [440, 84, 78, 36]].map(([cx, cy, rx, ry], i) => (
          <ellipse key={i} cx={cx} cy={top + cy} rx={rx} ry={ry} fill={i % 2 ? '#8f9db5' : '#74839e'} opacity="0.95" />
        ))}</g>
        {[[250, 66, 1.3], [390, 52, 1.5], [470, 100, 1.2], [330, 104, 1.7], [226, 122, 1], [440, 130, 1.1]].map(([x, y, s]) => <Art.Cloud key={x} x={x} y={top + y} s={s} drift={false} opacity={0.85} />)}
      </g>
    );
    if (kind === 'waterfall') return (
      <g>
        {/* A low cliff: the line of sight stays open, so only the noise stops a signal here (a hill blocks light). */}
        <path d={`M 300 ${g} L 312 ${top + 112} L 418 ${top + 112} L 430 ${g} Z`} fill="#5b6478" /><path d={`M 300 ${g} L 312 ${top + 112} L 418 ${top + 112} L 430 ${g} Z`} fill={Art.fill.shade} stroke="#cbd5e1" strokeWidth="1.8" strokeLinejoin="round" /><path d={`M 312 ${top + 130} l 14 6 l -6 12 M 404 ${top + 122} l 8 14 l -10 8 M 318 ${top + 116} l 10 4`} fill="none" stroke="#1e293b" strokeOpacity="0.6" strokeWidth="2" />
        <rect x="336" y={top + 112} width="58" height={g - top - 112} fill={Art.fill.water} />
        {[346, 360, 374, 386].map((x, i) => <line key={i} x1={x} y1={top + 116 + i * 4} x2={x} y2={g - 6} stroke="#f0f9ff" strokeWidth="3" opacity="0.8" />)}
        <ellipse cx="365" cy={g + 2} rx="68" ry="11" fill={Art.fill.water} stroke="#bae6fd" strokeWidth="1.5" />{[332, 350, 368, 386, 400].map((x, i) => <circle key={"f" + x} cx={x} cy={g - 3 - (i % 2) * 4} r={7 + (i % 3) * 2} fill="#f0f9ff" opacity="0.85" />)}
        {zig(250, top + 60, 'z1')}{zig(250, top + 96, 'z2')}{zig(448, top + 60, 'z3')}{zig(448, top + 96, 'z4')}
      </g>
    );
    if (kind === 'crowd') return (
      <g>
        {[230, 268, 306, 344, 382, 420, 458].map((x, i) => person(x, g + (i % 2 ? 0 : 5), ['#8b5cf6', '#0891b2', '#c2570c', '#b7860b'][i % 4], i % 3 === 1, 0.82, ['#e3ac82', '#b87a4b', '#8a5530', '#d79c6c'][i % 4], ['#5a3418', '#241812', '#1c1410', '#a8672a'][i % 4], true))}
        {zig(240, top + 40, 'z1')}{zig(320, top + 30, 'z2')}{zig(400, top + 40, 'z3')}
      </g>
    );
    if (kind === 'hill') return (
      <g><path d={`M 190 ${g} C 260 ${top + 10}, 440 ${top + 10}, 510 ${g} Z`} fill="#1d5b45" /><path d={`M 190 ${g} C 260 ${top + 10}, 440 ${top + 10}, 510 ${g} Z`} fill={Art.fill.shade} stroke="#5fd6a4" strokeWidth="2.4" /><Art.Grass x={280} y={top + 72} w={150} n={5} /><Art.Grass x={236} y={top + 120} w={230} n={7} /></g>
    );
    return (
      <g>
        {[260, 420].map((x, i) => <Art.Bush key={i} x={x} y={g + 4} s={0.46} />)}
      </g>
    );
  };

  const lane = (p, i) => {
    const top = i * LANE_H;
    const night = sky === 'night';
    return (
      <g key={i}>
        <defs><clipPath id={`lane-${i}`}><rect x="0" y={top} width={W} height={LANE_H - 6} rx="12" /></clipPath></defs>
        <g clipPath={`url(#lane-${i})`}>
          <g transform={`translate(0, ${top})`}><Art.Sky w={W} h={LANE_H} time={night ? 'night' : 'day'} /></g>
          {night ? stars(top) : <Art.Sun x={600} y={top + 40} r={17} />}
          {night && i === 0 && <Art.Moon x={128} y={top + 34} r={14} />}
          <rect x="0" y={top + 160} width={W} height={LANE_H - 166} fill={night ? '#12392f' : '#23703f'} /><line x1="0" y1={top + 160} x2={W} y2={top + 160} stroke={night ? '#46a886' : '#7be38f'} strokeWidth="2" />
        </g>
        {between(p.between, top)}
        {person(76, top + 170, '#d9620f', false, 1)}
        {person(616, top + 166, '#2563eb', true, 0.7, '#b87a4b', '#241812')}
        <circle id={`sender-${i + 1}`} cx={hand(i).x} cy={hand(i).y} r="30" fill="rgba(251,191,36,0.10)" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5 4" />
      </g>
    );
  };

  const icon = key => {
    if (key === 'lantern') return (
      <g strokeLinejoin="round">
        <circle r="30" cy="-3" fill={Art.fill.glow} opacity="0.8" />
        <path d="M -10 -20 C -10 -36 10 -36 10 -20" fill="none" stroke="#cbd5e1" strokeWidth="2.6" />
        <path d="M -7 -24 H 7 L 13 -16 H -13 Z" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1.3" />
        <rect x="-11" y="-16" width="22" height="28" rx="6" fill="#fde9a8" fillOpacity="0.55" stroke="#fef3c7" strokeWidth="1.6" />
        <path d="M 0 -11 C 7 -2 5 7 0 7 C -5 7 -7 -2 0 -11 Z" fill="#f97316" /><path d="M 0 -4 C 3 1 3 6 0 6 C -3 6 -3 1 0 -4 Z" fill="#fef08a" />
        <rect x="-14" y="11" width="28" height="9" rx="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1.3" />
      </g>
    );
    if (key === 'lamp') return (
      <g strokeLinejoin="round">
        <circle cx="16" r="26" fill={Art.fill.glow} />
        <path d="M -12 10 L -18 24 M -4 10 L 2 24" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
        <rect x="-24" y="-13" width="32" height="26" rx="7" fill="#b4402f" /><rect x="-24" y="-13" width="32" height="26" rx="7" fill={Art.fill.shade} stroke="#fca5a5" strokeWidth="1.8" />
        <path d="M 7 -15 L 18 -21 L 18 21 L 7 15 Z" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.5" /><ellipse cx="18" rx="5" ry="21" fill="#fef9c3" stroke="#fff" strokeWidth="1.5" />
      </g>
    );
    if (key === 'flag') return <Drawn thing="flag" x={0} y={2} fontSize={48} textAnchor="middle" dominantBaseline="middle" lift />;
    if (key === 'sign') return (
      <g strokeLinejoin="round">
        <rect x="-3" y="-4" width="6" height="30" rx="2" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.2" />
        <rect x="-22" y="-27" width="44" height="27" rx="3" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.6" /><rect x="-18" y="-23" width="36" height="19" rx="1.5" fill="#e8dcc4" />
        <path d="M -12 -17 H 12 M -12 -10 H 6" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    );
    if (key === 'whistle') return (
      <g strokeLinejoin="round">
        <circle cx="21" cy="-14" r="5" fill="none" stroke="#cbd5e1" strokeWidth="2.4" />
        <path d="M -26 -11 H 6 A 14 14 0 1 1 -6 9 L -9 0 H -26 Z" fill={Art.fill.metal} stroke="#f8fafc" strokeWidth="1.8" />
        <path d="M -8 -10 L -2 -1 H -9 Z" fill="#1e293b" /><circle cx="7" cy="4" r="6" fill="#475569" stroke="#e2e8f0" strokeWidth="1.2" /><path d="M -23 -8 H -12" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      </g>
    );
    if (key === 'drum') return <Drawn thing="drum" x={0} y={0} fontSize={48} textAnchor="middle" dominantBaseline="middle" />;
    return (
      <g strokeLinejoin="round">
        <path d="M -28 -3 H -4 Q 12 -5 20 -21 L 20 21 Q 12 5 -4 3 H -28 Z" fill={Art.fill.gold} stroke="#fef3c7" strokeWidth="1.8" />
        <ellipse cx="20" rx="6" ry="21" fill="#7a4a08" stroke="#fef3c7" strokeWidth="1.8" /><path d="M -18 3 C -18 18 4 18 4 5" fill="none" stroke="#fbbf24" strokeWidth="3.4" />
        <rect x="-32" y="-5" width="6" height="10" rx="2" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.2" />
      </g>
    );
  };

  const device = key => {
    const at = where(key);
    const inTray = onSender.indexOf(key) < 0 && !(drag && drag.key === key && drag.x !== undefined);
    return (
      <g key={key} id={`dev-${key}`} transform={`translate(${at.x}, ${at.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => onDown(key, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
        <circle r="32" fill="transparent" />
        {icon(key)}
        {inTray && <text y="48" textAnchor="middle" fill="#e2e8f0" fontSize="15" fontWeight="600">{DEVICES[key].label}</text>}
      </g>
    );
  };

  return (
    <Panel title="Signal Across" caption={paths.length > 1 ? "Drag a thing from the box into each sender's hand." : "Drag a thing from the box into the sender's hand."}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {paths.map(lane)}
        <rect x="0" y={TRAY_Y} width={W} height="108" rx="12" fill="rgba(30,41,59,0.6)" stroke="#334155" strokeDasharray="5 5" />
        {tray.map(device)}
      </svg>
    </Panel>
  );
}
