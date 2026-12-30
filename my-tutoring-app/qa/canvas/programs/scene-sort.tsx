// Sort small scenes (K social studies and measurement). Each card is a tiny picture made of one to three drawings on a
// painted ground; the places are drawn too. A tap on a card or a place says it. Any card goes in any place and can move.
// params.title: the name over the picture. params.places: 2 to 4 of { id, label, say, pics, bg }: label is one printed
//   word, say the spoken one, pics the drawings at the top.
// params.cards: 3 to 6 of { id, say, pics, bg, fits }: fits is the place id it belongs in, or several with spaces.
// pics: [[emoji or ':drawing', x, y, size], ...] in a 104 by 84 card (a place's top is as wide as the place, 92 high, and
//   x counts from its middle). bg: 'room' 'grass' 'street' 'water' 'snow' 'sand' 'night' 'field', or none for plain.
// Goal: every card is in a place it fits. Nothing marks a wrong one.
function Display({ params, lumina }) {
  const places = (Array.isArray(params.places) ? params.places : [{ id: 'one', label: 'One', say: 'one', pics: [] }, { id: 'two', label: 'Two', say: 'two', pics: [] }]).slice(0, 4);
  const cards = (Array.isArray(params.cards) ? params.cards : [{ id: 'a', say: 'a ball', pics: [['⚽', 52, 44, 60]], fits: 'one' }]).slice(0, 6);
  const W = 680, H = 452, PW = (W - 20) / places.length, TOP = 92, svgRef = useRef(null);
  const zones = {}; places.forEach((p, k) => { zones['in-' + p.id] = { x: 10 + k * PW + 4, y: 8, w: PW - 8, h: 310 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 14, onDrop: () => playSound('pop') });
  const fits = (c, p) => String(c.fits).split(' ').includes(p), at = c => (dd.at[c.id] ? dd.at[c.id].slice(3) : null);
  const met = cards.every(c => at(c) && fits(c, at(c)));
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ places: places.map(p => p.say), cards: cards.map(c => `${c.say}: ${at(c) ? 'in ' + places.find(p => p.id === at(c)).say : 'not placed yet'}`) });
  }, [dd.at, met]);
  const inHand = dd.held || dd.picked;
  useEffect(() => { const c = cards.find(x => x.id === inHand); if (c) lumina.say(c.say); }, [inHand]);
  const [cols, S] = places.length === 2 ? [3, 0.94] : places.length === 3 ? [2, 0.92] : [2, 0.72];
  const pic = ([e, x, y, s], k) => (String(e)[0] === ':' ? <Drawn key={k} lift thing={e.slice(1)} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s} /> : <Drawn key={k} lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s}>{e}</Drawn>);
  const ground = (bg, w, h) => {
    const G = { room: ['#334e7a', '#8a5a34'], grass: ['#2b86d1', '#3f8f4a'], street: ['#2b86d1', '#4b5563'], water: ['#2b86d1', '#1d6fb8'], snow: ['#4a7fb5', '#e8f2fb'], sand: ['#3a8fd0', '#d9a95b'], night: ['#141c4a', '#27406b'], field: ['#2b86d1', '#b98c2f'] }[bg];
    if (!G) return <g><rect width={w} height={h} fill="#27395c" /><rect width={w} height={h} fill={Art.fill.shade} opacity="0.7" /></g>;
    const y = h * 0.62;
    return <g><rect width={w} height={h} fill={G[0]} /><rect y={y} width={w} height={h - y} fill={G[1]} /><rect width={w} height={h} fill={Art.fill.shade} opacity="0.55" />
      {bg === 'street' && <path d={`M 0 ${h - 12} H ${w}`} stroke="#fbbf24" strokeWidth="3" strokeDasharray="12 9" />}
      {bg === 'water' && [0.72, 0.88].map(f => <path key={f} d={`M 0 ${h * f} ${'q 9 -6 18 0 t 18 0 '.repeat(Math.ceil(w / 36))}`} stroke="#bae6fd" strokeWidth="2" fill="none" opacity="0.8" />)}
      {bg === 'night' && [0.15, 0.4, 0.62, 0.85].map((f, i) => <circle key={f} cx={w * f} cy={10 + (i % 2) * 12} r="1.8" fill="#fef9c3" />)}
      {bg === 'field' && Array.from({ length: Math.ceil(w / 14) }, (_, i) => <path key={i} d={`M ${i * 14 + 4} ${h} V ${y + 6}`} stroke="#e7c766" strokeWidth="3" />)}</g>;
  };
  const card = (c, on) => <g><clipPath id={'cc-' + c.id}><rect x="-52" y="-42" width="104" height="84" rx="12" /></clipPath><g clipPath={`url(#cc-${c.id})`} style={{ pointerEvents: 'none' }}><g transform="translate(-52, -42)">{ground(c.bg, 104, 84)}{(c.pics || []).map(pic)}</g></g><rect x="-52" y="-42" width="104" height="84" rx="12" fill="transparent" stroke={on ? '#f8fafc' : '#94a3b8'} strokeWidth={on ? 4 : 2} /></g>;
  return (
    <Panel title={params.title || 'Where Does It Go?'} caption="Drag each picture to a place. Tap a picture or a place to hear it.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {places.map((p, k) => { const z = zones['in-' + p.id], d = dd.zone('in-' + p.id); return <g key={p.id} transform={`translate(${z.x}, ${z.y})`}>
          <clipPath id={'pc-' + p.id}><rect width={z.w} height={z.h} rx="16" /></clipPath>
          <g clipPath={`url(#pc-${p.id})`} style={{ pointerEvents: 'none' }}><rect width={z.w} height={z.h} fill="#16223a" />{ground(p.bg, z.w, TOP)}<g transform={`translate(${z.w / 2}, 0)`}>{(p.pics || []).map(pic)}</g><rect y={TOP} width={z.w} height="26" fill="#0f172a" /><text x={z.w / 2} y={TOP + 19} textAnchor="middle" fontSize="18" fontWeight="700" fill="#e2e8f0">{p.label}</text></g>
          <rect {...d} onClick={e => (dd.picked && d.onClick ? d.onClick(e) : lumina.say(p.say))} width={z.w} height={z.h} rx="16" fill="transparent" stroke={dd.hover === 'in-' + p.id ? '#f8fafc' : '#64748b'} strokeWidth={dd.hover === 'in-' + p.id ? 4 : 2} style={{ cursor: 'pointer' }} /></g>; })}
        <rect x="10" y="326" width={W - 20} height="118" rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {[...cards].sort((a, b) => (dd.held === a.id ? 1 : dd.held === b.id ? -1 : 0)).map(c => { const i = cards.indexOf(c), z = zones[dd.at[c.id]], list = z ? dd.inZone(dd.at[c.id]) : [], q = list.indexOf(c.id);
          const home = z ? { x: z.x + z.w * (((q % cols) + 0.5) / cols), y: z.y + TOP + 26 + 46 * S + 2 + Math.floor(q / cols) * 84 * S * 1.05 } : { x: W / 2 + (i - (cards.length - 1) / 2) * 109, y: 385 }, p = dd.pos(c.id, home);
          return <g key={c.id} {...dd.item(c.id)} transform={`translate(${p.x}, ${p.y}) scale(${z && !(dd.dragging && dd.held === c.id) ? S : 1})`}>{card(c, dd.picked === c.id)}</g>; })}
      </svg>
    </Panel>
  );
}
