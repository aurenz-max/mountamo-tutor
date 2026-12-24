function Display({ params, lumina }) {
  // Start unknown over a route. The child loads riders at the depot (tap the queue; tap the bus to send one back),
  // so that after every stop the bus reaches the station with the number on its sign. Go runs the route.
  // Check judges the load, never the run.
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

  const stops = params?.stops ?? [3]; // +n: n get on; -n: n get off
  const target = params?.target ?? 7; // a number, or 'full'
  const seats = params?.seats ?? 15;
  const runs = params?.runs ?? 99;
  const seatSign = params?.seatSign ?? false;
  const say = params?.say ?? true;

  const want = target === 'full' ? seats : target;
  const start = stops.reduce((n, s) => n - s, want);

  const [load, setLoad] = useState(0);
  const [at, setAt] = useState(-1); // -1 depot, 0..k-1 stops, k station
  const [riders, setRiders] = useState(0);
  const [used, setUsed] = useState(0);
  const timer = useRef(null);

  const goes = (l) => {
    let n = l;
    for (const s of stops) { n += s; if (n < 0 || n > seats) return null; }
    return n;
  };

  useEffect(() => {
    lumina.goal(goes(load) === want);
    lumina.scene({
      stationSignSays: target === 'full' ? 'every seat full' : 'arrives with ' + target,
      stops: stops.map((s, i) => ({ stop: i + 1, people: s > 0 ? s + ' waiting to get on' : -s + ' getting off' })),
      seatsOnBus: seats,
      ridersLoadedAtDepot: load,
      busIsAt: at < 0 ? 'the depot' : at < stops.length ? 'stop ' + (at + 1) : 'the station',
      ridersOnBusNow: at < 0 ? load : riders,
      runsLeft: Math.max(0, runs - used),
    });
  }, [load, at, riders]);

  useEffect(() => {
    if (!say) return;
    const ons = stops.filter((s) => s > 0).reduce((a, b) => a + b, 0), offs = -stops.filter((s) => s < 0).reduce((a, b) => a + b, 0);
    const forward = stops.reduce((n, s) => n + s, want);
    const misrules = [];
    if (forward !== start && forward >= 0) misrules.push({ says: forward, because: 'did each stop forward from the station number instead of undoing it' });
    if (target === 'full' && seats !== start) misrules.push({ says: seats, because: 'filled every seat at the depot' });
    const all = want + ons + offs;
    if (all !== start && !misrules.some((m) => m.says === all)) misrules.push({ says: all, because: 'added every number on the screen' });
    lumina.answer(start, misrules.slice(0, 3));
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const atDepot = at < 0;
  const add = () => { if (!atDepot) { setAt(-1); return; } setLoad((l) => Math.min(seats, l + 1)); };
  const take = () => { if (!atDepot) { setAt(-1); return; } setLoad((l) => Math.max(0, l - 1)); };
  const go = () => {
    if (!atDepot || used >= runs) return;
    setUsed((u) => u + 1);
    let n = load, k = 0;
    setRiders(n);
    const step = () => {
      setAt(k);
      if (k < stops.length) { n = Math.max(0, Math.min(seats, n + stops[k])); setRiders(n); }
      k += 1;
      if (k <= stops.length) timer.current = setTimeout(step, 650);
    };
    timer.current = setTimeout(step, 400);
  };

  // Layout: depot left, stops across, station right. Signs up top, road and bus below.
  const ROAD_Y = 300;
  const stopX = stops.map((_, i) => 228 + ((i + 1) * (316 / (stops.length + 1))));
  const STATION_X = 610, DEPOT_X = 110;
  const busCx = atDepot ? DEPOT_X : at < stops.length ? stopX[at] : 582;
  const shown = atDepot ? load : riders;
  const rows = Math.ceil(seats / 5);
  const BUS_W = 176, WIN_W = 28, WIN_H = 22;
  const busH = 30 + rows * (WIN_H + 6);
  const busTop = ROAD_Y - 18 - busH;

  const person = (x, y, e, k) => <Drawn key={k} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={e === "🚶" ? 24 : 29}>{e}</Drawn>;

  return (
    <Panel title="Bus Route" caption={'Tap the queue to put a rider on; tap the bus to send one back.' + (runs > 0 ? ' Go drives the route.' : '')}>
      <svg viewBox="0 0 680 400" style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        {night(680, 400, ROAD_Y, 0)}
        <rect x="0" y={ROAD_Y} width="680" height="44" fill="#26324b" stroke="#64748b" strokeWidth="1.4" />
        <line x1="0" y1={ROAD_Y + 22} x2="680" y2={ROAD_Y + 22} stroke="#e2e8f0" strokeWidth="3" strokeDasharray="18 14" />

        <g id="queue" onClick={add} style={{ cursor: 'pointer' }}>
          <rect x="16" y="28" width="150" height="104" rx="10" fill="#1e293b" stroke="#475569" />
          <Drawn x="36" y="45" textAnchor="middle" dominantBaseline="middle" fontSize="24">🏢</Drawn><text x="100" y="50" textAnchor="middle" fontSize="15" fill="#cbd5e1">depot queue</text>
          {Array.from({ length: 6 }, (_, i) => person(36 + (i % 3) * 30, 80 + Math.floor(i / 3) * 32, '🧍', 'q' + i))}
          <rect x="124" y="62" width="32" height="56" rx="4" fill="#6f3d14" stroke="#f0b574" strokeWidth="1.4" />
          <text x="140" y="94" textAnchor="middle" fontSize="18" fill="#fde68a">⋯</text>
        </g>

        {stops.map((s, i) => (
          <g key={'s' + i}>
            <line x1={stopX[i]} y1={74 + Math.ceil(Math.abs(s) / 3) * 32} x2={stopX[i]} y2={ROAD_Y} stroke="#aab7cd" strokeWidth="4" />
            <rect x={stopX[i] - 38} y="28" width="76" height="34" rx="6" fill={s > 0 ? '#065f46' : '#7c2d12'} stroke="#e2e8f0" strokeWidth="1.5" />
            <text x={stopX[i]} y="46" textAnchor="middle" dominantBaseline="middle" fontSize="15" fontWeight="700" fill="#f8fafc">{s > 0 ? 'get on' : 'get off'}</text>
            {(s > 0 && !atDepot && at >= i ? [] : Array.from({ length: Math.abs(s) })).map((_, k) => person(stopX[i] - 26 + (k % 3) * 26, 90 + Math.floor(k / 3) * 32, s > 0 ? '🧍' : '🚶', 'p' + k))}
          </g>
        ))}

        <g>
          <rect x={STATION_X - 56} y="28" width="112" height="78" rx="8" fill="#1a2f66" stroke="#cfe0ff" strokeWidth="1.5" />
          <Drawn x={STATION_X - 38} y="42" textAnchor="middle" dominantBaseline="middle" fontSize="20">🚉</Drawn><text x={STATION_X + 12} y="50" textAnchor="middle" fontSize="15" fill="#dbeafe">station</text>
          {target === 'full'
            ? <text x={STATION_X} y="80" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fde68a">every seat full</text>
            : <g><text x={STATION_X} y="70" textAnchor="middle" fontSize="14" fill="#fde68a">arrives with</text><text x={STATION_X} y="94" textAnchor="middle" fontSize="28" fontWeight="800" fill="#fde68a">{target}</text></g>}
        </g>

        <g id="bus" onClick={take} style={{ cursor: 'pointer', transition: 'transform 0.5s ease' }} transform={'translate(' + (busCx - BUS_W / 2) + ',' + busTop + ')'}>
          {paint('#cf8a10', <rect x="0" y="0" width={BUS_W} height={busH} rx="12" />)}
          <path d={`M 10 4 H ${BUS_W - 10}`} stroke="#ffe9a8" strokeOpacity="0.8" strokeWidth="2.4" strokeLinecap="round" /><path d={`M 4 ${busH - 6} H ${BUS_W - 4}`} stroke="#5b3706" strokeWidth="2.4" /><rect x={BUS_W - 5} y={busH - 18} width="7" height="8" rx="2" fill="#fff3b0" /><rect x="-2" y={busH - 18} width="5" height="8" rx="2" fill="#ef6b5a" />
          {seatSign ? <text x={BUS_W / 2} y="22" textAnchor="middle" fontSize="13" fontWeight="700" fill="#451a03">{seats} seats</text> : null}
          {Array.from({ length: seats }, (_, i) => {
            const c = i % 5, r = Math.floor(i / 5);
            const x = 12 + c * (WIN_W + 4) + (c > 4 ? 6 : 0), y = 28 + r * (WIN_H + 6);
            return (
              <g key={'w' + i}>
                <rect x={x} y={y} width={WIN_W} height={WIN_H} rx="4" fill="#17466b" stroke="#a5dcff" strokeWidth="1.2" />
                {i < shown ? <Drawn x={x + WIN_W / 2} y={y + WIN_H / 2} textAnchor="middle" dominantBaseline="middle" fontSize="20">🙂</Drawn> : null}
              </g>
            );
          })}
          {tyre(36, busH, 14)}
          {tyre(BUS_W - 36, busH, 14)}
        </g>

        {used < runs ? (
          <g id="go" onClick={go} style={{ cursor: atDepot ? 'pointer' : 'default' }} opacity={atDepot ? 1 : 0.4}>
            <rect x="24" y={ROAD_Y + 54} width="120" height="44" rx="10" fill="#334155" stroke="#94a3b8" />
            <text x="84" y={ROAD_Y + 77} textAnchor="middle" dominantBaseline="middle" fontSize="18" fontWeight="700" fill="#e2e8f0">▶ Go</text>
          </g>
        ) : null}
      </svg>
    </Panel>
  );
}
