function Display({ params, lumina }) {
  // One or two engines, each in its own row, seen from the side. An engine: a cylinder with a piston, a rod from the
  // piston whose free end carries a pin, a flywheel with holes along one spoke, and a belt from the wheel to a machine
  // (the load). The child drags the pin into a hole. A hole's distance from the centre is how hard the piston's push
  // turns the wheel; the piston must travel twice that distance, and the cylinder's length limits its travel.
  // Done when distance >= the machine's load and 2 x distance <= the cylinder's travel.
  // params.engines: [{ machine: 'fan' | 'saw' | 'crusher', cylinder: 'short' | 'mid' | 'long' }], 1-2 of them.
  // params.holes: hole keys ('centre' | 'near' | 'far' | 'rim'). params.testRun: a tap on a piston fires that engine.
  const MACHINES = {
    fan: { load: 1, name: 'a light fan', label: 'fan', r: 40 },
    saw: { load: 2, name: 'a saw', label: 'saw', r: 40 },
    crusher: { load: 3, name: 'a heavy rock crusher', label: 'rock crusher', r: 52 },
  };
  const CYLINDERS = {
    short: { travel: 2, name: 'short cylinder' },
    mid: { travel: 4, name: 'middle-length cylinder' },
    long: { travel: 6, name: 'long cylinder' },
  };
  const HOLES = {
    centre: { d: 0, name: 'the hole at the centre of the wheel' },
    near: { d: 1, name: 'the hole nearest the centre' },
    far: { d: 2, name: 'the hole halfway out' },
    rim: { d: 3, name: 'the hole at the rim' },
  };

  const engines = (Array.isArray(params.engines) && params.engines.length ? params.engines : [{ machine: 'fan', cylinder: 'long' }])
    .slice(0, 2)
    .map(e => ({
      machine: e && MACHINES[e.machine] ? e.machine : 'fan',
      cylinder: e && CYLINDERS[e.cylinder] ? e.cylinder : 'long',
    }));
  const holes = (Array.isArray(params.holes) ? params.holes : ['centre', 'near', 'rim']).filter(k => HOLES[k]).slice(0, 4);
  const testRun = params.testRun === true;

  const [pinIn, setPinIn] = useState(() => engines.map(() => null));
  const [theta, setTheta] = useState(() => engines.map(() => 0)); // wheel angle in degrees, clockwise
  const [shove, setShove] = useState(() => engines.map(() => 0)); // piston shudder when the wheel cannot turn
  const [drag, setDrag] = useState(null); // { i, x, y } in row coordinates
  const dragRef = useRef(null);
  const rafRef = useRef({});
  const svgRef = useRef(null);

  const works = i => {
    const k = pinIn[i];
    if (!k) return false;
    return HOLES[k].d >= MACHINES[engines[i].machine].load && 2 * HOLES[k].d <= CYLINDERS[engines[i].cylinder].travel;
  };
  const goalMet = engines.every((_, i) => works(i));
  const engineName = i => (engines.length === 1 ? 'the engine' : ['top engine', 'bottom engine'][i]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      engines: engines.map((e, i) => ({
        engine: engineName(i),
        cylinder: CYLINDERS[e.cylinder].name,
        machine: MACHINES[e.machine].name,
        rodPinIn: pinIn[i] ? HOLES[pinIn[i]].name : 'no hole',
      })),
      holesInEachWheel: holes.map(k => HOLES[k].name),
      testRun: testRun ? 'tapping a piston fires that engine' : 'no test run',
    });
  }, [goalMet, pinIn]);
  useEffect(() => () => { Object.values(rafRef.current).forEach(id => cancelAnimationFrame(id)); }, []);

  // ---------- layout (row coordinates) ----------
  const W = 680, RH = 246, H = engines.length * RH + 4;
  const C = { x: 350, y: 112 }, U = 30, WHEEL_R = 104, ROD = 230, MID = C.x - ROD; // MID: the piston at half stroke
  const M = { x: 582, y: C.y };
  const REST = { x: C.x - 40, y: C.y + 112 };
  const bounds = i => {
    const half = CYLINDERS[engines[i].cylinder].travel * (U / 2);
    return { min: MID - half, max: MID + half };
  };
  const holeAt = (k, deg) => {
    const a = (deg * Math.PI) / 180, r = HOLES[k].d * U;
    return { x: C.x + r * Math.sin(a), y: C.y - r * Math.cos(a) };
  };
  const pistonFor = p => p.x - Math.sqrt(Math.max(ROD * ROD - (p.y - C.y) * (p.y - C.y), 0));
  // Where the pin and the piston are: the pin in its hole, at rest under the wheel, or held by the child. A held pin
  // stays one rod length from the piston, and the piston stays inside its cylinder.
  const pose = i => {
    if (drag && drag.i === i && drag.x !== undefined) {
      const b = bounds(i);
      const px = Math.min(b.max, Math.max(b.min, pistonFor(drag)));
      const vx = drag.x - px, vy = drag.y - C.y, len = Math.hypot(vx, vy) || 1;
      return { pin: { x: px + (vx * ROD) / len, y: C.y + (vy * ROD) / len }, px };
    }
    const pin = pinIn[i] ? holeAt(pinIn[i], theta[i]) : REST;
    return { pin, px: pistonFor(pin) + shove[i] };
  };

  // ---------- the engine runs ----------
  const stop = i => {
    if (rafRef.current[i]) cancelAnimationFrame(rafRef.current[i]);
    rafRef.current[i] = 0;
    setTheta(prev => prev.map((t, j) => (j === i ? 0 : t)));
    setShove(prev => prev.map((s, j) => (j === i ? 0 : s)));
  };
  const fire = i => {
    stop(i);
    const k = pinIn[i], d = k ? HOLES[k].d : 0;
    const kind = d === 0 ? 'shove' : d < MACHINES[engines[i].machine].load ? 'rock' : 2 * d > CYLINDERS[engines[i].cylinder].travel ? 'jam' : 'turn';
    const b = bounds(i);
    const t0 = performance.now();
    const step = now => {
      const t = (now - t0) / 1000;
      let th = 0, sh = 0, more = true;
      if (kind === 'turn') {
        const u = Math.min(t / 2.6, 1);
        th = 720 * (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));
        if (u >= 1) { th = 0; more = false; }
      } else if (kind === 'rock') {
        const u = Math.min(t / 1.2, 1);
        th = 16 * Math.sin(u * Math.PI * 4) * (1 - u);
        if (u >= 1) { th = 0; more = false; }
      } else if (kind === 'jam') {
        th = t * 120;
        // The wheel turns until the piston reaches the end of its cylinder, and stays there.
        while (th > 0 && pistonFor(holeAt(k, th)) > b.max) th -= 0.5;
        if (th < t * 120) more = false;
      } else {
        const u = Math.min(t / 0.9, 1);
        sh = 4 * Math.sin(u * Math.PI * 6) * (1 - u);
        if (u >= 1) { sh = 0; more = false; }
      }
      setTheta(prev => prev.map((x, j) => (j === i ? th : x)));
      setShove(prev => prev.map((x, j) => (j === i ? sh : x)));
      rafRef.current[i] = more ? requestAnimationFrame(step) : 0;
    };
    rafRef.current[i] = requestAnimationFrame(step);
  };

  // ---------- dragging the pin ----------
  const rowPoint = (i, e) => {
    const pt = svgPoint(svgRef.current, e);
    return { x: pt.x, y: pt.y - i * RH };
  };
  const onDown = (i, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stop(i);
    const pt = rowPoint(i, e);
    dragRef.current = { i, sx: pt.x, sy: pt.y, moved: false };
    setDrag({ i });
  };
  const onMove = e => {
    const d = dragRef.current;
    if (!d || !svgRef.current) return;
    const pt = rowPoint(d.i, e);
    if (Math.hypot(pt.x - d.sx, pt.y - d.sy) > 6) d.moved = true;
    if (d.moved) setDrag({ i: d.i, x: pt.x, y: pt.y });
  };
  const onUp = e => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d || !d.moved || !svgRef.current) return;
    const pt = rowPoint(d.i, e);
    let key = null, best = 40;
    holes.forEach(k => {
      const h = holeAt(k, 0);
      const dist = Math.hypot(h.x - pt.x, h.y - pt.y);
      if (dist < best) { best = dist; key = k; }
    });
    setPinIn(prev => prev.map((k, j) => (j === d.i ? key : k)));
  };

  // ---------- pictures ----------
  const machinePic = (kind, deg) => {
    const r = MACHINES[kind].r;
    if (kind === 'fan') return (
      <g transform={`rotate(${deg})`}>
        {[0, 120, 240].map(a => <ellipse key={a} cx="0" cy={-r / 2 - 4} rx="10" ry={r / 2} fill="#2784b8" stroke="#a5e3ff" strokeWidth="2" transform={`rotate(${a})`} />)}
      </g>
    );
    if (kind === 'saw') return (
      <g transform={`rotate(${deg})`}>
        {Array.from({ length: 12 }, (_, s) => <path key={s} d={`M -7 ${-r + 4} L 0 ${-r - 7} L 7 ${-r + 4} Z`} fill="#dbe5f5" transform={`rotate(${s * 30})`} />)}
        <circle r={r - 2} fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.6" />
        <line x1="0" y1={-r + 8} x2="0" y2={r - 8} stroke="#94a3b8" strokeWidth="3" />
      </g>
    );
    return (
      <g transform={`rotate(${deg})`}>
        <circle r={r} fill="#4a4f5c" stroke="#aab3c4" strokeWidth="5" /><circle r={r - 3} fill={Art.fill.sheen} />
        {[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cx="0" cy={-r + 15} r="8" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.2" transform={`rotate(${a})`} />)}
      </g>
    );
  };

  const row = (e, i) => {
    const m = MACHINES[e.machine];
    const b = bounds(i);
    const { pin, px } = pose(i);
    const held = drag && drag.i === i;
    return (
      <g key={i} transform={`translate(0, ${i * RH})`}>
        <rect x="3" y="3" width={W - 6} height={RH - 6} rx="12" fill="#0d1730" /><path d={`M 8 ${RH - 12} H ${W - 8}`} stroke="#8ea3c7" strokeOpacity="0.6" strokeWidth="2" />
        {/* the machine and its belt */}
        <g transform={`translate(${M.x}, ${M.y})`}>{machinePic(e.machine, theta[i] * 2)}</g>
        <line x1={C.x} y1={C.y - WHEEL_R + 2} x2={M.x} y2={M.y - 15} stroke="#d9a066" strokeWidth="7" /><line x1={C.x} y1={C.y - WHEEL_R + 2} x2={M.x} y2={M.y - 15} stroke="#6b3e1e" strokeWidth="4" />
        <line x1={C.x} y1={C.y + WHEEL_R - 2} x2={M.x} y2={M.y + 15} stroke="#d9a066" strokeWidth="7" /><line x1={C.x} y1={C.y + WHEEL_R - 2} x2={M.x} y2={M.y + 15} stroke="#6b3e1e" strokeWidth="4" />
        <circle cx={M.x} cy={M.y} r="16" fill={Art.fill.metal} stroke="#6b3e1e" strokeWidth="4" /><circle cx={M.x} cy={M.y} r="5" fill="#1e293b" />
        <rect x={M.x - 66} y={RH - 62} width="132" height="30" rx="15" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
        <text x={M.x} y={RH - 42} textAnchor="middle" fontSize="16" fill="#e2e8f0">{m.label}</text>
        {/* the flywheel: its holes sit along one spoke and turn with it */}
        <g transform={`rotate(${theta[i]}, ${C.x}, ${C.y})`}>
          <circle cx={C.x} cy={C.y} r={WHEEL_R} fill="#17233d" stroke="#dbe5f5" strokeWidth="2" /><circle cx={C.x} cy={C.y} r={WHEEL_R - 8} fill="none" stroke="#64748b" strokeWidth="14" /><circle cx={C.x} cy={C.y} r={WHEEL_R - 15.5} fill="none" stroke="#aab7cd" strokeWidth="1.4" />
          {[60, 120, 180, 240, 300].map(a => <line key={a} x1={C.x} y1={C.y} x2={C.x} y2={C.y - WHEEL_R + 4} stroke="#64748b" strokeWidth="8" transform={`rotate(${a}, ${C.x}, ${C.y})`} />)}
          <line x1={C.x} y1={C.y} x2={C.x} y2={C.y - WHEEL_R + 4} stroke="#aab7cd" strokeWidth="19" strokeLinecap="round" /><line x1={C.x} y1={C.y} x2={C.x} y2={C.y - WHEEL_R + 4} stroke="#5b6b88" strokeWidth="16" strokeLinecap="round" />
          {holes.map(k => {
            const h = holeAt(k, 0);
            return <circle key={k} id={`hole-${i + 1}-${k}`} cx={h.x} cy={h.y} r="10" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 3" />;
          })}
        </g>
        {/* the cylinder, drawn to the length of travel it allows, and its piston */}
        <rect x={b.min - 16} y={C.y - 26} width={b.max - b.min + 32} height="52" rx="6" fill="#10203c" stroke="#aab7cd" strokeWidth="4" />
        <rect x={b.min - 30} y={C.y - 34} width="14" height="68" rx="4" fill={Art.fill.metal} stroke="#dbe5f5" strokeWidth="1.6" />
        <rect x={b.min - 22} y={C.y + 26} width="12" height="74" fill="#475569" stroke="#8ea3c7" strokeWidth="1.2" />
        <rect x={b.max + 6} y={C.y + 26} width="12" height="74" fill="#475569" stroke="#8ea3c7" strokeWidth="1.2" />
        <g id={`piston-${i + 1}`} onClick={() => { if (testRun) fire(i); }} style={{ cursor: testRun ? 'pointer' : 'default' }}>
          <rect x={px - 24} y={C.y - 24} width="48" height="48" fill="transparent" />
          <rect x={px - 12} y={C.y - 21} width="24" height="42" rx="4" fill="#b9770d" stroke="#ffd766" strokeWidth="1.8" /><path d={`M ${px - 6} ${C.y - 20} V ${C.y + 20} M ${px + 6} ${C.y - 20} V ${C.y + 20}`} stroke="#5b3706" strokeWidth="2" />
        </g>
        <line x1={px} y1={C.y} x2={pin.x} y2={pin.y} stroke="#f1f5f9" strokeWidth="11" strokeLinecap="round" style={{ pointerEvents: 'none' }} /><line x1={px} y1={C.y} x2={pin.x} y2={pin.y} stroke="#76849c" strokeWidth="8" strokeLinecap="round" style={{ pointerEvents: 'none' }} />
        <circle cx={px} cy={C.y} r="5" fill="#64748b" style={{ pointerEvents: 'none' }} />
        <g id={`pin-${i + 1}`} transform={`translate(${pin.x}, ${pin.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
          onPointerDown={ev => onDown(i, ev)} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}>
          <circle r="24" fill="transparent" />
          <circle r="12" fill={held ? '#67e8f9' : '#22d3ee'} stroke="#0e7490" strokeWidth="3" />
        </g>
      </g>
    );
  };

  return (
    <Panel title="Engine Shed" caption={testRun ? 'Drag the pin on the end of the rod into a hole in the wheel. Tap the piston to fire the engine.' : 'Drag the pin on the end of a rod into a hole in its wheel.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {engines.map(row)}
      </svg>
    </Panel>
  );
}
