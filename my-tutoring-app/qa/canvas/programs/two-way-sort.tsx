// Sort by two things at once (K math). A two by two shelf: a sign over each column and a sign beside each row. Each
// thing goes in the one box where both signs are true of it. Color, shape and size are seen on the thing. Weight is
// seen on the spring it stands on: a heavy one squashes its spring.
// params.cols, params.rows: [{ key, val }, { key, val }]. key: 'color' | 'shape' | 'size' | 'tall' | 'wide' | 'weight'.
// params.items: [{ id, color, shape, size, tall, wide, weight }] in tray order.
// params.blank: true hides the signs and lays the things out sorted; the child finds the signs that tell how they were
//   sorted. params.signs: the sign cards then, [{ id, key, val }].
// params.title: the name over the picture. A crayon is a color sign; a big bear and a tiny bear are the size signs.
// A tap on a sign says its word. Nothing shows whether a box is right.
function Display({ params, lumina }) {
  const cols = Array.isArray(params.cols) ? params.cols : [{ key: 'color', val: 'red' }, { key: 'color', val: 'blue' }];
  const rows = Array.isArray(params.rows) ? params.rows : [{ key: 'shape', val: 'circle' }, { key: 'shape', val: 'square' }];
  const items = (Array.isArray(params.items) ? params.items : [{ id: 'a', color: 'red', shape: 'circle' }, { id: 'b', color: 'blue', shape: 'square' }]).slice(0, 8);
  const blank = params.blank === true;
  const signs = blank && Array.isArray(params.signs) ? params.signs : [];
  const HEX = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e' };
  const onSprings = items.some(i => i.weight);
  const W = 680, H = 410, GX = 112, GY = 82, CW = 172, CH = 154, TX = GX + 2 * CW + 24, TW = W - TX - 12;
  const svgRef = useRef(null);
  const cellOf = it => 'box-' + (it[rows[0].key] === rows[0].val ? 1 : 2) + '-' + (it[cols[0].key] === cols[0].val ? 1 : 2);
  const zones = {};
  if (blank) {
    [0, 1].forEach(k => { zones['top-' + (k + 1)] = { x: GX + k * CW + 36, y: 8, w: 100, h: 66 }; zones['side-' + (k + 1)] = { x: 8, y: GY + k * CH + 40, w: 96, h: 74 }; });
  } else [0, 1].forEach(r => [0, 1].forEach(c => { zones['box-' + (r + 1) + '-' + (c + 1)] = { x: GX + c * CW, y: GY + r * CH, w: CW, h: CH }; }));
  const dd = useDragDrop({ svgRef, zones, reach: 26, onDrop: (id, z) => { if (z && blank) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });

  const fits = (id, s) => { const c = signs.find(x => x.id === id); return !!c && c.key === s.key && c.val === s.val; };
  const met = blank
    ? cols.every((s, k) => fits(dd.inZone('top-' + (k + 1))[0], s) && dd.inZone('top-' + (k + 1)).length === 1) && rows.every((s, k) => fits(dd.inZone('side-' + (k + 1))[0], s) && dd.inZone('side-' + (k + 1)).length === 1)
    : items.every(i => dd.at[i.id] === cellOf(i));
  const word = s => (s.key === 'shape' ? { circle: 'round', square: 'square', triangle: 'triangle' }[s.val] : s.val);
  const sayItem = i => [i.size, i.tall, i.wide, i.weight && i.weight + ' (its spring is ' + (i.weight === 'heavy' ? 'squashed)' : 'tall)'), i.color, i.shape || 'box'].filter(Boolean).join(' ');
  useEffect(() => {
    lumina.goal(met);
    const place = z => (z ? z.replace('box-1', 'top row').replace('box-2', 'bottom row').replace('-1', ', left box').replace('-2', ', right box') : 'still on the side');
    lumina.scene(blank
      ? { things: 'already sorted into four boxes; the signs are missing', topSigns: [1, 2].map(k => dd.inZone('top-' + k).map(i => word(signs.find(s => s.id === i))).join(' and ') || 'empty'), sideSigns: [1, 2].map(k => dd.inZone('side-' + k).map(i => word(signs.find(s => s.id === i))).join(' and ') || 'empty') }
      : { signsOverTheColumns: cols.map(word), signsBesideTheRows: rows.map(word), things: items.map(i => sayItem(i) + ': ' + place(dd.at[i.id])) });
  }, [dd.at, met]);

  const shape = (kind, color, s) => <Art.Lit color={HEX[color] || '#94a3b8'} width={2}>{kind === 'circle' ? <circle r={s * 0.5} /> : kind === 'triangle' ? <path d={`M 0 ${-s * 0.5} L ${s * 0.56} ${s * 0.44} L ${-s * 0.56} ${s * 0.44} Z`} /> : <rect x={-s * 0.46} y={-s * 0.46} width={s * 0.92} height={s * 0.92} rx="4" />}</Art.Lit>;
  // A sign card: what is true of everything in that column or row.
  const sign = s => {
    if (s.key === 'color') return <g transform="translate(-2, 1) rotate(-24)"><path d="M -34 -11 H 18 L 38 -4 V 4 L 18 11 H -34 Z" fill={HEX[s.val]} /><path d="M -34 -11 H 18 L 38 -4 V 4 L 18 11 H -34 Z" fill={Art.fill.shade} stroke="#f8fafc" strokeOpacity="0.7" strokeWidth="1.5" strokeLinejoin="round" /><path d="M -22 -11 V 11 M 10 -11 V 11" stroke="#0f172a" strokeOpacity="0.55" strokeWidth="3" /></g>;
    if (s.key === 'shape') return <g fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinejoin="round">{s.val === 'circle' ? <circle r="20" /> : s.val === 'triangle' ? <path d="M 0 -21 L 23 18 L -23 18 Z" /> : <rect x="-19" y="-19" width="38" height="38" rx="2" />}</g>;
    if (s.key === 'size') return <Drawn lift x={0} y={s.val === 'big' ? 0 : 14} textAnchor="middle" dominantBaseline="middle" fontSize={s.val === 'big' ? 48 : 18}>🧸</Drawn>;
    if (s.key === 'tall') { const h = s.val === 'tall' ? 25 : 10; return <g><rect x="-22" y={22 - 2 * h} width="16" height={2 * h} rx="2" fill="#94a3b8" /><path d={`M 14 ${22 - 2 * h} V 22 M 7 ${29 - 2 * h} L 14 ${22 - 2 * h} L 21 ${29 - 2 * h} M 7 15 L 14 22 L 21 15`} stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>; }
    if (s.key === 'wide') { const w = s.val === 'wide' ? 36 : 12; return <g><rect x={-w} y="-20" width={2 * w} height="16" rx="2" fill="#94a3b8" /><path d={`M ${-w} 13 H ${w} M ${-w + 7} 6 L ${-w} 13 L ${-w + 7} 20 M ${w - 7} 6 L ${w} 13 L ${w - 7} 20`} stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>; }
    return <g transform="translate(0, 2)"><rect x="-17" y={s.val === 'heavy' ? -4 : -24} width="34" height="16" rx="3" fill="#94a3b8" />{spring(s.val === 'heavy' ? 8 : 28, 22, 26)}</g>;
  };
  const spring = (h, y, w) => { const n = 5; let d = `M ${-w / 2} ${y}`; for (let i = 1; i <= n; i++) d += ` L ${i % 2 ? w / 2 : -w / 2} ${y - (h * i) / n}`; return <path d={d} fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />; };
  const thing = (it, k) => {
    if (it.weight) { const s = it.size === 'big' ? 54 : 28, h = it.weight === 'heavy' ? 7 : 26; return <g transform={`translate(0, ${it.size === 'big' ? 4 : 0})`}>
      {spring(h, 36, 30)}<g transform={`translate(0, ${36 - h - s / 2 - 2})`}><rect x={-s / 2} y={-s / 2} width={s} height={s} rx="4" fill="#a16207" /><rect x={-s / 2} y={-s / 2} width={s} height={s} rx="4" fill={Art.fill.shade} stroke="#fcd34d" strokeWidth="1.5" /><path d={`M 0 ${-s / 2} V ${s / 2}`} stroke="#fde68a" strokeWidth={s / 8} /></g><path d="M -22 38 H 22" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" /></g>; }
    if (it.tall) { const w = it.wide === 'wide' ? 62 : 22, h = it.tall === 'tall' ? 72 : 26; const c = ['#38bdf8', '#f472b6', '#a78bfa', '#fb923c'][k % 4]; return <g transform={`translate(0, ${36 - h / 2})`}><rect x={-w / 2} y={-h / 2} width={w} height={h} rx="4" fill={c} /><rect x={-w / 2} y={-h / 2} width={w} height={h} rx="4" fill={Art.fill.shade} stroke={Art.line(c)} strokeWidth="2" /></g>; }
    return shape(it.shape, it.color, it.size === 'small' ? 26 : 50);
  };
  const seats = [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.26], [0.25, 0.26]];
  const inBox = (z, k, n) => { const [r, c] = z.split('-').slice(1).map(Number), s = n === 1 ? [0, 0] : n === 2 ? [k ? 0.25 : -0.25, 0] : seats[k % 4]; return { x: GX + (c - 0.5 + s[0]) * CW, y: GY + (r - 0.5 + s[1]) * CH }; };
  const two = items.length > 4;
  const trayHome = k => (two ? { x: TX + TW * (k % 2 ? 0.75 : 0.25), y: 58 + Math.floor(k / 2) * (Math.min(4, Math.ceil(items.length / 2)) > 3 ? 92 : 112) } : { x: TX + TW / 2, y: 62 + k * 94 });
  const at = (it, k) => { const z = blank ? cellOf(it) : dd.at[it.id]; if (!z) return trayHome(k); const list = blank ? items.filter(i => cellOf(i) === z).map(i => i.id) : dd.inZone(z); return inBox(z, list.indexOf(it.id), list.length); };
  const signAt = (id, k) => { const z = zones[dd.at[id]]; return z ? { x: z.x + z.w / 2, y: z.y + z.h / 2 } : { x: TX + TW * (signs.length > 4 ? (k % 2 ? 0.75 : 0.25) : 0.5), y: signs.length > 4 ? 70 + Math.floor(k / 2) * 104 : 56 + k * 92 }; };
  const onTop = list => [...list].sort((a, b) => (dd.held === a.id ? 1 : dd.held === b.id ? -1 : 0));
  const place = (s, x, y, id) => (blank
    ? <rect {...dd.zone(id)} x={zones[id].x} y={zones[id].y} width={zones[id].w} height={zones[id].h} rx="12" fill="#0f172a" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />
    : <g id={id} transform={`translate(${x}, ${y})`} onClick={() => lumina.say(word(s))} style={{ cursor: 'pointer' }}><rect x="-48" y="-34" width="96" height="68" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />{sign(s)}</g>);

  return (
    <Panel title={params.title || 'Two Signs, One Box'} caption={blank ? 'Drag a sign to an empty place. Drag it away to take it off.' : 'Drag a thing into a box. Tap a sign to hear it.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <rect x={TX} y="10" width={TW} height={H - 24} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {[0, 1].map(r => [0, 1].map(c => { const id = 'box-' + (r + 1) + '-' + (c + 1); return <rect key={id} {...(blank ? { id } : dd.zone(id))} x={GX + c * CW + 3} y={GY + r * CH + 3} width={CW - 6} height={CH - 6} rx="12" fill={dd.hover === id ? '#24344f' : '#16223a'} stroke="#64748b" strokeWidth="2" />; }))}
        {cols.map((s, k) => <g key={'c' + k}>{place(s, GX + (k + 0.5) * CW, 42, 'top-' + (k + 1))}</g>)}
        {rows.map((s, k) => <g key={'r' + k}>{place(s, 56, GY + (k + 0.5) * CH, 'side-' + (k + 1))}</g>)}
        {(blank ? items : onTop(items)).map(it => { const k = items.indexOf(it), p = blank ? at(it, k) : dd.pos(it.id, at(it, k)); return (
          <g key={it.id} {...(blank ? { style: { pointerEvents: 'none' } } : dd.item(it.id))} transform={`translate(${p.x}, ${p.y})`}>
            {!blank && <rect x="-40" y="-42" width="80" height="86" rx="10" fill={dd.picked === it.id ? '#334155' : 'transparent'} />}{thing(it, k)}
          </g>); })}
        {onTop(signs).map(s => { const p = dd.pos(s.id, signAt(s.id, signs.indexOf(s))); return (
          <g key={s.id} {...dd.item(s.id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-46" y="-33" width="92" height="66" rx="12" fill={dd.picked === s.id ? '#334155' : '#24344f'} stroke="#64748b" strokeWidth="2" />{sign(s)}</g>); })}
      </svg>
    </Panel>
  );
}
