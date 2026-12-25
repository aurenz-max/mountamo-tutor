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
  // The kit's truck wheel, its middle at (cx, cy).
  const tyre = (cx, cy, r, key) => <Machine key={key} part="truck/wheel" pin="hub" x={cx} y={cy} s={r * 2} />;
  // The kit's flat-fronted cab, facing right, filling this box.
  const cab = (x, y, w, h) => <Machine part="truck/flat-cab-blue" x={x} y={y} w={w} h={h} />;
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
          <Machine part="truck/trash-body" x={HX - 2} y={HB - hopH - 6} w={hopW + 10} h={hopH + 10} />
        </g>
      )}
      <Machine part="truck/rail" x={HX} y={HB} w={hopW + 26} h={15} />
      {cab(cabX + 5, HB - 66, 88, 88)}
      {tyre(HX + 20, HB + 20, 17)}{tyre(cabX + 42, HB + 20, 17)}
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
