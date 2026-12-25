function Display({ params, lumina }) {
  // A small town of streets. The garbage truck drives one block each time the child taps the next corner. Driving
  // onto a corner with a bin empties it. Every block uses one fuel can, and the truck stops when the cans run out.
  // params.start, params.dump: [column, row] of the truck's first corner and of the dump (columns 0-4, rows 0-2).
  // params.bins: corners with a bin, each [column, row].
  // params.fuel: blocks the truck can drive (1-10).
  // params.closed: streets that are closed, each [column, row, column, row] for its two ends.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // A jerrycan of fuel, w wide, its top left corner at (x, y).
  const fuelCan = (x, y, w, key, opacity = 1) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${w / 24})`} opacity={opacity}>
      {paint('#c81e2c', <path d="M 2 8 Q 2 5 5 5 H 14 L 19 9 H 21 Q 23 9 23 12 V 29 Q 23 32 20 32 H 5 Q 2 32 2 29 Z" />)}
      <path d="M 5.5 5 V 2 H 12 V 5" fill="none" stroke="#fda4a4" strokeWidth="2" /><rect x="17" y="2.5" width="6" height="5" rx="1" fill="#fbbf24" transform="rotate(30 20 5)" />
      <path d="M 7 13 L 18 27 M 18 13 L 7 27" stroke="#7f1220" strokeWidth="2" strokeLinecap="round" />
    </g>
  );

  const COLS = 5, ROWS = 3;
  const pt = (v, d) => (Array.isArray(v) && v.length >= 2 ? [Math.max(0, Math.min(COLS - 1, v[0] | 0)), Math.max(0, Math.min(ROWS - 1, v[1] | 0))] : d);
  const start = pt(params.start, [0, 1]);
  const dump = pt(params.dump, [4, 1]);
  const bins = (Array.isArray(params.bins) ? params.bins : [[1, 1], [3, 0]]).map(b => pt(b, [1, 1]));
  const fuel = Math.max(1, Math.min(10, Number(params.fuel) || 8));
  const closed = (Array.isArray(params.closed) ? params.closed : []).filter(s => Array.isArray(s) && s.length >= 4);

  const key = p => p[0] + '-' + p[1];
  const edge = (a, b) => (key(a) < key(b) ? key(a) + '_' + key(b) : key(b) + '_' + key(a));
  const closedSet = closed.map(s => edge([s[0], s[1]], [s[2], s[3]]));

  const [path, setPath] = useState([start]);
  const pos = path[path.length - 1];
  const used = path.length - 1;
  const left = fuel - used;
  const visited = path.map(key);
  const emptied = bins.map(b => visited.includes(key(b)));
  const atDump = key(pos) === key(dump);

  const canDrive = n => left > 0 && Math.abs(n[0] - pos[0]) + Math.abs(n[1] - pos[1]) === 1 && !closedSet.includes(edge(n, pos));
  const drive = n => { if (canDrive(n)) setPath(p => p.concat([n])); };

  useEffect(() => {
    lumina.goal(atDump && emptied.every(Boolean));
    lumina.scene({
      truckAt: { column: pos[0] + 1, row: pos[1] + 1 },
      dumpAt: { column: dump[0] + 1, row: dump[1] + 1 },
      bins: bins.map((b, i) => ({ column: b[0] + 1, row: b[1] + 1, emptied: emptied[i] })),
      fuelCansLeft: left,
      blocksDriven: used,
      closedStreets: closed.length,
    });
  }, [visited.join('|')]);

  // ---------- the drawing ----------
  const W = 680, H = 412;
  const X = c => 78 + c * 131, Y = r => 142 + r * 112;
  const nodes = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) nodes.push([c, r]);
  const streets = [];
  for (const n of nodes) {
    if (n[0] < COLS - 1) streets.push([n, [n[0] + 1, n[1]]]);
    if (n[1] < ROWS - 1) streets.push([n, [n[0], n[1] + 1]]);
  }
  const street = (s, i) => {
    const shut = closedSet.includes(edge(s[0], s[1]));
    const mx = (X(s[0][0]) + X(s[1][0])) / 2, my = (Y(s[0][1]) + Y(s[1][1])) / 2;
    return (
      <g key={'s' + i}>
        {shut ? <Drawn x={mx} y={my} textAnchor="middle" dominantBaseline="middle" fontSize="66">🚧</Drawn> : null}
      </g>
    );
  };
  // Every street is laid in three passes, so where streets meet the road is one piece.
  const road = [['#3b4a66', 37], ['#232f47', 33], ['#94a3b8', 2.2]].map(([color, w]) => (
    <g key={color} stroke={color} strokeWidth={w} strokeLinecap="round" strokeOpacity={w < 3 ? 0.55 : 1} strokeDasharray={w < 3 ? '10 9' : undefined}>
      {streets.map((s, i) => <line key={i} x1={X(s[0][0])} y1={Y(s[0][1])} x2={X(s[1][0])} y2={Y(s[1][1])} />)}
    </g>
  ));
  const driven = path.slice(1).map((n, i) => (
    <line key={'d' + i} x1={X(path[i][0])} y1={Y(path[i][1])} x2={X(n[0])} y2={Y(n[1])} stroke="#22d3ee" strokeWidth="8" strokeLinecap="round" />
  ));
  const corner = n => {
    const here = key(n) === key(pos), can = canDrive(n);
    const b = bins.findIndex(x => key(x) === key(n));
    const isDump = key(n) === key(dump);
    return (
      <g key={'n' + key(n)} id={'n-' + key(n)} onClick={() => drive(n)} style={{ cursor: can ? 'pointer' : 'default' }}>
        <circle cx={X(n[0])} cy={Y(n[1])} r="36" fill="transparent" />
        {can ? <circle cx={X(n[0])} cy={Y(n[1])} r="33" fill="none" stroke="#cbd5e1" strokeWidth="3" strokeDasharray="6 5" /> : null}
        {isDump ? <Drawn x={X(n[0])} y={Y(n[1]) - 50} textAnchor="middle" dominantBaseline="middle" fontSize="74">🏭</Drawn> : null}
        {isDump ? <text x={X(n[0])} y={Y(n[1]) + 62} textAnchor="middle" fontSize="18" fontWeight="700" fill="#cbd5e1">dump</text> : null}
        {b >= 0 ? <Drawn x={X(n[0]) - 43} y={Y(n[1]) - 44} textAnchor="middle" dominantBaseline="middle" fontSize="60">🏠</Drawn> : null}
        {b >= 0 ? <g opacity={emptied[b] ? 0.25 : 1}><Drawn x={X(n[0]) + 8} y={Y(n[1]) - 40} textAnchor="middle" dominantBaseline="middle" fontSize="50">🗑️</Drawn></g> : null}
        {here ? <Drawn thing="trash-truck" x={X(n[0])} y={Y(n[1]) + 2} textAnchor="middle" dominantBaseline="middle" fontSize="82">🚛</Drawn> : null}
      </g>
    );
  };
  const can = i => (
    <g key={'f' + i}>
      {i < left ? fuelCan(22 + i * 42, 10, 34) : <rect x={25 + i * 42} y="15" width="29" height="38" rx="5" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="4 3" />}
    </g>
  );

  return (
    <Panel title="Bin Day Route" caption="Tap the next corner to drive one block. Each block uses one fuel can.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0c1c26" />{Array.from({ length: (COLS - 1) * (ROWS - 1) }, (_, k) => { const c = k % (COLS - 1), r = Math.floor(k / (COLS - 1)); return <rect key={k} x={X(c) + 22} y={Y(r) + 22} width="87" height="68" rx="8" fill="#12302a" stroke="#2f6b52" strokeWidth="1.2" />; })}
        <g id="fuel">{Array.from({ length: fuel }, (_, i) => can(i))}</g>
        <text x={32 + fuel * 42} y="41" fontSize="18" fill="#cbd5e1">fuel</text>
        {road}{streets.map(street)}
        {driven}
        {nodes.map(corner)}
      </svg>
    </Panel>
  );
}
