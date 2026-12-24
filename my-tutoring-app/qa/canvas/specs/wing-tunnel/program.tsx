function Display({ params, lumina }) {
  // A wing cross-section in a wind tunnel, on a rail, with a basket of blocks hanging under it. The child tilts the
  // wing (drag its back edge), curves it (drag the dot on top) and sets the fan (drag the fan lever), then taps
  // Wind. Lift = speed x speed x (0.1 x tilt in degrees + 0.4 x curve), and past 15 degrees the air tears off the top
  // (a stall) and lift falls to a third. The wing rises up the rail when lift is at least the load.
  // params.load: lift needed (2 per block in the basket); params.fan: starting fan setting 1-4;
  // params.fanLocked: the fan cannot be changed; params.tilt / params.curve: starting wing; params.tests: Wind taps
  // (0 = no Wind button, the child decides with no test; -1 = any number).
  const load = typeof params?.load === 'number' ? params.load : 4;
  const fan0 = Number.isInteger(params?.fan) ? params.fan : 3;
  const fanLocked = params?.fanLocked === true;
  const tests = Number.isInteger(params?.tests) ? params.tests : -1;

  const W = 680, H = 500, CX = 360, CY = 270, CHORD = 220;
  const [tilt, setTilt] = useState(Number.isInteger(params?.tilt) ? params.tilt : 0);
  const [curve, setCurve] = useState(Number.isInteger(params?.curve) ? params.curve : 0);
  const [fan, setFan] = useState(fan0);
  const [run, setRun] = useState(null); // { rose, stall }
  const [t, setT] = useState(0);
  const [used, setUsed] = useState(0);
  const [phase, setPhase] = useState(0);

  const STALL = 15;
  const lift = (a, c, v) => {
    const cl = 0.1 * Math.min(a, STALL) + 0.4 * c;
    return v * v * (a > STALL ? cl / 3 : cl);
  };
  const L = lift(tilt, curve, fan);
  const rises = L >= load - 1e-9;
  const stall = tilt > STALL;
  const left = tests < 0 ? null : Math.max(0, tests - used);

  const changed = () => { setRun(null); setT(0); };
  const rad = (d) => (d * Math.PI) / 180;
  // Wing frame: x along the chord from the nose (-CHORD/2) to the back edge (+CHORD/2); nose up = positive tilt.
  const lift0 = run && run.rose ? -90 * t : 0;
  const toScreen = (x, y) => {
    const a = rad(tilt);
    return { x: CX + x * Math.cos(a) + y * Math.sin(a), y: CY + lift0 + x * Math.sin(a) - y * Math.cos(a) };
  };

  const wingPath = () => {
    const pts = [];
    const N = 24;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = -CHORD / 2 + u * CHORD;
      const camber = curve * 9 * Math.sin(Math.PI * u);
      const thick = 15 * Math.sqrt(u) * (1 - u) * 1.6;
      pts.push(toScreen(x, camber + thick));
    }
    for (let i = N; i >= 0; i--) {
      const u = i / N, x = -CHORD / 2 + u * CHORD;
      const camber = curve * 9 * Math.sin(Math.PI * u);
      const thick = 15 * Math.sqrt(u) * (1 - u) * 0.6;
      pts.push(toScreen(x, camber - thick));
    }
    return 'M ' + pts.map((p) => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' L ') + ' Z';
  };

  const wind = () => {
    if (left === 0) return;
    setUsed((u) => u + 1);
    setRun({ rose: rises, stall });
    let s = 0;
    const id = setInterval(() => { s = Math.min(1, s + 0.06); setT(s); setPhase((p) => p + 1); if (s >= 1) clearInterval(id); }, 40);
  };

  useEffect(() => {
    // The build is judged, not the test run: a child sure of the build can Check without testing (USER 11-18).
    const met = rises && (tests <= 0 || !!run || left > 0);
    lumina.goal(met);
    const s = {
      view: 'a wing seen from the side in a wind tunnel, wind blowing from the left, a basket of blocks hanging under the wing, the wing on an up-and-down rail',
      basketBlocks: Math.round(load / 2),
      wingTilt: tilt === 0 ? 'level' : (tilt > 0 ? 'front edge up ' + tilt + ' degrees' : 'front edge down ' + -tilt + ' degrees'),
      wingCurve: ['flat', 'a little curved on top', 'curved on top', 'very curved on top'][curve],
      fanSetting: fan + ' of 4',
    };
    if (run) {
      s.afterWind = run.rose ? 'the wing rose up the rail with the basket' : 'the wing stayed down on its stand';
      if (run.stall) s.air = 'the air swirls off the back of the wing instead of following its top';
    }
    if (left !== null) s.windRunsLeft = left;
    lumina.scene(s);
  }, [tilt, curve, fan, run]);

  const setTiltFrom = (p) => {
    const a = (Math.atan2(-(p.y - CY), p.x - CX) * 180) / Math.PI; // back edge angle, up = positive
    const tiltWanted = Math.round(-a / 5) * 5;
    setTilt(Math.max(-10, Math.min(25, tiltWanted)));
    changed();
  };
  const setCurveFrom = (p) => {
    const up = (CY - p.y) / Math.cos(rad(tilt));
    setCurve(Math.max(0, Math.min(3, Math.round((up - 22) / 14))));
    changed();
  };
  const FAN_X = 70, FAN_TOP = 200, FAN_STEP = 50;
  const fanY = (v) => FAN_TOP + (4 - v) * FAN_STEP;
  const setFanFrom = (p) => { if (fanLocked) return; setFan(Math.max(1, Math.min(4, 4 - Math.round((p.y - FAN_TOP) / FAN_STEP)))); changed(); };

  const back = toScreen(CHORD / 2, 0);
  const curveDot = toScreen(0, 22 + curve * 14);
  const stream = (k) => {
    const y0 = 130 + k * 44;
    const flowing = run && t > 0;
    const off = flowing ? (phase * 6) % 24 : 0;
    // Air passing near the wing is turned down behind it, more when the wing lifts more; a stall breaks it up.
    const near = Math.max(0, 1 - Math.abs(y0 - CY) / 140);
    const down = run && !run.stall ? Math.min(40, lift(tilt, curve, fan) * 1.2) * near : 0;
    const d = 'M 130 ' + y0 + ' L ' + (CX - CHORD / 2 - 10) + ' ' + y0 + ' Q ' + CX + ' ' + (y0 - near * 14) + ' ' + (CX + CHORD / 2 + 20) + ' ' + (y0 + down * 0.6) + ' L 660 ' + (y0 + down);
    return <path key={k} d={d} fill="none" stroke="#22d3ee" strokeOpacity={flowing ? 0.6 : 0.18} strokeWidth="2" strokeDasharray="12 12" strokeDashoffset={-off} pointerEvents="none" />;
  };
  const swirls = run && run.stall && t > 0.2 ? [0, 1, 2].map((k) => {
    const p = toScreen(CHORD / 2 + 26 + k * 40, 16 + (k % 2) * 10);
    return <circle key={k} cx={p.x} cy={p.y} r={10 + k * 3} fill="none" stroke="#22d3ee" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="20 6" transform={'rotate(' + phase * 20 + ' ' + p.x + ' ' + p.y + ')'} />;
  }) : null;

  const blocks = Math.round(load / 2);
  const basketY = CY + lift0 + 70;
  const anchors = [];
  for (let a = -10; a <= 25; a += 5) {
    const r = CHORD / 2;
    anchors.push(<circle key={'a' + a} id={'tilt-' + (a < 0 ? 'm' + -a : a)} cx={CX + r * Math.cos(rad(a))} cy={CY + r * Math.sin(rad(a))} r="1" fill="transparent" pointerEvents="none" />);
  }
  for (let c = 0; c <= 3; c++) {
    const p = toScreen(0, 22 + c * 14);
    anchors.push(<circle key={'c' + c} id={'curve-' + c} cx={p.x} cy={p.y} r="1" fill="transparent" pointerEvents="none" />);
  }
  for (let v = 1; v <= 4; v++) anchors.push(<circle key={'f' + v} id={'fan-' + v} cx={FAN_X} cy={fanY(v)} r="1" fill="transparent" pointerEvents="none" />);

  return (
    <Panel title="Wind Tunnel" caption={'Drag the back edge to tilt the wing, the dot on top to curve it' + (fanLocked ? '.' : ', and the lever to set the fan.') + (tests !== 0 ? ' Tap Wind.' : '')}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        <rect x="120" y="96" width="550" height="360" rx="16" fill="#0d1730" stroke="#a5c4e8" strokeWidth="2.5" /><path d="M 210 98 V 454 M 580 98 V 454" stroke="#a5c4e8" strokeOpacity="0.16" strokeWidth="5" />{[96, 456].map(y => <g key={y}><rect x="120" y={y - 6} width="550" height="12" rx="4" fill={Art.fill.metal} stroke="#dbe5f5" strokeWidth="1" />{[150, 270, 450, 570, 645].map(x => <circle key={x} cx={x} cy={y} r="2.4" fill="#334155" />)}</g>)}
        {[0, 1, 2, 3, 4, 5, 6].map(stream)}

        <line x1={CX} y1="110" x2={CX} y2="440" stroke="#8ea3c7" strokeWidth="8" /><line x1={CX} y1="110" x2={CX} y2="440" stroke="#3b4a66" strokeWidth="5" />
        <rect x={CX - 40} y={CY + 96} width="80" height="12" rx="4" fill={Art.fill.metal} stroke="#dbe5f5" strokeWidth="1.2" />
        <line x1={CX} y1={CY + lift0} x2={CX} y2={basketY} stroke="#94a3b8" strokeWidth="2" />
        <path d={'M ' + (CX - 46) + ' ' + basketY + ' L ' + (CX + 46) + ' ' + basketY + ' L ' + (CX + 36) + ' ' + (basketY + 34) + ' L ' + (CX - 36) + ' ' + (basketY + 34) + ' Z'} fill="#5b3212" stroke="#f0b574" strokeWidth="2" /><path d={'M ' + (CX - 41) + ' ' + (basketY + 17) + ' H ' + (CX + 41) + ' M ' + (CX - 38) + ' ' + (basketY + 27) + ' H ' + (CX + 38)} stroke="#c98d5c" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="7 4" />
        {Array.from({ length: blocks }, (_, k) => (
          <rect key={k} x={CX - 40 + (k % 8) * 10} y={basketY + 4 + Math.floor(k / 8) * 12} width="9" height="10" rx="1" fill="#aab7cd" stroke="#1e293b" strokeWidth="1.2" />
        ))}

        <path d={wingPath()} fill="#9fb0ca" stroke="#f1f5f9" strokeWidth="2" strokeLinejoin="round" /><path d={wingPath()} fill={Art.fill.shade} opacity="0.8" />{[-60, -10, 45].map(x => { const p = toScreen(x, 3 + curve * 4); return <circle key={x} cx={p.x} cy={p.y} r="1.8" fill="#475569" />; })}
        {swirls}

        <rect x={FAN_X - 44} y="110" width="88" height="330" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <g transform={`translate(${FAN_X} 134)`}>
          <circle r="22" fill="#0f1b33" stroke="#cbd5e1" strokeWidth="2.4" />
          {[0, 90, 180, 270].map(a => <path key={a} d="M 0 0 C -9 -5 -8 -18 1 -19 C 7 -18 6 -8 0 0 Z" fill="#2784b8" stroke="#a5e3ff" strokeWidth="1.1" transform={`rotate(${a + (run ? phase * 24 : 0)})`} />)}
          <circle r="13" fill="none" stroke="#e2e8f0" strokeOpacity="0.3" /><circle r="4" fill={Art.fill.metal} stroke="#f1f5f9" />
        </g>
        <line x1={FAN_X} y1={fanY(4)} x2={FAN_X} y2={fanY(1)} stroke="#475569" strokeWidth="6" strokeLinecap="round" />
        {[1, 2, 3, 4].map((v) => (
          <text key={v} x={FAN_X + 30} y={fanY(v) + 5} fill="#94a3b8" fontSize="14" textAnchor="middle">{v}</text>
        ))}
        <text x={FAN_X} y="430" fill="#cbd5e1" fontSize="14" fontWeight="600" textAnchor="middle">fan</text>

        {anchors}

        {fanLocked
          ? <rect x={FAN_X - 16} y={fanY(fan) - 10} width="32" height="20" rx="6" fill="#64748b" />
          : (
            <Handle id="fan" x={FAN_X} y={fanY(fan)} r={22} onDrag={setFanFrom} onDrop={setFanFrom}>
              <rect x="-18" y="-12" width="36" height="24" rx="7" fill="#22d3ee" stroke="#0f172a" strokeWidth="2" />
            </Handle>
          )}
        <Handle id="tilt" x={back.x} y={back.y} r={22} onDrag={setTiltFrom} onDrop={setTiltFrom}>
          <circle r="11" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
        </Handle>
        <Handle id="curve" x={curveDot.x} y={curveDot.y} r={22} onDrag={setCurveFrom} onDrop={setCurveFrom}>
          <circle r="10" fill="#f472b6" stroke="#0f172a" strokeWidth="2" />
        </Handle>

        {tests !== 0 && (
          <g id="wind" onClick={wind} style={{ cursor: left === 0 ? 'default' : 'pointer' }} opacity={left === 0 ? 0.35 : 1}>
            <rect x="556" y="22" width="108" height="48" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="610" y="52" fill="#e2e8f0" fontSize="18" fontWeight="700" textAnchor="middle">Wind</text>
          </g>
        )}
      </svg>
    </Panel>
  );
}
