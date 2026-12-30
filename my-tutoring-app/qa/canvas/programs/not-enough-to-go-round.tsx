// Scarcity (K social studies): there are fewer things than children who want one.
// params.thing: an emoji the children want (a cup of lemonade, a teddy bear). params.kids: 3 to 8 children in line.
// params.have: how many things there are. params.cards: numbers for "how many go without".
// The child says how many children will go without by dropping a number card in the box, and hands the things out to see.
// Goal: every thing is given out, one to a child, and the box holds how many children have none.
function Display({ params, lumina }) {
  const thing = params.thing || '🧃', kids = Math.max(2, Math.min(8, Number(params.kids) || 5)), have = Math.max(0, Math.min(8, Number(params.have) || 3)), cards = (Array.isArray(params.cards) ? params.cards : [1, 2, 3]).map(Number).slice(0, 4);
  const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], FACES = ['👧🏽', '👦🏻', '👧🏾', '👦🏿', '👧🏻', '👦🏽', '👧🏽', '👦🏻'], W = 680, H = 452, CW = Math.min(110, (W - 20) / kids), svgRef = useRef(null), kx = k => W / 2 + (k - (kids + 1) / 2) * CW;
  const zones = { 'go-without': { x: W - 124, y: 340, w: 104, h: 100 }, 'go-panel': { x: 362, y: 222, w: 298, h: 92 } }; Array.from({ length: kids }, (_, i) => { zones['kid-' + (i + 1)] = { x: kx(i + 1) - CW / 2, y: 8, w: CW, h: 190 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 14, onDrop: (id, z0) => { const z = z0 === 'go-panel' && id.startsWith('card') ? 'go-without' : z0; if (z !== z0) dd.move(id, z); if (z && id.startsWith('card') !== (z === 'go-without')) dd.move(id, null); else if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const ids = Array.from({ length: have }, (_, i) => 'thing-' + (i + 1)), given = ids.filter(i => String(dd.at[i]).startsWith('kid-')).length, card = dd.inZone('go-without').map(x => cards[Number(x.slice(5)) - 1])[0] ?? null, met = given === Math.min(have, kids) && card === Math.max(0, kids - have);
  useEffect(() => { lumina.goal(met); lumina.scene({ childrenInLine: kids, thingsLeftToGive: have - given, childrenWithOne: given, numberForGoWithout: card ?? 'none yet' }); }, [dd.at, met]);
  const inHand = dd.held || dd.picked; useEffect(() => { if (inHand && inHand.startsWith('card')) lumina.say(WORDS[cards[Number(inHand.slice(5)) - 1]]); }, [inHand]);
  const pic = (e, x, y, s) => <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s}>{e}</Drawn>, TX = k => 58 + (k % 4) * 76, TW = 330;
  return (
    <Panel title="Is There Enough?" caption="Give one to each child. Drag a number to the box: how many go without?">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Sky w={W} h={204} time="day" /><Art.Defs /><rect y="150" width={W} height="54" fill="#3f8f4a" /><rect y="150" width={W} height="54" fill={Art.fill.shade} /><rect y="204" width={W} height={H - 204} fill="#0f172a" />
        {Array.from({ length: kids }, (_, i) => i + 1).map(k => { const z = 'kid-' + k; return <g key={k}><rect {...dd.zone(z)} x={kx(k) - CW / 2 + 3} y="10" width={CW - 6} height="186" rx="14" fill={dd.hover === z ? '#f8fafc' : '#0f172a'} fillOpacity={dd.hover === z ? 0.3 : 0.12} /><g style={{ pointerEvents: 'none' }}>{pic(FACES[k - 1], kx(k), 54, 72)}<circle cx={kx(k)} cy="140" r="34" fill="#0f172a" fillOpacity="0.45" stroke="#f8fafc" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="6 5" /></g></g>; })}
        <rect x="12" y="214" width={TW} height="228" rx="16" fill="#8a5a34" /><rect x="12" y="214" width={TW} height="228" rx="16" fill={Art.fill.shade} />
        <rect x="354" y="330" width="314" height="112" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" /><rect x="354" y="214" width="314" height="108" rx="14" fill="#1e293b" />
        <g id="without" onClick={e => { const d = dd.zone('go-panel'); if (dd.picked && d.onClick) d.onClick(e); else lumina.say('how many go without'); }} style={{ cursor: 'pointer' }}><rect x="362" y="222" width="298" height="92" rx="12" fill="#1e3a5f" /><circle cx="414" cy="268" r="30" fill="#0f172a" stroke="#f8fafc" strokeWidth="2" strokeDasharray="6 5" /><g opacity="0.45">{pic(thing, 414, 268, 40)}</g><path d="M 390 292 L 438 244" stroke="#fca5a5" strokeWidth="6" strokeLinecap="round" /><text x="552" y="276" textAnchor="middle" fontSize="23" fontWeight="700" fill="#e2e8f0">go without</text></g>
        <rect {...dd.zone('go-without')} x={W - 122} y="342" width="100" height="88" rx="12" fill={dd.hover === 'go-without' ? '#24344f' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />
        {cards.map((v, k) => { const id = 'card-' + (k + 1), p = dd.pos(id, dd.at[id] ? { x: W - 72, y: 386 } : { x: 384 + k * 48, y: 386 }); return <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-22" y="-34" width="44" height="68" rx="10" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize="36" fontWeight="800" fill="#e2e8f0">{v}</text></g>; })}
        {ids.map((id, k) => { const z = zones[dd.at[id]], p = dd.pos(id, z ? { x: z.x + z.w / 2, y: 140 } : { x: TX(k), y: (have > 4 ? 290 : 328) + Math.floor(k / 4) * 76 }); return <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><circle r="34" fill={dd.picked === id ? '#475569' : 'transparent'} />{pic(thing, 0, 0, 56)}</g>; })}
      </svg>
    </Panel>
  );
}
