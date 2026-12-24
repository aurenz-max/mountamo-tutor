function Display({ params, lumina }) {
  // A dig site seen from the side: soft soil in columns of different depth over hard rock. A dig takes as much soil as
  // the bucket holds, or what is left at that spot if that is less, and every dig uses one can of fuel. A spot with
  // too little soil sends the bucket up part empty, so the fuel runs out before the truck is full.
  // params.spots: soil units at each dig spot (2-5 spots, 0-6 units). params.bucket: units the bucket holds (1-4).
  // params.need: units that fill the truck (2-9). params.fuel: cans of fuel, one per dig (1-5).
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
  // A steel box beam of a digger's arm along a path.
  const beam = (d, w, key) => (
    <g key={key} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
      <path d={d} stroke="#ffd766" strokeOpacity="0.14" strokeWidth={w + 11} /><path d={d} stroke="#ffdf87" strokeWidth={w + 3.4} />
      <path d={d} stroke="#b87409" strokeWidth={w} /><path d={d} stroke="#e9a920" strokeWidth={w * 0.62} transform={`translate(0 ${-w * 0.14})`} />
      <path d={d} stroke="#ffe08a" strokeOpacity="0.75" strokeWidth={Math.max(1, w * 0.13)} transform={`translate(0 ${-w * 0.27})`} />
    </g>
  );
  const pin = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r} fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth={Math.max(1.4, r * 0.18)} /><circle cx={x} cy={y} r={r * 0.42} fill="#1e293b" /></g>;
  // A digger's body facing right, standing on y = G with its middle at x: steel tracks, engine house, cab. s scales it.
  const digger = (x, G, s = 1) => (
    <g transform={`translate(${x} ${G}) scale(${s})`}>
      <rect x="-37" y="-20" width="74" height="20" rx="10" fill="#141b2b" stroke="#8ea3c7" strokeWidth="1.8" />
      <rect x="-37" y="-20" width="74" height="20" rx="10" fill="none" stroke="#475a7d" strokeWidth="3.4" strokeDasharray="4 3" />
      {[-26, 26].map(k => <g key={k}><circle cx={k} cy="-10" r="6.6" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1" /><circle cx={k} cy="-10" r="2.4" fill="#1e293b" /></g>)}
      {[-13, 0, 13].map(k => <circle key={k} cx={k} cy="-7" r="3.6" fill="#64748b" stroke="#cbd5e1" strokeWidth="0.8" />)}
      <rect x="-13" y="-25" width="26" height="6" rx="2" fill="#33415c" stroke="#8ea3c7" strokeWidth="1" />
      {paint('#d98a10', <path d="M -40 -28 V -44 Q -40 -51 -32 -51 H 2 V -24 H -34 Q -40 -24 -40 -28 Z" />)}
      <path d="M -40 -31 V -42 H -33 V -24 H -35 Q -40 -25 -40 -31 Z" fill="#33415c" stroke="#8ea3c7" strokeWidth="1" />
      {[0, 1, 2, 3].map(k => <path key={k} d={`M -26 ${-44 + k * 4} H -10`} stroke="#5b3706" strokeWidth="1.8" strokeLinecap="round" />)}
      {paint('#e9a21a', <path d="M 0 -24 V -56 Q 0 -61 5 -61 H 20 Q 24 -61 25.5 -57 L 33 -38 V -24 Z" />)}
      <path d="M 5 -38 V -56 H 19 Q 21 -56 22 -54 L 28 -38 Z" fill="#17466b" stroke="#a5dcff" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M 7 -40 L 13 -55 H 17 L 11 -40 Z" fill="#e0f2fe" opacity="0.45" />
      <path d="M 14 -36 V -26" stroke="#5b3706" strokeWidth="1.4" /><circle cx="30" cy="-32" r="2.4" fill="#fff3b0" />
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
  // Ground cut open: dark earth with stones in it, and grass along the top.
  const earth = (x, y, w, h, o = {}) => (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} fill={o.color || '#3c281b'} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: Math.floor((w * h) / 2600) }, (_, i) => { const hash = k => { const v = Math.sin((i + 1) * k + x) * 43758.5; return v - Math.floor(v); }, px = x + 9 + hash(12.98) * (w - 20), py = y + 15 + hash(78.23) * Math.max(1, h - 22), r = 2 + hash(37.7) * 3; return <path key={i} d={`M ${px - r} ${py} l ${r * 0.7} ${-r * 0.8} h ${r * 0.8} l ${r * 0.8} ${r * 0.8} l ${-r * 0.6} ${r * 0.7} h ${-r} Z`} fill={o.stone || '#6b5a4c'} stroke={Art.line(o.stone || '#6b5a4c')} strokeOpacity="0.45" strokeWidth="0.8" />; })}
      {o.grass === false ? null : <g><path d={`M ${x} ${y} H ${x + w} V ${y + 6} ${Array.from({ length: Math.floor(w / 9) }, (_, i) => `L ${x + w - i * 9 - 4.5} ${y + (i % 3 ? 9 : 12)} L ${x + w - i * 9 - 9} ${y + 6}`).join(' ')} L ${x} ${y + 6} Z`} fill="#22733f" /><path d={`M ${x} ${y} H ${x + w}`} stroke="#7be38f" strokeWidth="2" /></g>}
    </g>
  );
  // A digger's bucket seen from the front of its cut: open top at y, w wide at the lip, h deep, with teeth.
  const scoopBucket = (x, y, w, h) => (
    <g>
      {paint('#64748b', <path d={`M ${x - w / 2} ${y} H ${x + w / 2} L ${x + w / 2 - 5} ${y + h} H ${x - w / 2 + 5} Z`} />)}
      {Array.from({ length: Math.max(3, Math.round(w / 12)) }, (_, k, n = Math.max(3, Math.round(w / 12))) => { const tx = x - w / 2 + 9 + k * ((w - 18) / (n - 1)); return <path key={k} d={`M ${tx - 3.4} ${y + h} h 6.8 l -3.4 7 Z`} fill="#e2e8f0" />; })}
    </g>
  );
  // A jerrycan of fuel, w wide, its top left corner at (x, y).
  const fuelCan = (x, y, w, key, opacity = 1) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${w / 24})`} opacity={opacity}>
      {paint('#c81e2c', <path d="M 2 8 Q 2 5 5 5 H 14 L 19 9 H 21 Q 23 9 23 12 V 29 Q 23 32 20 32 H 5 Q 2 32 2 29 Z" />)}
      <path d="M 5.5 5 V 2 H 12 V 5" fill="none" stroke="#fda4a4" strokeWidth="2" /><rect x="17" y="2.5" width="6" height="5" rx="1" fill="#fbbf24" transform="rotate(30 20 5)" />
      <path d="M 7 13 L 18 27 M 18 13 L 7 27" stroke="#7f1220" strokeWidth="2" strokeLinecap="round" />
    </g>
  );

  const start = (Array.isArray(params.spots) && params.spots.length ? params.spots : [1, 2, 1, 2])
    .slice(0, 5).map(n => Math.max(0, Math.min(6, Number(n) || 0)));
  const bucket = Math.max(1, Math.min(4, params.bucket ?? 2));
  const need = Math.max(2, Math.min(9, params.need ?? 4));
  const fuel = Math.max(1, Math.min(5, params.fuel ?? 2));

  const [digs, setDigs] = useState([]); // the spot index of each dig, in order
  // Everything on screen is worked out from the digs.
  const left = start.slice();
  let load = 0, lastTake = 0;
  digs.forEach(c => { lastTake = Math.min(bucket, left[c]); left[c] -= lastTake; load = Math.min(need, load + lastTake); });
  const fuelLeft = fuel - digs.length;
  const lastSpot = digs.length ? digs[digs.length - 1] : -1;
  const goalMet = load >= need;

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      bucketHoldsUnits: bucket,
      lastScoopUnits: digs.length ? lastTake : 'no dig yet',
      fuelCansLeft: fuelLeft,
      digSpots: left.map((n, i) => ({ spot: i + 1, soilUnitsLeft: n })),
      truck: { unitsInBed: load, spacesInBed: need },
    });
  }, [digs.join(',')]);

  const dig = c => { if (fuelLeft > 0 && load < need) setDigs(d => d.concat([c])); };

  // ---------- the drawing ----------
  const W = 680, GROUND = 150, U = 22, H = GROUND + 6 * U + 16;
  const CW = 66, GAP = 12, X0 = 340 - (start.length * (CW + GAP) - GAP) / 2;
  const colX = c => X0 + c * (CW + GAP);
  const SOIL = '#8a5128', SOIL_D = '#e0a878';
  const cell = (x, y, w, key, full) => full ? (
    <g key={key}>
      <rect x={x} y={y} width={w} height={U - 2} rx="3" fill={SOIL} stroke={SOIL_D} strokeWidth="1.5" /><rect x={x} y={y} width={w} height={U - 2} rx="3" fill={Art.fill.shade} />
      {[[0.2, 7], [0.55, 13], [0.8, 6]].map(([f, b], n) => <circle key={n} cx={x + w * f} cy={y + b} r="1.6" fill="#d9a77c" opacity="0.8" />)}
    </g>
  ) : (
    <rect key={key} x={x} y={y} width={w} height={U - 2} rx="3" fill="rgba(15,23,42,0.35)"
      stroke={SOIL_D} strokeWidth="1.5" strokeDasharray="3 3" />
  );

  const spot = c => {
    const x = colX(c), dug = start[c] - left[c];
    return (
      <g key={'spot' + c} id={'spot-' + (c + 1)} onClick={() => dig(c)} style={{ cursor: fuelLeft > 0 && load < need ? 'pointer' : 'default' }}>
        <rect x={x} y={GROUND - 44} width={CW} height={H - GROUND + 44} fill="transparent" />
        <rect x={x} y={GROUND} width={CW} height={dug * U} fill="#0b1224" />
        {Array.from({ length: left[c] }, (_, k) => cell(x + 2, GROUND + (dug + k) * U + 1, CW - 4, 's' + c + '-' + k, true))}
      </g>
    );
  };

  const BW = bucket * 20 + 8;
  const bx = lastSpot >= 0 ? colX(lastSpot) + CW / 2 : 176, by = 96;
  const PX = 84, PY = 52;
  const bedCols = 3, bedRows = Math.ceil(need / bedCols), TX = 548, bedW = bedCols * 24 + 8;

  return (
    <Panel title="Full Bucket" caption="Tap a dig spot to dig there. Each dig uses one can of fuel.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {night(W, H, GROUND)}
        {earth(0, GROUND, W, H - GROUND, { color: '#3d4a61', stone: '#5d6b85' })}
        <g id="fuel">
          {Array.from({ length: fuel }, (_, i) => fuelCan(152 + i * 38, 8, 26, 'f' + i, i < fuelLeft ? 1 : 0.18))}
        </g>
        {start.map((_, c) => spot(c))}
        <g style={{ pointerEvents: 'none' }}>
          {beam('M ' + PX + ' ' + PY + ' Q ' + (PX + bx) / 2 + ' ' + (PY - 30) + ' ' + bx + ' ' + by, 8)}
          <g id="bucket">
            {scoopBucket(bx, by, BW, 30)}
            {Array.from({ length: bucket }, (_, k) => (
              <rect key={'bk' + k} x={bx - BW / 2 + 6 + k * 20} y={by + 6} width="16" height="16" rx="3"
                fill={k < lastTake ? SOIL : 'rgba(15,23,42,0.5)'} stroke={k < lastTake ? SOIL_D : '#64748b'} strokeWidth="1.5"
                strokeDasharray={k < lastTake ? undefined : '3 3'} />
            ))}
          </g>
          {beam('M ' + PX + ' ' + (GROUND - 48) + ' V ' + PY, 11)}
          {digger(PX, GROUND, 1)}
          {pin(PX, PY, 10)}
        </g>
        <g id="truck">
          {bed(TX, GROUND - 18 - bedRows * 24 - 6, bedW, bedRows * 24 + 6)}
          {Array.from({ length: need }, (_, k) => cell(TX + 5 + (k % bedCols) * 24, GROUND - 18 - 24 - Math.floor(k / bedCols) * 24 + 1, 22, 't' + k, k < load))}
          {cab(TX + bedW + 1, GROUND - 66, 44, 50)}
          {tyre(TX + 18, GROUND - 11, 11)}{tyre(TX + bedW + 23, GROUND - 11, 11)}
        </g>
      </svg>
    </Panel>
  );
}
