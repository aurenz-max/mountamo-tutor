function Display({ params, lumina }) {
  // Gear Train (grades 3-5, science of simple machines): an open build on a pegboard. A motor gear is fixed on the
  // left and an output shaft on the right drives a machine through a belt (same way, same speed). The child puts
  // small (8 teeth), medium (16) and large (24) gears on any pegs. Radii count in peg spacings, in step with the teeth:
  // small 1, medium 2, large 3 (8 teeth for each spacing of radius, so every pair of gears has the same tooth size).
  // The rule, judged in code from the build: two gears mesh when their centres are exactly the sum of their radii
  // apart (rims touch: along a row, a column, or a 3-4-5 slant); closer than that they overlap and cannot be placed;
  // farther they do not touch. Turning spreads from the motor along meshes, and each mesh flips the direction. A loop
  // that would make a gear turn both ways locks the whole train (it jams). Every turning gear has the same rim speed,
  // so a gear turns at motor speed x (motor teeth / its teeth): idlers in between change the direction, never the
  // speed. The Run test spins everything at those speeds; Check judges the build, never whether Run was tapped.
  // params.motor: 'small'|'medium'|'large' (motor gear). params.motorPeg, params.outPeg: [col, row]. params.output:
  // a gear kind fixed on the output shaft, or absent/null for an empty shaft the child fills. params.machine:
  // 'fan'|'carousel'|'saw'. params.dir: 'any'|'same'|'opposite' (output turning vs the motor). params.speed:
  // 'any'|'faster'|'slower'|a number (exact times the motor's speed).
  const W = 680, H = 560, P = 22, COLS = 23, ROWS = 11, X0 = 40, YB = 312;
  const R = { small: 1, medium: 2, large: 3 }, TEETH = { small: 8, medium: 16, large: 24 };
  const NAME = { small: 'Small', medium: 'Medium', large: 'Large' };
  const KINDS = ['small', 'medium', 'large'];
  const kindOr = (k, d) => (KINDS.includes(k) ? k : d);
  const motorKind = kindOr(params.motor, 'medium');
  const pegOf = (v, d) => (Array.isArray(v) && v.length === 2 ? [Number(v[0]), Number(v[1])] : d);
  const motorPeg = pegOf(params.motorPeg, [3, 5]);
  const outPeg = pegOf(params.outPeg, [19, 5]);
  const fixedOut = params.output == null ? null : kindOr(params.output, null);
  const machine = ['fan', 'carousel', 'saw'].includes(params.machine) ? params.machine : 'fan';
  const wantDir = ['same', 'opposite'].includes(params.dir) ? params.dir : 'any';
  const wantSpeed = params.speed == null ? 'any' : params.speed;
  const MAXG = Number(params.max) || 10;

  const px = (c) => X0 + c * P, py = (r) => YB - r * P;
  const svgRef = useRef(null);
  const seq = useRef(0);
  const [gears, setGears] = useState([]);
  const [drag, setDrag] = useState(null);
  const [picked, setPicked] = useState(null);
  const [run, setRun] = useState(null);
  const raf = useRef(0);

  // Every gear on the board: the motor, the fixed output (if any), then the child's.
  const motor = { id: 'motor', kind: motorKind, c: motorPeg[0], r: motorPeg[1], role: 'motor' };
  const all = [motor].concat(fixedOut ? [{ id: 'output', kind: fixedOut, c: outPeg[0], r: outPeg[1], role: 'output' }] : [])
    .concat(gears.map((g) => Object.assign({}, g, { role: !fixedOut && g.c === outPeg[0] && g.r === outPeg[1] ? 'output' : null })));
  const dist = (a, b) => Math.hypot(a.c - b.c, a.r - b.r);
  // A gear may sit at (c, r) when it stays on the plate, overlaps no other gear and does not cover a shaft off-centre.
  const legal = (kind, c, r, skip) => {
    const rr = R[kind];
    if (c - rr < 0 || c + rr > COLS - 1 || r - rr < 0 || r + rr > ROWS - 1) return false;
    if (!fixedOut && !(c === outPeg[0] && r === outPeg[1]) && Math.hypot(c - outPeg[0], r - outPeg[1]) < rr + 0.5) return false;
    return !all.some((g) => g.id !== skip && dist(g, { c, r }) < R[g.kind] + rr - 1e-9);
  };
  const meshesAt = (kind, c, r, skip) => all.some((g) => g.id !== skip && Math.abs(dist(g, { c, r }) - R[g.kind] - R[kind]) < 1e-9);
  // The peg a gear let go at (x, y) lands on: the nearest legal peg, pulled into mesh when a meshing peg is about as near.
  const snap = (kind, x, y, skip) => {
    const fc = (x - X0) / P, fr = (YB - y) / P;
    if (fc < -1.5 || fc > COLS + 0.5 || fr < -1.5 || fr > ROWS + 0.5) return null;
    let best = null;
    for (let c = Math.floor(fc) - 2; c <= Math.ceil(fc) + 2; c++) for (let r = Math.floor(fr) - 2; r <= Math.ceil(fr) + 2; r++) {
      const d = Math.hypot(c - fc, r - fr);
      if (d > 1.6 || !legal(kind, c, r, skip)) continue;
      const score = d - (meshesAt(kind, c, r, skip) ? 0.6 : 0);
      if (!best || score < best.score) best = { c, r, score };
    }
    return best;
  };

  // The physics: spread turning from the motor along meshes.
  const n = all.length, adj = all.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (Math.abs(dist(all[i], all[j]) - R[all[i].kind] - R[all[j].kind]) < 1e-9) { adj[i].push(j); adj[j].push(i); }
  }
  const dir = new Array(n).fill(0), parent = new Array(n).fill(-1), order = [0];
  dir[0] = 1;
  let jam = false;
  for (let q = 0; q < order.length; q++) {
    const i = order[q];
    for (const j of adj[i]) {
      if (!dir[j]) { dir[j] = -dir[i]; parent[j] = i; order.push(j); } else if (dir[j] === dir[i]) jam = true;
    }
  }
  const oi = all.findIndex((g) => g.role === 'output');
  const outTurns = oi >= 0 && dir[oi] !== 0 && !jam;
  const ratio = outTurns ? TEETH[motorKind] / TEETH[all[oi].kind] : 0;
  const dirOk = wantDir === 'any' || (wantDir === 'same' ? dir[oi] === 1 : dir[oi] === -1);
  const speedOk = wantSpeed === 'any' || (wantSpeed === 'faster' ? ratio > 1 + 1e-9 : wantSpeed === 'slower' ? ratio < 1 - 1e-9 : Math.abs(ratio - Number(wantSpeed)) < 1e-9);
  const met = outTurns && dirOk && speedOk;

  const touching = adj.reduce((s, a) => s + a.length, 0) / 2;
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      motorGear: `${motorKind}, ${TEETH[motorKind]} teeth, turns clockwise`,
      outputShaft: oi >= 0 ? `${all[oi].kind} gear, ${TEETH[all[oi].kind]} teeth` : 'empty',
      machine,
      gearsPlaced: gears.map((g) => `${g.kind} (${TEETH[g.kind]} teeth) at peg ${g.c},${g.r}`),
      pairsOfGearsTouching: touching,
      gearsTouchingNoOtherGear: all.filter((g, i) => adj[i].length === 0).length,
    });
  }, [gears]);

  // Angles: the motor turns clockwise at w0; every gear joined to it follows its parent so the teeth stay in mesh.
  const angles = (t) => {
    const a = new Array(n).fill(0), w0 = 80;
    const shake = run && jam ? Math.sin(t * 60) * 1.5 : 0;
    a[0] = run && !jam ? w0 * t : shake;
    for (const i of order.slice(1)) {
      const p = parent[i], A = all[p], Bg = all[i];
      const th = Math.atan2(-(Bg.r - A.r), Bg.c - A.c) * 180 / Math.PI;
      a[i] = th + 180 - (TEETH[A.kind] / TEETH[Bg.kind]) * (a[p] - th) + 180 / TEETH[Bg.kind];
    }
    return a;
  };
  const t = run ? run.t : 0;
  const ang = angles(t);
  const machineAngle = outTurns ? ang[oi] : 0;

  const go = () => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now(), DUR = 4000;
    playSound(jam ? 'boing' : 'whoosh');
    const tick = (now) => {
      const e = Math.min(DUR, now - t0);
      setRun({ t: e / 1000 });
      if (e < DUR) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => { cancelAnimationFrame(raf.current); setRun(null); }, [gears]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // Dragging: from the yard (a new gear) or a gear on the board (move it; off the plate gives it back).
  const point = (e) => svgPoint(svgRef.current, e);
  const grab = (e, d) => {
    e.preventDefault(); e.stopPropagation();
    if (svgRef.current) svgRef.current.setPointerCapture(e.pointerId);
    const p = point(e);
    setDrag(Object.assign(d, { finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }));
  };
  const put = (kind, spot, id) => {
    if (id) setGears((gs) => gs.map((g) => (g.id === id ? Object.assign({}, g, { c: spot.c, r: spot.r }) : g)));
    else { seq.current += 1; setGears((gs) => gs.concat([{ id: 'gear-' + seq.current, kind, c: spot.c, r: spot.r }])); }
    playSound('pop');
  };
  const onMove = (e) => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag((d) => (d ? Object.assign({}, d, { x: p.x, y: p.y }) : null)); };
  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), d = drag;
    setDrag(null);
    if (Math.abs(p.x - d.x0) + Math.abs(p.y - d.y0) < 12) { if (!d.id) setPicked((k) => (k === d.kind ? null : d.kind)); return; }
    const spot = p.y < 340 ? snap(d.kind, p.x, p.y, d.id) : null;
    if (spot) put(d.kind, spot, d.id);
    else if (d.id && p.y >= 340) setGears((gs) => gs.filter((g) => g.id !== d.id));
  };
  const onPlate = (e) => {
    if (!picked) return;
    const p = point(e), spot = snap(picked, p.x, p.y, null);
    if (spot && gears.length < MAXG) put(picked, spot, null);
    setPicked(null);
  };
  const held = drag ? (() => { const s = drag.y < 340 ? snap(drag.kind, drag.x, drag.y, drag.id) : null; return { ghost: s }; })() : null;

  // Drawing a gear: a toothed rim (8 teeth for each peg spacing of radius), its thickness, a shine and an axle.
  const gearPath = (kind) => {
    const nT = TEETH[kind], Rp = R[kind] * P, ro = Rp + 4, ri = Rp - 4.5, pts = [];
    for (let k = 0; k < nT; k++) {
      const a = (k * 360) / nT, s = 360 / nT;
      const at = (deg, rad) => { const q = deg * Math.PI / 180; return `${(rad * Math.cos(q)).toFixed(2)} ${(rad * Math.sin(q)).toFixed(2)}`; };
      pts.push(at(a - s * 0.27, ri), at(a - s * 0.16, ro), at(a + s * 0.16, ro), at(a + s * 0.27, ri), at(a + s * 0.5, ri));
    }
    return 'M ' + pts.join(' L ') + ' Z';
  };
  const LOOKS = { brass: ['#a16207', '#facc15', '#713f12'], steel: ['#475569', '#cbd5e1', '#1e293b'] };
  const gearArt = (kind, look, hub, rot, key) => {
    const Rp = R[kind] * P, L = LOOKS[look], holes = kind === 'small' ? 0 : kind === 'medium' ? 4 : 6;
    return (
      <g key={key}>
        <path d={gearPath(kind)} transform={`translate(4 4) rotate(${rot})`} fill="#000" opacity="0.35" />
        <g transform={`rotate(${rot})`}>
          <path d={gearPath(kind)} fill={L[0]} stroke={L[2]} strokeWidth="1.5" />
          <path d={gearPath(kind)} fill="url(#gt-shade)" />
          <circle r={Rp - 7} fill="none" stroke={L[1]} strokeOpacity="0.35" strokeWidth="2" />
          {Array.from({ length: holes }, (_, k) => { const q = (k * 2 * Math.PI) / holes, rr = Rp * 0.55; return <circle key={k} cx={rr * Math.cos(q)} cy={rr * Math.sin(q)} r={Rp * 0.17} fill="#1e293b" stroke={L[2]} strokeWidth="1.5" />; })}
          {kind === 'small' && <path d="M -9 0 H 9" stroke={L[2]} strokeWidth="2" />}
        </g>
        <path d={`M ${-Rp * 0.7} ${-Rp * 0.55} A ${Rp * 0.9} ${Rp * 0.9} 0 0 1 ${Rp * 0.55} ${-Rp * 0.7}`} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth={kind === 'small' ? 2 : 4} strokeLinecap="round" />
        <circle r="7.5" fill={hub} stroke="#0f172a" strokeWidth="2" />
        <circle r="2.5" cx="-2" cy="-2" fill="#fff" opacity="0.6" />
      </g>
    );
  };

  // The machine the output shaft drives through a belt: same way, same speed.
  const MX = 612, MY = py(outPeg[1]);
  const machineArt = () => {
    const rot = machineAngle;
    if (machine === 'carousel') return (
      <g>
        <ellipse cx={MX} cy={MY + 66} rx="52" ry="8" fill="#000" opacity="0.3" />
        <g transform={`translate(${MX} ${MY}) rotate(${rot})`}>
          <circle r="58" fill="#be123c" stroke="#4c0519" strokeWidth="2" />
          {Array.from({ length: 8 }, (_, k) => <path key={k} d={`M 0 0 L ${58 * Math.cos(k * Math.PI / 4)} ${58 * Math.sin(k * Math.PI / 4)} A 58 58 0 0 1 ${58 * Math.cos((k + 0.5) * Math.PI / 4)} ${58 * Math.sin((k + 0.5) * Math.PI / 4)} Z`} fill="#fde68a" />)}
          <circle r="58" fill="url(#gt-shade)" />
          {[0, 90, 180, 270].map((d) => <g key={d} transform={`rotate(${d}) translate(0 -36) rotate(90)`}><Drawn x="0" y="0" textAnchor="middle" dominantBaseline="middle" fontSize="30">🐎</Drawn></g>)}
          <circle r="12" fill="#facc15" stroke="#713f12" strokeWidth="2" />
        </g>
      </g>
    );
    if (machine === 'saw') return (
      <g>
        <rect x={MX - 60} y={MY + 8} width="120" height="22" rx="4" fill="#92400e" stroke="#451a03" strokeWidth="2" />
        <rect x={MX - 60} y={MY + 8} width="120" height="22" rx="4" fill="url(#gt-shade)" />
        <g transform={`translate(${MX} ${MY}) rotate(${rot})`}>
          <path d={Array.from({ length: 24 }, (_, k) => { const a = k * Math.PI / 12, b = a + Math.PI / 24; return `${k ? 'L' : 'M'} ${(52 * Math.cos(a)).toFixed(1)} ${(52 * Math.sin(a)).toFixed(1)} L ${(44 * Math.cos(b)).toFixed(1)} ${(44 * Math.sin(b)).toFixed(1)}`; }).join(' ') + ' Z'} fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          <circle r="44" fill="url(#gt-shade)" />
          <path d="M -30 0 A 30 30 0 0 1 0 -30" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" />
          <circle r="11" fill="#475569" stroke="#0f172a" strokeWidth="2" />
        </g>
        <rect x={MX - 60} y={MY + 30} width="120" height="10" fill="#451a03" />
      </g>
    );
    return (
      <g>
        <rect x={MX - 6} y={MY} width="12" height="78" fill="#475569" />
        <rect x={MX - 34} y={MY + 74} width="68" height="12" rx="5" fill="#334155" stroke="#0f172a" strokeWidth="2" />
        <circle cx={MX} cy={MY} r="58" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
        {[20, 38].map((r) => <circle key={r} cx={MX} cy={MY} r={r} fill="none" stroke="#94a3b8" strokeOpacity="0.5" strokeWidth="1.5" />)}
        <g transform={`translate(${MX} ${MY}) rotate(${rot})`}>
          {[0, 120, 240].map((d) => <path key={d} transform={`rotate(${d})`} d="M 0 -6 C 18 -10 50 -14 52 0 C 50 12 18 10 0 6 Z" fill="#38bdf8" stroke="#075985" strokeWidth="1.5" />)}
          <circle r="11" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
        </g>
      </g>
    );
  };

  const opx = px(outPeg[0]), opy = py(outPeg[1]);
  const plateBottom = YB + 22;
  const yardY = 352, binX = { small: 120, medium: 262, large: 478 }, binY = 444;
  const lookOf = (g) => (g.role === 'motor' ? 'steel' : g.role === 'output' && fixedOut ? 'steel' : 'brass');
  const hubOf = (g) => (g.role === 'motor' ? '#ef4444' : g.role === 'output' ? '#22d3ee' : '#334155');

  return (
    <Panel title="Gear Train" caption="Drag gears from the yard onto the pegs. Drag a gear back to the yard to take it off. Tap Run to test.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="gt-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <linearGradient id="gt-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f4b5e" /><stop offset="1" stopColor="#263244" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        {/* back plate with its top face, bolts and pegs */}
        <path d={`M 22 72 l 8 -8 h ${520} v ${plateBottom - 72} l -8 8 Z`} fill="#64748b" />
        <rect id="plate" x="22" y="72" width="520" height={plateBottom - 72} rx="6" fill="url(#gt-plate)" stroke="#0b1220" strokeWidth="2" onClick={onPlate} />
        {[[32, 82], [532, 82], [32, plateBottom - 10], [532, plateBottom - 10]].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y} r="4" fill="#94a3b8" stroke="#0b1220" style={{ pointerEvents: 'none' }} />)}
        {Array.from({ length: COLS * ROWS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return (
          <g key={i} style={{ pointerEvents: 'none' }}>
            <circle cx={px(c)} cy={py(r)} r="2.6" fill="#0b1220" />
            <circle cx={px(c) - 0.6} cy={py(r) - 0.6} r="1.3" fill="#94a3b8" opacity="0.7" />
            <rect id={`c${c}-${r}`} x={px(c) - P / 2} y={py(r) - P / 2} width={P} height={P} fill="none" />
          </g>); })}
        {/* the motor */}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 4 ${py(motorPeg[1]) - 34} l 6 -6 h 34 v 68 l -6 6 Z`} fill="#b91c1c" />
          <rect x="4" y={py(motorPeg[1]) - 34} width="34" height="68" rx="5" fill="#dc2626" stroke="#450a0a" strokeWidth="2" />
          <rect x="4" y={py(motorPeg[1]) - 34} width="34" height="68" rx="5" fill="url(#gt-shade)" />
          {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M 10 ${py(motorPeg[1]) - 24 + k * 12} h 22`} stroke="#450a0a" strokeWidth="2" />)}
          <text x="21" y={py(motorPeg[1]) + 56} textAnchor="middle" fontSize="14" fill="#cbd5e1">Motor</text>
        </g>
        {/* the output shaft, its pulley and the belt to the machine */}
        <g style={{ pointerEvents: 'none' }}>
          <circle cx={opx} cy={opy} r="9" fill="#0b1220" stroke="#22d3ee" strokeWidth="2.5" strokeDasharray={oi >= 0 ? undefined : '4 3'} />
          <text x={opx} y={plateBottom + 16} textAnchor="middle" fontSize="14" fill="#cbd5e1">Output shaft</text>
          <rect x="552" y="72" width="120" height={plateBottom - 72} rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          {machineArt()}
          <text x={MX} y={plateBottom + 16} textAnchor="middle" fontSize="14" fill="#cbd5e1">{machine === 'carousel' ? 'Merry-go-round' : machine === 'saw' ? 'Saw' : 'Fan'}</text>
        </g>
        {/* gears on the board */}
        {all.map((g, i) => {
          if (drag && drag.id === g.id) return null;
          const child = g.role !== 'motor' && !(g.role === 'output' && fixedOut);
          return (
            <g key={g.id} transform={`translate(${px(g.c)} ${py(g.r)})`} {...(child ? { id: g.id, onPointerDown: (e) => { if (!drag) grab(e, { kind: g.kind, id: g.id }); }, style: { cursor: 'grab', touchAction: 'none' } } : { style: { pointerEvents: 'none' } })}>
              {gearArt(g.kind, lookOf(g), hubOf(g), ang[i])}
            </g>
          );
        })}
        {/* the motor turns clockwise */}
        <g style={{ pointerEvents: 'none' }} transform={`translate(${px(motorPeg[0])} ${py(motorPeg[1])})`}>
          {(() => { const rr = R[motorKind] * P + 12; return (
            <g>
              <path d={`M ${-rr * 0.71} ${-rr * 0.71} A ${rr} ${rr} 0 0 1 ${rr * 0.71} ${-rr * 0.71}`} fill="none" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
              <path d={`M ${rr * 0.71 - 10} ${-rr * 0.71 - 4} L ${rr * 0.71 + 3} ${-rr * 0.71 + 2} L ${rr * 0.71 - 4} ${-rr * 0.71 - 12} Z`} fill="#fbbf24" />
            </g>); })()}
        </g>
        {/* the belt from the output pulley to the machine */}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${opx} ${opy - 13} L ${MX} ${MY - 13} M ${opx} ${opy + 13} L ${MX} ${MY + 13}`} stroke="#1c1917" strokeWidth="5" />
          <circle cx={opx} cy={opy} r="13" fill="none" stroke="#1c1917" strokeWidth="5" />
          <circle cx={MX} cy={MY} r="13" fill="none" stroke="#1c1917" strokeWidth="5" />
        </g>
        {held && held.ghost && <circle cx={px(held.ghost.c)} cy={py(held.ghost.r)} r={R[drag.kind] * P + 4} fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {/* Run: a test the child may skip */}
        <g id="run" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x={W / 2 - 70 - 60} y="12" width="140" height="44" rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x={W / 2 - 60} y="40" textAnchor="middle" fontSize="18" fill="#e2e8f0">▶ Run</text>
        </g>
        {/* the yard */}
        <rect x="20" y={yardY} width={W - 40} height={H - yardY - 8} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {KINDS.map((k) => (
          <g key={k}>
            <g id={'bin-' + k} transform={`translate(${binX[k]} ${binY})`} onPointerDown={(e) => { if (!drag && gears.length < MAXG) grab(e, { kind: k, id: null }); }} style={{ cursor: 'grab', touchAction: 'none' }}>
              <rect x={-Math.max(26, R[k] * P + 6)} y={-Math.max(26, R[k] * P + 6)} width={2 * Math.max(26, R[k] * P + 6)} height={2 * Math.max(26, R[k] * P + 6)} fill="transparent" />
              {picked === k && <circle r={R[k] * P + 10} fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
              {gearArt(k, 'brass', '#334155', 0)}
            </g>
            <text x={binX[k] + (k === 'large' ? 120 : k === 'medium' ? 90 : 52)} y={binY - 4} textAnchor="middle" fontSize="16" fill="#e2e8f0" style={{ pointerEvents: 'none' }}>{NAME[k]}</text>
            <text x={binX[k] + (k === 'large' ? 120 : k === 'medium' ? 90 : 52)} y={binY + 18} textAnchor="middle" fontSize="14" fill="#94a3b8" style={{ pointerEvents: 'none' }}>{TEETH[k]} teeth</text>
          </g>
        ))}
        {drag && <g transform={`translate(${drag.x} ${drag.y})`} opacity="0.9" style={{ pointerEvents: 'none' }}>{gearArt(drag.kind, 'brass', '#334155', 0)}</g>}
      </svg>
    </Panel>
  );
}
