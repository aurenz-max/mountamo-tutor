// Order or group things by one thing you can measure (K math): how tall, how heavy, how much it holds, or how long or
// hot something is in real life.
// params.kind: 'tall' (sticks; feet at different heights in the tray, so they must be stood on one line), 'heavy' (wrapped
//   boxes that look alike on springs: a heavy one squashes its spring), 'holds' (jars of odd shapes; picking one up shows
//   the cups that fill it), or 'scene' (cards of drawings with spoken words).
// params.items: [{ id, v, say?, pics?, shape? }] v is the measure (1 to 9). shape for jars: 'thin', 'wide', 'round'.
// params.ends: [start, end] of { label, say, pics } when the items go in order from start to end.
// params.groups: 2 or 3 of { id, label, say, cups?, sample? } with { from, to } when the items go in groups by v.
// Goal: the places are full and the measure only grows from start to end (or shrinks, when params.down is true); or every
//   item is in the group its measure belongs in.
function Display({ params, lumina }) {
  const kind = params.kind || 'tall', items = (Array.isArray(params.items) ? params.items : [{ id: 'a', v: 3 }, { id: 'b', v: 6 }, { id: 'c', v: 4 }]).slice(0, 6), groups = Array.isArray(params.groups) ? params.groups.slice(0, 3) : null;
  const ends = Array.isArray(params.ends) ? params.ends : [{ label: 'start', say: 'start' }, { label: 'end', say: 'end' }], down = params.down === true, n = items.length;
  const W = 680, H = 460, SW = Math.min(150, (W - 24) / n), GW = groups ? (W - 16) / groups.length : 0, svgRef = useRef(null), px = k => W / 2 + (k - (n - 1) / 2) * SW;
  const zones = {};
  if (groups) groups.forEach((g, k) => { zones['in-' + g.id] = { x: 8 + k * GW + 4, y: 8, w: GW - 8, h: 268 }; }); else items.forEach((_, k) => { zones['place-' + (k + 1)] = { x: px(k) - SW / 2 + 4, y: 74, w: SW - 8, h: 196 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 16, onDrop: (id, z) => { if (z && !groups) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const [seen, setSeen] = useState({}), inHand = dd.held || dd.picked, one = id => items.find(i => i.id === id);
  const row = groups ? [] : items.map((_, k) => one(dd.inZone('place-' + (k + 1))[0])), grown = row.every((i, k) => i && (k === 0 || (down ? i.v < row[k - 1].v : i.v > row[k - 1].v)));
  const met = groups ? items.every(i => { const g = groups.find(x => 'in-' + x.id === dd.at[i.id]); return g && i.v >= g.from && i.v <= g.to; }) : grown;
  const COLORS = ['blue', 'pink', 'yellow', 'green', 'purple', 'orange'], name = i => i.say || `the ${COLORS[items.indexOf(i) % 6]} ${{ tall: 'stick', heavy: 'box', holds: 'jar' }[kind] || 'card'}`;
  useEffect(() => { lumina.goal(met); lumina.scene({ ...(groups ? { groups: groups.map(g => `${g.say}: ${dd.inZone('in-' + g.id).map(id => name(one(id))).join(', ') || 'empty'}`) } : { line: `from ${ends[0].say} to ${ends[1].say}`, places: row.map(i => (i ? name(i) : 'empty')) }), waiting: items.filter(i => !dd.at[i.id]).map(name), ...(kind === 'holds' ? { cupsCounted: items.filter(i => seen[i.id]).map(i => `${name(i)}: ${i.v} cups`) } : {}) }); }, [dd.at, seen, met]);
  useEffect(() => { const i = one(inHand); if (!i) return; setSeen(s => ({ ...s, [i.id]: true })); if (i.say) lumina.say(i.say); }, [inHand]);
  const pic = ([e, x, y, s], k) => (String(e)[0] === ':' ? <Drawn key={k} lift thing={e.slice(1)} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s} /> : <Drawn key={k} lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s}>{e}</Drawn>);
  const HUES = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb923c'];
  const cup = (x, y, s = 1) => <g key={x + '-' + y} transform={`translate(${x}, ${y}) scale(${s})`}><path d="M -7 -8 H 7 L 5 8 H -5 Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" /></g>;
  // Every body is drawn standing on y = 0.
  const body = (i, k) => {
    if (kind === 'tall') { const h = 20 + i.v * 13; return <g><rect x="-11" y={-h} width="22" height={h} rx="5" fill={HUES[k % 6]} /><rect x="-11" y={-h} width="22" height={h} rx="5" fill={Art.fill.shade} stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="1.5" /><circle cy={-h - 6} r="13" fill={HUES[k % 6]} /><circle cy={-h - 6} r="13" fill={Art.fill.shade} stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="1.5" /></g>; }
    if (kind === 'heavy') { const s = 62 - i.v * 6, m = 5; let q = 'M -20 -4'; for (let z = 1; z <= m; z++) q += ` L ${z % 2 ? 20 : -20} ${-4 - ((s - 4) * z) / m}`; return <g><path d="M -30 0 H 30" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" /><path d={q} fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinejoin="round" /><rect x="-29" y={-s - 50} width="58" height="50" rx="6" fill={HUES[k % 6]} /><rect x="-29" y={-s - 50} width="58" height="50" rx="6" fill={Art.fill.shade} stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="1.5" /><path d={`M 0 ${-s - 50} v 50 M -29 ${-s - 25} h 58`} stroke="#f8fafc" strokeWidth="6" opacity="0.85" /></g>; }
    if (kind === 'holds') { const r = { thin: 3.2, wide: 0.5, round: 1.15 }[i.shape] || 1.4, w = Math.sqrt((520 * i.v) / r), h = w * r; return <g><rect x={-w / 2} y={-h} width={w} height={h} rx={i.shape === 'round' ? w * 0.4 : Math.min(9, h * 0.25)} fill="#7dd3fc" fillOpacity="0.16" stroke="#e0f2fe" strokeWidth="3" /><rect x={-w / 2 - 4} y={-h - 7} width={w + 8} height="10" rx="4" fill={HUES[k % 6]} />{seen[i.id] && Array.from({ length: i.v }, (_, c) => cup((c % 4 - (Math.min(4, i.v - Math.floor(c / 4) * 4) - 1) / 2) * 17, 16 + Math.floor(c / 4) * 19))}</g>; }
    return <g><clipPath id={'ml-' + i.id}><rect x="-52" y="-84" width="104" height="84" rx="12" /></clipPath><g clipPath={`url(#ml-${i.id})`}><rect x="-52" y="-84" width="104" height="84" fill="#27395c" /><rect x="-52" y="-84" width="104" height="84" fill={Art.fill.shade} opacity="0.7" /><g transform="translate(-52, -84)">{(i.pics || []).map(pic)}</g></g><rect x="-52" y="-84" width="104" height="84" rx="12" fill="transparent" stroke="#94a3b8" strokeWidth="2" /></g>;
  };
  const JIT = [14, -16, 4, -8, 18, -2], foot = kind === 'holds' ? 40 : 14;
  const home = (i, k) => { const z = zones[dd.at[i.id]]; if (!z) return { x: W / 2 + (k - (n - 1) / 2) * Math.min(130, (W - 40) / n), y: H - foot - 22 + (kind === 'tall' ? 6 + JIT[k] * 0.6 : 0) };
    if (!groups) return { x: z.x + z.w / 2, y: z.y + z.h - foot }; const l = dd.inZone(dd.at[i.id]), q = l.indexOf(i.id), cols = Math.max(2, l.length); return kind === 'scene' ? { x: z.x + z.w * ((q % 2) * 0.5 + 0.25), y: z.y + 166 + Math.floor(q / 2) * 90 } : { x: z.x + z.w * (((q % cols) + 0.5) / cols), y: z.y + z.h - foot }; };
  const small = groups && kind !== 'scene' ? 0.86 : 1;
  return (
    <Panel title={params.title || 'Line Them Up'} caption={kind === 'holds' ? 'Drag a jar to a place. Pick a jar up to see how many cups fill it.' : 'Drag each one to a place. Tap a word to hear it.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {!groups && ends.map((e, k) => <g key={k} id={'end-' + (k + 1)} onClick={() => lumina.say(e.say)} style={{ cursor: 'pointer' }} transform={`translate(${k ? W - 138 : 8}, 6)`}><rect width="130" height="60" rx="12" fill="#1e3a5f" /><g>{(e.pics || []).map(pic)}</g><text x={(e.pics || []).length ? 88 : 65} y="38" textAnchor="middle" fontSize="21" fontWeight="700" fill="#e2e8f0">{e.label}</text></g>)}
        {!groups && <path d={`M 150 36 H ${W - 158} m -14 -10 l 14 10 l -14 10`} fill="none" stroke="#64748b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
        {groups ? groups.map(g => { const z = zones['in-' + g.id], d = dd.zone('in-' + g.id); return <g key={g.id}><rect {...d} onClick={e => (dd.picked && d.onClick ? d.onClick(e) : lumina.say(g.say))} x={z.x} y={z.y} width={z.w} height={z.h} rx="14" fill={dd.hover === 'in-' + g.id ? '#24344f' : '#16223a'} stroke="#64748b" strokeWidth="2" style={{ cursor: 'pointer' }} /><g style={{ pointerEvents: 'none' }}><rect x={z.x + 2} y={z.y + 2} width={z.w - 4} height="44" rx="12" fill="#1e3a5f" /><text x={z.x + z.w / 2} y={z.y + 32} textAnchor="middle" fontSize="22" fontWeight="700" fill="#e2e8f0">{g.label}</text>{(g.cups || []).map((c, r) => <g key={r}>{Array.from({ length: c }, (_, q) => cup(z.x + z.w / 2 + (q - (c - 1) / 2) * 17, z.y + 60 + r * 20, 0.9))}</g>)}</g></g>; })
          : items.map((_, k) => { const z = zones['place-' + (k + 1)]; return <g key={k}><rect {...dd.zone('place-' + (k + 1))} x={z.x} y={z.y} width={z.w} height={z.h} rx="12" fill={dd.hover === 'place-' + (k + 1) ? '#24344f' : '#0b1220'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" /><path d={`M ${z.x + 8} ${z.y + z.h - foot} H ${z.x + z.w - 8}`} stroke="#475569" strokeWidth="3" style={{ pointerEvents: 'none' }} /></g>; })}
        <rect x="8" y="284" width={W - 16} height={H - 292} rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {[...items].sort((a, b) => (dd.held === a.id ? 1 : dd.held === b.id ? -1 : 0)).map(i => { const k = items.indexOf(i), p = dd.pos(i.id, home(i, k)); return (
          <g key={i.id} {...dd.item(i.id)} transform={`translate(${p.x}, ${p.y}) scale(${dd.at[i.id] && dd.held !== i.id ? small : 1})`}><rect x="-46" y="-120" width="92" height="124" fill={dd.picked === i.id ? '#475569' : 'transparent'} fillOpacity="0.7" rx="10" />{body(i, k)}</g>); })}
      </svg>
    </Panel>
  );
}
