function Display({ params, lumina }) {
  // A worker on the ground lifts a crate of bricks with a rope. The child builds the rig: drag pulleys from the tray
  // onto the hooks under the beam (fixed pulleys) or onto the crate (pulleys that ride with the crate), then tap
  // Pull. The rope is threaded by code: tied to the beam, down under each crate pulley and up over a beam pulley in
  // turn, and from the last beam pulley down to the worker's hands. The crate hangs on 2 rope strands for each crate
  // pulley (1 with none), so the worker's pull is the bricks shared out over the strands, and the rope pulled is the
  // lift times the strands. A beam pulley past what the rope needs only turns the rope; it does not help.
  // params.load: bricks in the crate; params.strength: bricks' worth the worker can pull; params.pulleys: pulleys
  // in the tray (1-4); params.liftM: metres to lift; params.ropeM: metres of rope the worker has (0 = plenty);
  // params.pulls: Pull taps allowed (0 = any number); params.showMetres: show the lift and rope lengths.
  const load = Number.isInteger(params?.load) ? params.load : 2;
  const strength = Number.isInteger(params?.strength) ? params.strength : 2;
  const count = Math.max(1, Math.min(4, Number.isInteger(params?.pulleys) ? params.pulleys : 2));
  const liftM = typeof params?.liftM === 'number' ? params.liftM : 4;
  const ropeM = typeof params?.ropeM === 'number' ? params.ropeM : 0;
  const pulls = Number.isInteger(params?.pulls) ? params.pulls : 0;
  const showMetres = params?.showMetres === true || ropeM > 0;

  const W = 680, H = 540, GROUND = 500, CRATE_W = 124, CRATE_H = 84, CX = 330, R = 22, LIFT_PX = 196;
  const SLOTS = {
    f0: { x: 250, y: 104, top: true }, f1: { x: 330, y: 104, top: true }, f2: { x: 410, y: 104, top: true },
    m0: { x: 296, top: false }, m1: { x: 364, top: false },
  };
  const TRAY = { x: 28, y: 286, w: 104, h: 214 };
  const trayAt = (i) => ({ x: TRAY.x + TRAY.w / 2, y: TRAY.y + 34 + i * 50 });

  const [where, setWhere] = useState(() => Array.from({ length: count }, () => null));
  const [dragging, setDragging] = useState(null); // { i, x, y }
  const [risen, setRisen] = useState(0); // px the crate has risen
  const [pulled, setPulled] = useState(0); // metres of rope pulled
  const [straining, setStraining] = useState(false);
  const [used, setUsed] = useState(0);
  const [running, setRunning] = useState(false);

  const fixed = Object.keys(SLOTS).filter((k) => k[0] === 'f' && where.includes(k)).sort((a, b) => SLOTS[a].x - SLOTS[b].x);
  const riding = Object.keys(SLOTS).filter((k) => k[0] === 'm' && where.includes(k)).sort((a, b) => SLOTS[a].x - SLOTS[b].x);
  const threaded = fixed.length >= 1 && fixed.length >= riding.length;
  const strands = riding.length === 0 ? 1 : riding.length * 2;
  const needPull = load / strands;
  const lifted = risen >= LIFT_PX - 0.5;
  const pullsLeft = pulls > 0 ? Math.max(0, pulls - used) : null;
  const canPull = !running && (pullsLeft === null || pullsLeft > 0);

  const crateTop = GROUND - CRATE_H - risen;
  const slotAt = (k) => (SLOTS[k].top ? { x: SLOTS[k].x, y: SLOTS[k].y } : { x: SLOTS[k].x, y: crateTop - 30 });

  const reset = () => { setRisen(0); setPulled(0); setStraining(false); };

  const place = (i, p) => {
    let best = null, bestD = 54;
    Object.keys(SLOTS).forEach((k) => {
      const s = slotAt(k);
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < bestD && (where[i] === k || !where.includes(k))) { best = k; bestD = d; }
    });
    setWhere((w) => w.map((v, j) => (j === i ? best : v)));
    setDragging(null);
    reset();
  };

  const pull = () => {
    if (!canPull) return;
    setUsed((u) => u + 1);
    reset();
    if (!threaded || needPull > strength) {
      setStraining(true);
      return;
    }
    const maxRise = ropeM > 0 ? Math.min(LIFT_PX, ((ropeM / strands) / liftM) * LIFT_PX) : LIFT_PX;
    setRunning(true);
    let t = 0;
    const id = setInterval(() => {
      t = Math.min(1, t + 0.08);
      setRisen(maxRise * t);
      setPulled(((maxRise * t) / LIFT_PX) * liftM * strands);
      if (t >= 1) { clearInterval(id); setRunning(false); }
    }, 40);
  };

  useEffect(() => {
    // The rig is judged, not the pull: a child sure of the rig can Check without pulling. A rig built after the
    // last allowed pull was spent on another rig does not count.
    const wouldLift = threaded && needPull <= strength && (ropeM <= 0 || ropeM / strands >= liftM);
    lumina.goal(wouldLift && (risen > 0 || pullsLeft === null || pullsLeft > 0)); // risen > 0: this rig took the pull (a rig change resets it), so a Check mid-lift counts
    const s = {
      view: 'a beam with three hooks for pulleys, a crate of bricks on the ground below it, a worker on the ground holding the rope, a tray of pulleys',
      bricksInCrate: load,
      workerCanPull: strength + ' bricks\' worth',
      pulleysOnBeam: fixed.length,
      pulleysOnCrate: riding.length,
      pulleysInTray: where.filter((w) => w === null).length,
      rope: threaded ? 'reaches the worker; ' + strands + ' strand' + (strands > 1 ? 's' : '') + ' hold the crate' : (fixed.length === 0 ? 'has no pulley on the beam to go over, so the worker cannot pull it up from the ground' : 'needs one more pulley on the beam to come back down to the worker'),
      crate: risen === 0 ? (straining ? 'did not move: the worker could not pull it' : 'on the ground') : (lifted ? 'up at the flag' : 'stopped part way up'),
    };
    if (showMetres) { s.liftToFlag = liftM + ' m'; s.ropePulled = Math.round(pulled * 10) / 10 + ' m'; }
    if (ropeM > 0) s.ropeTheWorkerHas = ropeM + ' m';
    if (pullsLeft !== null) s.pullsLeft = pullsLeft;
    lumina.scene(s);
  }, [where, risen, straining, used]);

  // The rope as a list of points: tied to the beam, down under each crate pulley, up over a beam pulley, and on.
  const ropePoints = () => {
    const pts = [];
    const hands = { x: 590, y: 420 };
    if (fixed.length === 0) {
      // No beam pulley: the rope is tied to the crate and lies slack along the ground to the worker.
      const edge = CX + CRATE_W / 2;
      return [{ x: CX, y: crateTop }, { x: edge, y: crateTop }, { x: edge + 10, y: GROUND - 4 }, { x: 556, y: GROUND - 4 }, hands];
    }
    if (riding.length === 0) {
      const f = slotAt(fixed[0]);
      // The rope is tied to the crate top, under whichever hook holds the pulley (clamped onto the crate).
      const tieX = Math.max(CX - CRATE_W / 2 + 8, Math.min(CX + CRATE_W / 2 - 8, f.x - R));
      pts.push({ x: tieX, y: crateTop }, { x: f.x - R, y: f.y }, { x: f.x, y: f.y - R });
      fixed.slice(1).forEach((k) => { const g = slotAt(k); pts.push({ x: g.x, y: g.y - R }); });
      const last = slotAt(fixed[fixed.length - 1]);
      pts.push({ x: last.x + R, y: last.y }, hands);
      return pts;
    }
    const firstM = slotAt(riding[0]);
    pts.push({ x: firstM.x - R, y: 64 });
    let loose = false;
    riding.forEach((k, n) => {
      if (loose) return;
      const m = slotAt(k);
      pts.push({ x: m.x - R, y: m.y }, { x: m.x, y: m.y + R }, { x: m.x + R, y: m.y });
      const fk = fixed[n];
      // No beam pulley left to go over: the free end hangs loose to the ground and the worker holds nothing.
      if (!fk) { pts.push({ x: m.x + R + 4, y: m.y + 40 }, { x: m.x + R + 14, y: GROUND - 4 }); loose = true; return; }
      const f = slotAt(fk);
      pts.push({ x: f.x - R, y: f.y }, { x: f.x, y: f.y - R });
      const next = riding[n + 1];
      if (!next) {
        fixed.slice(n + 1).forEach((ek) => { const g = slotAt(ek); pts.push({ x: g.x, y: g.y - R }); });
        const last = slotAt(fixed[fixed.length - 1]);
        pts.push({ x: last.x + R, y: last.y }, hands);
      } else {
        pts.push({ x: f.x + R, y: f.y });
      }
    });
    return pts;
  };
  const rope = ropePoints().map((p) => p.x + ',' + p.y).join(' ');

  const wheel = (key) => (
    <g key={key}>
      <circle cx="0" cy="0" r={R} fill="#334155" stroke="#7dd3fc" strokeWidth="3" />
      <circle cx="0" cy="0" r={R - 8} fill="none" stroke="#64748b" strokeWidth="2" />
      <circle cx="0" cy="0" r="4" fill="#cbd5e1" />
    </g>
  );

  const bricks = (n, x, y, per, size) => Array.from({ length: n }, (_, k) => (
    <text key={k} x={x + (k % per) * (size + 4)} y={y + Math.floor(k / per) * (size + 6)} fontSize={size} textAnchor="middle" dominantBaseline="middle">🧱</text>
  ));

  const flagY = GROUND - CRATE_H - LIFT_PX;
  const shake = straining ? 'translate(3, 0)' : '';

  return (
    <Panel title="Crane Yard" caption="Drag a pulley onto a hook or onto the crate. Tap Pull.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}
        onPointerMove={(e) => { if (dragging) { const p = svgPoint(e.currentTarget, e); setDragging({ ...dragging, x: p.x, y: p.y }); } }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y={GROUND} width={W} height={H - GROUND} fill="#3f3a2e" />

        <rect x="170" y="40" width="330" height="24" rx="4" fill="#64748b" />
        <rect x="486" y="40" width="20" height={GROUND - 40} fill="#475569" />
        {['f0', 'f1', 'f2'].map((k) => (
          <g key={k}>
            <line x1={SLOTS[k].x} y1="64" x2={SLOTS[k].x} y2={SLOTS[k].y - R} stroke="#94a3b8" strokeWidth="3" />
            <circle id={'slot-' + k} cx={SLOTS[k].x} cy={SLOTS[k].y} r={R + 4} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
          </g>
        ))}

        <line x1="200" y1={GROUND} x2="200" y2={flagY - 6} stroke="#94a3b8" strokeWidth="3" />
        <path d={'M 200 ' + (flagY - 6) + ' l 30 10 l -30 10 Z'} fill="#f472b6" />
        <line x1="200" y1={flagY} x2="238" y2={flagY} stroke="#f472b6" strokeWidth="2" strokeDasharray="4 4" />
        {showMetres && <text x="190" y={(GROUND + flagY) / 2} fill="#cbd5e1" fontSize="16" fontWeight="600" textAnchor="end">{liftM} m</text>}

        <g>
          <rect x={CX - CRATE_W / 2} y={crateTop} width={CRATE_W} height={CRATE_H} rx="6" fill="#92400e" stroke="#78350f" strokeWidth="3" />
          {bricks(load, load > 6 ? CX - 45 : CX - 40, crateTop + 24, load > 6 ? 4 : 3, 26)}
          {['m0', 'm1'].map((k) => (
            <g key={k}>
              <line x1={SLOTS[k].x} y1={crateTop - 30 + R} x2={SLOTS[k].x} y2={crateTop} stroke="#94a3b8" strokeWidth="3" strokeOpacity={where.includes(k) ? 1 : 0} />
              <circle id={'slot-' + k} cx={SLOTS[k].x} cy={crateTop - 30} r={R + 4} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
            </g>
          ))}
        </g>

        <polyline points={rope} fill="none" stroke="#fbbf24" strokeWidth="3.5" strokeLinejoin="round" />

        <rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx="14" fill="#1e293b" stroke="#7dd3fc" strokeWidth="2.5" />
        <text x={TRAY.x + TRAY.w / 2} y={TRAY.y - 12} fill="#e2e8f0" fontSize="16" fontWeight="700" textAnchor="middle">pulleys</text>

        <g transform={shake}>
          <text x="600" y="470" fontSize="54" textAnchor="middle">🧑‍🔧</text>
        </g>
        <rect x="544" y="176" width="124" height="82" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="606" y="202" fill="#cbd5e1" fontSize="15" fontWeight="600" textAnchor="middle">can pull</text>
        {bricks(strength, 606 - ((Math.min(strength, 3) - 1) * 28) / 2, 234, 3, 24)}
        {Array.from({ length: Math.round(pulled) }, (_, k) => (
          <ellipse key={k} cx="644" cy={GROUND - 6 - k * 6} rx="18" ry="4" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
        ))}
        {ropeM > 0 && (
          <g>
            <circle cx="644" cy="350" r="22" fill="#334155" stroke="#94a3b8" strokeWidth="3" />
            <circle cx="644" cy="350" r={Math.max(5, 18 * (1 - pulled / ropeM))} fill="#b45309" />
            <text x="644" y="392" fill="#e2e8f0" fontSize="15" fontWeight="600" textAnchor="middle">{ropeM} m rope</text>
          </g>
        )}

        <g id="pull" onClick={pull} style={{ cursor: canPull ? 'pointer' : 'default' }} opacity={canPull ? 1 : 0.35}>
          <rect x="552" y="92" width="108" height="48" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <text x="606" y="122" fill="#e2e8f0" fontSize="18" fontWeight="700" textAnchor="middle">Pull</text>
        </g>
        {pullsLeft !== null && <text x="606" y="162" fill="#94a3b8" fontSize="14" textAnchor="middle">{pullsLeft === 1 ? '1 pull' : pullsLeft + ' pulls'}</text>}

        {where.map((w, i) => {
          const p = dragging && dragging.i === i && dragging.x !== undefined ? dragging : (w ? slotAt(w) : trayAt(i));
          return (
            <g key={i} id={'pulley-' + i} transform={'translate(' + p.x + ', ' + p.y + ')'} style={{ cursor: 'grab', touchAction: 'none' }}
              onPointerDown={(e) => { if (running) return; e.currentTarget.setPointerCapture(e.pointerId); setDragging({ i }); }}
              onPointerUp={(e) => { if (dragging && dragging.i === i) place(i, svgPoint(e.currentTarget.ownerSVGElement, e)); }}>
              <circle r={R + 8} fill="transparent" />
              {wheel('w')}
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}
