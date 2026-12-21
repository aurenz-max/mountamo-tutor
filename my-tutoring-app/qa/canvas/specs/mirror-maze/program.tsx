function Display({ params, lumina }) {
  // Mirror Maze (grades 4-5, light and reflection): a dark cave seen from above. A flashlight sends one thin beam. The
  // child puts mirrors on the cave floor and turns them so the beam reaches every crystal.
  // The rule, judged in code from the build: light goes straight until it meets something. A mirror sends it off at the
  // angle it came in at. Beams run in 8 directions (0 right, 1 down-right, 2 down ... 7 up-right, 45 degrees apart) and
  // mirrors turn in steps of 22.5 degrees (tilt 0 flat, 2 like a backslash, 4 upright, 6 like a slash), so a beam going
  // d meets a mirror at tilt m and leaves going (m - d) mod 8, exactly. One step of the mirror swings the beam two of its
  // own steps. A beam that runs along a mirror's edge passes by. Crystals are clear: light goes on through. Rock stops it,
  // and so does a corner where two rocks meet. Check judges the build, never whether the light was tapped.
  // params.map: 7 strings of 11 squares: '.' floor, '#' rock, 'T' flashlight, 'C' crystal, '0'-'7' a mirror stuck in the
  // stone at that tilt. params.aim: the flashlight's direction (0-7). params.mirrors: how many mirrors the child has.
  // params.live: the light stays on and follows the build (a support); otherwise it is tapped on, and goes off when a
  // mirror moves. params.flashes: how many times it can be tapped on (absent: no limit). params.angles: draw the two
  // equal angles where the beam bounces (a support).
  const MAP = Array.isArray(params.map) && params.map.length ? params.map.map(String) : ['...........', 'T..........', '...........', '...........', '...........', '.......C...', '...........'];
  const aim = Number(params.aim) || 0, count = Math.max(1, Math.min(4, Number(params.mirrors) || 1));
  const live = !!params.live, showAngles = !!params.angles, limit = params.flashes == null ? null : Number(params.flashes);
  const ROWS = MAP.length, COLS = MAP[0].length, S = 56, X0 = 32, Y0 = 30, W = 680, H = 542;
  const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];
  const TILTS = ['flat, left to right', 'a little tilted, lower on the right', 'diagonal, lower on the right', 'steep, lower on the right', 'upright', 'steep, lower on the left', 'diagonal, lower on the left', 'a little tilted, lower on the left'];
  const WAYS = ['right', 'down and right', 'down', 'down and left', 'left', 'up and left', 'up', 'up and right'];
  const cx = (c) => X0 + (c + 0.5) * S, cy = (r) => Y0 + (r + 0.5) * S;
  const at = (c, r) => (r < 0 || r >= ROWS || c < 0 || c >= COLS ? '#' : MAP[r][c]);
  const place = (c, r) => `${c + 1} from the left, ${r + 1} from the top`;
  const things = { T: [], C: [], rock: [], stuck: [] };
  MAP.forEach((line, r) => [...line].forEach((ch, c) => {
    if (ch === 'T' || ch === 'C') things[ch].push({ c, r });
    else if (ch === '#') things.rock.push({ c, r });
    else if (/[0-7]/.test(ch)) things.stuck.push({ c, r, m: Number(ch) });
  }));
  const torch = things.T[0] || { c: 0, r: 0 };

  const TRAY = { x: 20, y: Y0 + ROWS * S + 36, h: 74 };
  const home = (i) => ({ x: TRAY.x + 52 + i * 84, y: TRAY.y + TRAY.h / 2 });
  const ids = Array.from({ length: count }, (_, i) => 'mirror-' + (i + 1));
  const svgRef = useRef(null);
  // A mirror on the floor: { c, r, t }, t is the gold knob's direction in steps of 22.5 degrees (0-15), so tilt = t % 8.
  const [on, setOn] = useState({});
  const [picked, setPicked] = useState(null);
  const [drag, setDrag] = useState(null);
  const [beamAt, setBeamAt] = useState(null); // px of beam drawn since the light was tapped on; null = off
  const [used, setUsed] = useState(0);
  const raf = useRef(0), notes = useRef([]);

  // The light's path, square by square.
  const trace = () => {
    const pts = [{ x: cx(torch.c), y: cy(torch.r), len: 0 }], hit = [], bounces = [];
    let c = torch.c, r = torch.r, d = aim, len = 0, end = 'rock';
    const push = (x, y) => { const p = pts[pts.length - 1]; len += Math.hypot(x - p.x, y - p.y); pts.push({ x, y, len }); };
    for (let n = 0; n < 200; n++) {
      const nc = c + DX[d], nr = r + DY[d];
      const pinch = d % 2 && at(nc, r) === '#' && at(c, nr) === '#';
      if (pinch || at(nc, nr) === '#') { const k = pinch || !(d % 2) ? 0.5 : 0.58; push(cx(c) + DX[d] * S * k, cy(r) + DY[d] * S * k); break; }
      c = nc; r = nr;
      if (c === torch.c && r === torch.r) { push(cx(c) - DX[d] * 16, cy(r) - DY[d] * 16); end = 'flashlight'; break; }
      const ch = at(c, r);
      if (ch === 'C') hit.push({ c, r, len: len + Math.hypot(cx(c) - pts[pts.length - 1].x, cy(r) - pts[pts.length - 1].y) });
      const mine = Object.keys(on).find((id) => on[id].c === c && on[id].r === r);
      const m = mine ? on[mine].t % 8 : /[0-7]/.test(ch) ? Number(ch) : null;
      if (m !== null) {
        const e = (m - d + 16) % 8;
        if (e !== d) { push(cx(c), cy(r)); bounces.push({ x: cx(c), y: cy(r), d, e, len }); d = e; }
      }
    }
    return { pts, hit, bounces, len, end };
  };
  const path = trace();
  const reached = things.C.filter((k) => path.hit.some((h) => h.c === k.c && h.r === k.r)).length;
  const shown = live ? path.len : beamAt;
  const lightOn = shown !== null;
  const glowing = (k) => lightOn && path.hit.some((h) => h.c === k.c && h.r === k.r && h.len <= shown);

  useEffect(() => {
    lumina.goal(things.C.length > 0 && reached === things.C.length);
    lumina.scene({
      flashlight: `${place(torch.c, torch.r)}, points ${WAYS[aim]}`,
      crystals: things.C.map((k) => place(k.c, k.r)),
      rocks: things.rock.length,
      ...(things.stuck.length ? { mirrorStuckInTheStone: things.stuck.map((k) => `${place(k.c, k.r)}: ${TILTS[k.m]}`) } : {}),
      mirrorsOnTheFloor: ids.filter((id) => on[id]).map((id) => `${place(on[id].c, on[id].r)}: ${TILTS[on[id].t % 8]}`),
      mirrorsInTheTray: ids.filter((id) => !on[id]).length,
      light: live ? 'stays on' : lightOn ? 'on' : 'off',
      ...(lightOn ? { timesTheBeamBounces: path.bounces.length, crystalsGlowing: reached } : {}),
      ...(lightOn && showAngles && path.bounces.length ? { blueAngles: 'at each bounce, between the beam and a dashed line straight out from the mirror, one coming in and one going out' } : {}),
      ...(limit !== null ? { flashesLeft: limit - used } : {}),
    });
  }, [on, lightOn, used]);

  const stop = () => { cancelAnimationFrame(raf.current); notes.current.forEach(clearTimeout); notes.current = []; };
  const dark = () => { stop(); setBeamAt(null); };
  useEffect(() => stop, []);
  const canFlash = limit === null || used < limit;
  const flash = () => {
    // While the light is on nothing has moved since the last flash, so a tap plays the same beam again for free.
    if (!lightOn && !canFlash) return;
    stop();
    if (limit !== null && !lightOn) setUsed((n) => n + 1);
    const SPEED = 0.9, t0 = performance.now(); // px a millisecond: slow enough to follow the beam round
    playDrum('tap');
    const SCALE = ['C4', 'E4', 'G4', 'C5', 'E5', 'G5'];
    path.bounces.forEach((b, i) => notes.current.push(setTimeout(() => playNote(SCALE[Math.min(i, 5)], { voice: 'xylophone' }), b.len / SPEED)));
    path.hit.forEach((h) => notes.current.push(setTimeout(() => playSound('chime', { loud: 0.5 }), h.len / SPEED)));
    const tick = (now) => {
      const len = Math.max(0, Math.min(path.len, (now - t0) * SPEED));
      setBeamAt(len);
      if (len < path.len) raf.current = requestAnimationFrame(tick);
    };
    setBeamAt(0);
    raf.current = requestAnimationFrame(tick);
  };

  // Hands: drag a mirror to a square (or tap it, then a square), turn it by its knob or tap it for one step.
  const free = (c, r, skip) => at(c, r) === '.' && !ids.some((id) => id !== skip && on[id] && on[id].c === c && on[id].r === r);
  const squareNear = (p, skip) => {
    let best = null;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const d = Math.hypot(cx(c) - p.x, cy(r) - p.y);
      if (d < 50 && free(c, r, skip) && (!best || d < best.d)) best = { c, r, d };
    }
    return best;
  };
  const put = (id, s) => {
    dark();
    setOn((o) => Object.assign({}, o, { [id]: { c: s.c, r: s.r, t: o[id] ? o[id].t : 12 } }));
    setPicked(id);
    playSound('pop', { loud: 0.4 });
  };
  const turn = (id, t) => {
    if (!on[id] || on[id].t === t) return;
    dark();
    setOn((o) => Object.assign({}, o, { [id]: Object.assign({}, o[id], { t }) }));
    playDrum('tap', { loud: 0.4 });
  };
  const grab = (e, id, kind) => {
    e.preventDefault(); e.stopPropagation();
    if (drag) return;
    if (svgRef.current) svgRef.current.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ id, kind, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y, moved: false });
  };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = svgPoint(svgRef.current, e);
    if (drag.kind === 'knob') {
      const s = on[drag.id], a = Math.atan2(p.y - cy(s.r), p.x - cx(s.c)) * 180 / Math.PI;
      if (Math.hypot(p.y - cy(s.r), p.x - cx(s.c)) > 10) turn(drag.id, (Math.round(a / 22.5) + 16) % 16);
    }
    setDrag((d) => (d ? Object.assign({}, d, { x: p.x, y: p.y, moved: d.moved || Math.hypot(p.x - d.x0, p.y - d.y0) > 9 }) : null));
  };
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = svgPoint(svgRef.current, e), d = drag;
    setDrag(null);
    if (d.kind === 'knob') return;
    if (!d.moved) {
      if (on[d.id]) { setPicked(d.id); turn(d.id, (on[d.id].t + 1) % 16); } else setPicked((k) => (k === d.id ? null : d.id));
      return;
    }
    if (p.y > TRAY.y - 6) { if (on[d.id]) { dark(); setOn((o) => { const n = Object.assign({}, o); delete n[d.id]; return n; }); setPicked(null); } return; }
    const s = squareNear(p, d.id);
    if (s && !(on[d.id] && on[d.id].c === s.c && on[d.id].r === s.r)) put(d.id, s);
  };
  const tapFloor = (e) => {
    if (!picked) return;
    const s = on[picked] ? null : squareNear(svgPoint(svgRef.current, e), picked);
    if (s) put(picked, s); else setPicked(null);
  };

  // Drawing.
  const none = { pointerEvents: 'none' };
  const rand = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const stone = ({ c, r }) => {
    const x = X0 + c * S, y = Y0 + r * S, k = r * COLS + c, j = (n) => rand(k * 9 + n) * 8 - 4;
    const right = at(c + 1, r) === '#' && c + 1 < COLS, below = at(c, r + 1) === '#' && r + 1 < ROWS;
    return (
      <g key={'rock' + k}>
        {right && <rect x={x + S - 16} y={y + 6} width="32" height={S - 10} fill="#3f4a63" />}
        {below && <rect x={x + 5} y={y + S - 18} width={S - 10} height="36" fill="#3f4a63" />}
        <rect x={x + 3} y={y + 4} width={S - 6} height={S - 6} rx="14" fill="#3f4a63" />
        <path d={`M ${x + 12 + j(1)} ${y + 14 + j(2)} L ${x + 30 + j(3)} ${y + 9} L ${x + 44 + j(4)} ${y + 18 + j(5)} L ${x + 36 + j(6)} ${y + 32 + j(7)} L ${x + 16 + j(8)} ${y + 30} Z`} fill="#64748b" opacity="0.6" />
        <path d={`M ${x + 36 + j(6)} ${y + 32 + j(7)} L ${x + 47} ${y + 38} L ${x + 36} ${y + 48} L ${x + 18} ${y + 46} L ${x + 16 + j(8)} ${y + 30} Z`} fill="#1e293b" opacity="0.5" />
      </g>
    );
  };
  const glass = (stuck) => (
    <g>
      <rect x="-25" y="-5" width="50" height="10" rx="3" fill={stuck ? '#64748b' : '#a16207'} stroke="#0b1220" strokeWidth="1.5" />
      <rect x="-23" y="-3.5" width="46" height="7" rx="1.5" fill="#dbeafe" />
      <path d="M -18 -2 H 6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M -10 2 H 18" stroke="#93c5fd" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
  const table = (t, chosen, nub) => (
    <g>
      <circle r="24" cy="3" fill="#000" opacity="0.4" />
      <circle r="23" fill="#1e293b" stroke={chosen ? '#e2e8f0' : '#64748b'} strokeWidth="2" />
      {Array.from({ length: 16 }, (_, k) => <path key={k} d="M 18 0 H 21" transform={`rotate(${k * 22.5})`} stroke="#64748b" strokeWidth="1.5" />)}
      <g transform={`rotate(${t * 22.5})`}>{glass(false)}{nub && <circle cx="27" r="6" fill="#fbbf24" stroke="#451a03" strokeWidth="1.5" />}</g>
    </g>
  );
  const crystal = (k, i) => {
    const lit = glowing(k);
    return (
      <g key={'crystal' + i} id={'crystal-' + (i + 1)} transform={`translate(${cx(k.c)} ${cy(k.r)})`} style={none}>
        {lit && <circle r="92" fill="url(#mm-crystal)" />}
        <ellipse cy="19" rx="19" ry="6" fill="#000" opacity="0.4" />
        {[[-13, 6, -22, 0.62], [13, 7, 24, 0.55], [0, 0, 0, 1]].map(([x, y, a, s], n) => (
          <g key={n} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
            <path d="M 0 -26 L 11 -12 L 9 16 L -9 16 L -11 -12 Z" fill={lit ? '#f0abfc' : '#581c87'} stroke={lit ? '#fdf4ff' : '#a78bfa'} strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M 0 -26 L 3 -10 L 1 16 L -9 16 L -11 -12 Z" fill="#fff" opacity={lit ? 0.55 : 0.14} />
            <path d="M -11 -12 L 3 -10 L 11 -12" fill="none" stroke={lit ? '#fff' : '#a78bfa'} strokeWidth="1.2" />
          </g>
        ))}
        {lit && [0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} className="lxaTwinkle" d="M 34 0 H 44" transform={`rotate(${a + 22})`} stroke="#fdf4ff" strokeWidth="2.5" strokeLinecap="round" />)}
      </g>
    );
  };
  // The part of the beam drawn so far.
  const beamPts = [];
  if (lightOn) for (let i = 0; i < path.pts.length; i++) {
    const p = path.pts[i];
    if (p.len <= shown) { beamPts.push(p); continue; }
    const a = path.pts[i - 1], f = (shown - a.len) / (p.len - a.len);
    beamPts.push({ x: a.x + (p.x - a.x) * f, y: a.y + (p.y - a.y) * f });
    break;
  }
  const line = beamPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const tip = beamPts[beamPts.length - 1];
  // The two equal angles at a bounce, on each side of the dashed line that stands straight out from the mirror.
  const bounceAngles = (b, i) => {
    if ((b.e - b.d + 8) % 8 === 4) return null;
    const unit = (d) => { const l = Math.hypot(DX[d], DY[d]); return { x: DX[d] / l, y: DY[d] / l }; };
    const u = unit((b.d + 4) % 8), v = unit(b.e), nl = Math.hypot(u.x + v.x, u.y + v.y), n = { x: (u.x + v.x) / nl, y: (u.y + v.y) / nl };
    const arc = (p, q, R) => `M ${b.x + p.x * R} ${b.y + p.y * R} A ${R} ${R} 0 0 ${p.x * q.y - p.y * q.x > 0 ? 1 : 0} ${b.x + q.x * R} ${b.y + q.y * R}`;
    const wedge = (p, q, R) => `${arc(p, q, R)} L ${b.x} ${b.y} Z`;
    return (
      <g key={'angle' + i}>
        <path d={wedge(u, n, 40)} fill="#22d3ee" opacity="0.28" /><path d={wedge(n, v, 40)} fill="#22d3ee" opacity="0.28" />
        <path d={`${arc(u, n, 40)} ${arc(n, v, 40)}`} fill="none" stroke="#22d3ee" strokeWidth="2.5" />
        <path d={`M ${b.x} ${b.y} l ${n.x * 58} ${n.y * 58}`} stroke="#e2e8f0" strokeWidth="2" strokeDasharray="5 4" />
      </g>
    );
  };
  const held = drag && drag.kind === 'mirror' && drag.moved ? drag : null;
  const ghost = held && held.y < TRAY.y - 6 ? squareNear(held, held.id) : null;
  const FLOOR = { w: COLS * S, h: ROWS * S };
  const chosen = picked && on[picked] && !(held && held.id === picked) ? on[picked] : null;

  return (
    <Panel title="Mirror Maze" caption={live ? 'Drag a mirror into the cave. Turn it by its gold knob.' : 'Drag a mirror into the cave. Turn it by its gold knob. Tap Light to test.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <Art.Defs />
        <defs>
          <radialGradient id="mm-crystal"><stop offset="0" stopColor="#e879f9" stopOpacity="0.55" /><stop offset="1" stopColor="#e879f9" stopOpacity="0" /></radialGradient>
          <radialGradient id="mm-spot"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.75" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <clipPath id="mm-floor"><rect x={X0} y={Y0} width={FLOOR.w} height={FLOOR.h} rx="12" /></clipPath>
        </defs>
        {/* the cave: a rim of rock round a floor of square slabs */}
        <g style={none}>
          <rect x="6" y="6" width={W - 12} height={FLOOR.h + 48} rx="26" fill="#3f4a63" />
          {Array.from({ length: 34 }, (_, i) => { const top = i < 13, bot = i >= 13 && i < 26, x = top || bot ? 46 + (i % 13) * 49 : i % 2 ? 19 : W - 19, y = top ? 18 : bot ? Y0 + FLOOR.h + 12 : 70 + Math.floor((i - 26) / 2) * 96;
            return <ellipse key={i} cx={x} cy={y} rx={top || bot ? 16 + rand(i) * 7 : 8} ry={top || bot ? 7 : 20 + rand(i) * 10} fill={i % 3 ? '#4b5875' : '#334155'} />; })}
        </g>
        <g onClick={tapFloor}>
          <rect id="floor" x={X0} y={Y0} width={FLOOR.w} height={FLOOR.h} rx="12" fill="#111a30" stroke="#0b1220" strokeWidth="4" />
          <g clipPath="url(#mm-floor)" style={none}>
            {Array.from({ length: ROWS * COLS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return (
              <g key={i}>
                <rect x={X0 + c * S + 1} y={Y0 + r * S + 1} width={S - 2} height={S - 2} rx="5" fill={rand(i) > 0.5 ? '#17213a' : '#1a2541'} />
                <circle cx={cx(c)} cy={cy(r)} r="1.8" fill="#475569" />
                <rect id={`c${c}-${r}`} x={X0 + c * S} y={Y0 + r * S} width={S} height={S} fill="none" />
              </g>); })}
          </g>
        </g>
        <g style={none}>
          {things.rock.map((k) => <rect key={k.c + '-' + k.r} x={X0 + k.c * S + 5} y={Y0 + k.r * S + 12} width={S - 8} height={S - 8} rx="14" fill="#000" opacity="0.35" />)}
          {things.rock.map(stone)}
        </g>
        {/* mirrors stuck in the stone */}
        {things.stuck.map((k, i) => (
          <g key={'stuck' + i} transform={`translate(${cx(k.c)} ${cy(k.r)})`} style={none}>
            <rect x="-26" y="-26" width="52" height="52" rx="8" fill="#475569" stroke="#0b1220" strokeWidth="2" />
            <rect x="-26" y="-26" width="52" height="52" rx="8" fill={Art.fill.shade} opacity="0.7" />
            {[[-19, -19], [19, -19], [-19, 19], [19, 19]].map(([x, y]) => <circle key={x + '_' + y} cx={x} cy={y} r="3.5" fill="#94a3b8" stroke="#0b1220" />)}
            <g transform={`rotate(${k.m * 22.5})`}>{glass(true)}</g>
          </g>
        ))}
        {things.C.map(crystal)}
        {ghost && <rect x={X0 + ghost.c * S + 3} y={Y0 + ghost.r * S + 3} width={S - 6} height={S - 6} rx="8" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" style={none} />}
        {/* the tray and the light switch */}
        <rect x={TRAY.x} y={TRAY.y} width={W - 40} height={TRAY.h} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" onClick={() => setPicked(null)} />
        {ids.map((id, i) => <circle key={id} cx={home(i).x} cy={home(i).y} r="27" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" style={none} />)}
        <text x={home(count - 1).x + 44} y={TRAY.y + 42} fontSize="16" fill="#cbd5e1" style={none}>{count > 1 ? 'Mirrors' : 'Mirror'}</text>
        {!live && !canFlash && (
          <g style={none} fontSize="14" fill="#e2e8f0">
            <text x="358" y={TRAY.y + 33}>Battery empty.</text>
            <text x="358" y={TRAY.y + 52}>Mirrors still move.</text>
          </g>
        )}
        {!live && (
          <g id="light" onClick={flash} opacity={canFlash ? 1 : 0.4} style={{ cursor: canFlash ? 'pointer' : 'default' }}>
            <rect x={W - 176} y={TRAY.y + 12} width="140" height="50" rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x={limit === null ? W - 106 : W - 132} y={TRAY.y + 43} textAnchor="middle" fontSize="18" fill="#e2e8f0">Light</text>
            {limit !== null && Array.from({ length: limit }, (_, i) => (
              <g key={i}>
                <rect x={W - 100 + i * 28} y={TRAY.y + 27} width="20" height="22" rx="3" fill={i < limit - used ? '#fbbf24' : '#0f172a'} stroke="#94a3b8" strokeWidth="1.5" />
                <rect x={W - 94 + i * 28} y={TRAY.y + 23} width="8" height="4" fill="#94a3b8" />
              </g>
            ))}
          </g>
        )}
        {/* the child's mirrors */}
        {ids.map((id, i) => {
          const s = on[id], p = held && held.id === id ? held : s ? { x: cx(s.c), y: cy(s.r) } : home(i);
          return (
            <g key={id} id={id} transform={`translate(${p.x} ${p.y})`} onPointerDown={(e) => grab(e, id, 'mirror')} onClick={(e) => e.stopPropagation()} style={{ cursor: 'grab', touchAction: 'none' }}>
              <circle r="27" fill="transparent" />
              {table(s ? s.t : 12, picked === id, !(chosen && picked === id))}
            </g>
          );
        })}
        {/* the beam */}
        {lightOn && beamPts.length > 1 && (
          <g style={none}>
            {showAngles && path.bounces.filter((b) => b.len + 40 <= shown).map(bounceAngles)}
            {[[22, '#fde047', 0.12], [12, '#fde047', 0.25], [5.5, '#fef08a', 0.95], [2, '#ffffff', 1]].map(([w, col, o]) => <polyline key={w} points={line} fill="none" stroke={col} strokeOpacity={o} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />)}
            {path.bounces.filter((b) => b.len <= shown).map((b, i) => <circle key={i} cx={b.x} cy={b.y} r="13" fill="url(#mm-spot)" />)}
            <circle cx={tip.x} cy={tip.y} r="18" fill="url(#mm-spot)" />
          </g>
        )}
        {/* the flashlight */}
        <g id="flashlight" transform={`translate(${cx(torch.c)} ${cy(torch.r)}) rotate(${aim * 45})`} style={none}>
          <rect x="-25" y="-6" width="34" height="18" rx="5" fill="#000" opacity="0.4" />
          <rect x="-26" y="-9" width="32" height="18" rx="5" fill="#dc2626" stroke="#450a0a" strokeWidth="1.5" />
          <path d="M 6 -9 L 17 -15 V 15 L 6 9 Z" fill="#b91c1c" stroke="#450a0a" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="-26" y="-9" width="32" height="18" rx="5" fill={Art.fill.shade} />
          <rect x="-15" y="-3" width="11" height="6" rx="3" fill={lightOn ? '#fde047' : '#450a0a'} />
          <rect x="16" y="-15" width="5" height="30" rx="2.5" fill={lightOn ? '#fef9c3' : '#94a3b8'} />
        </g>
        {/* the gold knob of the mirror in hand */}
        {chosen && (() => { const a = chosen.t * Math.PI / 8, x = cx(chosen.c), y = cy(chosen.r), kx = x + 43 * Math.cos(a), ky = y + 43 * Math.sin(a); return (
          <g id="knob" onPointerDown={(e) => grab(e, picked, 'knob')} onClick={(e) => e.stopPropagation()} style={{ cursor: 'grab', touchAction: 'none' }}>
            <path d={`M ${x + 25 * Math.cos(a)} ${y + 25 * Math.sin(a)} L ${kx} ${ky}`} stroke="#a16207" strokeWidth="4" style={none} />
            <circle cx={kx} cy={ky} r="22" fill="transparent" />
            <circle cx={kx} cy={ky} r="10" fill="#fbbf24" stroke="#451a03" strokeWidth="2" />
            <circle cx={kx - 3} cy={ky - 3} r="3" fill="#fff" opacity="0.7" />
          </g>); })()}
      </svg>
    </Panel>
  );
}
