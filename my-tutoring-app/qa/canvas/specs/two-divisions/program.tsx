// Two divisions (3.OA.A.2). A yard of crates, an order card and a row of trucks. The child chooses how many trucks to
// bring (a stepper) and loads crates onto them one at a time, so the child can build either picture of a division:
// a given number of trucks with the same load on each (how many in each group), or trucks that each carry a given
// load (how many groups). The order card says which one is fixed; the goal checks the structure the child built
// (number of trucks and crates on each), so the misrule build, the number in the question used as the trucks either
// way, fails Check even when the number the child says is right. Say and show: the answer is one number.
function Display({ params, lumina }) {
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
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" /><Art.Stars w={w} h={G - 50} n={24} seed={5} dots />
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

  const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : d);
  // params.total: crates in the yard. params.given: the number the order fixes.
  // params.mode: 'trucks' (the order fixes how many trucks: how many crates on each?) or 'per' (the order fixes the
  // crates on each truck: how many trucks?). params.start: trucks parked at the start.
  const total = Math.min(18, num(params.total, 12));
  const given = num(params.given, 3);
  const mode = params.mode === 'per' ? 'per' : 'trucks';
  const MAX_TRUCKS = 7, MAX_LOAD = 8;
  const start = Math.min(MAX_TRUCKS, num(params.start, 1));

  const [loads, setLoads] = useState(() => Array.from({ length: start }, () => 0));
  const onTrucks = loads.reduce((s, x) => s + x, 0);
  const yard = total - onTrucks;

  // The structure the order asks for.
  const wantTrucks = mode === 'trucks' ? given : total / given;
  const wantEach = mode === 'trucks' ? total / given : given;
  const answer = mode === 'trucks' ? wantEach : wantTrucks;

  useEffect(() => {
    // The misrule: the number in the question taken as the other kind of group, and that number read back off the build.
    const says = given;
    const because = mode === 'trucks'
      ? 'put ' + given + ' crates on each truck instead of using ' + given + ' trucks, then said the crates on a truck'
      : 'brought ' + given + ' trucks instead of putting ' + given + ' crates on each, then counted the trucks';
    lumina.answer(answer, says !== answer ? [{ says, because }] : []);
  }, []);

  useEffect(() => {
    const met = yard === 0 && loads.length === wantTrucks && loads.every(x => x === wantEach);
    lumina.goal(met);
    lumina.scene({
      order: mode === 'trucks' ? 'use ' + given + ' trucks with the same load on each' : 'put ' + given + ' crates on each truck',
      cratesInYard: yard,
      trucksBrought: loads.length,
      cratesOnEachTruck: loads,
    });
  }, [loads]);

  // ---------- what the child does ----------
  const load = i => {
    if (yard <= 0 || loads[i] >= MAX_LOAD) return;
    setLoads(l => l.map((x, k) => (k === i ? x + 1 : x)));
  };
  const unload = i => {
    if (!loads[i]) return;
    setLoads(l => l.map((x, k) => (k === i ? x - 1 : x)));
  };
  // Sending a truck away puts its crates back in the yard.
  const more = () => { if (loads.length < MAX_TRUCKS) setLoads(l => l.concat([0])); };
  const fewer = () => { if (loads.length > 1) setLoads(l => l.slice(0, -1)); };

  // ---------- the drawing ----------
  const W = 720, H = 432, GROUND = 340, C = 32;
  const box = (x, y, key, s = C) => crate(x, y, s - 2, s - 2, key);

  // The yard: crates in rows of nine, the ones left after loading.
  const yardCrates = Array.from({ length: yard }, (_, i) => box(36 + (i % 9) * 34, 52 + Math.floor(i / 9) * 34, 'y' + i));

  // The trucks, centred in a row.
  const SLOT = 98, n = loads.length, x0 = (W - n * SLOT) / 2 + 2;
  const BED_Y = GROUND - 46, BED_W = 70;
  const truck = (i) => {
    const x = x0 + i * SLOT, k = loads[i];
    const rows = Math.ceil(k / 2), stackTop = BED_Y - Math.max(rows * 34, 46);
    const canLoad = yard > 0 && k < MAX_LOAD;
    return (
      <g key={'t' + i}>
        <g id={'crates-' + i} onPointerDown={k ? () => unload(i) : undefined} style={{ cursor: k ? 'pointer' : 'default' }}>
          {k ? <rect x={x - 2} y={stackTop} width={BED_W + 4} height={BED_Y - stackTop} fill="transparent" /> : null}
          {Array.from({ length: k }, (_, j) => box(x + 2 + (j % 2) * 34, BED_Y - 34 - Math.floor(j / 2) * 34, 'c' + i + '-' + j))}
        </g>
        <g id={'truck-' + i} onPointerDown={() => load(i)} style={{ cursor: canLoad ? 'pointer' : 'default' }}>
          <rect x={x - 2} y={BED_Y - 26} width={SLOT - 6} height={GROUND - BED_Y + 26} fill="transparent" />
          {paint('#d98a10', <rect x={x} y={BED_Y} width={BED_W} height="13" rx="3" />)}
          <path d={`M ${x + 4} ${BED_Y + 17} H ${x + BED_W + 18}`} stroke="#64748b" strokeWidth="5" strokeLinecap="round" />
          {cab(x + BED_W + 1, BED_Y - 28, 25, 48)}
          {tyre(x + 16, GROUND - 12, 12)}{tyre(x + BED_W + 9, GROUND - 12, 12)}
        </g>
      </g>
    );
  };

  const step = (id, cx, sign, act, can) => (
    <g id={id} onPointerDown={can ? act : undefined} style={{ cursor: can ? 'pointer' : 'default' }} opacity={can ? 1 : 0.35}>
      <circle cx={cx} cy={GROUND + 50} r="24" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
      <text x={cx} y={GROUND + 59} textAnchor="middle" fontSize="28" fill="#e2e8f0">{sign}</text>
    </g>
  );

  const orderLines = mode === 'trucks'
    ? ['Use ' + given + ' trucks.', 'The same load on each.']
    : ['Put ' + given + ' crates', 'on each truck.'];

  return (
    <Panel title="Crate Yard" caption="Tap plus or minus to bring trucks. Tap a truck to load a crate; tap its crates to take one off.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        {night(W, H, GROUND)}
        <rect x="20" y="22" width="340" height="122" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="36" y="44" fontSize="15" fill="#cbd5e1">Yard</text>
        <g id="yard">{yardCrates}</g>

        <g id="order">
          <rect x="430" y="22" width="270" height="104" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <text x="448" y="48" fontSize="15" fill="#94a3b8">Order</text>
          <text x="448" y="78" fontSize="20" fontWeight="700" fill="#e2e8f0">{orderLines[0]}</text>
          <text x="448" y="106" fontSize="20" fontWeight="700" fill="#e2e8f0">{orderLines[1]}</text>
        </g>

        <rect x="0" y={GROUND} width={W} height={H - GROUND} fill="#222c42" /><path d={`M 0 ${GROUND} H ${W}`} stroke="#8ea3c7" strokeWidth="2" />
        {loads.map((_, i) => truck(i))}

        {step('fewer', W / 2 - 80, '−', fewer, n > 1)}
        <text x={W / 2} y={GROUND + 56} textAnchor="middle" fontSize="16" fill="#cbd5e1">trucks</text>
        {step('more', W / 2 + 80, '+', more, n < MAX_TRUCKS)}
      </svg>
    </Panel>
  );
}
