function Display({ params, lumina }) {
  // A toy truck stands on a wooden floor in front of a spring pusher. The child drags the pusher's knob back (0-6
  // notches) and taps Let go: the truck rolls and stops. An empty truck rolls one floor plank per notch; a truck
  // carrying two blocks rolls half as far for the same pull (travel = pull x plank x 2 / (2 + blocks)).
  // The goal is computed from the pull that is set, so Check is right before Let go is tapped.
  // params.cars: [{ load: 0 | 1 | 2 | 3, box: plank number 2-5 }], 1-2 lanes.
  // params.pushes: how many times Let go can be tapped (0 = none, no number = as many as the child likes).
  const cars = (Array.isArray(params.cars) && params.cars.length ? params.cars : [{ load: 0, box: 2 }])
    .slice(0, 2)
    .map(c => ({
      load: Math.max(0, Math.min(3, Math.round(Number(c && c.load) || 0))),
      box: Math.max(2, Math.min(5, Math.round(Number(c && c.box) || 2))),
    }));
  const pushes = params.pushes === undefined || params.pushes === null ? Infinity : Math.max(0, Number(params.pushes) || 0);

  const MAXPULL = 6;
  const NOTCH = 22;
  const PLANK = 70;
  const W = 680;
  const LH = 200;
  const BTN_Y = cars.length * LH + 4;
  const H = BTN_Y + 66;
  const REAR0 = 214; // the truck's back bumper at rest
  const TRUCK_L = 88;
  const C0 = REAR0 + TRUCK_L / 2; // truck centre at rest
  const PLATE0 = REAR0 - 4; // the push plate at rest, touching the bumper
  const POST_X = 22;

  const [pull, setPull] = useState(() => cars.map(() => 0));
  const [rolled, setRolled] = useState(false);
  const [used, setUsed] = useState(0);
  const [held, setHeld] = useState(null);
  const svgRef = useRef(null);

  const travel = (p, load) => (p * PLANK * 2) / (2 + load);
  const stopX = i => C0 + travel(pull[i], cars[i].load);
  const boxX = i => C0 + cars[i].box * PLANK;
  const parked = i => Math.abs(stopX(i) - boxX(i)) < 18;
  const goalMet = cars.every((_, i) => parked(i));
  const locked = used >= pushes;
  const canLetGo = !locked && !rolled && pull.some(p => p > 0);

  const where = i => {
    const d = stopX(i) - boxX(i);
    if (Math.abs(d) < 18) return 'stopped in its parking box';
    return d < 0 ? 'stopped before its parking box' : 'rolled past its parking box';
  };
  const laneName = i => (cars.length === 1 ? 'the truck' : ['top truck', 'bottom truck'][i]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      trucks: cars.map((c, i) => ({
        truck: laneName(i),
        carries: c.load === 0 ? 'nothing' : `${c.load} wooden block${c.load === 1 ? '' : 's'}`,
        parkingBox: `plank ${c.box} from the truck`,
        pusherPulledBack: `${pull[i]} of ${MAXPULL} notches`,
        ...(rolled ? { afterLetGo: where(i) } : {}),
      })),
      letGo: pushes === Infinity ? 'as many tries as you like' : pushes === 0 ? 'no tries: Check judges the pull' : `${Math.max(0, pushes - used)} of ${pushes} left`,
    });
  }, [goalMet, pull, rolled, used]);

  const laneOf = i => ({ top: i * LH, floorY: i * LH + 150 });

  const grab = (i, e) => {
    if (locked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(i);
    if (rolled) setRolled(false);
  };
  const move = e => {
    if (held === null || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    const n = Math.max(0, Math.min(MAXPULL, Math.round((PLATE0 - p.x) / NOTCH)));
    setPull(prev => (prev[held] === n ? prev : prev.map((v, k) => (k === held ? n : v))));
  };
  const release = () => setHeld(null);
  const letGo = () => {
    if (!canLetGo) return;
    setRolled(true);
    setUsed(u => u + 1);
  };

  // ---------- pictures ----------
  const shade = (x, y, w, h, rx) => <rect x={x} y={y} width={w} height={h} rx={rx || 0} fill="url(#ppShade)" style={{ pointerEvents: 'none' }} />;
  // A solid block with a front face and a lighter top face offset up and to the right.
  const slab = (x, y, w, h, fill, d) => {
    const ex = 6 * (d == null ? 1 : d), ey = -5 * (d == null ? 1 : d);
    return <g>
      <path d={`M ${x} ${y} L ${x + ex} ${y + ey} L ${x + w + ex} ${y + ey} L ${x + w} ${y} Z`} fill={fill} />
      <path d={`M ${x} ${y} L ${x + ex} ${y + ey} L ${x + w + ex} ${y + ey} L ${x + w} ${y} Z`} fill="#fff" opacity="0.22" />
      <path d={`M ${x + w} ${y} L ${x + w + ex} ${y + ey} L ${x + w + ex} ${y + h + ey} L ${x + w} ${y + h} Z`} fill={fill} />
      <path d={`M ${x + w} ${y} L ${x + w + ex} ${y + ey} L ${x + w + ex} ${y + h + ey} L ${x + w} ${y + h} Z`} fill="#000" opacity="0.3" />
      <rect x={x} y={y} width={w} height={h} fill={fill} />
      {shade(x, y, w, h)}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#0b0f19" strokeOpacity="0.5" />
    </g>;
  };
  const wheel = (cx, cy, r) => <g>
    <circle cx={cx} cy={cy} r={r} fill="#18181b" />
    <circle cx={cx} cy={cy} r={r - 3} fill="#27272a" />
    <circle cx={cx} cy={cy} r={r * 0.5} fill="url(#ppChrome)" />
    {[0, 72, 144, 216, 288].map(a => <circle key={a} cx={cx + Math.cos(a * Math.PI / 180) * r * 0.3} cy={cy + Math.sin(a * Math.PI / 180) * r * 0.3} r="1.3" fill="#3f3f46" />)}
    <path d={`M ${cx - r + 2} ${cy - 3} A ${r - 2} ${r - 2} 0 0 1 ${cx - 3} ${cy - r + 2}`} fill="none" stroke="#a1a1aa" strokeOpacity="0.6" strokeWidth="1.6" />
  </g>;
  // The toy truck, drawn with its back bumper at x = 0 and its wheels on y = 0, facing right.
  const truck = load => <g>
    <ellipse cx={TRUCK_L / 2} cy="3" rx={TRUCK_L * 0.56} ry="6" fill="url(#ppShadow)" />
    {/* the open bed */}
    {slab(2, -34, 52, 20, '#dc2626')}
    <rect x="6" y="-31" width="44" height="3" fill="#7f1d1d" opacity="0.6" />
    {/* the cab */}
    {slab(54, -52, 26, 38, '#ef4444')}
    <path d="M 58 -48 H 74 L 78 -36 H 58 Z" fill="url(#ppGlass)" stroke="#0b0f19" strokeOpacity="0.5" />
    {slab(80, -30, 8, 16, '#ef4444', 0.6)}
    <rect x="84" y="-27" width="5" height="5" rx="1" fill="#fde68a" />
    <rect x="-2" y="-18" width="6" height="5" rx="1.5" fill="#94a3b8" />
    <rect x="84" y="-18" width="6" height="5" rx="1.5" fill="#94a3b8" />
    {/* wooden blocks in the bed */}
    {Array.from({ length: load }, (_, k) => {
      const bx = 6 + (k % 2) * 22, by = -34 - 20 - Math.floor(k / 2) * 21;
      return <g key={k}>{slab(bx, by, 20, 20, ['#d97706', '#b45309', '#ca8a04'][k % 3])}
        <rect x={bx + 4} y={by + 4} width="12" height="12" fill="none" stroke="#78350f" strokeOpacity="0.5" /></g>;
    })}
    {wheel(20, -9, 10)}
    {wheel(70, -9, 10)}
  </g>;

  const lane = (c, i) => {
    const { top, floorY } = laneOf(i);
    const plate = rolled ? PLATE0 : PLATE0 - pull[i] * NOTCH;
    const carX = (rolled ? stopX(i) : C0) - TRUCK_L / 2;
    const bx = boxX(i);
    const springLen = plate - (POST_X + 34);
    const coils = 7;
    const springPath = Array.from({ length: coils * 2 + 1 }, (_, k) => {
      const x = POST_X + 34 + (springLen * k) / (coils * 2);
      const y = floorY - 30 + (k === 0 || k === coils * 2 ? 0 : k % 2 ? -9 : 9);
      return `${k ? 'L' : 'M'} ${x.toFixed(1)} ${y}`;
    }).join(' ');
    return <g key={i}>
      {/* the wall and its baseboard */}
      <rect x="0" y={top} width={W} height={floorY - 26 - top} fill="url(#ppWall)" />
      {Array.from({ length: 17 }, (_, k) => <rect key={'wp' + k} x={k * 40 + 14} y={top} width="12" height={floorY - 40 - top} fill="#334155" opacity="0.28" />)}
      <rect x="0" y={top + 8} width={W} height="4" fill="#475569" opacity="0.5" />
      <rect x="0" y={floorY - 40} width={W} height="14" fill="#334155" />
      <rect x="0" y={floorY - 40} width={W} height="3" fill="#64748b" opacity="0.7" />
      {/* the floor: a top face of planks seen from above, and the front edge */}
      <path d={`M 0 ${floorY - 26} H ${W} L ${W} ${floorY} H 0 Z`} fill="#b7791f" />
      {Array.from({ length: 11 }, (_, k) => <line key={k} x1={C0 + (k - 2) * PLANK + PLANK / 2} y1={floorY - 26} x2={C0 + (k - 2) * PLANK + PLANK / 2 - 6} y2={floorY} stroke="#7c4a12" strokeWidth="1.5" opacity="0.7" />)}
      <line x1="0" y1={floorY - 13} x2={W} y2={floorY - 13} stroke="#7c4a12" strokeOpacity="0.35" />
      <rect x="0" y={floorY} width={W} height="20" fill="#7c4a12" />
      {shade(0, floorY, W, 20)}
      {/* the parking box: painted dashed lines on the floor and a P sign on the wall */}
      <path d={`M ${bx - 48} ${floorY - 2} L ${bx - 44} ${floorY - 25} H ${bx + 52} L ${bx + 48} ${floorY - 2} Z`} fill="rgba(255,255,255,0.06)" stroke="#f8fafc" strokeWidth="2.5" strokeDasharray="6 5" />
      <rect x={bx - 2} y={top + 46} width="4" height={floorY - 40 - top - 46} fill="#94a3b8" />
      <rect x={bx - 18} y={top + 14} width="36" height="36" rx="6" fill="#2563eb" stroke="#dbeafe" strokeWidth="2" />
      <text x={bx} y={top + 41} textAnchor="middle" fontSize="26" fontWeight="800" fill="#f8fafc">P</text>
      {/* notch marks on the floor behind the truck */}
      {Array.from({ length: MAXPULL + 1 }, (_, n) => <rect key={n} id={`notch-${i + 1}-${n}`} x={PLATE0 - n * NOTCH - 1.5} y={floorY - 10} width="3" height={n === 0 ? 10 : 7} fill="#fde68a" opacity="0.8" />)}
      {/* the pusher: a post, a spring and a push plate with a knob */}
      <ellipse cx={POST_X + 17} cy={floorY - 10} rx="24" ry="5" fill="url(#ppShadow)" />
      {slab(POST_X, floorY - 70, 30, 58, '#78716c')}
      <rect x={POST_X + 4} y={floorY - 64} width="22" height="4" fill="#a8a29e" opacity="0.6" />
      <line x1={POST_X + 30} y1={floorY - 30} x2={plate} y2={floorY - 30} stroke="#52525b" strokeWidth="3" />
      <path d={springPath} fill="none" stroke="url(#ppChrome)" strokeWidth="3.5" strokeLinejoin="round" />
      <g style={{ transform: `translateX(${plate}px)`, transition: rolled ? 'transform 0.15s ease-in' : 'none' }}>
        {slab(-8, floorY - 52, 8, 42, '#0ea5e9', 0.6)}
        <line x1="-4" y1={floorY - 52} x2="-4" y2={floorY - 82} stroke="#94a3b8" strokeWidth="4" />
        <g id={`knob-${i + 1}`} onPointerDown={e => grab(i, e)} onPointerUp={release} onPointerCancel={release}
          style={{ cursor: locked ? 'default' : 'grab', touchAction: 'none' }}>
          <circle cx="-4" cy={floorY - 92} r="28" fill="transparent" />
          <circle cx="-4" cy={floorY - 92} r="17" fill="#fbbf24" stroke="#92400e" strokeWidth="2" opacity={locked ? 0.55 : 1} />
          <circle cx="-4" cy={floorY - 92} r="17" fill="url(#ppBall)" opacity={locked ? 0.4 : 0.8} />
        </g>
      </g>
      {/* the truck */}
      <g style={{ transform: `translate(${carX}px, ${floorY - 13}px)`, transition: rolled ? 'transform 1.5s cubic-bezier(.15,.75,.3,1) 0.12s' : 'none' }}>
        {truck(c.load)}
      </g>
    </g>;
  };

  return (
    <Panel title="Push to Park" caption="Drag the yellow knob back. Tap Let go to push the truck.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={release}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ppShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.04" />
            <stop offset="0.8" stopColor="#000" stopOpacity="0.14" />
            <stop offset="1" stopColor="#000" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id="ppWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0f172a" />
            <stop offset="1" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="ppChrome" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#52525b" />
            <stop offset="0.4" stopColor="#f4f4f5" />
            <stop offset="1" stopColor="#71717a" />
          </linearGradient>
          <linearGradient id="ppGlass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e0f2fe" />
            <stop offset="0.5" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#0c4a6e" />
          </linearGradient>
          <radialGradient id="ppBall" cx="0.35" cy="0.3" r="0.7">
            <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </radialGradient>
          <radialGradient id="ppShadow">
            <stop offset="0" stopColor="#000" stopOpacity="0.6" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        {cars.map(lane)}
        {!locked && (
          <g id="letgo" onClick={letGo} opacity={canLetGo ? 1 : 0.35} style={{ cursor: canLetGo ? 'pointer' : 'default' }}>
            <rect x="274" y={BTN_Y} width="132" height="54" rx="14" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="340" y={BTN_Y + 35} textAnchor="middle" fontSize="21" fontWeight="700" fill="#e2e8f0">Let go</text>
          </g>
        )}
      </svg>
    </Panel>
  );
}
