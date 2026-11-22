function Display({ params, lumina }) {
  // Bins of trash bags stand on the curb and a garbage truck waits beside them. Tapping a bin tips its bags into the
  // truck; tapping it again takes them back. The truck is right when it is exactly full.
  // params.bins: bags in each bin, left to right (up to 5 bins, 1-9 bags each).
  // params.holds: bags the truck holds.
  // params.open: true draws the truck's hopper open, one place per bag, so the load can be seen (a support);
  //              false draws a closed truck, so the child must add the bins.
  const bins = (Array.isArray(params.bins) && params.bins.length ? params.bins : [4, 2, 5, 3])
    .slice(0, 5).map(n => Math.max(1, Math.min(9, Number(n) || 1)));
  const holds = Math.max(2, Math.min(15, Number(params.holds) || 6));
  const open = params.open ?? true;

  const [tipped, setTipped] = useState([]); // bin indexes, in the order they were tipped
  const loaded = tipped.reduce((s, i) => s + bins[i], 0);

  useEffect(() => {
    lumina.goal(loaded === holds);
    const scene = {
      truckHoldsBags: holds,
      bins: bins.map((n, i) => ({ bin: i + 1, bags: n, tippedIntoTruck: tipped.includes(i) })),
    };
    if (open) {
      scene.bagsSeenInTruck = Math.min(loaded, holds);
      scene.bagsSpilledOverTheTop = Math.max(0, loaded - holds);
    } else {
      scene.truck = 'closed: the bags inside cannot be seen';
    }
    lumina.scene(scene);
  }, [tipped.join(',')]);

  const toggle = i => setTipped(t => (t.includes(i) ? t.filter(x => x !== i) : t.concat([i])));

  // ---------- the drawing ----------
  const W = 680, H = 344, GROUND = 300;
  const bag = (x, y, key) => (
    <g key={key}>
      <path d={'M ' + (x - 4) + ' ' + (y - 9) + ' L ' + x + ' ' + (y - 14) + ' L ' + (x + 4) + ' ' + (y - 9) + ' Z'} fill="#94a3b8" />
      <circle cx={x} cy={y} r="10" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
    </g>
  );

  const BIN_W = 62, BIN_H = 128;
  const binAt = i => 30 + i * 80;
  const bin = i => {
    const x = binAt(i), out = tipped.includes(i), n = bins[i];
    return (
      <g key={'bin' + i} id={'bin-' + (i + 1)} onClick={() => toggle(i)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={GROUND - BIN_H} width={BIN_W} height={BIN_H} rx="8" fill="#1e293b" stroke="#64748b" strokeWidth="2.5" />
        {out
          ? <line x1={x + BIN_W} y1={GROUND - BIN_H} x2={x + BIN_W + 14} y2={GROUND - BIN_H - 34} stroke="#64748b" strokeWidth="5" strokeLinecap="round" />
          : <rect x={x - 4} y={GROUND - BIN_H - 9} width={BIN_W + 8} height="9" rx="4" fill="#64748b" />}
        {out ? null : Array.from({ length: n }, (_, k) => bag(x + 18 + (k % 2) * 26, GROUND - 16 - Math.floor(k / 2) * 24, 'b' + i + '-' + k))}
        <text x={x + BIN_W / 2} y={GROUND + 28} textAnchor="middle" fontSize="22" fontWeight="700" fill="#e2e8f0">{n}</text>
      </g>
    );
  };

  // The truck: hopper on the left, cab on the right.
  const cols = holds <= 10 ? 2 : 3, rows = Math.ceil(holds / cols);
  const HX = 452, HB = 262, PITCH = 24;
  const hopW = cols * 26 + 12, hopH = rows * PITCH + 8;
  const cabX = HX + hopW;
  const place = k => ({ x: HX + 19 + (k % cols) * 26, y: HB - 14 - Math.floor(k / cols) * PITCH });
  const maxDrawn = cols * Math.floor((HB - 30) / PITCH);
  const truck = (
    <g id="truck">
      {open ? (
        <g>
          <path d={'M ' + HX + ' ' + (HB - hopH) + ' L ' + HX + ' ' + HB + ' L ' + (HX + hopW) + ' ' + HB + ' L ' + (HX + hopW) + ' ' + (HB - hopH)} fill="rgba(148,163,184,0.06)" stroke="#34d399" strokeWidth="4" strokeLinejoin="round" />
          {Array.from({ length: holds }, (_, k) => {
            const p = place(k);
            return k < loaded ? null : <circle key={'slot' + k} cx={p.x} cy={p.y} r="10" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="4 4" />;
          })}
          {Array.from({ length: Math.min(loaded, maxDrawn) }, (_, k) => { const p = place(k); return bag(p.x, p.y, 'l' + k); })}
        </g>
      ) : (
        <g>
          <rect x={HX} y={HB - hopH} width={hopW} height={hopH} rx="6" fill="#047857" stroke="#34d399" strokeWidth="3" />
          <rect x={HX + 8} y={HB - hopH - 8} width={hopW - 16} height="10" rx="4" fill="#065f46" stroke="#34d399" strokeWidth="2" />
        </g>
      )}
      <rect x={HX - 6} y={HB} width={hopW + 92} height="10" rx="4" fill="#334155" />
      <rect x={cabX + 4} y={HB - 72} width="78" height="72" rx="10" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
      <rect x={cabX + 40} y={HB - 64} width="34" height="24" rx="5" fill="#bae6fd" />
      <text id="truck-holds" x={cabX + 43} y={HB - 12} textAnchor="middle" fontSize="26" fontWeight="800" fill="#f8fafc">{holds}</text>
      <circle cx={HX + 20} cy={HB + 22} r="15" fill="#111827" stroke="#6b7280" strokeWidth="3" />
      <circle cx={cabX + 52} cy={HB + 22} r="15" fill="#111827" stroke="#6b7280" strokeWidth="3" />
      <text x={HX + (hopW + 86) / 2} y={GROUND + 28} textAnchor="middle" fontSize="15" fill="#cbd5e1">holds {holds} bags</text>
    </g>
  );

  return (
    <Panel title="Bin Day" caption="Tap a bin to tip it into the truck. Tap it again to take it back.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y={GROUND} width={W} height={H - GROUND} fill="#1e293b" />
        {bins.map((_, i) => bin(i))}
        {truck}
      </svg>
    </Panel>
  );
}
