function Display({ params, lumina }) {
  // An empty park lot on a 6 by 4 grid, visitor cards that show in pictures what each visitor needs, and a tray of
  // park things. The child drags things onto the grass. Nothing reacts to a good spot; Check judges the plan.
  // params.fixed: [{ kind: 'gate' | 'tree' | 'pond' | 'slide' | 'table', c, r }]   things already in the park
  // params.shade: [[c, r], ...] cells under the tree, drawn darker
  // params.items: ['bench', 'path', 'bin', 'lamp', ...] the tray, one entry per piece
  // params.visitors: [{ pic, name, need: 'shade-seat' | 'slide-seat' | 'path-slide' | 'bin-table' | 'lit-seat' }]
  // params.night: true draws the park at night
  const COLS = 6, ROWS = 4, CELL = 80, LX = 16, LY = 14;
  const fixed = Array.isArray(params.fixed) ? params.fixed : [{ kind: 'gate', c: 0, r: 3 }, { kind: 'tree', c: 4, r: 0 }];
  const shade = Array.isArray(params.shade) ? params.shade : [[3, 1], [4, 1], [5, 1]];
  const kinds = Array.isArray(params.items) ? params.items : ['bench'];
  const visitors = (Array.isArray(params.visitors) ? params.visitors : [{ pic: '👴', name: 'Grandpa', need: 'shade-seat' }]).slice(0, 3);
  const night = !!params.night;
  const items = kinds.map((kind, i) => ({ kind, id: kind + '-' + (kinds.slice(0, i).filter(k => k === kind).length + 1) }));

  const [placed, setPlaced] = useState({}); // item id -> { c, r }
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const NAMES = { bench: 'bench', path: 'path tile', bin: 'bin', lamp: 'lamp', gate: 'gate', tree: 'tree', pond: 'pond', slide: 'slide', table: 'picnic table' };
  const fx = kind => fixed.find(f => f.kind === kind);
  const at = (kind) => items.filter(it => it.kind === kind && placed[it.id]).map(it => placed[it.id]);
  const inShade = p => shade.some(s => s[0] === p.c && s[1] === p.r);
  const near = (p, q) => !!p && !!q && Math.max(Math.abs(p.c - q.c), Math.abs(p.r - q.r)) === 1;
  const touch = (p, q) => !!p && !!q && Math.abs(p.c - q.c) + Math.abs(p.r - q.r) === 1;
  const pathJoins = () => {
    const gate = fx('gate'), slide = fx('slide'), tiles = at('path');
    if (!gate || !slide) return false;
    const seen = [], queue = tiles.filter(t => touch(t, gate));
    while (queue.length) {
      const t = queue.shift();
      if (seen.includes(t)) continue;
      seen.push(t);
      if (touch(t, slide)) return true;
      tiles.forEach(u => { if (!seen.includes(u) && touch(t, u)) queue.push(u); });
    }
    return false;
  };
  const needMet = need => {
    if (need === 'shade-seat') return at('bench').some(inShade);
    if (need === 'slide-seat') return at('bench').some(b => near(b, fx('slide')));
    if (need === 'path-slide') return pathJoins();
    if (need === 'bin-table') return at('bin').some(b => near(b, fx('table')));
    if (need === 'lit-seat') return at('bench').some(b => at('lamp').some(l => near(b, l)));
    return false;
  };
  const NEED_WORDS = {
    'shade-seat': 'a seat in the shade of the tree', 'slide-seat': 'a seat next to the slide', 'path-slide': 'a path from the gate to the slide, because wheels cannot cross grass',
    'bin-table': 'a bin next to the picnic table', 'lit-seat': 'a seat with a light next to it',
  };
  const goalMet = visitors.every(v => needMet(v.need));

  useEffect(() => {
    lumina.goal(goalMet);
    const where = p => 'row ' + (p.r + 1) + ', column ' + (p.c + 1);
    lumina.scene({
      time: night ? 'night' : 'day',
      inThePark: fixed.map(f => NAMES[f.kind] + ' at ' + where(f)),
      shadeUnderTree: shade.map(s => where({ c: s[0], r: s[1] })),
      visitors: visitors.map(v => v.name + ' needs ' + NEED_WORDS[v.need]),
      placed: items.filter(it => placed[it.id]).map(it => NAMES[it.kind] + ' at ' + where(placed[it.id]) + (it.kind === 'bench' && inShade(placed[it.id]) ? ' (in the shade)' : '')),
      onTray: items.filter(it => !placed[it.id]).map(it => NAMES[it.kind]),
    });
  }, [placed, goalMet]);

  const W = 680, TRAY_Y = LY + ROWS * CELL + 14, H = TRAY_Y + 84;
  const cellXY = (c, r) => ({ x: LX + c * CELL + CELL / 2, y: LY + r * CELL + CELL / 2 });
  const trayXY = i => ({ x: LX + 44 + i * 84, y: TRAY_Y + 40 });
  const taken = (c, r, but) => fixed.some(f => f.c === c && f.r === r) || items.some(it => it.id !== but && placed[it.id] && placed[it.id].c === c && placed[it.id].r === r);

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    const c = Math.floor((p.x - LX) / CELL), r = Math.floor((p.y - LY) / CELL);
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) { if (!taken(c, r, id)) setPlaced(m => ({ ...m, [id]: { c, r } })); }
    else setPlaced(m => { const n = { ...m }; delete n[id]; return n; });
  };

  const em = (x, y, pic, size, key) => <Drawn key={key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={size} style={{ pointerEvents: 'none' }}>{pic}</Drawn>;
  const bench = (x, y, s) => <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <ellipse cx="2" cy="26" rx="34" ry="4" fill="#020617" opacity="0.45" />
    {[-22, 17].map(a => <path key={a} d={`M ${a + 2} -20 V 26`} stroke="#8fa3c4" strokeWidth="5" strokeLinecap="round" />)}
    {[[-28, -18, 56], [-28, -6, 56], [-31, 6, 62]].map(([a, b, w]) => <g key={b}><rect x={a} y={b} width={w} height="9" rx="3" fill="#b9692c" /><rect x={a} y={b} width={w} height="9" rx="3" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="1.2" /></g>)}
  </g>;
  const tablePic = (x, y, s) => <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <ellipse cx="2" cy="25" rx="34" ry="4" fill="#020617" opacity="0.45" />
    <path d="M -14 2 L -24 24 M 14 2 L 24 24 M -20 14 H 20" stroke="#8a5a30" strokeWidth="5" strokeLinecap="round" />
    <rect x="-33" y="-6" width="66" height="9" rx="3" fill="#b9692c" /><rect x="-33" y="-6" width="66" height="9" rx="3" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="1.2" />
    <Drawn y="-20" textAnchor="middle" dominantBaseline="middle" fontSize="32">🧺</Drawn>
  </g>;
  const tile = (x, y, s) => <rect x={x - 36 * s} y={y - 36 * s} width={72 * s} height={72 * s} rx={8 * s} fill="#a88d66" stroke="#f0dcb4" strokeWidth="1.8" />;
  const lamp = (x, y, s, lit) => <g transform={`translate(${x}, ${y}) scale(${s})`}>
    {night && lit && <circle r="52" fill="#fde68a" opacity="0.22" />}
    <ellipse cx="2" cy="28" rx="14" ry="4" fill="#020617" opacity="0.45" /><rect x="-3" y="-8" width="6" height="36" rx="2" fill={Art.fill.metal} stroke="#dbe6f7" strokeWidth="1" /><rect x="-8" y="24" width="16" height="5" rx="2" fill="#7d8fac" stroke="#dbe6f7" strokeWidth="1" /><circle cy="-16" r="13" fill="#fde047" /><circle cy="-16" r="13" fill={Art.fill.sheen} stroke="#fff3b0" strokeWidth="1.5" /><path d="M -8 -28 H 8 L 4 -33 H -4 Z" fill="#7d8fac" stroke="#dbe6f7" strokeWidth="1" />
  </g>;
  const thing = (kind, x, y, s, lit) => kind === 'bench' ? bench(x, y, s) : kind === 'path' ? tile(x, y, s) : kind === 'lamp' ? lamp(x, y, s, lit)
    : kind === 'table' ? tablePic(x, y, s) : em(x, y, kind === 'bin' ? '🗑️' : kind === 'slide' ? '🛝' : kind === 'tree' ? '🌳' : kind === 'gate' ? '🚪' : '❓', (kind === 'tree' ? 64 : kind === 'slide' ? 56 : 44) * s, kind);

  const fixedPic = f => {
    const p = cellXY(f.c, f.r);
    if (f.kind === 'pond') return <ellipse key="pond" cx={p.x} cy={p.y} rx="36" ry="26" fill="#1a75b8" stroke="#a9e2ff" strokeWidth="2.5" style={{ filter: 'drop-shadow(0 2px 3px #0f2318)' }} />;
    return <g key={f.kind + f.c + f.r} id={'park-' + f.kind}>{thing(f.kind, p.x, p.y, 1)}</g>;
  };
  const NEED_PICS = { 'shade-seat': ['bench', 'tree'], 'slide-seat': ['bench', 'slide'], 'path-slide': ['gate', 'path', 'slide'], 'bin-table': ['bin', 'table'], 'lit-seat': ['bench', 'lamp'] };
  const card = (v, i) => {
    const x = 512, y = LY + i * 108, pics = NEED_PICS[v.need] || [];
    return <g key={i} id={'visitor-' + (i + 1)}>
      <rect x={x} y={y} width="152" height="98" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
      {em(x + 28, y + 25, v.pic, 40, 'v')}
      <text x={x + 56} y={y + 36} fontSize="16" fill="#e2e8f0">{v.name}</text>
      {pics.map((k, n) => <g key={n}>{thing(k, x + 76 + (n - (pics.length - 1) / 2) * 48, y + 71, 0.7)}</g>)}
    </g>;
  };
  const itemPic = it => {
    const held = drag && drag.id === it.id, pl = placed[it.id];
    const p = held ? drag : pl ? cellXY(pl.c, pl.r) : trayXY(items.indexOf(it));
    return <g key={it.id} id={'item-' + it.id} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(it.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x={p.x - 36} y={p.y - 36} width="72" height="72" rx="10" fill={pl && !held ? 'transparent' : '#334155'} stroke={pl && !held ? 'none' : '#64748b'} strokeWidth="2" />
      {thing(it.kind, p.x, p.y, it.kind === 'path' && !(pl && !held) ? 0.7 : 1, !!pl && !held)}
    </g>;
  };
  // Path tiles lie under benches and lamps; the held piece is drawn last.
  const order = [...items].sort((a, b) => (drag && drag.id === a.id ? 1 : drag && drag.id === b.id ? -1 : (a.kind === 'path' ? 0 : 1) - (b.kind === 'path' ? 0 : 1)));

  return (
    <Panel title={night ? 'The Park at Night' : 'The Park'} caption="Drag a thing from the tray onto the grass. Drag it again to move it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        <rect x={LX} y={LY} width={COLS * CELL} height={ROWS * CELL} rx="12" fill={night ? '#123f2a' : '#25703f'} stroke="#7be38f" strokeOpacity="0.6" strokeWidth="1.5" />
        {Array.from({ length: COLS * ROWS }, (_, k) => { const c = k % COLS, r = Math.floor(k / COLS); return (
          <rect key={k} id={'cell-' + c + '-' + r} x={LX + c * CELL + 2} y={LY + r * CELL + 2} width={CELL - 4} height={CELL - 4} rx="10"
            fill={shade.some(s => s[0] === c && s[1] === r) ? '#052e16' : 'transparent'} fillOpacity="0.55" stroke={night ? '#166534' : '#16a34a'} strokeWidth="1.5" strokeDasharray="6 5" />); })}
        {night && em(LX + COLS * CELL - 30, LY + 30, '🌙', 34, 'moon')}
        {fixed.map(fixedPic)}
        {visitors.map(card)}
        <rect x={LX} y={TRAY_Y} width={COLS * CELL} height="80" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {order.map(itemPic)}
      </svg>
    </Panel>
  );
}
