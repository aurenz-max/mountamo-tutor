function Display({ params, lumina }) {
  // Bins of trash bags stand on the curb and a garbage truck waits beside them. Tapping a bin tips its bags into the
  // truck; tapping it again takes them back. The truck is right when it is exactly full.
  // params.bins: bags in each bin, left to right (up to 5 bins, 1-9 bags each).
  // params.holds: bags the truck holds.
  // params.open: true draws the truck's hopper open, one place per bag, so the load can be seen (a support);
  //              false draws a closed truck, so the child must add the bins.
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
      <path d={`M ${x - 3} ${y - 8} L ${x - 5} ${y - 14} L ${x} ${y - 11.5} L ${x + 5} ${y - 14} L ${x + 3} ${y - 8} Z`} fill="#8292ad" stroke="#dbe5f5" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={`M ${x} ${y - 9} C ${x + 9} ${y - 8} ${x + 12} ${y + 2} ${x + 9} ${y + 9} Q ${x} ${y + 12} ${x - 9} ${y + 9} C ${x - 12} ${y + 2} ${x - 9} ${y - 8} ${x} ${y - 9} Z`} fill="#8292ad" stroke="#e8effa" strokeWidth="1.8" />
      <path d={`M ${x - 5} ${y - 3} Q ${x - 8} ${y + 3} ${x - 5} ${y + 7}`} stroke="#fff" strokeOpacity="0.7" strokeWidth="2" fill="none" strokeLinecap="round" /><path d={`M ${x + 1} ${y - 7} Q ${x + 5} ${y} ${x + 3} ${y + 8}`} stroke="#475569" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </g>
  );

  const BIN_W = 62, BIN_H = 128;
  const binAt = i => 30 + i * 80;
  const bin = i => {
    const x = binAt(i), out = tipped.includes(i), n = bins[i];
    return (
      <g key={'bin' + i} id={'bin-' + (i + 1)} onClick={() => toggle(i)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={GROUND - BIN_H} width={BIN_W} height={BIN_H} rx="8" fill="#13243f" stroke="#6f93c9" strokeWidth="2.5" />
        <path d={`M ${x + 7} ${GROUND - BIN_H + 10} V ${GROUND - 12}`} stroke="#bcd6ff" strokeOpacity="0.4" strokeWidth="3" strokeLinecap="round" />
        {out
          ? <line x1={x + BIN_W} y1={GROUND - BIN_H} x2={x + BIN_W + 14} y2={GROUND - BIN_H - 34} stroke="#6f93c9" strokeWidth="8" strokeLinecap="round" />
          : <rect x={x - 4} y={GROUND - BIN_H - 9} width={BIN_W + 8} height="9" rx="4" fill="#3f649c" stroke="#a9c8f5" strokeWidth="1.4" />}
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
          <path d={'M ' + HX + ' ' + (HB - hopH) + ' L ' + HX + ' ' + HB + ' L ' + (HX + hopW) + ' ' + HB + ' L ' + (HX + hopW) + ' ' + (HB - hopH)} fill="#0b1626" stroke="#34a67f" strokeWidth="4" strokeLinejoin="round" />
          {Array.from({ length: holds }, (_, k) => {
            const p = place(k);
            return k < loaded ? null : <circle key={'slot' + k} cx={p.x} cy={p.y} r="10" fill="none" stroke="#7f8fab" strokeWidth="2" strokeDasharray="4 4" />;
          })}
          {Array.from({ length: Math.min(loaded, maxDrawn) }, (_, k) => { const p = place(k); return bag(p.x, p.y, 'l' + k); })}
        </g>
      ) : (
        <g>
          {paint('#0f6b4c', <path d={`M ${HX} ${HB} V ${HB - hopH + 14} Q ${HX} ${HB - hopH} ${HX + 14} ${HB - hopH} H ${HX + hopW} V ${HB} Z`} />)}
          {Array.from({ length: cols + 1 }, (_, k) => <path key={k} d={`M ${HX + 14 + k * ((hopW - 26) / cols)} ${HB - hopH + 14} V ${HB - 10}`} stroke="#07382a" strokeWidth="4" strokeLinecap="round" />)}
          <path d={`M ${HX + 14} ${HB - hopH + 7} H ${HX + hopW - 8}`} stroke="#a7f3d0" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      <rect x={HX - 6} y={HB + 1} width={hopW + 84} height="9" rx="4" fill="#475569" stroke="#94a3b8" strokeWidth="1.2" />
      {cab(cabX + 4, HB - 74, 80, 78)}
      {tyre(HX + 20, HB + 20, 17)}{tyre(cabX + 52, HB + 20, 17)}
      <text x={HX + (hopW + 86) / 2} y={GROUND + 28} textAnchor="middle" fontSize="15" fill="#cbd5e1">holds {holds} bags</text>
    </g>
  );

  return (
    <Panel title="Bin Day" caption="Tap a bin to tip it into the truck. Tap it again to take it back.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        {night(W, H, GROUND)}
        <rect x="0" y={GROUND} width={W} height={H - GROUND} fill="#1e2a42" /><path d={'M 0 ' + GROUND + ' H ' + W} stroke="#8ea3c7" strokeWidth="2" />
        {bins.map((_, i) => bin(i))}
        {truck}
      </svg>
    </Panel>
  );
}
