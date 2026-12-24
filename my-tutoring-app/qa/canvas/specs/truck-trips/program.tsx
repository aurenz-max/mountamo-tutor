function Display({ params, lumina }) {
  // A pile of dirt scoops on the left, a dump on the right and a truck between them. Every trip the truck takes one
  // full load (or what is left) from the pile to the dump, so the pile shrinks by a load and a part load left over is
  // still sitting there after the full loads.
  // params.pile: scoops in the pile (1-18).
  // params.mode: 'trips' (the truck is given, the child decides the trips) or 'truck' (the trips are given, the child picks the truck).
  // params.holds: scoops in one load (trips mode).
  // params.book: false = each tap on the truck drives one trip now; true = the child books trips first, then sends the truck.
  // params.rows: draw the pile in rows one load wide (a support); false draws a heap six wide.
  // params.count: show how many scoops are in the pile.
  // params.trips, params.sizes: truck mode only: the trips allowed and the truck sizes offered.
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
  // A lorry's cab facing right: raked windscreen, door, lamp and bumper. (x, y) is its top left corner.
  const cab = (x, y, w, h, color = '#2563eb') => (
    <g transform={`translate(${x} ${y})`}>
      {paint(color, <path d={`M 0 ${h} V 6 Q 0 0 6 0 H ${w * 0.62} Q ${w * 0.7} 0 ${w * 0.74} 5 L ${w * 0.88} ${h * 0.46} L ${w * 0.96} ${h * 0.52} Q ${w} ${h * 0.55} ${w} ${h * 0.62} V ${h} Z`} />)}
      <path d={`M ${w * 0.2} ${h * 0.46} V ${h * 0.14} H ${w * 0.6} Q ${w * 0.65} ${h * 0.14} ${w * 0.67} ${h * 0.18} L ${w * 0.78} ${h * 0.46} Z`} fill="#17466b" stroke="#a5dcff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M ${w * 0.27} ${h * 0.42} L ${w * 0.4} ${h * 0.18} H ${w * 0.5} L ${w * 0.37} ${h * 0.42} Z`} fill="#e0f2fe" opacity="0.45" />
      <path d={`M ${w * 0.16} ${h * 0.1} V ${h * 0.92} M ${w * 0.56} ${h * 0.46} V ${h * 0.92}`} stroke="#0b1224" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      <rect x={w * 0.4} y={h * 0.55} width={w * 0.11} height={Math.max(1.6, h * 0.045)} rx="1" fill="#e2e8f0" />
      <circle cx={w * 0.92} cy={h * 0.7} r={h * 0.075} fill="#fff3b0" stroke="#fde68a" strokeWidth="1" />
      <rect x={w * 0.8} y={h * 0.88} width={w * 0.26} height={h * 0.12} rx="2" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.8" />
    </g>
  );
  // A lorry's tipping bed, cut open so the load can be seen and counted: a painted steel frame round a dark inside.
  const bed = (x, y, w, h, color = '#d98a10') => (
    <g>
      {paint(color, <path d={`M ${x - 3} ${y} H ${x + w} V ${y + h} H ${x + 5} Q ${x} ${y + h} ${x - 1} ${y + h - 6} Z`} />)}
      <rect x={x + 3} y={y + 3.5} width={w - 6} height={h - 8} rx="3" fill="#0d1526" stroke="#0b1224" strokeOpacity="0.6" />
      <path d={`M ${x} ${y + h + 3} H ${x + w + 4}`} stroke="#64748b" strokeWidth="5" strokeLinecap="round" />
    </g>
  );
  // One scoop of a loose material: a rough lump with its lit and its shaded side. r is about half its width.
  const clod = (x, y, r, color, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${r / 11})`} style={{ pointerEvents: 'none' }}>
      <path d="M -11 4 L -9 -5 L -3 -10 L 5 -9.5 L 10.5 -3 L 10 5 L 4 10 L -6 9.5 Z" fill={color} stroke={Art.line(color)} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M -9 -5 L -3 -10 L 5 -9.5 L 2 -3 L -4 -1 Z" fill="#fff" opacity="0.26" />
      <path d="M 10.5 -3 L 10 5 L 4 10 L -6 9.5 L 3 3 L 2 -3 Z" fill="#000" opacity="0.24" />
    </g>
  );
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" /><Art.Stars w={w} h={G - 50} n={24} seed={5} dots />
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );

  const pile = Math.max(1, Math.min(18, params.pile ?? 8));
  const mode = params.mode === 'truck' ? 'truck' : 'trips';
  const givenHolds = params.holds ?? 4;
  const fixedTrips = params.trips ?? 3;
  const sizes = Array.isArray(params.sizes) && params.sizes.length ? params.sizes.slice(0, 5) : [2, 3, 4, 5, 6];
  const book = mode === 'truck' ? true : params.book ?? false;
  const rows = params.rows ?? false;
  const count = params.count ?? false;
  const MAX_TRIPS = 6, T = 1000;

  const [holds, setHolds] = useState(mode === 'truck' ? null : givenHolds);
  const [booked, setBooked] = useState(mode === 'truck' ? fixedTrips : 0);
  const [runs, setRuns] = useState([]); // one per trip: { t0, load }
  const [now, setNow] = useState(() => performance.now());

  const lastEnd = runs.length ? runs[runs.length - 1].t0 + T : 0;
  const moving = runs.length > 0 && now < lastEnd;

  useEffect(() => {
    if (!runs.length) return;
    let id = 0;
    const tick = () => {
      const t = performance.now();
      setNow(t);
      if (t < lastEnd) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [lastEnd]);

  // Everything on screen is worked out from the trips and the clock.
  const sum = list => list.reduce((s, r) => s + r.load, 0);
  const taken = sum(runs.filter(r => now >= r.t0 + 0.15 * T));
  const dumped = sum(runs.filter(r => now >= r.t0 + 0.6 * T));
  const remaining = pile - taken;
  const finished = runs.filter(r => now >= r.t0 + T);
  const driven = finished.length;
  const emptyTrips = finished.filter(r => r.load === 0).length;
  const current = runs.filter(r => now >= r.t0 && now < r.t0 + T).pop() || null;
  const f = current ? (now - current.t0) / T : 0;
  const carrying = current && f >= 0.15 && f < 0.6 ? current.load : 0;
  const along = !current || f < 0.2 ? 0 : f < 0.55 ? (f - 0.2) / 0.35 : f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3;

  const settled = runs.length > 0 && !moving;
  const truckFits = mode !== 'truck' || holds === Math.ceil(pile / fixedTrips);
  // The build is judged, not the test run: a child sure of the build can Check without testing (USER 11-18).
  // Booked trips that clear the pile with no empty trip are right before the truck is sent.
  const planRight = book && runs.length === 0 && holds != null && booked >= 1 && booked === Math.ceil(pile / holds) && truckFits;
  const goalMet = planRight || (settled && sum(runs) === pile && runs.every(r => r.load > 0) && truckFits);

  const facts = JSON.stringify({ remaining, dumped, carrying, driven, emptyTrips, moving, booked, holds, goalMet });
  useEffect(() => {
    lumina.goal(goalMet);
    const scene = {
      pile: { scoopsAtStart: pile, scoopsLeftNow: remaining },
      truck: holds == null ? 'no truck picked yet' : { oneLoadIsScoops: holds, carryingNow: carrying, moving },
      dump: { scoops: dumped },
      trips: { driven, drivenWithEmptyTruck: emptyTrips },
    };
    if (book) scene.trips.booked = booked;
    if (mode === 'truck') { scene.truckSizesOffered = sizes; scene.tripsAllowed = fixedTrips; }
    lumina.scene(scene);
  }, [facts]);

  // ---------- what the child does ----------
  // A tap while the truck is out books the next trip after this one, so no tap is lost (up to MAX_TRIPS trips).
  const driveOne = () => {
    if (book || holds == null) return;
    const t = performance.now();
    setRuns(prev => {
      if (prev.length >= MAX_TRIPS) return prev;
      const t0 = prev.length ? Math.max(t, prev[prev.length - 1].t0 + T) : t;
      return prev.concat([{ t0, load: Math.min(holds, pile - sum(prev)) }]);
    });
    setNow(t);
  };
  const go = () => {
    if (!book || moving || runs.length || booked < 1 || holds == null) return;
    const t = performance.now();
    let left = pile;
    const next = [];
    for (let i = 0; i < booked; i++) {
      const load = Math.min(holds, left);
      left -= load;
      next.push({ t0: t + i * T, load });
    }
    setRuns(next);
    setNow(t);
  };
  // Changing the plan after a run brings the dirt back, so the new plan is run from a full pile.
  const changeBooked = d => {
    if (moving) return;
    setBooked(b => Math.max(0, Math.min(MAX_TRIPS, b + d)));
    setRuns([]);
  };
  const pickTruck = s => {
    if (moving) return;
    setHolds(s);
    setRuns([]);
  };

  // ---------- the drawing ----------
  const W = 720, GROUND = 300, H = 326;
  const scoop = (x, y, key) => clod(x, y, 10.5, '#8a5128', key);

  const pileCols = rows && holds != null ? holds : 6;
  const pileScoops = Array.from({ length: remaining }, (_, i) =>
    scoop(44 + (i % pileCols) * 25, GROUND - 12 - Math.floor(i / pileCols) * 23, 'p' + i));

  const dumpCols = holds != null ? holds : 6;
  const dumpScoops = Array.from({ length: dumped }, (_, i) =>
    scoop(574 + (i % dumpCols) * 23, GROUND - 12 - Math.floor(i / dumpCols) * 23, 'd' + i));

  const slots = holds != null ? holds : 0;
  const bedW = slots * 24 + 10, cabW = 42, truckW = bedW + cabW;
  const tx = 214 + along * (548 - truckW - 214);
  const truck = (
    <g id="truck" onClick={driveOne} style={{ cursor: !book ? 'pointer' : 'default' }}>
      <rect x={tx - 4} y={GROUND - 72} width={truckW + 8} height="72" fill="transparent" />
      {bed(tx, GROUND - 50, bedW, 36)}
      {Array.from({ length: slots }, (_, i) => (
        i < carrying
          ? scoop(tx + 17 + i * 24, GROUND - 32, 't' + i)
          : <circle key={'t' + i} cx={tx + 17 + i * 24} cy={GROUND - 32} r="10" fill="none" stroke="#c08a48" strokeWidth="1.5" strokeDasharray="3 3" />
      ))}
      {cab(tx + bedW + 1, GROUND - 66, cabW, 53)}
      {tyre(tx + 18, GROUND - 11, 11)}{tyre(tx + bedW + 22, GROUND - 11, 11)}
    </g>
  );

  // The trip board: one small truck per trip. Booked trips are outlines; a trip that has been driven is filled in.
  const boardN = book ? booked : driven;
  const tripMark = i => {
    const x = 26 + i * 58, y = 14, done = i < driven;
    return (
      <g key={'trip' + i} opacity={done ? 1 : 0.9}>
        <rect x={x} y={y + 6} width="28" height="16" rx="3" fill={done ? '#d98a10' : 'none'} stroke="#ffd766" strokeWidth="2" strokeDasharray={done ? undefined : '4 3'} />
        <rect x={x + 28} y={y} width="14" height="22" rx="3" fill={done ? '#2563eb' : 'none'} stroke="#60a5fa" strokeWidth="2" strokeDasharray={done ? undefined : '4 3'} />
        <circle cx={x + 8} cy={y + 26} r="4.5" fill={done ? '#cbd5e1' : 'none'} stroke="#cbd5e1" strokeWidth="1.5" />
        <circle cx={x + 34} cy={y + 26} r="4.5" fill={done ? '#cbd5e1' : 'none'} stroke="#cbd5e1" strokeWidth="1.5" />
      </g>
    );
  };

  const btn = (live, wide) => ({
    minWidth: wide ? 110 : 52, height: 52, borderRadius: 12, border: '2px solid ' + (live ? '#fbbf24' : '#334155'),
    background: live ? 'rgba(251,191,36,0.14)' : '#1e293b', color: live ? '#f8fafc' : '#64748b', fontSize: 24, fontWeight: 800,
    cursor: live ? 'pointer' : 'default', padding: '0 12px',
  });
  const canChange = !moving;
  const canGo = book && !moving && !runs.length && booked >= 1 && holds != null;

  const truckChoice = s => {
    const on = holds === s;
    return (
      <button key={s} id={'truck-' + s} type="button" onClick={() => pickTruck(s)}
        style={{ height: 56, borderRadius: 12, border: '2px solid ' + (on ? '#fbbf24' : '#475569'), background: on ? 'rgba(251,191,36,0.14)' : '#1e293b', padding: '0 8px', cursor: canChange ? 'pointer' : 'default', opacity: canChange ? 1 : 0.5 }}>
        <svg width={s * 15 + 26} height="36" viewBox={'0 0 ' + (s * 15 + 26) + ' 36'}>
          <Art.Defs />
          {paint('#d98a10', <rect x="1" y="6" width={s * 15 + 4} height="18" rx="3" />)}
          {Array.from({ length: s }, (_, i) => <circle key={i} cx={10 + i * 15} cy="15" r="5.5" fill="#0d1526" />)}
          {cab(s * 15 + 5, 1, 18, 24)}
          {tyre(10, 29, 6)}{tyre(s * 15 + 14, 29, 6)}
        </svg>
      </button>
    );
  };

  return (
    <Panel title="How Many Trips?" caption={mode === 'truck' ? 'Pick a truck, then press Go.' : book ? 'Book the trips with + and −, then press Go.' : 'Tap the truck to drive one trip.'}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        {night(W, H, GROUND)}
        <rect x="0" y={GROUND} width={W} height={H - GROUND} fill="#222c42" /><path d={`M 0 ${GROUND} H ${W}`} stroke="#8ea3c7" strokeWidth="2" />
        <g id="trip-board">{Array.from({ length: boardN }, (_, i) => tripMark(i))}</g>
        <g id="pile">
          {pileScoops}
          {count ? <text id="pile-count" x="106" y={GROUND + 20} textAnchor="middle" fill="#f1f5f9" fontSize="18" fontWeight="700">{remaining}</text> : null}
        </g>
        <g id="dump">
          <path d={'M 558 ' + (GROUND - 150) + ' L 558 ' + GROUND + ' L 712 ' + GROUND + ' L 712 ' + (GROUND - 150)} fill="#0d1526" fillOpacity="0.7" stroke="#93a6c8" strokeWidth="5" />
          {dumpScoops}
        </g>
        {holds != null ? truck : null}
      </svg>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 64, marginTop: 10, flexWrap: 'wrap' }}>
        {mode === 'truck' ? sizes.map(s => truckChoice(s)) : null}
        {mode === 'trips' && book ? (
          <button id="fewer" type="button" onClick={() => changeBooked(-1)} style={btn(canChange && booked > 0)}>−</button>
        ) : null}
        {mode === 'trips' && book ? (
          <button id="more" type="button" onClick={() => changeBooked(1)} style={btn(canChange && booked < MAX_TRIPS)}>+</button>
        ) : null}
        {canGo ? <button id="go" type="button" onClick={go} style={btn(true, true)}>Go ▶</button> : null}
      </div>
    </Panel>
  );
}
