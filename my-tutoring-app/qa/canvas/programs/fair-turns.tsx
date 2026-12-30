// A plan for taking turns (K social studies). One thing everyone wants, a row of turns, and the children who want it. The
// child puts a face card on each turn. params.thing: { pic, name }. params.kids: [{ pic, name }] (2 or 3).
// params.turns: how many turns. params.set: { "1": 0 } turns already planned (turn number: which child) that stay.
// params.away: { "2": 1 } a turn a child cannot take, shown as that child's face crossed out over the turn.
// Goal: every turn has a child, all have the same number of turns, and nobody has a turn while away. Any such plan is
// right. The said answer is how many turns each child gets.
function Display({ params, lumina }) {
  const kids = (Array.isArray(params.kids) ? params.kids : [{ pic: '👧🏽', name: 'Ana' }, { pic: '👦🏿', name: 'Sam' }]).slice(0, 3), turns = Number(params.turns) || 4, thing = params.thing || { pic: '🛝', name: 'the slide' };
  const set = params.set || {}, away = params.away || {}, each = turns / kids.length, W = 680, H = 420, TW = Math.min(118, 640 / turns), svgRef = useRef(null), tx = t => W / 2 + (t - 0.5 - turns / 2) * TW;
  const zones = {}; for (let t = 1; t <= turns; t++) if (set[t] == null) zones['turn-' + t] = { x: tx(t) - TW / 2 + 4, y: 148, w: TW - 8, h: 104 };
  const dd = useDragDrop({ svgRef, zones, reach: 24, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const list = Array.from({ length: turns }, (_, k) => k + 1), cards = [];
  // One more card each than a fair share, so an unfair plan can be made.
  kids.forEach((_, c) => { const used = Object.values(set).filter(v => v === c).length; for (let q = 0; q < Math.max(1, Math.ceil(each) + 1 - used); q++) cards.push({ id: `card-${c + 1}-${q + 1}`, c, q }); });
  const who = t => { if (set[t] != null) return set[t]; const l = dd.inZone('turn-' + t); return l.length === 1 ? cards.find(x => x.id === l[0]).c : null; };
  const plan = list.map(who), met = plan.every((c, k) => c != null && away[k + 1] !== c) && kids.every((_, c) => plan.filter(x => x === c).length === each);
  useEffect(() => { lumina.answer(each, [{ says: turns, because: 'gives every turn to each child' }, { says: kids.length, because: 'says how many children there are' }, { says: each + 1, because: 'does not share the turns out evenly' }].filter((r, i, a) => r.says !== each && a.findIndex(x => x.says === r.says) === i)); }, []);
  useEffect(() => { lumina.goal(met); lumina.scene({ everyoneWants: thing.name, plan: list.map(t => `turn ${t}: ${plan[t - 1] == null ? 'nobody yet' : kids[plan[t - 1]].name}${away[t] != null ? ` (${kids[away[t]].name} is away then)` : ''}`) }); }, [dd.at, met]);
  useEffect(() => { if (dd.lifted) lumina.say(kids[Number(dd.lifted.split('-')[1]) - 1].name); }, [dd.lifted]);
  const pic = (e, x, y, s) => <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s} style={{ pointerEvents: 'none' }}>{e}</Drawn>;
  return (
    <Panel title="Whose Turn?" caption="Drag a face onto a turn. Drag it off to change the plan.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs /><Art.Glow x={W / 2} y={66} r={90} color="#fbbf24" />{pic(thing.pic, W / 2, 66, 100)}
        <rect x={tx(1) - TW / 2 - 6} y="132" width={turns * TW + 12} height="130" rx="16" fill="#16223a" stroke="#475569" strokeWidth="2" />
        {list.map(t => <g key={t}>
          <rect {...(zones['turn-' + t] ? dd.zone('turn-' + t) : { id: 'set-' + t })} x={tx(t) - TW / 2 + 4} y="148" width={TW - 8} height="104" rx="12" fill={dd.hover === 'turn-' + t ? '#334155' : set[t] != null ? '#1e293b' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray={set[t] != null ? undefined : '6 5'} />
          <text x={away[t] != null ? tx(t) - TW * 0.3 : tx(t)} y="170" textAnchor="middle" fontSize="18" fontWeight="700" fill="#cbd5e1">{t}</text>{set[t] != null && pic(kids[set[t]].pic, tx(t), 212, 58)}
          {away[t] != null && <g><circle cx={tx(t) + TW * 0.28} cy="144" r="28" fill="#0f172a" stroke="#fb7185" strokeWidth="2.5" />{pic(kids[away[t]].pic, tx(t) + TW * 0.28, 144, 42)}<path d={`M ${tx(t) + TW * 0.28 - 19} 163 l 38 -38`} stroke="#fb7185" strokeWidth="4" /></g>}
        </g>)}
        <rect x="16" y="290" width={W - 32} height="118" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {[...cards].sort((a, b) => (dd.held === a.id ? 1 : dd.held === b.id ? -1 : b.q - a.q)).map(({ id, c, q }) => { const z = zones[dd.at[id]], home = z ? { x: z.x + z.w / 2, y: 212 } : { x: W / 2 + (c - (kids.length - 1) / 2) * 205 + (q - 1) * 34, y: 350 }, p = dd.pos(id, home); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-34" y="-38" width="68" height="76" rx="12" fill={dd.picked === id ? '#475569' : z ? 'transparent' : '#334155'} stroke={z ? 'none' : '#94a3b8'} strokeWidth="2" />{pic(kids[c].pic, 0, 0, 58)}</g>); })}
      </svg>
    </Panel>
  );
}
