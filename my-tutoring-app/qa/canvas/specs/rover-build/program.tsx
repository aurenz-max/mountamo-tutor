function Display({ params, lumina }) {
  // A delivery rover must carry crates along a course to the flag. The child taps part cards to fit a body, wheels
  // and a battery, then taps Go. Code runs the rover along the course:
  //   crates: a body carries only so many; extra crates fall off at the start.
  //   sand: small wheels sink; big wheels and tracks cross.
  //   hill: the rover climbs when its weight (body + battery + crates + 1 for tracks) is at most 7 on wheels or 10 on
  //         tracks; otherwise it slides back down.
  //   battery: each stretch of course uses weight / 3; the rover stops when the battery runs out.
  // The child drags a part card onto the rover bay to fit it (a drag, not a tap, so fitting is building).
  // params.course: list of 'flat' | 'sand' | 'hill'; params.crates: crates to deliver; params.coins: what the parts
  // may cost (0 = no limit); params.start: { body, wheels, battery } fitted at the start.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  const tyre = (cx, cy, r, key) => (
    <g key={key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
      <circle r={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={Math.max(1.2, r * 0.07)} />
      <circle r={r * 0.86} fill="none" stroke="#33415c" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />
      <circle r={r * 0.6} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle r={r * 0.42} fill="#475569" />
      {r > 8 ? [0, 72, 144, 216, 288].map(a => <circle key={a} cy={-r * 0.3} r={r * 0.07} fill="#e2e8f0" transform={`rotate(${a})`} />) : null}
      <circle r={r * 0.15} fill="#e2e8f0" />
    </g>
  );
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // A wooden crate: planks, a frame round them, a brace and nails.
  const crate = (x, y, w, h, key) => { const t = Math.min(w, h) * 0.14; return (
    <g key={key} style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} rx={t * 0.4} fill="#7a4317" stroke="#f0b574" strokeWidth={Math.max(1.4, w * 0.03)} />
      {[0.25, 0.5, 0.75].map(f => <path key={f} d={`M ${x + t} ${y + h * f} H ${x + w - t}`} stroke="#43210a" strokeWidth={Math.max(1, h * 0.025)} />)}
      <path d={`M ${x + t} ${y + h - t} L ${x + w - t} ${y + t}`} stroke="#43210a" strokeWidth={t * 1.25} /><path d={`M ${x + t} ${y + h - t} L ${x + w - t} ${y + t}`} stroke="#b06a2c" strokeWidth={t * 0.9} />
      <rect x={x + t / 2} y={y + t / 2} width={w - t} height={h - t} fill="none" stroke="#b06a2c" strokeWidth={t} />
      <rect x={x + t} y={y + t} width={w - 2 * t} height={h - 2 * t} fill="none" stroke="#43210a" strokeWidth={Math.max(0.8, w * 0.015)} />
      <rect x={x} y={y} width={w} height={h} rx={t * 0.4} fill={Art.fill.shade} />
      {w > 26 ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => <circle key={a + '-' + b} cx={x + t / 2 + a * (w - t)} cy={y + t / 2 + b * (h - t)} r={t * 0.17} fill="#f3d9b8" />) : null}
    </g>
  ); };

  const course = Array.isArray(params?.course) && params.course.length ? params.course.slice(0, 10) : ['flat', 'sand', 'flat'];
  const crates = Number.isInteger(params?.crates) ? params.crates : 1;
  const coins = Number.isInteger(params?.coins) ? params.coins : 0;
  const start = params?.start || { body: 'light', wheels: 'small', battery: 'small' };

  const PARTS = {
    body: [
      { id: 'light', name: 'light frame', weight: 2, cost: 1, carries: 1 },
      { id: 'sturdy', name: 'sturdy box', weight: 4, cost: 2, carries: 3 },
    ],
    wheels: [
      { id: 'small', name: 'small wheels', weight: 0, cost: 1 },
      { id: 'big', name: 'big wheels', weight: 0, cost: 2 },
      { id: 'tracks', name: 'tracks', weight: 1, cost: 3 },
    ],
    battery: [
      { id: 'small', name: 'small battery', weight: 1, cost: 1, energy: 10 },
      { id: 'big', name: 'big battery', weight: 3, cost: 2, energy: 20 },
    ],
  };
  const find = (k, id) => PARTS[k].find((p) => p.id === id) || PARTS[k][0];

  const [fit, setFit] = useState({ body: start.body, wheels: start.wheels, battery: start.battery });
  const [run, setRun] = useState(null); // { end, why }
  const [t, setT] = useState(0);
  const [held, setHeld] = useState(null); // { k, id, icon, x, y }

  const body = find('body', fit.body), wheels = find('wheels', fit.wheels), battery = find('battery', fit.battery);
  const cost = body.cost + wheels.cost + battery.cost;
  const carried = Math.min(crates, body.carries);
  const weight = body.weight + wheels.weight + battery.weight + carried;

  // Where the rover stops: the number of stretches it finishes, and why it stopped.
  const simulate = () => {
    if (carried < crates) return { end: 0, why: 'crates fell off at the start' };
    let energy = battery.energy;
    for (let i = 0; i < course.length; i++) {
      const k = course[i];
      if (k === 'sand' && wheels.id === 'small') return { end: i + 0.35, why: 'sank in the sand' };
      if (k === 'hill' && weight > (wheels.id === 'tracks' ? 10 : 7)) return { end: i + 0.3, why: 'slid back down the hill' };
      const use = weight / 3;
      if (energy + 1e-9 < use) return { end: i + energy / use, why: 'battery ran out' };
      energy -= use;
    }
    return { end: course.length, why: 'reached the flag' };
  };

  const go = () => {
    const r = simulate();
    setRun(r);
    let s = 0;
    const id = setInterval(() => { s = Math.min(1, s + 0.03); setT(s); if (s >= 1) clearInterval(id); }, 30);
  };
  const choose = (k, id) => {
    const next = { ...fit, [k]: id };
    const c = find('body', next.body).cost + find('wheels', next.wheels).cost + find('battery', next.battery).cost;
    if (coins > 0 && c > coins) return;
    setFit(next); setRun(null); setT(0);
  };

  useEffect(() => {
    // The build is judged, not the test run: a child sure of the build can Check without testing (USER 11-18).
    lumina.goal(simulate().end >= course.length && carried === crates && (coins === 0 || cost <= coins));
    const s = {
      view: 'top: the course from start to flag; bottom: the rover and cards of parts to fit',
      course: course.join(', '),
      cratesToDeliver: crates,
      fitted: { body: body.name, wheels: wheels.name, battery: battery.name },
    };
    if (coins > 0) s.coinsLeft = coins - cost;
    if (run) s.lastRun = run.why + (run.end < course.length ? ' on stretch ' + (Math.floor(run.end) + 1) : '');
    lumina.scene(s);
  }, [fit, run]);

  // Course drawing.
  const CX0 = 40, CX1 = 600, CY = 150;
  const SEG = (CX1 - CX0) / course.length;
  const groundY = (x) => {
    const i = Math.min(course.length - 1, Math.max(0, Math.floor((x - CX0) / SEG)));
    if (course[i] !== 'hill') return CY;
    const u = (x - CX0 - i * SEG) / SEG;
    return CY - 56 * Math.sin(Math.PI * u);
  };
  const roverX = run ? CX0 + SEG * run.end * Math.min(1, t * 1.15) : CX0;
  const sliding = run && run.why.startsWith('slid') && t > 0.85;
  const rx = sliding ? roverX - 30 * ((t - 0.85) / 0.15) : roverX;
  const sank = run && run.why.startsWith('sank') && t > 0.85 ? 8 : 0;

  const costWith = (k, id) => { const n = { ...fit, [k]: id }; return find('body', n.body).cost + find('wheels', n.wheels).cost + find('battery', n.battery).cost; };
  const card = (k, p, x, y) => {
    const on = fit[k] === p.id;
    // A card that would go over the coins with the parts now fitted is dimmed and cannot be picked up.
    const tooDear = coins > 0 && costWith(k, p.id) > coins;
    return (
      <g key={k + p.id} id={'part-' + k + '-' + p.id} opacity={tooDear ? 0.35 : 1} style={{ cursor: tooDear ? 'default' : 'grab', touchAction: 'none' }}
        onPointerDown={(e) => { e.preventDefault(); if (tooDear) return; const q = svgPoint(e.currentTarget.ownerSVGElement, e); setHeld({ k, id: p.id, x: q.x, y: q.y }); }}>
        <rect x={x} y={y} width="100" height="86" rx="12" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#94a3b8' : '#475569'} strokeWidth={on ? 3 : 2} />
        <g style={{ pointerEvents: 'none' }}>{partPic(k, p.id, x + 50, y + 17)}</g>
        <text x={x + 50} y={y + 45} fill="#e2e8f0" fontSize="13" fontWeight="600" textAnchor="middle">{p.name}</text>
        <text x={x + 50} y={y + 62} fill="#cbd5e1" fontSize="12" textAnchor="middle">{'weight ' + p.weight + (p.carries ? ' · holds ' + p.carries : '')}</text>
        <text x={x + 50} y={y + 78} fill="#cbd5e1" fontSize="12" textAnchor="middle">{p.cost}</text>
        <Drawn x={x + 66} y={y + 74} textAnchor="middle" dominantBaseline="middle" fontSize="15">🪙</Drawn>
      </g>
    );
  };

  // The parts, drawn at the size the rover uses (k = 1 is the small rover); each card shows the same part.
  const bodyPic = (id, x, top, w, h, k) => (id === 'sturdy'
    ? <g>{paint('#8a4d1a', <rect x={x - w / 2} y={top} width={w} height={h} rx={4 * k} />, { width: 1.5 * k })}<path d={'M ' + (x - w / 2 + 2 * k) + ' ' + (top + h * 0.5) + ' h ' + (w - 4 * k) + ' M ' + (x - w / 6) + ' ' + (top + 2 * k) + ' v ' + (h - 4 * k) + ' M ' + (x + w / 6) + ' ' + (top + 2 * k) + ' v ' + (h - 4 * k)} stroke="#4e270b" strokeWidth={1.4 * k} /></g>
    : <g>{paint('#5b7594', <path d={'M ' + (x - w / 2) + ' ' + (top + h * 0.62) + ' H ' + (x + w / 2) + ' L ' + (x + w / 2 - 6 * k) + ' ' + (top + h) + ' H ' + (x - w / 2 + 6 * k) + ' Z'} />, { width: 1.5 * k })}<path d={'M ' + (x - w / 2 + 3 * k) + ' ' + (top + h * 0.62) + ' V ' + (top + 1.5 * k) + ' H ' + (x + w / 2 - 3 * k) + ' V ' + (top + h * 0.62) + ' M ' + (x - w / 6) + ' ' + (top + 1.5 * k) + ' V ' + (top + h * 0.62) + ' M ' + (x + w / 6) + ' ' + (top + 1.5 * k) + ' V ' + (top + h * 0.62)} fill="none" stroke="#c3d4ea" strokeWidth={2 * k} strokeLinejoin="round" /></g>);
  const wheelPic = (cx, cy, r, big) => <g>{tyre(cx, cy, r)}{big ? Array.from({ length: 12 }, (_, i) => <rect key={i} x={cx - r * 0.09} y={cy - r * 1.06} width={r * 0.18} height={r * 0.2} fill="#8ea3c7" transform={'rotate(' + i * 30 + ' ' + cx + ' ' + cy + ')'} />) : null}</g>;
  const trackPic = (x, bottom, w, r, k) => (
    <g>
      <rect x={x - w / 2} y={bottom - 2 * r} width={w} height={2 * r} rx={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={1.8 * k} />
      <rect x={x - w / 2} y={bottom - 2 * r} width={w} height={2 * r} rx={r} fill="none" stroke="#64789c" strokeWidth={3 * k} strokeDasharray={3 * k + ' ' + 2.4 * k} />
      {[-1, -0.33, 0.33, 1].map((f) => <circle key={f} cx={x + f * (w / 2 - r)} cy={bottom - r} r={r * 0.55} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth={0.7 * k} />)}
    </g>
  );
  const batteryPic = (x, y, w, h, k) => (
    <g>{paint('#1f8f63', <rect x={x} y={y} width={w} height={h} rx={1.6 * k} />, { width: 1.2 * k })}
      <rect x={x + w} y={y + h * 0.3} width={1.8 * k} height={h * 0.4} fill="#dbe5f5" /><path d={'M ' + (x + w * 0.56) + ' ' + (y + h * 0.16) + ' l ' + -h * 0.26 + ' ' + h * 0.4 + ' h ' + h * 0.3 + ' l ' + -h * 0.22 + ' ' + h * 0.32} fill="none" stroke="#fff3b0" strokeWidth={1.2 * k} strokeLinejoin="round" /></g>
  );
  // One part on its own, its middle at (x, y): on a card, and in the hand while it is dragged.
  const partPic = (kind, id, x, y) => (kind === 'body' ? bodyPic(id, x, y - 9, 44, 18, 0.9)
    : kind === 'battery' ? batteryPic(x - (id === 'big' ? 16 : 9), y - 8, id === 'big' ? 32 : 18, 15, 1.3)
      : id === 'tracks' ? trackPic(x, y + 9, 48, 9, 0.9) : <g>{wheelPic(x - 13, y, id === 'big' ? 12 : 7.5, id === 'big')}{wheelPic(x + 13, y, id === 'big' ? 12 : 7.5, id === 'big')}</g>);

  const rover = (x, y, k) => {
    const w = 64 * k, h = 26 * k;
    const wr = (wheels.id === 'big' ? 13 : wheels.id === 'tracks' ? 10 : 8) * k;
    return (
      <g>
        {bodyPic(body.id, x, y - h - wr, w, h, k)}
        {batteryPic(x - w / 2 + 4 * k, y - h - wr - 10 * k, (battery.id === 'big' ? 20 : 11) * k, 10 * k, k)}
        {Array.from({ length: carried }, (_, i) => crate(x + (i * 13 - 6) * k, y - h - wr - 12 * k, 11 * k, 11 * k, i))}
        {wheels.id === 'tracks' ? trackPic(x, y, w, wr, k)
          : [-1, 1].map((s) => <g key={s}>{wheelPic(x + s * (w / 2 - wr), y - wr, wr, wheels.id === 'big')}</g>)}
      </g>
    );
  };

  return (
    <Panel title="Rover Yard" caption="Drag a part card onto the rover to fit it. Tap Go.">
      <svg viewBox={'0 0 680 520'} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}
        onPointerMove={(e) => { if (held) { const q = svgPoint(e.currentTarget, e); setHeld({ ...held, x: q.x, y: q.y }); } }}
        onPointerUp={(e) => { if (!held) return; const q = svgPoint(e.currentTarget, e); if (q.x > 18 && q.x < 308 && q.y > 228 && q.y < 418) choose(held.k, held.id); setHeld(null); }}>
        <Art.Defs />
        <rect width="680" height="520" fill="#0b1224" />
        <clipPath id="course"><rect x="14" y="14" width="652" height="190" rx="14" /></clipPath><g clipPath="url(#course)">{night(680, 204, CY, 20)}</g><rect x="14" y="14" width="652" height="190" rx="14" fill="none" stroke="#475569" strokeWidth="2" />
        {course.map((k, i) => {
          const x = CX0 + i * SEG;
          if (k === 'hill') return <path key={i} d={'M ' + x + ' ' + CY + ' Q ' + (x + SEG / 2) + ' ' + (CY - 112) + ' ' + (x + SEG) + ' ' + CY + ' L ' + (x + SEG) + ' ' + (CY + 30) + ' L ' + x + ' ' + (CY + 30) + ' Z'} fill="#2f5f33" stroke="#8fd98f" strokeWidth="1.6" />;
          if (k === 'sand') return (
            <g key={i}>
              <rect x={x} y={CY} width={SEG} height="30" fill="#a8803a" /><path d={"M " + x + " " + CY + " h " + SEG} stroke="#f5d894" strokeWidth="1.8" />
              {Array.from({ length: 6 }, (_, d) => <circle key={d} cx={x + 8 + d * (SEG - 16) / 5} cy={CY + 8 + (d % 2) * 10} r="2" fill="#e3bf78" />)}
            </g>
          );
          return <g key={i}><rect x={x} y={CY} width={SEG} height="30" fill="#3b4458" /><path d={"M " + x + " " + CY + " h " + SEG} stroke="#aab7cd" strokeWidth="1.8" />{Array.from({ length: 5 }, (_, d) => <path key={d} d={"M " + (x + 8 + d * (SEG - 20) / 4) + " " + (CY + 9 + (d % 2) * 11) + " l 5 -2 l 4 3"} fill="none" stroke="#6b7890" strokeWidth="1.6" />)}</g>;
        })}
        {course.map((k, i) => <line key={'d' + i} x1={CX0 + i * SEG} y1={CY + 30} x2={CX0 + i * SEG} y2={CY + 40} stroke="#94a3b8" strokeWidth="1.5" />)}
        <line x1={CX1 + 14} y1={CY} x2={CX1 + 14} y2={CY - 50} stroke="#e2e8f0" strokeWidth="3" />
        <path d={'M ' + (CX1 + 14) + ' ' + (CY - 50) + ' l 22 8 l -22 8 Z'} fill="#f472b6" />
        <g transform={'translate(0,' + sank + ')'}>{rover(rx, groundY(rx), 0.75)}</g>
        {/* Crates the body cannot hold stay on the ground: at the start of the course and beside the rover in the bay. */}
        {Array.from({ length: crates - carried }, (_, i) => (
          crate(CX0 + 30 + i * 12, CY - 10, 10, 10, 'left' + i)
        ))}

        <rect id="rover-bay" x="18" y="228" width="290" height="190" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray={held ? '6 5' : undefined} /><path d="M 32 361 H 294" stroke="#8ea3c7" strokeWidth="2" />
        {rover(163, 360, 2.2)}
        {Array.from({ length: crates - carried }, (_, i) => (
          crate(270 - i * 28, 336, 24, 24, 'bayleft' + i)
        ))}
        <text x="163" y="404" fill="#cbd5e1" fontSize="14" textAnchor="middle">{crates === 1 ? '1 crate to deliver' : crates + ' crates to deliver'}</text>

        {['body', 'wheels', 'battery'].map((k, r) => PARTS[k].map((p, c) => card(k, p, 332 + c * 110, 222 + r * 96)))}

        {held && <g transform={"translate(" + held.x + " " + held.y + ") scale(1.4)"} style={{ pointerEvents: 'none' }}>{partPic(held.k, held.id, 0, 0)}</g>}
        <g id="go" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x="18" y="436" width="130" height="56" rx="14" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <text x="83" y="471" fill="#e2e8f0" fontSize="20" fontWeight="700" textAnchor="middle">Go</text>
        </g>
        {coins > 0 && (
          <g>
            <rect x="162" y="436" width="146" height="56" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x="176" y="460" fill="#cbd5e1" fontSize="13" fontWeight="600">{'coins left: ' + Math.max(0, coins - cost)}</text>
            {Array.from({ length: Math.max(0, coins - cost) }, (_, i) => <Drawn key={i} x={176 + i * 18} y="484" fontSize="16">🪙</Drawn>)}
          </g>
        )}
      </svg>
    </Panel>
  );
}
