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
  const W = 720, ROW = 148, H = loads.length * ROW + 4;
  const scoop = (x, y, m, key) => m === 'leaves' ? (
    <g key={key} transform={`translate(${x} ${y})`} style={{ pointerEvents: 'none' }}>
      <path d="M -11 6 Q -12 -3 -5 -8 Q 2 -12 8 -6 Q 13 1 10 7 Q 0 11 -11 6 Z" fill="#3c6b12" stroke="#c6f26a" strokeWidth="1.8" />
      {[[-5, 2, -30], [4, -3, 25], [3, 5, -8], [-3, -5, 50]].map(([a, b, r], i) => <path key={i} d="M -5 0 Q 0 -5 5 0 Q 0 5 -5 0 Z M -5 0 H 5" fill={i % 2 ? '#84b52a' : '#a3d13c'} stroke="#2c5209" strokeWidth="0.8" transform={`translate(${a} ${b}) rotate(${r})`} />)}
    </g>
  ) : clod(x, y, 11, FILL[m], key);
  const blocks = (x, y, n, key) => Array.from({ length: n }, (_, k) => (
    <rect key={key + k} x={x + k * 17} y={y} width="13" height="13" rx="2" fill="#818cf8" stroke="#c7d2fe" strokeWidth="1" />
  ));

  const row = i => {
    const m = loads[i], w = WEIGHT[m], G = i * ROW + 104; // G: the ground line of this row
    const pileN = slots + 2 - inBed[i];
    const bedW = slots * 26 + 10, cabW = 46, tx = scale ? 236 : 300;
    const dial = () => {
      const cx = 622, cy = G - 18, r = 60, top = Math.round(limit * 1.5);
      const at = (v, rad) => {
        const a = Math.PI * (1 - Math.min(v, top) / top);
        return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)];
      };
      const arc = (from, to) => {
        const [x1, y1] = at(from, r), [x2, y2] = at(to, r);
        return 'M ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 0 1 ' + x2 + ' ' + y2;
      };
      const [nx, ny] = at(inBed[i] * w, r - 12), [lx, ly] = at(limit, r + 16);
      return (
        <g id="scale">
          <path d={arc(0, limit)} fill="none" stroke="#5b7bb0" strokeWidth="8" />
          <path d={arc(limit, top)} fill="none" stroke="#fb7185" strokeWidth="8" />
          {Array.from({ length: top + 1 }, (_, v) => {
            const [a, b] = at(v, r - 5), [c, d] = at(v, r + 5);
            return <line key={'tk' + v} x1={a} y1={b} x2={c} y2={d} stroke="#e2e8f0" strokeWidth={v === limit ? 3 : 1.5} />;
          })}
          <text x={lx} y={ly + 5} textAnchor="middle" fontSize="16" fontWeight="700" fill="#e2e8f0">{limit}</text>
          <text x={cx - r - 4} y={cy + 20} textAnchor="middle" fontSize="14" fill="#cbd5e1">0</text>
          <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
          <circle cx={cx} cy={cy} r="6" fill="#fbbf24" />
          <rect x={tx - 10} y={G - 3} width={bedW + cabW + 20} height="6" rx="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
        </g>
      );
    };
    return (
      <g key={'row' + i}>
        <g transform={`translate(0 ${i * ROW})`}><clipPath id={'sky' + i}><rect width={W} height="144" rx="8" /></clipPath><g clipPath={`url(#sky${i})`}>{night(W, 144, 104)}</g></g>
        <rect x="0" y={G} width={W} height="40" fill="#222c42" /><path d={`M 0 ${G} H ${W}`} stroke="#8ea3c7" strokeWidth="2" />
        <g id={'pile-' + i} onClick={() => add(i)} style={{ cursor: 'pointer' }}>
          <rect x="14" y={G - 84} width="150" height="84" fill="transparent" />
          {Array.from({ length: pileN }, (_, k) => scoop(34 + (k % 5) * 26, G - 13 - Math.floor(k / 5) * 24, m, 'p' + i + '-' + k))}
        </g>
        <text x="16" y={G + 26} fontSize="15" fill="#e2e8f0">{'1 scoop of ' + m + ' ='}</text>
        {blocks(m === 'leaves' ? 158 : m === 'gravel' ? 154 : m === 'dirt' ? 136 : 146, G + 14, w, 'w' + i)}
        <g id={'truck-' + i} onClick={() => takeOut(i)} style={{ cursor: 'pointer' }}>
          <rect x={tx - 4} y={G - 74} width={bedW + cabW + 8} height="74" fill="transparent" />
          {bed(tx, G - 53, bedW, 37)}
          {Array.from({ length: slots }, (_, k) => (
            k < inBed[i]
              ? scoop(tx + 18 + k * 26, G - 35, m, 'b' + i + '-' + k)
              : <circle key={'b' + i + '-' + k} cx={tx + 18 + k * 26} cy={G - 35} r="10.5" fill="none" stroke="#c08a48" strokeWidth="1.5" strokeDasharray="3 3" />
          ))}
          {cab(tx + bedW + 1, G - 68, cabW, 54)}
          {tyre(tx + 20, G - 11, 11)}{tyre(tx + bedW + 25, G - 11, 11)}
        </g>
        {scale ? dial() : (
          <g id={'plate-' + i}>
            <text x={tx + 30} y={G + 26} fontSize="15" fill="#e2e8f0">{'truck can carry ' + limit}</text>
            {blocks(tx + (limit > 9 ? 164 : 154), G + 14, 1, 'l' + i)}
          </g>
        )}
      </g>
    );
  };

  return (
    <Panel title="Heavy Load" caption="Tap a pile to load a scoop. Tap the truck to take a scoop out.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {loads.map((_, i) => row(i))}
      </svg>
    </Panel>
  );
}
