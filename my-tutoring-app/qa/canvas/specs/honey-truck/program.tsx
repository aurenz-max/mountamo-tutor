// Honey Truck (NBT003-04-b, -c). A honey store keeps jars singly, in crates of 10 and on pallets of 100 (10 crates). A
// truck takes some away. In `build` mode the store is out of sight: the child reads the two numbers on the clipboard and
// builds what is left on an empty shelf. In `load` mode the child loads the truck out of the store, and a table opens a
// crate into 10 jars or a pallet into 10 crates.
// Built to test and fix `sub.smaller-digit-from-larger` ("in each place take the smaller digit from the larger"): that
// child builds 4 crates and 6 jars for 52 take away 18. Loading shows what the 6 is: after the 2 loose jars are on the
// truck, 6 of its 8 jar places are still empty, and a crate has to be opened to fill them.
// params: store, takes (jars), mode 'build' | 'load', places (true: the truck's bed is marked with a place for each crate
// and jar of the order).
function Display({ params, lumina }) {
  const store = Number(params.store) || 52, takes = Number(params.takes) || 18, left = store - takes;
  const load = params.mode === 'load', places = !!params.places, big = store > 99;
  const KINDS = big ? ['pallet', 'crate', 'jar'] : ['crate', 'jar'];
  const WORTH = { pallet: 100, crate: 10, jar: 1 };
  const split = n => ({ pallet: big ? Math.floor(n / 100) : 0, crate: big ? Math.floor(n / 10) % 10 : Math.floor(n / 10), jar: n % 10 });
  const value = o => KINDS.reduce((s, k) => s + o[k] * WORTH[k], 0);
  const none = { pallet: 0, crate: 0, jar: 0 };
  const [shelf, setShelf] = useState(none);                                   // build mode: what the child has built
  const [goods, setGoods] = useState({ store: split(store), truck: none });   // load mode: where everything is
  const [drag, setDrag] = useState(null); // { kind, from, i, x0, y0, x, y }
  const svgRef = useRef(null);

  useEffect(() => {
    const a = String(store).split('').map(Number), b = String(takes).padStart(a.length, '0').split('').map(Number);
    const flipped = Number(a.map((d, i) => Math.abs(d - b[i])).join(''));
    const unpaid = Number(a.map((d, i) => (d < b[i] ? d + 10 - b[i] : d - b[i])).join(''));
    lumina.answer(left, [
      { says: flipped, because: 'in each place took the smaller digit from the larger' },
      { says: unpaid, because: 'opened a crate or a pallet but still counted it' },
      { says: store + takes, because: 'added the two numbers' },
    ].filter((m, i, all) => m.says !== left && all.findIndex(x => x.says === m.says) === i));
  }, []);
  const facts = o => KINDS.reduce((s, k) => ({ ...s, [k === 'jar' ? 'singleJars' : k === 'crate' ? 'cratesOf10' : 'palletsOf100']: o[k] }), {});
  useEffect(() => {
    if (load) {
      lumina.goal(value(goods.truck) === takes);
      lumina.scene({ jarsInStoreAtFirst: store, jarsOrderedByTruck: takes, inTheStoreNow: facts(goods.store), onTheTruckNow: facts(goods.truck) });
    } else {
      lumina.goal(value(shelf) === left);
      lumina.scene({ jarsInStoreAtFirst: store, jarsTakenByTruck: takes, builtOnTheShelf: facts(shelf) });
    }
  }, [shelf, goods]);

  // ---- the goods, each drawn round its own centre ----
  const face = (x, y, w, h, fill, d) => (
    <g>
      <path d={`M ${x} ${y} l ${d} ${-d} h ${w} l ${-d} ${d} Z`} fill={fill} /><path d={`M ${x} ${y} l ${d} ${-d} h ${w} l ${-d} ${d} Z`} fill="#ffffff" opacity="0.3" />
      <path d={`M ${x + w} ${y} l ${d} ${-d} v ${h} l ${-d} ${d} Z`} fill={fill} /><path d={`M ${x + w} ${y} l ${d} ${-d} v ${h} l ${-d} ${d} Z`} fill="#000000" opacity="0.38" />
      <rect x={x} y={y} width={w} height={h} fill={fill} /><rect x={x} y={y} width={w} height={h} fill="url(#htShade)" />
    </g>
  );
  const jar = () => (
    <g>
      <ellipse cx="1" cy="17" rx="14" ry="3" fill="#000" opacity="0.35" />
      <rect x="-12" y="-11" width="24" height="28" rx="6" fill="#f59e0b" /><rect x="-12" y="-11" width="24" height="28" rx="6" fill="url(#htGlass)" /><rect x="-12" y="-11" width="24" height="28" rx="6" fill="none" stroke="#78350f" strokeWidth="1.2" />
      <rect x="-10" y="-17" width="20" height="7" rx="2" fill="#fef3c7" stroke="#78350f" strokeWidth="1" /><path d="M -9 -14 H 9" stroke="#d6b878" strokeWidth="1" />
      <rect x="-9" y="-3" width="18" height="11" rx="2" fill="#fffbeb" /><path d="M 0 -1 l 3.6 2 v 4 l -3.6 2 -3.6 -2 v -4 Z" fill="#d97706" />
    </g>
  );
  // A crate with its ten jars in sight: two rows of five.
  const crate = () => (
    <g>
      <ellipse cx="2" cy="21" rx="30" ry="3.5" fill="#000" opacity="0.35" />
      {face(-27, -17, 54, 37, '#a0692f', 5)}
      <rect x="-24" y="-14" width="48" height="31" fill="#3b2410" />
      {Array.from({ length: 10 }, (_, i) => <g key={i} transform={`translate(${-19.2 + (i % 5) * 9.6} ${-6.5 + Math.floor(i / 5) * 15.5})`}><rect x="-3.8" y="-4.4" width="7.6" height="10.4" rx="2" fill="#f59e0b" /><rect x="-3.4" y="-6.6" width="6.8" height="2.8" rx="0.8" fill="#fef3c7" /></g>)}
      <rect x="-24" y="-0.4" width="48" height="2" fill="#b98044" /><rect x="-27" y="16" width="54" height="4" fill="#b98044" />
      <rect x="-27" y="-17" width="54" height="37" fill="none" stroke="#3b2410" strokeWidth="1.3" />
    </g>
  );
  // A pallet: ten crates in two stacks of five, each showing its ten jars.
  const pallet = () => (
    <g>
      <ellipse cx="3" cy="37" rx="42" ry="4" fill="#000" opacity="0.35" />
      {Array.from({ length: 10 }, (_, i) => { const x = -38 + (i % 2) * 38, y = 18 - Math.floor(i / 2) * 13.5; return (
        <g key={i}>{face(x, y, 37, 12.5, '#a0692f', i > 7 || i % 2 ? 4 : 0)}<rect x={x + 2} y={y + 2} width="33" height="8.5" fill="#3b2410" />
          {Array.from({ length: 10 }, (_, j) => <rect key={j} x={x + 3.4 + (j % 5) * 6.3} y={y + 2.6 + Math.floor(j / 5) * 4} width="4.8" height="3.2" rx="1" fill="#fbbf24" />)}
          <rect x={x} y={y} width="37" height="12.5" fill="none" stroke="#2a180a" strokeWidth="0.9" /></g>); })}
      <rect x="-41" y="31" width="82" height="3" fill="#d6a15c" /><path d="M -39 34 h 13 v 4 h -13 Z M -6 34 h 13 v 4 h -13 Z M 27 34 h 13 v 4 h -13 Z" fill="#7c4f1e" />
    </g>
  );
  const ART = { pallet, crate, jar };
  const HIT = { pallet: [84, 76], crate: [58, 46], jar: [44, 44] };
  const thing = (kind, x, y, o = {}) => (
    <g key={o.id || `${kind}${x}-${y}`} id={o.id} transform={`translate(${x} ${y})`} onPointerDown={o.down} style={{ cursor: o.down ? 'pointer' : 'default', touchAction: 'none' }} opacity={o.hide ? 0 : 1}>
      <rect x={-HIT[kind][0] / 2} y={-HIT[kind][1] / 2} width={HIT[kind][0]} height={HIT[kind][1]} fill="transparent" />
      <g transform={o.scale ? `scale(${o.scale})` : undefined}>{ART[kind]()}</g>
    </g>
  );
  const place = (kind, x, y) => <rect key={`p${kind}${x}-${y}`} x={x - HIT[kind][0] / 2 + 3} y={y - HIT[kind][1] / 2 + 2} width={HIT[kind][0] - 6} height={HIT[kind][1] - 4} rx="6" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 4" />;
  const boards = (x, y, w, h) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" fill="#33261a" />
      <path d={Array.from({ length: Math.floor(w / 34) }, (_, k) => `M ${x + 17 + k * 34} ${y + 3} v ${h - 6}`).join(' ')} stroke="#1c140c" strokeWidth="2" />
      <rect x={x} y={y} width={w} height={h} rx="8" fill="url(#htWall)" />
    </g>
  );
  const plank = (x, y, w) => <g><path d={`M ${x} ${y} l 7 -7 h ${w - 14} l 7 7 Z`} fill="#c98d4b" /><rect x={x} y={y} width={w} height="8" fill="#8a5a2b" /><rect x={x} y={y} width={w} height="8" fill="url(#htShade)" /></g>;
  const tyre = (x, y, r) => <g transform={`translate(${x} ${y})`}><circle r={r} fill="#0b0f19" /><circle r={r * 0.6} fill="#9ca3af" /><circle r={r * 0.6} fill="url(#htShade)" />{[0, 45, 90, 135].map(a => <circle key={a} cx={Math.cos(a / 28.65) * r * 0.38} cy={Math.sin(a / 28.65) * r * 0.38} r={r * 0.07} fill="#374151" />)}<circle r={r * 0.2} fill="#e5e7eb" /><path d={`M ${-r * 0.88} ${-r * 0.3} A ${r * 0.94} ${r * 0.94} 0 0 1 ${-r * 0.1} ${-r * 0.93}`} fill="none" stroke="#6b7280" strokeWidth={r * 0.09} /></g>;
  const cab = (x, y) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M 0 -92 l 6 -6 h 32 l 22 44 -4 8 Z" fill="#fecaca" opacity="0.8" />
      <path d="M 0 0 V -92 H 34 L 54 -50 L 62 -44 Q 66 -41 66 -34 V 0 Z" fill="#dc2626" /><path d="M 0 0 V -92 H 34 L 54 -50 L 62 -44 Q 66 -41 66 -34 V 0 Z" fill="url(#htShade)" />
      <path d="M 10 -84 H 31 L 46 -50 H 10 Z" fill="url(#htWindow)" stroke="#0f172a" strokeWidth="1.2" />
      <path d="M 7 -46 V -4 M 50 -46 V -4" stroke="#450a0a" strokeOpacity="0.6" /><rect x="13" y="-39" width="11" height="3" rx="1.5" fill="#fee2e2" />
      <rect x="59" y="-30" width="7" height="10" rx="2.5" fill="#fef9c3" /><rect x="48" y="-8" width="22" height="8" rx="2" fill="#6b7280" />
    </g>
  );

  // ======== build mode: the clipboard, the empty shelf and the supply ========
  const add = (kind, d) => setShelf(s => ({ ...s, [kind]: Math.max(0, Math.min(9, s[kind] + d)) }));
  const SH = { x: 236, y: 14, w: 432, h: 226 };
  const zones = big ? { pallet: [SH.x + 12, 174], crate: [SH.x + 190, 126], jar: [SH.x + 322, 100] } : { crate: [SH.x + 14, 232], jar: [SH.x + 256, 162] };
  const build = () => (
    <g>
      {/* the clipboard */}
      <rect x="18" y="22" width="202" height="146" rx="10" fill="#7c4f1e" /><rect x="18" y="22" width="202" height="146" rx="10" fill="url(#htShade)" />
      <rect x="28" y="38" width="182" height="122" rx="4" fill="#fdf6e3" /><rect x="88" y="14" width="62" height="18" rx="5" fill="#9ca3af" /><rect x="88" y="14" width="62" height="18" rx="5" fill="url(#htShade)" />
      <text x="40" y="82" fontSize="16" fill="#44403c">In the store</text><text x="40" y="136" fontSize="16" fill="#44403c">Truck took</text>
      {[[store, 88], [takes, 142]].map(([n, y]) => String(n).split('').reverse().map((d, i) => <text key={y + '-' + i} x={190 - i * 23} y={y} textAnchor="middle" fontSize="36" fontWeight="800" fill="#1c1917">{d}</text>))}
      <path d="M 38 102 H 200" stroke="#d6c7a1" strokeWidth="1.5" />
      {/* the truck, loaded and shut */}
      <ellipse cx="118" cy="240" rx="104" ry="5" fill="#000" opacity="0.4" />
      {face(20, 182, 138, 46, '#fbbf24', 5)}<path d="M 89 190 l 13 7.5 v 15 l -13 7.5 -13 -7.5 v -15 Z" fill="#d97706" /><path d="M 89 197 l 7 4 v 8 l -7 4 -7 -4 v -8 Z" fill="#fef3c7" />
      <g transform="translate(160 228) scale(0.62)">{cab(0, 0)}</g><rect x="20" y="226" width="180" height="5" fill="#1f2937" />{tyre(48, 230, 11)}{tyre(76, 230, 11)}{tyre(182, 230, 11)}
      {/* the shelf the child fills */}
      {boards(SH.x, SH.y, SH.w, SH.h)}
      {[0, 1, 2].map(r => <g key={r}>{plank(SH.x + 4, SH.y + 68 + r * 72, SH.w - 8)}</g>)}
      {KINDS.map(k => Array.from({ length: shelf[k] }, (_, i) => {
        const [zx, zw] = zones[k], sc = k === 'pallet' ? 0.64 : k === 'crate' ? (big ? 0.72 : 1.1) : (big ? 0.95 : 1.15);
        const foot = k === 'pallet' ? 38 : k === 'crate' ? 20 : 17, x = zx + (zw / 3) * ((i % 3) + 0.5), y = SH.y + 66 + (2 - Math.floor(i / 3)) * 72 - foot * sc;
        return thing(k, x, y, { id: `shelf-${k}-${i + 1}`, scale: sc, down: () => add(k, -1) });
      }))}
      {/* the supply */}
      {KINDS.map((k, i) => { const w = 648 / KINDS.length, x = 16 + i * w, full = shelf[k] >= 9; return (
        <g key={k} id={'add-' + k} onPointerDown={full ? undefined : () => add(k, 1)} style={{ cursor: full ? 'default' : 'pointer' }} opacity={full ? 0.4 : 1}>
          <rect x={x + 4} y="256" width={w - 8} height="100" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          {thing(k, x + (big ? 56 : 92), 304, { scale: k === 'jar' ? 1.5 : k === 'crate' ? 1.4 : 1 })}
          <text x={x + (big ? 106 : 150)} y={k === 'jar' ? 311 : 301} fontSize="18" fontWeight="700" fill="#e2e8f0">{k === 'jar' ? '1 jar' : k === 'crate' ? 'Crate' : 'Pallet'}</text>
          {k !== 'jar' && <text x={x + (big ? 106 : 150)} y="323" fontSize="16" fill="#cbd5e1">{WORTH[k]} jars</text>}
        </g>); })}
    </g>
  );

  // ======== load mode: the store, the opening table and the truck ========
  const ROWS = big ? { pallet: [1, 86], crate: [3, 52], jar: [2, 46] } : { crate: [1, 60], jar: [3, 46] };
  const ACROSS = { store: { pallet: 3, crate: 5, jar: 7 }, truck: { pallet: 2, crate: 4, jar: 5 } };
  const ZX = { store: [20, 314], truck: [350, 244] }, TOP = 48;
  let acc = TOP; const ZY = {}; KINDS.forEach(k => { ZY[k] = acc; acc += ROWS[k][0] * ROWS[k][1] + 10; });
  const FLOOR = acc, BENCH_Y = FLOOR + 22, LH = FLOOR + 112;
  const room = (where, k) => ACROSS[where][k] * ROWS[k][0];
  // Goods stand on their shelf and pile up from it.
  const FOOT = { pallet: 39, crate: 22, jar: 21 };
  const spot = (where, k, i) => { const n = ACROSS[where][k], cell = ZX[where][1] / n; return [ZX[where][0] + cell * ((i % n) + 0.5), ZY[k] + ROWS[k][1] * (ROWS[k][0] - Math.floor(i / n)) - FOOT[k]]; };
  const grab = (kind, from, i, e) => { e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); setDrag({ kind, from, i, x0: p.x, y0: p.y, x: p.x, y: p.y }); };
  const moveIt = e => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), { kind, from } = drag, other = from === 'store' ? 'truck' : 'store';
    const tapped = Math.hypot(p.x - drag.x0, p.y - drag.y0) < 10;
    const onTable = !tapped && p.x < 338 && p.y > FLOOR + 4;
    const over = p.x > 338 ? 'truck' : 'store';
    setDrag(null);
    setGoods(g => {
      const next = { store: { ...g.store }, truck: { ...g.truck } };
      if (onTable && kind !== 'jar') {
        const inside = kind === 'pallet' ? 'crate' : 'jar';
        if (next.store[inside] + 10 > room('store', inside)) return g;
        next[from][kind] -= 1; next.store[inside] += 10;
        return next;
      }
      if (!tapped && over === from) return g;
      if (next[other][kind] + 1 > room(other, kind)) return g;
      next[from][kind] -= 1; next[other][kind] += 1;
      return next;
    });
  };
  const order = split(takes);
  const held = (where, k) => Array.from({ length: goods[where][k] }, (_, i) => { const [x, y] = spot(where, k, i); return thing(k, x, y, { id: `${where}-${k}-${i + 1}`, down: e => grab(k, where, i, e), hide: !!drag && drag.kind === k && drag.from === where && drag.i === i }); });
  const loading = () => (
    <g>
      <rect y={FLOOR + 4} width="680" height={LH - FLOOR} fill="#1f2937" /><rect y={FLOOR + 4} width="680" height={LH - FLOOR} fill="url(#htShade)" />
      {/* the store */}
      {boards(12, 10, 326, FLOOR - 2)}
      <text x="26" y="34" fontSize="16" fill="#e2e8f0">Store</text>
      {KINDS.map(k => <g key={k}>{plank(16, ZY[k] + ROWS[k][0] * ROWS[k][1] - 1, 318)}</g>)}
      {/* the opening table */}
      <ellipse cx="175" cy={BENCH_Y + 78} rx="112" ry="6" fill="#000" opacity="0.4" />
      <rect x="84" y={BENCH_Y + 24} width="9" height="52" fill="#6b4423" /><rect x="257" y={BENCH_Y + 24} width="9" height="52" fill="#6b4423" />
      <g id="bench">{face(70, BENCH_Y + 12, 210, 16, '#b07a3a', 12)}</g>
      <g transform={`translate(252 ${BENCH_Y + 4}) rotate(-24)`}><rect x="-22" y="-3" width="44" height="6" rx="3" fill="#9ca3af" /><path d="M 20 -3 q 12 0 10 10 l -5 -1 q 0 -5 -6 -4 Z" fill="#9ca3af" /><rect x="-26" y="-4" width="18" height="8" rx="3" fill="#dc2626" /></g>
      <text x="168" y={BENCH_Y + 52} textAnchor="middle" fontSize="16" fill="#e2e8f0">Opening table</text>
      {/* the truck, its side rolled up */}
      <ellipse cx="506" cy={FLOOR + 48} rx="170" ry="7" fill="#000" opacity="0.45" />
      {face(344, 14, 256, FLOOR - 8, '#fbbf24', 7)}
      <rect id="truck" x="350" y="42" width="244" height={FLOOR - 42} fill="#1e293b" /><rect x="350" y="42" width="244" height={FLOOR - 42} fill="url(#htWall)" />
      <text x="472" y="35" textAnchor="middle" fontSize="19" fontWeight="800" fill="#451a03">Order: {takes} jars</text>
      {KINDS.map(k => <rect key={k} x="350" y={ZY[k] + ROWS[k][0] * ROWS[k][1] + 1} width="244" height="4" fill="#64748b" />)}
      {cab(604, FLOOR + 16)}
      <rect x="340" y={FLOOR + 6} width="330" height="10" rx="2" fill="#111827" />{tyre(394, FLOOR + 24, 21)}{tyre(444, FLOOR + 24, 21)}{tyre(632, FLOOR + 24, 21)}
      {places && KINDS.map(k => Array.from({ length: order[k] }, (_, i) => { const [x, y] = spot('truck', k, i); return place(k, x, y); }))}
      {KINDS.map(k => held('store', k))}{KINDS.map(k => held('truck', k))}
      {drag && <g style={{ pointerEvents: 'none' }}>{thing(drag.kind, drag.x, drag.y, {})}</g>}
    </g>
  );

  const H = load ? LH : 364;
  return (
    <Panel title="Honey Truck" caption={load ? 'Tap or drag to load the truck or unload it. Drag a ' + (big ? 'crate or pallet' : 'crate') + ' to the table to open it.' : 'Tap below to add to the shelf. Tap something on the shelf to take it off.'}>
      <svg ref={svgRef} viewBox={`0 0 680 ${H}`} onPointerMove={load ? moveIt : undefined} onPointerUp={load ? drop : undefined} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="htShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.24" /><stop offset="0.45" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.34" /></linearGradient>
          <linearGradient id="htWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0.05" /></linearGradient>
          <linearGradient id="htGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#78350f" stopOpacity="0.45" /><stop offset="0.25" stopColor="#fff" stopOpacity="0.6" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#78350f" stopOpacity="0.5" /></linearGradient>
          <linearGradient id="htWindow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e0f2fe" /><stop offset="0.45" stopColor="#38bdf8" /><stop offset="1" stopColor="#0c4a6e" /></linearGradient>
        </defs>
        <rect width="680" height={H} fill="#0f172a" />
        {load ? loading() : build()}
      </svg>
    </Panel>
  );
}
