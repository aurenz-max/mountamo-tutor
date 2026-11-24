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
  const course = Array.isArray(params?.course) && params.course.length ? params.course.slice(0, 10) : ['flat', 'sand', 'flat'];
  const crates = Number.isInteger(params?.crates) ? params.crates : 1;
  const coins = Number.isInteger(params?.coins) ? params.coins : 0;
  const start = params?.start || { body: 'light', wheels: 'small', battery: 'small' };

  const PARTS = {
    body: [
      { id: 'light', name: 'light frame', weight: 2, cost: 1, carries: 1, icon: '🛒' },
      { id: 'sturdy', name: 'sturdy box', weight: 4, cost: 2, carries: 3, icon: '📦' },
    ],
    wheels: [
      { id: 'small', name: 'small wheels', weight: 0, cost: 1, icon: '⚪' },
      { id: 'big', name: 'big wheels', weight: 0, cost: 2, icon: '🛞' },
      { id: 'tracks', name: 'tracks', weight: 1, cost: 3, icon: '⛓️' },
    ],
    battery: [
      { id: 'small', name: 'small battery', weight: 1, cost: 1, energy: 10, icon: '🔋' },
      { id: 'big', name: 'big battery', weight: 3, cost: 2, energy: 20, icon: '🔋' },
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
        onPointerDown={(e) => { e.preventDefault(); if (tooDear) return; const q = svgPoint(e.currentTarget.ownerSVGElement, e); setHeld({ k, id: p.id, icon: p.icon, x: q.x, y: q.y }); }}>
        <rect x={x} y={y} width="100" height="86" rx="12" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#94a3b8' : '#475569'} strokeWidth={on ? 3 : 2} />
        <text x={x + 50} y={y + 26} fontSize="22" textAnchor="middle">{p.icon}</text>
        <text x={x + 50} y={y + 45} fill="#e2e8f0" fontSize="13" fontWeight="600" textAnchor="middle">{p.name}</text>
        <text x={x + 50} y={y + 62} fill="#cbd5e1" fontSize="12" textAnchor="middle">{'weight ' + p.weight + (p.carries ? ' · holds ' + p.carries : '')}</text>
        <text x={x + 50} y={y + 78} fill="#cbd5e1" fontSize="12" textAnchor="middle">{p.cost + ' 🪙'}</text>
      </g>
    );
  };

  const rover = (x, y, k) => {
    const w = 64 * k, h = 26 * k;
    const wr = (wheels.id === 'big' ? 13 : wheels.id === 'tracks' ? 10 : 8) * k;
    return (
      <g>
        <rect x={x - w / 2} y={y - h - wr} width={w} height={h} rx={6 * k} fill={body.id === 'sturdy' ? '#92400e' : '#64748b'} stroke="#cbd5e1" strokeWidth={1.5 * k} />
        <rect x={x - w / 2 + 4 * k} y={y - h - wr - 10 * k} width={(battery.id === 'big' ? 22 : 12) * k} height={10 * k} rx={2 * k} fill="#34d399" />
        {Array.from({ length: carried }, (_, i) => (
          <rect key={i} x={x + (i * 13 - 6) * k} y={y - h - wr - 12 * k} width={11 * k} height={11 * k} fill="#d97706" stroke="#78350f" strokeWidth={k} />
        ))}
        {wheels.id === 'tracks'
          ? <rect x={x - w / 2} y={y - 2 * wr} width={w} height={2 * wr} rx={wr} fill="#1f2937" stroke="#94a3b8" strokeWidth={2 * k} />
          : [-1, 1].map((s) => <circle key={s} cx={x + s * (w / 2 - wr)} cy={y - wr} r={wr} fill="#1f2937" stroke="#94a3b8" strokeWidth={2 * k} />)}
      </g>
    );
  };

  return (
    <Panel title="Rover Yard" caption="Drag a part card onto the rover to fit it. Tap Go.">
      <svg viewBox={'0 0 680 520'} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}
        onPointerMove={(e) => { if (held) { const q = svgPoint(e.currentTarget, e); setHeld({ ...held, x: q.x, y: q.y }); } }}
        onPointerUp={(e) => { if (!held) return; const q = svgPoint(e.currentTarget, e); if (q.x > 18 && q.x < 308 && q.y > 228 && q.y < 418) choose(held.k, held.id); setHeld(null); }}>
        <rect width="680" height="520" fill="#0f172a" />
        <rect x="14" y="14" width="652" height="190" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {course.map((k, i) => {
          const x = CX0 + i * SEG;
          if (k === 'hill') return <path key={i} d={'M ' + x + ' ' + CY + ' Q ' + (x + SEG / 2) + ' ' + (CY - 112) + ' ' + (x + SEG) + ' ' + CY + ' L ' + (x + SEG) + ' ' + (CY + 30) + ' L ' + x + ' ' + (CY + 30) + ' Z'} fill="#4d7c0f" />;
          if (k === 'sand') return (
            <g key={i}>
              <rect x={x} y={CY} width={SEG} height="30" fill="#d6b370" />
              {Array.from({ length: 6 }, (_, d) => <circle key={d} cx={x + 8 + d * (SEG - 16) / 5} cy={CY + 8 + (d % 2) * 10} r="2" fill="#a8873f" />)}
            </g>
          );
          return <rect key={i} x={x} y={CY} width={SEG} height="30" fill="#57534e" />;
        })}
        {course.map((k, i) => <line key={'d' + i} x1={CX0 + i * SEG} y1={CY + 30} x2={CX0 + i * SEG} y2={CY + 40} stroke="#94a3b8" strokeWidth="1.5" />)}
        <line x1={CX1 + 14} y1={CY} x2={CX1 + 14} y2={CY - 50} stroke="#e2e8f0" strokeWidth="3" />
        <path d={'M ' + (CX1 + 14) + ' ' + (CY - 50) + ' l 22 8 l -22 8 Z'} fill="#f472b6" />
        <g transform={'translate(0,' + sank + ')'}>{rover(rx, groundY(rx), 0.75)}</g>
        {/* Crates the body cannot hold stay on the ground: at the start of the course and beside the rover in the bay. */}
        {Array.from({ length: crates - carried }, (_, i) => (
          <rect key={'left' + i} x={CX0 + 30 + i * 12} y={CY - 10} width="10" height="10" fill="#d97706" stroke="#78350f" strokeWidth="1" />
        ))}

        <rect id="rover-bay" x="18" y="228" width="290" height="190" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray={held ? '6 5' : undefined} />
        {rover(163, 360, 2.2)}
        {Array.from({ length: crates - carried }, (_, i) => (
          <rect key={'bayleft' + i} x={270 - i * 28} y={336} width="24" height="24" fill="#d97706" stroke="#78350f" strokeWidth="2" />
        ))}
        <text x="163" y="404" fill="#cbd5e1" fontSize="14" textAnchor="middle">{crates === 1 ? '1 crate to deliver' : crates + ' crates to deliver'}</text>

        {['body', 'wheels', 'battery'].map((k, r) => PARTS[k].map((p, c) => card(k, p, 332 + c * 110, 222 + r * 96)))}

        {held && <text x={held.x} y={held.y + 10} fontSize="30" textAnchor="middle" pointerEvents="none">{held.icon}</text>}
        <g id="go" onClick={go} style={{ cursor: 'pointer' }}>
          <rect x="18" y="436" width="130" height="56" rx="14" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <text x="83" y="471" fill="#e2e8f0" fontSize="20" fontWeight="700" textAnchor="middle">Go</text>
        </g>
        {coins > 0 && (
          <g>
            <rect x="162" y="436" width="146" height="56" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x="176" y="460" fill="#cbd5e1" fontSize="13" fontWeight="600">{'coins left: ' + Math.max(0, coins - cost)}</text>
            {Array.from({ length: Math.max(0, coins - cost) }, (_, i) => <text key={i} x={178 + i * 18} y="484" fontSize="16">🪙</text>)}
          </g>
        )}
      </svg>
    </Panel>
  );
}
