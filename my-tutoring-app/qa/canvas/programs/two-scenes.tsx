// Compare two pictures: what only one has, and what both have (K social studies). Two scenes at the top, three boxes
// under them (left, both, right), and cards that each name one idea. A tap on a thing in a scene, a box or a card says it.
// params.title: the name over the picture. params.left, params.right: { label, say, bg, pics: [[emoji or ':drawing', x, y, size, say], ...] }
//   in a 325 by 176 scene. bg: 'room' 'grass' 'street' 'water' 'snow' 'night', or none for plain.
// params.boxes: the three printed box names, left to right. params.boxSay: the same three, spoken.
// params.cards: 3 to 6 of { id, say, pics, fits }: fits is 'left', 'both' or 'right'; pics in a 104 by 84 card.
// Goal: every card is in the box it fits. Nothing marks a wrong one.
function Display({ params, lumina }) {
  const none = { label: 'One', say: 'one', pics: [] }, scenes = [params.left || none, params.right || none];
  const names = Array.isArray(params.boxes) ? params.boxes : ['Just this', 'Both', 'Just this'], spoken = Array.isArray(params.boxSay) ? params.boxSay : names, KEYS = ['left', 'both', 'right'];
  const cards = (Array.isArray(params.cards) ? params.cards : [{ id: 'a', say: 'a ball', pics: [['⚽', 52, 44, 60]], fits: 'left' }]).slice(0, 6);
  const W = 680, H = 494, SW = 325, SH = 176, BY = 212, BW = 214, BH = 148, S = 0.62, svgRef = useRef(null);
  const zones = {}; KEYS.forEach((k, i) => { zones['in-' + k] = { x: 10 + i * (BW + 9), y: BY, w: BW, h: BH }; });
  const dd = useDragDrop({ svgRef, zones, reach: 14, onDrop: () => playSound('pop') });
  const at = c => (dd.at[c.id] ? dd.at[c.id].slice(3) : null), met = cards.every(c => at(c) === c.fits);
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ leftPicture: scenes[0].say, rightPicture: scenes[1].say, boxes: spoken, cards: cards.map(c => `${c.say}: ${at(c) ? 'in ' + spoken[KEYS.indexOf(at(c))] : 'not placed yet'}`) });
  }, [dd.at, met]);
  const inHand = dd.held || dd.picked;
  useEffect(() => { const c = cards.find(x => x.id === inHand); if (c) lumina.say(c.say); }, [inHand]);
  const pic = ([e, x, y, s], k) => (String(e)[0] === ':' ? <Drawn key={k} lift thing={e.slice(1)} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s} /> : <Drawn key={k} lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s}>{e}</Drawn>);
  const TINT = ['#fbbf24', '#38bdf8']; // a scene and its own box share a colour, so a child who can't read finds the box
  const G = { room: ['#334e7a', '#8a5a34'], grass: ['#2b86d1', '#3f8f4a'], street: ['#2b86d1', '#4b5563'], water: ['#2b86d1', '#1d6fb8'], snow: ['#4a7fb5', '#e8f2fb'], night: ['#141c4a', '#27406b'] };
  const scene = (s, i) => { const g = G[s.bg] || ['#27395c', '#1e2d4a'], y = SH * 0.62; return (
    <g key={i} transform={`translate(${10 + i * (SW + 10)}, 8)`}>
      <clipPath id={'sc-' + i}><rect width={SW} height={SH + 24} rx="16" /></clipPath>
      <g clipPath={`url(#sc-${i})`}>
        <g id={i ? 'scene-right' : 'scene-left'} onClick={() => lumina.say(s.say)} style={{ cursor: 'pointer' }}><rect width={SW} height={SH} fill={g[0]} /><rect y={y} width={SW} height={SH - y} fill={g[1]} /><rect width={SW} height={SH} fill={Art.fill.shade} opacity="0.5" />
          {s.bg === 'night' && [0.08, 0.3, 0.55, 0.78, 0.94].map((f, k) => <circle key={k} cx={SW * f} cy={12 + (k % 2) * 16} r="1.8" fill="#fef9c3" />)}
          <rect y={SH} width={SW} height="24" fill="#0f172a" /><text x={SW / 2} y={SH + 18} textAnchor="middle" fontSize="18" fontWeight="700" fill="#e2e8f0">{s.label}</text></g>
        {(s.pics || []).map((p, k) => <g key={k} id={`thing-${i ? 'right' : 'left'}-${k + 1}`} onClick={() => { playSound('pop'); lumina.say(p[4] || s.say); }} style={{ cursor: 'pointer' }}><circle cx={p[1]} cy={p[2]} r={Math.max(26, p[3] / 2)} fill="transparent" />{pic(p, k)}</g>)}
      </g>
      <rect width={SW} height={SH + 24} rx="16" fill="none" stroke={TINT[i]} strokeWidth="4" style={{ pointerEvents: 'none' }} />
    </g>); };
  const card = (c, on) => <g><rect x="-52" y="-42" width="104" height="84" rx="12" fill="#27395c" /><g transform="translate(-52, -42)" style={{ pointerEvents: 'none' }}>{(c.pics || []).map(pic)}</g><rect x="-52" y="-42" width="104" height="84" rx="12" fill="transparent" stroke={on ? '#f8fafc' : '#94a3b8'} strokeWidth={on ? 4 : 2} /></g>;
  return (
    <Panel title={params.title || 'Same and Different'} caption="Tap the pictures to hear them. Drag each card to a box.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs /><linearGradient id="two-tint"><stop offset="0.5" stopColor={TINT[0]} /><stop offset="0.5" stopColor={TINT[1]} /></linearGradient>
        {scenes.map(scene)}
        {KEYS.map((k, i) => { const z = zones['in-' + k], d = dd.zone('in-' + k), hot = dd.hover === 'in-' + k; return <g key={k}>
          <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="14" fill={hot ? '#24344f' : k === 'both' ? '#1f3350' : '#16223a'} />
          <text x={z.x + z.w / 2} y={z.y + 22} textAnchor="middle" fontSize="18" fontWeight="700" fill="#e2e8f0">{names[i]}</text>
          <rect {...d} onClick={e => (dd.picked && d.onClick ? d.onClick(e) : lumina.say(spoken[i]))} x={z.x} y={z.y} width={z.w} height={z.h} rx="14" fill="transparent" stroke={hot ? '#f8fafc' : k === 'both' ? 'url(#two-tint)' : TINT[i / 2]} strokeWidth="4" style={{ cursor: 'pointer' }} /></g>; })}
        <rect x="10" y="370" width={W - 20} height="116" rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {[...cards].sort((a, b) => (dd.held === a.id ? 1 : dd.held === b.id ? -1 : 0)).map(c => { const i = cards.indexOf(c), z = zones[dd.at[c.id]], q = z ? dd.inZone(dd.at[c.id]).indexOf(c.id) : 0;
          const home = z ? { x: z.x + z.w * (((q % 3) + 0.5) / 3), y: z.y + 32 + 28 + Math.floor(q / 3) * 56 } : { x: W / 2 + (i - (cards.length - 1) / 2) * 109, y: 428 }, p = dd.pos(c.id, home);
          return <g key={c.id} {...dd.item(c.id)} transform={`translate(${p.x}, ${p.y}) scale(${z && !(dd.dragging && dd.held === c.id) ? S : 1})`}>{card(c, dd.picked === c.id)}</g>; })}
      </svg>
    </Panel>
  );
}
