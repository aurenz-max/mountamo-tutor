function Display({ params, lumina }) {
  // A table seen from above, in squares. A ball waits at the top of a ramp and, when it rolls, keeps going straight
  // until something pushes on it. The child drags bumpers from the tray onto squares and taps one to turn it (4 ways:
  // up and down, leaning /, side to side, leaning \). A slanted bumper turns the ball a quarter turn; a bumper
  // across its path stops it; one along its path lets it pass. A block stops the ball; leaving the table drops it.
  // The goal is the traced path ending in the cup, computed from where the bumpers are and how they are turned,
  // so Check is right without a test roll.
  // params.ramp: { c, r, dir: 'right' | 'left' | 'down' | 'up' }. params.cup: [c, r]. params.blocks: [[c, r]].
  // params.bumpers: how many in the tray (1-2). params.roll: a Roll button (default true).
  // params.dotted: draw the ball's own straight path as a dotted line (default false).
  const COLS = 8, ROWS = 5, CELL = 70, TX = 60, TY = 22;
  const DIRS = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
  const inGrid = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
  const ramp = (() => {
    const p = params.ramp || {};
    const dir = DIRS[p.dir] ? p.dir : 'right';
    const c = Number.isFinite(Number(p.c)) ? Math.round(Number(p.c)) : 0, r = Number.isFinite(Number(p.r)) ? Math.round(Number(p.r)) : 1;
    return { c: inGrid(c, r) ? c : 0, r: inGrid(c, r) ? r : 1, dir };
  })();
  const cup = Array.isArray(params.cup) && inGrid(params.cup[0], params.cup[1]) ? { c: params.cup[0], r: params.cup[1] } : { c: 4, r: 3 };
  const blocks = (Array.isArray(params.blocks) ? params.blocks : [[6, 1]]).filter(b => Array.isArray(b) && inGrid(b[0], b[1])).map(b => ({ c: b[0], r: b[1] }));
  const nB = Math.max(1, Math.min(2, Math.round(Number(params.bumpers) || 1)));
  const canRoll = params.roll === undefined ? true : !!params.roll;
  const dotted = !!params.dotted;
  const bids = Array.from({ length: nB }, (_, k) => k + 1);

  // bump[id] = { at: { c, r } | null, turns } ; angle = 90 + 45 * turns (90 = up and down on the screen).
  const [bump, setBump] = useState(() => Object.fromEntries(bids.map(id => [id, { at: null, turns: 0 }])));
  const [hold, setHold] = useState(null);
  const [run, setRun] = useState(null); // { pts, end, k }
  const svgRef = useRef(null);
  const timer = useRef(null);

  const angleOf = b => (((90 + 45 * b.turns) % 180) + 180) % 180;
  const isBlock = (c, r) => blocks.some(b => b.c === c && b.r === r);
  const bumperAt = (c, r) => bids.find(id => bump[id].at && bump[id].at.c === c && bump[id].at.r === r);
  const fixedAt = (c, r) => (ramp.c === c && ramp.r === r) || (cup.c === c && cup.r === r) || isBlock(c, r);

  // Trace the ball from the ramp: straight on until a bumper, a block, the cup or the edge.
  const trace = () => {
    let c = ramp.c, r = ramp.r, [dx, dy] = DIRS[ramp.dir];
    const pts = [{ c, r }];
    for (let guard = 0; guard < 60; guard++) {
      const nc = c + dx, nr = r + dy;
      if (!inGrid(nc, nr)) { pts.push({ c: nc, r: nr }); return { pts, end: 'edge' }; }
      if (isBlock(nc, nr) || (ramp.c === nc && ramp.r === nr)) return { pts, end: 'block' };
      if (cup.c === nc && cup.r === nr) { pts.push({ c: nc, r: nr }); return { pts, end: 'cup' }; }
      const id = bumperAt(nc, nr);
      if (id) {
        const a = angleOf(bump[id]);
        const across = (dx !== 0 && a === 90) || (dy !== 0 && a === 0);
        if (across) return { pts, end: 'bumper' };
        if (a === 45) { const t = dx; dx = dy; dy = t; }
        else if (a === 135) { const t = dx; dx = -dy; dy = -t; }
      }
      c = nc; r = nr; pts.push({ c, r });
    }
    return { pts, end: 'stuck' };
  };
  const path = trace();
  const goalMet = path.end === 'cup';
  const placeKey = bids.map(id => `${bump[id].at ? bump[id].at.c + ',' + bump[id].at.r : '-'}:${angleOf(bump[id])}`).join('|');

  const slantName = a => (a === 90 ? 'up and down' : a === 0 ? 'side to side' : a === 45 ? 'leaning like \\' : 'leaning like /');
  const endName = { cup: 'dropped into the cup', block: 'stopped against a block', bumper: 'hit a bumper across its way and stopped', edge: 'rolled off the edge of the table', stuck: 'kept bouncing' };
  const sq = (c, r) => `column ${c + 1}, row ${r + 1}`;
  const done = run && run.k >= run.pts.length - 1;
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      table: `${COLS} squares across, ${ROWS} down`,
      ramp: `${sq(ramp.c, ramp.r)}, the ball rolls ${ramp.dir}`,
      cup: sq(cup.c, cup.r),
      blocks: blocks.map(b => sq(b.c, b.r)),
      bumpers: bids.map(id => (bump[id].at ? `on the table at ${sq(bump[id].at.c, bump[id].at.r)}, ${slantName(angleOf(bump[id]))}` : `in the tray, ${slantName(angleOf(bump[id]))}`)),
      ...(dotted ? { dottedLine: 'shows where the ball rolls on its own' } : {}),
      ...(canRoll ? { testRoll: done ? `the ball ${endName[run.end]}` : run ? 'rolling' : 'not yet' } : { testRoll: 'none this time' }),
    });
  }, [goalMet, placeKey, run && run.k]);

  useEffect(() => () => clearTimeout(timer.current), []);
  const stopRun = () => { clearTimeout(timer.current); setRun(null); };
  const roll = () => {
    clearTimeout(timer.current);
    const t = trace();
    setRun({ ...t, k: 0 });
    const step = k => {
      timer.current = setTimeout(() => {
        setRun(r => (r ? { ...r, k } : r));
        if (k < t.pts.length - 1) step(k + 1);
      }, k === 1 ? 120 : 260);
    };
    step(1);
  };

  // ---------- hands ----------
  const center = (c, r) => ({ x: TX + c * CELL + CELL / 2, y: TY + r * CELL + CELL / 2 });
  const TRAY_Y = TY + ROWS * CELL + 34;
  const traySpot = id => ({ x: 120 + (id - 1) * 110, y: TRAY_Y + 50 });
  const posOf = id => {
    if (hold && hold.id === id && hold.moved) return { x: hold.x, y: hold.y };
    const b = bump[id];
    return b.at ? center(b.at.c, b.at.r) : traySpot(id);
  };
  const down = (id, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setHold({ id, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false });
  };
  const move = e => {
    if (!hold || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e);
    const moved = hold.moved || Math.hypot(p.x - hold.sx, p.y - hold.sy) > 8;
    setHold({ ...hold, x: p.x, y: p.y, moved });
  };
  const up = e => {
    if (!hold) return;
    const id = hold.id;
    if (!hold.moved) {
      setBump(b => ({ ...b, [id]: { ...b[id], turns: b[id].turns + 1 } }));
    } else {
      const p = svgPoint(svgRef.current, e);
      const c = Math.floor((p.x - TX) / CELL), r = Math.floor((p.y - TY) / CELL);
      const other = inGrid(c, r) ? bumperAt(c, r) : null;
      const ok = inGrid(c, r) && !fixedAt(c, r) && (!other || other === id);
      setBump(b => ({ ...b, [id]: { ...b[id], at: ok ? { c, r } : null } }));
    }
    setHold(null);
    stopRun();
  };

  // ---------- pictures ----------
  const shadow = (x, y, rx, ry) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#btShadow)" />;
  const block = (c, r) => {
    const { x, y } = center(c, r);
    return <g key={`b${c}-${r}`}>
      {shadow(x - 6, y + 8, 34, 30)}
      <path d={`M ${x - 26} ${y + 26} L ${x - 32} ${y + 32} H ${x + 20} L ${x + 26} ${y + 26} Z`} fill="#78350f" />
      <path d={`M ${x - 26} ${y - 26} L ${x - 32} ${y - 20} V ${y + 32} L ${x - 26} ${y + 26} Z`} fill="#92400e" />
      <rect x={x - 26} y={y - 26} width="52" height="52" rx="3" fill="#d97706" />
      <rect x={x - 26} y={y - 26} width="52" height="52" rx="3" fill="url(#btShadeTop)" />
      <rect x={x - 18} y={y - 18} width="36" height="36" rx="2" fill="none" stroke="#92400e" strokeOpacity="0.6" strokeWidth="2" />
    </g>;
  };
  const cupPic = () => {
    const { x, y } = center(cup.c, cup.r);
    return <g>
      {shadow(x - 5, y + 6, 32, 30)}
      <circle cx={x} cy={y} r="28" fill="#f1f5f9" />
      <circle cx={x} cy={y} r="28" fill="url(#btCupRim)" />
      <circle cx={x} cy={y} r="21" fill="#0b1220" />
      <circle cx={x + 3} cy={y + 3} r="17" fill="#020617" />
      <path d={`M ${x - 28} ${y} A 28 28 0 0 1 ${x} ${y - 28}`} fill="none" stroke="#ef4444" strokeWidth="4" />
      <path d={`M ${x} ${y + 28} A 28 28 0 0 1 ${x - 28} ${y}`} fill="none" stroke="#ef4444" strokeWidth="4" opacity="0.8" />
    </g>;
  };
  const rampPic = () => {
    const { x, y } = center(ramp.c, ramp.r);
    const rot = { right: 0, down: 90, left: 180, up: 270 }[ramp.dir];
    return <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x="-38" y="-24" width="70" height="56" rx="4" fill="#000" opacity="0.35" filter="url(#btSoft)" />
      <rect x="-36" y="-26" width="68" height="52" rx="4" fill="url(#btRamp)" />
      <rect x="-36" y="-26" width="68" height="7" fill="#a16207" />
      <rect x="-36" y="19" width="68" height="7" fill="#a16207" />
      <rect x="-36" y="-26" width="68" height="3" fill="#fde68a" opacity="0.5" />
      {[-24, -10, 4, 18].map(k => <line key={k} x1={k} y1="-19" x2={k} y2="19" stroke="#78350f" strokeOpacity="0.35" />)}
      <path d="M 22 -8 L 32 0 L 22 8" fill="none" stroke="#78350f" strokeOpacity="0.6" strokeWidth="2.5" />
    </g>;
  };
  const ball = () => {
    const pts = run ? run.pts : [{ c: ramp.c, r: ramp.r }];
    const k = run ? Math.min(run.k, pts.length - 1) : 0;
    const p = pts[k];
    let { x, y } = center(p.c, p.r);
    if (!run) { const [dx, dy] = DIRS[ramp.dir]; x -= dx * 18; y -= dy * 18; }
    const off = !inGrid(p.c, p.r);
    const inCup = run && run.end === 'cup' && k === pts.length - 1;
    return <g style={{ transform: `translate(${x}px, ${y}px)`, transition: run && k > 0 ? 'transform 0.26s linear' : 'none' }}>
      <g style={{ opacity: off ? 0 : 1, transform: `scale(${inCup ? 0.6 : 1})`, transition: 'opacity 0.4s 0.2s, transform 0.3s 0.2s' }}>
        <ellipse cx="-4" cy="6" rx="15" ry="11" fill="url(#btShadow)" />
        <circle r="15" fill="#e11d48" />
        <circle r="15" fill="url(#btMarble)" />
        <ellipse cx="-5" cy="-6" rx="5" ry="3.5" fill="#fff" opacity="0.85" transform="rotate(-35 -5 -6)" />
        <circle cx="6" cy="7" r="2" fill="#fff" opacity="0.35" />
      </g>
    </g>;
  };
  const bumperPic = (id, a) => <g style={{ transform: `rotate(${90 + 45 * bump[id].turns}deg)`, transition: 'transform 0.2s ease-out' }}>
    <rect x="-33" y="-6" width="70" height="20" rx="9" fill="#000" opacity="0.4" filter="url(#btSoft)" />
    <rect x="-34" y="-6" width="68" height="16" rx="8" fill="#0e7490" />
    <rect x="-34" y="-10" width="68" height="16" rx="8" fill="#22d3ee" />
    <rect x="-34" y="-10" width="68" height="16" rx="8" fill="url(#btShadeTop)" />
    <rect x="-30" y="-8" width="60" height="3" rx="1.5" fill="#ecfeff" opacity="0.55" />
    {[-26, 26].map(px => <g key={px}><circle cx={px} cy="-2" r="4" fill="url(#btChrome)" /><circle cx={px} cy="-2" r="1.4" fill="#334155" /></g>)}
  </g>;
  const bumperItem = id => {
    const p = posOf(id);
    const lifted = hold && hold.id === id && hold.moved;
    return <g key={id} id={`bumper-${id}`} transform={`translate(${p.x} ${p.y}) scale(${lifted ? 1.08 : 1})`}
      onPointerDown={e => down(id, e)} onPointerUp={up} onPointerCancel={() => setHold(null)}
      style={{ cursor: 'grab', touchAction: 'none' }}>
      <rect x="-34" y="-34" width="68" height="68" rx="10" fill="transparent" />
      {bumperPic(id)}
    </g>;
  };

  // the ball's own straight path, ignoring bumpers
  const dottedLine = () => {
    let c = ramp.c, r = ramp.r; const [dx, dy] = DIRS[ramp.dir];
    while (inGrid(c + dx, r + dy) && !isBlock(c + dx, r + dy) && !(cup.c === c + dx && cup.r === r + dy)) { c += dx; r += dy; }
    const a = center(ramp.c, ramp.r), b = center(c, r);
    const ex = inGrid(c + dx, r + dy) ? 0 : dx * 34, ey = inGrid(c + dx, r + dy) ? 0 : dy * 34;
    return <line x1={a.x + dx * 36} y1={a.y + dy * 36} x2={b.x + ex} y2={b.y + ey} stroke="#e2e8f0" strokeOpacity="0.7" strokeWidth="3" strokeDasharray="3 9" strokeLinecap="round" />;
  };

  const W = 680, H = TRAY_Y + 104;
  const TW = COLS * CELL, TH = ROWS * CELL;
  return (
    <Panel title="Bump and Turn" caption={canRoll ? 'Drag a bumper onto the table. Tap it to turn it. Tap Roll to test.' : 'Drag a bumper onto the table. Tap it to turn it.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="btShadeTop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0.04" />
            <stop offset="1" stopColor="#000" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="btTable" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c58b3c" />
            <stop offset="1" stopColor="#9a6327" />
          </linearGradient>
          <linearGradient id="btRamp" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fcd34d" />
            <stop offset="1" stopColor="#a16207" />
          </linearGradient>
          <linearGradient id="btChrome" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4f4f5" />
            <stop offset="1" stopColor="#52525b" />
          </linearGradient>
          <radialGradient id="btMarble" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.45" />
          </radialGradient>
          <radialGradient id="btCupRim" cx="0.4" cy="0.35" r="0.7">
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.3" />
          </radialGradient>
          <radialGradient id="btShadow">
            <stop offset="0" stopColor="#000" stopOpacity="0.55" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <filter id="btSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        {/* the table: a wooden top seen from above and its front edge */}
        <rect x={TX - 6} y={TY + 10} width={TW + 12} height={TH + 16} rx="12" fill="#000" opacity="0.45" filter="url(#btSoft)" />
        <rect x={TX - 10} y={TY + TH} width={TW + 20} height="20" rx="6" fill="#6b3f12" />
        <rect x={TX - 10} y={TY + TH} width={TW + 20} height="20" rx="6" fill="url(#btShadeTop)" />
        <rect x={TX - 10} y={TY - 10} width={TW + 20} height={TH + 20} rx="12" fill="url(#btTable)" stroke="#5b3410" strokeWidth="2" />
        {Array.from({ length: ROWS * 3 }, (_, k) => <path key={k} d={`M ${TX - 6} ${TY - 4 + k * 24} q ${TW / 3} 4 ${TW / 2} 0 t ${TW / 2 + 6} 1`} fill="none" stroke="#7c4a12" strokeOpacity="0.22" strokeWidth="1.5" />)}
        {Array.from({ length: COLS + 1 }, (_, k) => <line key={'v' + k} x1={TX + k * CELL} y1={TY} x2={TX + k * CELL} y2={TY + TH} stroke="#fef3c7" strokeOpacity="0.16" />)}
        {Array.from({ length: ROWS + 1 }, (_, k) => <line key={'h' + k} x1={TX} y1={TY + k * CELL} x2={TX + TW} y2={TY + k * CELL} stroke="#fef3c7" strokeOpacity="0.16" />)}
        {Array.from({ length: COLS * ROWS }, (_, k) => { const c = k % COLS, r = Math.floor(k / COLS); return <rect key={'cell' + k} id={`cell-${c}-${r}`} x={TX + c * CELL + 4} y={TY + r * CELL + 4} width={CELL - 8} height={CELL - 8} fill="transparent" style={{ pointerEvents: 'none' }} />; })}
        {dotted && dottedLine()}
        {cupPic()}
        {blocks.map(b => block(b.c, b.r))}
        {rampPic()}
        {/* the tray */}
        <rect x="24" y={TRAY_Y} width={W - 48} height="96" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {bids.map(id => { const s = traySpot(id); return <rect key={'slot' + id} x={s.x - 40} y={s.y - 40} width="80" height="80" rx="12" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />; })}
        {canRoll && (
          <g id="roll" onClick={roll} style={{ cursor: 'pointer' }}>
            <rect x={W - 190} y={TRAY_Y + 22} width="140" height="54" rx="14" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x={W - 120} y={TRAY_Y + 57} textAnchor="middle" fontSize="21" fontWeight="700" fill="#e2e8f0">Roll</text>
          </g>
        )}
        {ball()}
        {bids.map(bumperItem)}
      </svg>
    </Panel>
  );
}
