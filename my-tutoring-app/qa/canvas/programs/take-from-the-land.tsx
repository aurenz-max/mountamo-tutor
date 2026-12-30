// Take from the land (K science). A piece of land with trees, a lake and a rock, and cards that ask for things people use: a chair, a book,
// a castle, a drink. The child finds what each is made from and takes it from the land, and the land changes: a stump is left, the lake goes
// down, the rock is gone. Little trees can be planted where trees were cut, and old paper can be used again so no tree is cut.
// params.orders: 1 to 3 of 'chair' | 'book' | 'ladder' | 'castle' | 'drink'. params.trees: 2 to 5. params.young: 0 to 3 little trees to plant. params.old: true puts a pile of old paper out.
// params.keep: true when no place may be left bare (each cut tree has a little tree in its place). params.title: the Panel's title.
// params.say: { order, choices } what a thing is made from: 'trees' | 'water' | 'rock'; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, H = 470, LAND = 306, R = 48;
  // for each thing people use: what it is called, its drawing, the kinds of stuff that make it, the word for that stuff
  const MAKE = { chair: ['a chair', 'chair', ['tree'], 'trees'], book: ['a book', 'book', ['tree', 'old'], 'trees'], ladder: ['a ladder', 'ladder', ['tree'], 'trees'], castle: ['a castle', 'castle', ['rock'], 'rock'], drink: ['a drink', 'cup', ['water'], 'water'] };
  const given = (Array.isArray(params.orders) ? params.orders : []).filter(o => MAKE[o]).slice(0, 3), orders = given.length ? given : ['chair'], num = (v, lo, hi, d) => (Number.isFinite(Number(v)) && v != null ? Math.max(lo, Math.min(hi, Number(v))) : d);
  const nt = num(params.trees, 2, 5, 4), young = num(params.young, 0, 3, 0), old = params.old === true, keep = params.keep === true, svgRef = useRef(null);
  const kind = t => t.split('-')[0], TX = i => 74 + i * (320 / Math.max(1, nt - 1)) * (nt > 1 ? 1 : 0), TY = i => 176 + (i % 2) * 34;
  const trees = Array.from({ length: nt }, (_, i) => 'tree-' + (i + 1)), items = [...trees, 'water-1', 'rock-1', ...(old ? ['old-1'] : []), ...Array.from({ length: young }, (_, i) => 'young-' + (i + 1))];
  const OX = i => 84 + i * 150, OY = 388, ZONES = { ...Object.fromEntries(orders.map((o, i) => ['card-' + (i + 1), { x: OX(i) - 66, y: OY - 66, w: 132, h: 132 }])), ...Object.fromEntries(trees.map((t, i) => ['spot-' + (i + 1), { x: TX(i) - 36, y: TY(i) + 10, w: 72, h: 60 }])) };
  // a tree put back on the land sends the little tree in its place back to the tray
  const back = t => { if (kind(t) === 'tree') items.forEach(o => { if (dnd.at[o] === 'spot-' + t.split('-')[1]) dnd.move(o, null); }); };
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 22, onDrop: (t, z) => { if (!z) { back(t); return; } const spot = z.startsWith('spot'), bare = spot && dnd.at['tree-' + z.split('-')[1]]; if (spot !== (kind(t) === 'young') || (spot && !bare)) { dnd.move(t, null); return; } items.forEach(o => { if (o !== t && dnd.at[o] === z) { dnd.move(o, null); back(o); } }); playSound('pop', { loud: 0.35 }); } });
  const NAME = { tree: 'tree', water: 'lake water', rock: 'rock', old: 'old paper', young: 'little tree' };
  useEffect(() => { if (dnd.lifted) lumina.say(NAME[kind(dnd.lifted)]); }, [dnd.lifted]);
  const at = t => (dnd.dragging && dnd.held === t ? null : dnd.at[t] || null), on = z => items.find(t => at(t) === z), made = i => { const t = on('card-' + (i + 1)); return !!t && MAKE[orders[i]][2].includes(kind(t)); }, cut = trees.map(t => !!at(t)), grown = i => !!on('spot-' + (i + 1)) && cut[i], now = items.map(at).join();
  useEffect(() => {
    lumina.goal(orders.every((_, i) => made(i)) && (!keep || trees.every((_, i) => !cut[i] || grown(i))));
    lumina.scene({ cards: orders.map((o, i) => { const t = on('card-' + (i + 1)); return `${MAKE[o][0]}: ${t ? `${NAME[kind(t)]} was brought${made(i) ? ', and it is made' : ', and nothing was made'}` : 'nothing brought yet'}`; }), theLand: { treesStanding: cut.filter(c => !c).length, stumps: trees.filter((_, i) => cut[i] && !grown(i)).length, littleTreesPlanted: trees.filter((_, i) => grown(i)).length, lake: at('water-1') ? 'a little lower than before' : 'full', bigRock: at('rock-1') ? 'gone, a hole is left' : 'there' }, ...(old ? { oldPaper: at('old-1') ? 'used' : 'waiting in the box' } : {}) });
  }, [now]);
  useEffect(() => { const q = params.say; if (q && MAKE[q.order] && Array.isArray(q.choices)) lumina.answer(MAKE[q.order][3], Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  const pic = (name, x, y, s, o = 1) => <g opacity={o}><Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g>;
  const YX = i => (old ? 596 : 560) + (young > 2 ? (i - 1) * 62 : (i - (young - 1) / 2) * 72), low = !!at('water-1') || (dnd.held === 'water-1' && dnd.dragging);
  const HOME = t => { const [k, n] = t.split('-'), i = Number(n) - 1; return k === 'tree' ? { x: TX(i), y: TY(i) - 28 } : k === 'water' ? { x: 566, y: 226 } : k === 'rock' ? { x: 486, y: 128 } : k === 'old' ? { x: young ? 476 : 570, y: OY } : { x: YX(i), y: OY }; };
  const item = t => { const k = kind(t), z = at(t), held = dnd.held === t, c = z && z.startsWith('card') ? Number(z.split('-')[1]) - 1 : -1, s = z && z.startsWith('spot') ? Number(z.split('-')[1]) - 1 : -1, ok = c >= 0 && made(c);
    const home = c >= 0 ? { x: OX(c), y: OY } : s >= 0 ? { x: TX(s), y: TY(s) + 20 } : HOME(t), q = dnd.pos(t, home), size = { tree: 128, water: 50, rock: 76, old: 74, young: 62 }[k];
    return <g key={t} {...dnd.item(t)} aria-label={NAME[k]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)`, transition: held && dnd.dragging ? 'none' : 'transform .25s ease-out' }}><circle r={k === 'tree' && !z ? 52 : 40} fill="#fff" fillOpacity={held ? 0.16 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" />
      <g style={{ pointerEvents: 'none' }}>{ok ? pic(MAKE[orders[c]][1], 0, 0, 90) : k === 'water' ? pic('bucket', 0, 0, c >= 0 ? 62 : size) : k === 'old' ? <g>{[8, 0, -8].map((d, j) => <g key={d} transform={`rotate(${j * 9 - 9})`}><rect x="-26" y={d - 28} width="52" height="60" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" /><path d={`M -17 ${d - 14} h 34 M -17 ${d - 3} h 26 M -17 ${d + 8} h 32`} stroke="#64748b" strokeWidth="3" /></g>)}</g> : pic(k === 'young' ? 'seedling' : k, 0, 0, c >= 0 ? 80 : size)}</g></g>; };
  return (
    <Panel title={params.title || 'Take From the Land'} caption="Drag something from the land onto a card. Drag it back to undo.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><clipPath id="tlClip"><rect x="8" y="8" width={W - 16} height={LAND - 8} rx="16" /></clipPath>
        <g clipPath="url(#tlClip)" style={{ pointerEvents: 'none' }}><rect width={W} height={LAND} fill="#2f7fc6" /><Art.Cloud x={250} y={44} s={0.6} /><path d="M 0 150 Q 200 108 430 138 T 680 128 V 310 H 0 Z" fill="#3f9a4f" /><path d="M 0 238 Q 240 210 680 242 V 310 H 0 Z" fill="#348544" />
          <ellipse cx="566" cy="236" rx="100" ry="44" fill="#8a6a3c" /><ellipse cx="566" cy={low ? 239 : 236} rx={low ? 87 : 94} ry={low ? 34 : 39} fill="#1577ad" stroke="#8fd0ff" strokeWidth="3" style={{ transition: 'all .6s' }} /><ellipse cx="486" cy="152" rx="40" ry="14" fill={at('rock-1') ? '#5b3a20' : '#2b6d39'} />
          {trees.map((t, i) => <g key={t}>{(cut[i] || (dnd.held === t && dnd.dragging)) && <g><ellipse cx={TX(i)} cy={TY(i) + 48} rx="28" ry="9" fill="#1f5a30" />{!grown(i) && <g><path d={`M ${TX(i) - 15} ${TY(i) + 22} V ${TY(i) + 48} H ${TX(i) + 15} V ${TY(i) + 22} Z`} fill="#8a5226" /><ellipse cx={TX(i)} cy={TY(i) + 22} rx="15" ry="6" fill="#f0c48a" stroke="#8a5226" strokeWidth="2" /><ellipse cx={TX(i)} cy={TY(i) + 22} rx="7" ry="2.6" fill="none" stroke="#8a5226" strokeWidth="1.5" /></g>}</g>}</g>)}</g>
        {young > 0 && trees.map((t, i) => { const z = 'spot-' + (i + 1); return <rect key={z} {...dnd.zone(z)} id={z} x={ZONES[z].x} y={ZONES[z].y} width="72" height="60" rx="12" fill="transparent" stroke="#fff" strokeOpacity={cut[i] && dnd.held && kind(dnd.held) === 'young' ? 0.9 : 0} strokeWidth="3" strokeDasharray="7 5" style={{ pointerEvents: cut[i] ? 'auto' : 'none' }} />; })}
        <rect x="8" y="314" width={W - 16} height="148" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {orders.map((o, i) => { const z = 'card-' + (i + 1), pr = dnd.zone(z); return <g key={z}><rect {...pr} id={z} onClick={e => (dnd.picked ? pr.onClick(e) : lumina.say(MAKE[o][0]))} x={ZONES[z].x} y={ZONES[z].y} width="132" height="132" rx="14" fill="#f5e9d0" stroke={dnd.hover === z ? '#fff' : '#c58a4e'} strokeWidth={dnd.hover === z ? 6 : 4} style={{ cursor: 'pointer' }} /><g style={{ pointerEvents: 'none' }}>{!on(z) ? pic(MAKE[o][1], OX(i), OY, 90, 0.4) : !made(i) ? pic(MAKE[o][1], OX(i) + 40, OY - 42, 40, 0.55) : null}</g></g>; })}
        {items.map(t => (dnd.held === t ? null : item(t)))}{items.map(t => (dnd.held === t ? item(t) : null))}
      </svg>
    </Panel>
  );
}
