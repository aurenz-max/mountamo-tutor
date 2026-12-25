function Display({ params, lumina }) {
  // A dig site seen from the side: soft soil in columns of different depth over hard rock. A dig takes as much soil as
  // the bucket holds, or what is left at that spot if that is less, and every dig uses one can of fuel. A spot with
  // too little soil sends the bucket up part empty, so the fuel runs out before the truck is full.
  // params.spots: soil units at each dig spot (2-5 spots, 0-6 units). params.bucket: units the bucket holds (1-4).
  // params.need: units that fill the truck (2-9). params.fuel: cans of fuel, one per dig (1-5).
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // The kit's truck wheel, its middle at (cx, cy).
  const tyre = (cx, cy, r, key) => <Machine key={key} part="truck/wheel" pin="hub" x={cx} y={cy} s={r * 2} />;
  // The kit's flat-fronted cab, facing right, filling this box.
  const cab = (x, y, w, h) => <Machine part="truck/flat-cab-blue" x={x} y={y} w={w} h={h} />;
  // An open steel box seen with its near side off, so what it holds can be counted; (x, y, w, h) is that side.
  const bed = (x, y, w, h) => (
    <g>
      <Machine part="truck/rail" x={x + 2} y={y + h} w={w + 14} h={8} />
      <path d={`M ${x} ${y} l 9 -6 h ${w} v ${h} l -9 6 h ${-w} Z`} fill="#64748b" stroke="#c9d6ea" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={`M ${x + 9} ${y - 3.5} h ${w - 3} V ${y + h - 5} H ${x + 9} Z`} fill="#1b2538" />
      <rect x={x} y={y} width={w} height={h} fill="#0d1526" fillOpacity="0.72" stroke="#aebdd4" strokeWidth="2.6" />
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
  const bx = lastSpot >= 0 ? colX(lastSpot) + CW / 2 : 205, by = 96;
  const DX = Math.max(58, bx - 150); // the digger drives along behind the cut, on a steel plate over the holes
  const bedCols = 3, bedRows = Math.ceil(need / bedCols), TX = 548, bedW = bedCols * 24 + 8;

  return (
    <Panel title="Full Bucket" caption="Tap a dig spot to dig there. Each dig uses one can of fuel.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {night(W, H, GROUND)}
        {earth(0, GROUND, W, H - GROUND, { color: '#3d4a61', stone: '#5d6b85' })}
        <g id="fuel">
          {Array.from({ length: fuel }, (_, i) => fuelCan(12 + i * 38, 8, 26, 'f' + i, i < fuelLeft ? 1 : 0.18))}
        </g>
        {start.map((_, c) => spot(c))}
        <g style={{ pointerEvents: 'none' }}>
          {lastSpot >= 0 && <rect x={DX - 62} y={GROUND - 5} width="124" height="6" rx="2" fill="#7c8799" stroke="#c3cddb" strokeWidth="1" />}
          <Digger x={DX} y={GROUND - (lastSpot >= 0 ? 6 : 2)} s={20} reach={{ x: bx, y: by - 7 }} bucket={false} />
          <path d={`M ${bx} ${by - 7} L ${bx - 9} ${by + 2} M ${bx} ${by - 7} L ${bx + 9} ${by + 2}`} stroke="#ffd34d" strokeWidth="4" strokeLinecap="round" />
          <g id="bucket">
            {scoopBucket(bx, by, BW, 30)}
            {Array.from({ length: bucket }, (_, k) => (
              <rect key={'bk' + k} x={bx - BW / 2 + 6 + k * 20} y={by + 6} width="16" height="16" rx="3"
                fill={k < lastTake ? SOIL : 'rgba(15,23,42,0.5)'} stroke={k < lastTake ? SOIL_D : '#64748b'} strokeWidth="1.5"
                strokeDasharray={k < lastTake ? undefined : '3 3'} />
            ))}
          </g>
        </g>
        <g id="truck">
          {bed(TX, GROUND - 18 - bedRows * 24 - 6, bedW, bedRows * 24 + 6)}
          {Array.from({ length: need }, (_, k) => cell(TX + 5 + (k % bedCols) * 24, GROUND - 18 - 24 - Math.floor(k / bedCols) * 24 + 1, 22, 't' + k, k < load))}
          {cab(TX + bedW + 2, GROUND - 62, 48, 56)}
          {tyre(TX + 18, GROUND - 10, 10.5)}{tyre(TX + bedW + 23, GROUND - 10, 10.5)}
        </g>
      </svg>
    </Panel>
  );
}
