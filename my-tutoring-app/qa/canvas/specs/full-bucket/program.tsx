function Display({ params, lumina }) {
  // A dig site seen from the side: soft soil in columns of different depth over hard rock. A dig takes as much soil as
  // the bucket holds, or what is left at that spot if that is less, and every dig uses one can of fuel. A spot with
  // too little soil sends the bucket up part empty, so the fuel runs out before the truck is full.
  // params.spots: soil units at each dig spot (2-5 spots, 0-6 units). params.bucket: units the bucket holds (1-4).
  // params.need: units that fill the truck (2-9). params.fuel: cans of fuel, one per dig (1-5).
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
  const SOIL = '#b45309', SOIL_D = '#78350f';
  const cell = (x, y, w, key, full) => (
    <rect key={key} x={x} y={y} width={w} height={U - 2} rx="3" fill={full ? SOIL : 'rgba(15,23,42,0.35)'}
      stroke={SOIL_D} strokeWidth="1.5" strokeDasharray={full ? undefined : '3 3'} />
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
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y={GROUND} width={W} height={H - GROUND} fill="#475569" />
        <rect x="0" y={GROUND} width={W} height="6" fill="#16a34a" />
        <g id="fuel">
          {Array.from({ length: fuel }, (_, i) => (
            <text key={'f' + i} x={150 + i * 40} y="36" fontSize="30" opacity={i < fuelLeft ? 1 : 0.18}>⛽</text>
          ))}
        </g>
        {start.map((_, c) => spot(c))}
        <g style={{ pointerEvents: 'none' }}>
          <path d={'M ' + PX + ' ' + PY + ' Q ' + (PX + bx) / 2 + ' ' + (PY - 30) + ' ' + bx + ' ' + by} fill="none" stroke="#b45309" strokeWidth="12" strokeLinecap="round" />
          <path d={'M ' + PX + ' ' + PY + ' Q ' + (PX + bx) / 2 + ' ' + (PY - 30) + ' ' + bx + ' ' + by} fill="none" stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
          <g id="bucket">
            <path d={'M ' + (bx - BW / 2) + ' ' + by + ' h ' + BW + ' l -5 30 h ' + (10 - BW) + ' z'} fill="#334155" stroke="#e2e8f0" strokeWidth="2" />
            {Array.from({ length: bucket }, (_, k) => (
              <rect key={'bk' + k} x={bx - BW / 2 + 6 + k * 20} y={by + 6} width="16" height="16" rx="3"
                fill={k < lastTake ? SOIL : 'rgba(15,23,42,0.5)'} stroke={k < lastTake ? SOIL_D : '#64748b'} strokeWidth="1.5"
                strokeDasharray={k < lastTake ? undefined : '3 3'} />
            ))}
          </g>
          <rect x={PX - 7} y={PY} width="14" height="52" fill="#d97706" stroke="#92400e" strokeWidth="2" />
          <rect x={PX - 34} y={GROUND - 20} width="68" height="20" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {[-21, -7, 7, 21].map(x => <circle key={x} cx={PX + x} cy={GROUND - 10} r="5.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />)}
          <rect x={PX - 28} y={GROUND - 58} width="56" height="38" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <rect x={PX - 14} y={GROUND - 50} width="28" height="17" rx="3" fill="#bae6fd" />
          <circle cx={PX} cy={PY} r="10" fill="#475569" stroke="#e2e8f0" strokeWidth="2.5" />
        </g>
        <g id="truck">
          <rect x={TX} y={GROUND - 18 - bedRows * 24 - 6} width={bedW} height={bedRows * 24 + 6} rx="4" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          {Array.from({ length: need }, (_, k) => cell(TX + 5 + (k % bedCols) * 24, GROUND - 18 - 24 - Math.floor(k / bedCols) * 24 + 1, 22, 't' + k, k < load))}
          <rect x={TX + bedW} y={GROUND - 64} width="42" height="46" rx="6" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
          <rect x={TX + bedW + 16} y={GROUND - 57} width="20" height="16" rx="3" fill="#bae6fd" />
          <circle cx={TX + 18} cy={GROUND - 11} r="10" fill="#111827" stroke="#6b7280" strokeWidth="2" />
          <circle cx={TX + bedW + 22} cy={GROUND - 11} r="10" fill="#111827" stroke="#6b7280" strokeWidth="2" />
        </g>
      </svg>
    </Panel>
  );
}
