function Display({ params, lumina }) {
  // One or two dump trucks, each beside a pile of one material. A truck has two limits: the spaces in its bed and
  // the weight it can carry. A scoop of a heavy material uses up the weight before the bed is full; a scoop of a
  // light one fills the bed first.
  // params.loads: the material each truck hauls, one or two of 'leaves' | 'dirt' | 'gravel' | 'sand'.
  // params.slots: spaces in the bed (4-8).
  // params.limit: the weight the truck can carry, in blocks.
  // params.scale: true draws a scale whose needle shows the load's weight (a support); false prints the limit only.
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
  // A dump truck facing right, seen from the side: rear wheels in pairs, a steel frame, a fuel tank, a cab with a long
  // hood. Its bed is cut open so the load can be seen and counted. (x, G) is the bed's left end and the ground.
  const CAB_W = 138;
  const dumpTruck = (x, G, w) => {
    const c = x + w + 10, R = 25;
    return (
      <g>
        <rect x={x + 8} y={G - 49} width={w + 122} height="11" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
        <path d={`M ${x + 150} ${G - 38} H ${x + w - 14} M ${x + 150} ${G - 30} H ${x + w - 14}`} stroke="#475569" strokeWidth="3" />
        {paint('#94a3b8', <rect x={c - 34} y={G - 40} width="58" height="22" rx="10" />, { over: Art.fill.cylinder })}
        {/* the bed: a ribbed steel box with a lip over the cab, open on this side */}
        {paint('#94a3b8', <path d={`M ${x - 8} ${G - 138} H ${x + w + 34} L ${x + w + 26} ${G - 126} H ${x + w + 4} V ${G - 52} H ${x + 4} Z`} />)}
        <path d={`M ${x + 3} ${G - 128} H ${x + w - 4} V ${G - 62} H ${x + 9} Z`} fill="#0d1526" stroke="#0b1224" strokeOpacity="0.6" />
        <path d={`M ${x - 4} ${G - 134} H ${x + w + 26}`} stroke="#f1f5f9" strokeOpacity="0.8" strokeWidth="2" />
        {/* exhaust stack, then the cab and the hood */}
        <rect x={c - 3} y={G - 124} width="7" height="80" rx="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.8" />
        {paint('#c0262d', <path d={`M ${c + 6} ${G - 34} V ${G - 112} Q ${c + 6} ${G - 118} ${c + 12} ${G - 118} H ${c + 50} Q ${c + 56} ${G - 118} ${c + 58} ${G - 112} L ${c + 68} ${G - 82} L ${c + 116} ${G - 74} Q ${c + 122} ${G - 72} ${c + 122} ${G - 66} V ${G - 34} Z`} />)}
        <path d={`M ${c + 15} ${G - 80} V ${G - 108} H ${c + 47} Q ${c + 51} ${G - 108} ${c + 52} ${G - 104} L ${c + 60} ${G - 80} Z`} fill="#17466b" stroke="#a5dcff" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={`M ${c + 20} ${G - 83} L ${c + 31} ${G - 105} H ${c + 39} L ${c + 28} ${G - 83} Z`} fill="#e0f2fe" opacity="0.45" />
        <path d={`M ${c + 12} ${G - 110} V ${G - 40} H ${c + 58} L ${c + 62} ${G - 78}`} stroke="#4a0a0d" strokeOpacity="0.7" strokeWidth="1.6" fill="none" />
        <rect x={c + 46} y={G - 72} width="10" height="3.5" rx="1.5" fill="#e2e8f0" />
        <path d={[0, 1, 2, 3].map(k => `M ${c + 80 + k * 6} ${G - 64} v 14`).join(' ')} stroke="#4a0a0d" strokeOpacity="0.75" strokeWidth="2" />
        <rect x={c + 119} y={G - 70} width="7" height="34" rx="2" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
        <circle cx={c + 111} cy={G - 58} r="5.5" fill="#fff3b0" stroke="#fde68a" strokeWidth="1.4" />
        <path d={`M ${c + 65} ${G - 100} v 17`} stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
        <rect x={c + 102} y={G - 36} width="28" height="13" rx="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
        <rect x={c + 14} y={G - 32} width="34" height="5" rx="2" fill="#64748b" />
        <path d={`M ${c + 54} ${G - 30} A 32 32 0 0 1 ${c + 118} ${G - 30} Z`} fill="#0b1224" />
        {tyre(x + 40, G - R, R)}{tyre(x + 96, G - R, R)}{tyre(c + 86, G - R, R)}
      </g>
    );
  };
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

  const WEIGHT = { leaves: 1, dirt: 2, gravel: 3, sand: 4 };
  const FILL = { leaves: '#84cc16', dirt: '#8a5128', gravel: '#7d828c', sand: '#d1a03c' };
  const loads = (Array.isArray(params.loads) && params.loads.length ? params.loads : ['gravel'])
    .filter(m => WEIGHT[m]).slice(0, 2);
  const slots = Math.max(4, Math.min(8, params.slots ?? 6));
  const limit = Math.max(4, Math.min(16, params.limit ?? 12));
  const scale = loads.length === 1 && (params.scale ?? false);

  const [inBed, setInBed] = useState(() => loads.map(() => 0));
  const safeMost = m => Math.min(slots, Math.floor(limit / WEIGHT[m]));
  const goalMet = loads.every((m, i) => inBed[i] === safeMost(m));

  useEffect(() => {
    if (loads.length !== 1) return;
    const m = loads[0], key = safeMost(m), byWeight = Math.floor(limit / WEIGHT[m]);
    const misrules = [
      byWeight < slots ? { says: slots, because: 'filled every space in the bed and did not count the weight' } : null,
      byWeight > slots ? { says: byWeight, because: 'shared the weight limit among the scoops and did not count the spaces in the bed' } : null,
      { says: limit, because: 'gave the weight limit as the number of scoops' },
    ].filter((r, i, all) => r && r.says !== key && all.findIndex(x => x && x.says === r.says) === i);
    lumina.answer(key, misrules);
  }, []);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      trucks: loads.map((m, i) => {
        const t = { hauls: m, oneScoopWeighsBlocks: WEIGHT[m], spacesInBed: slots, scoopsInBed: inBed[i], canCarryBlocks: limit };
        if (scale) t.scaleReadsBlocks = inBed[i] * WEIGHT[m];
        return t;
      }),
    });
  }, [inBed.join(',')]);

  const add = i => setInBed(b => b.map((n, k) => (k === i && n < slots ? n + 1 : n)));
  const takeOut = i => setInBed(b => b.map((n, k) => (k === i && n > 0 ? n - 1 : n)));

  // ---------- the drawing ----------
  // One truck fills the stage; two trucks share it, one above the other. S is the room one scoop takes, in the pile and
  // in the bed alike.
  const W = 720, SKY = scale ? 344 : 196, ROW = SKY + 60, H = loads.length * ROW;
  const S = Math.min(48, 344 / slots), k = S / 26;
  const scoop = (x, y, m, key) => m === 'leaves' ? (
    <g key={key} transform={`translate(${x} ${y}) scale(${k})`} style={{ pointerEvents: 'none' }}>
      <path d="M -11 6 Q -12 -3 -5 -8 Q 2 -12 8 -6 Q 13 1 10 7 Q 0 11 -11 6 Z" fill="#3c6b12" stroke="#c6f26a" strokeWidth="1.4" />
      {[[-5, 2, -30], [4, -3, 25], [3, 5, -8], [-3, -5, 50]].map(([a, b, r], i) => <path key={i} d="M -5 0 Q 0 -5 5 0 Q 0 5 -5 0 Z M -5 0 H 5" fill={i % 2 ? '#84b52a' : '#a3d13c'} stroke="#2c5209" strokeWidth="0.8" transform={`translate(${a} ${b}) rotate(${r})`} />)}
    </g>
  ) : clod(x, y, 11 * k, FILL[m], key);
  const blocks = (x, y, n, key) => Array.from({ length: n }, (_, j) => (
    <rect key={key + j} x={x + j * 27} y={y} width="21" height="21" rx="3" fill="#818cf8" stroke="#c7d2fe" strokeWidth="1.4" />
  ));
  const LABEL_W = { leaves: 207, gravel: 202, dirt: 175, sand: 190 };

  const row = i => {
    const m = loads[i], w = WEIGHT[m], G = i * ROW + SKY; // G: the ground line of this row
    const pileN = slots + 2 - inBed[i];
    const bedW = slots * S + 14, tx = W - 12 - CAB_W - bedW;
    const perRow = Math.max(3, Math.floor((tx - 24) / S));
    const dial = () => {
      const cx = 440, cy = G - 172, r = 116, top = Math.round(limit * 1.5);
      const at = (v, rad) => {
        const a = Math.PI * (1 - Math.min(v, top) / top);
        return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)];
      };
      const arc = (from, to) => {
        const [x1, y1] = at(from, r), [x2, y2] = at(to, r);
        return 'M ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 0 1 ' + x2 + ' ' + y2;
      };
      const [nx, ny] = at(inBed[i] * w, r - 20), [lx, ly] = at(limit, r + 22);
      return (
        <g id="scale">
          <path d={`M ${cx - r - 26} ${cy + 30} V ${cy} A ${r + 26} ${r + 26} 0 0 1 ${cx + r + 26} ${cy} V ${cy + 30} Z`} fill="#0b1224" fillOpacity="0.75" />
          <path d={arc(0, limit)} fill="none" stroke="#5b7bb0" strokeWidth="13" />
          <path d={arc(limit, top)} fill="none" stroke="#fb7185" strokeWidth="13" />
          {Array.from({ length: top + 1 }, (_, v) => {
            const [a, b] = at(v, r - 9), [c, d] = at(v, r + 9);
            return <line key={'tk' + v} x1={a} y1={b} x2={c} y2={d} stroke="#e2e8f0" strokeWidth={v === limit ? 4.5 : 2} />;
          })}
          <text x={lx} y={ly + 8} textAnchor="middle" fontSize="24" fontWeight="700" fill="#e2e8f0">{limit}</text>
          <text x={cx - r} y={cy + 25} textAnchor="middle" fontSize="20" fill="#cbd5e1">0</text>
          <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#fbbf24" strokeWidth="7" strokeLinecap="round" />
          <circle cx={cx} cy={cy} r="11" fill="#fbbf24" />
          <rect x={tx - 10} y={G - 4} width={bedW + CAB_W + 14} height="9" rx="4" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1.2" />
        </g>
      );
    };
    return (
      <g key={'row' + i}>
        <g transform={`translate(0 ${i * ROW})`}><clipPath id={'sky' + i}><rect width={W} height={ROW - 4} rx="8" /></clipPath><g clipPath={`url(#sky${i})`}>{night(W, ROW - 4, SKY)}<rect y={SKY} width={W} height="60" fill="#222c42" /><path d={`M 0 ${SKY} H ${W}`} stroke="#8ea3c7" strokeWidth="2.4" /></g></g>
        <g id={'pile-' + i} onClick={() => add(i)} style={{ cursor: 'pointer' }}>
          <rect x="6" y={G - 4 * S} width={tx - 20} height={4 * S} fill="transparent" />
          {Array.from({ length: pileN }, (_, j) => scoop(10 + S / 2 + (j % perRow) * S, G - S * 0.44 - Math.floor(j / perRow) * S * 0.9, m, 'p' + i + '-' + j))}
        </g>
        <text x="16" y={G + 37} fontSize="22" fill="#e2e8f0">{'1 scoop of ' + m + ' ='}</text>
        {blocks(LABEL_W[m] + 18, G + 19, w, 'w' + i)}
        <g id={'truck-' + i} onClick={() => takeOut(i)} style={{ cursor: 'pointer' }}>
          <rect x={tx - 8} y={G - 142} width={bedW + CAB_W + 8} height="142" fill="transparent" />
          {dumpTruck(tx, G, bedW)}
          {Array.from({ length: slots }, (_, j) => (
            j < inBed[i]
              ? scoop(tx + 8 + S / 2 + j * S, G - 95, m, 'b' + i + '-' + j)
              : <circle key={'b' + i + '-' + j} cx={tx + 8 + S / 2 + j * S} cy={G - 95} r={S * 0.42} fill="none" stroke="#c9a36a" strokeWidth="2" strokeDasharray="5 5" />
          ))}
        </g>
        {scale ? dial() : (
          <g id={'plate-' + i}>
            <text x="444" y={G + 37} fontSize="22" fill="#e2e8f0">{'truck can carry ' + limit}</text>
            {blocks(limit > 9 ? 637 : 624, G + 19, 1, 'l' + i)}
          </g>
        )}
      </g>
    );
  };

  return (
    <Panel title="Heavy Load" caption="Tap a pile to load a scoop. Tap the truck to take a scoop out.">
      <svg viewBox={'0 0 ' + W + ' ' + (H - 4)} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {loads.map((_, i) => row(i))}
      </svg>
    </Panel>
  );
}
