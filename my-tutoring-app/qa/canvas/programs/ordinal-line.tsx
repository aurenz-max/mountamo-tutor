// Build a line from ordinal clues (K math). A flag stands at the front; the places go back from it, first to tenth.
// params.places: 4 to 10. params.set: { place number: animal id } for animals that stand there already.
// params.animals: the ids that wait to be put in line. params.goal: { id: place number } where each one belongs.
// Animals: cat dog pig frog rabbit bear fox monkey hen cow. Goal: every waiting animal in params.goal is in its place.
// A tap on a place says its word (first, second, ...). Nothing says whether an animal is right.
function Display({ params, lumina }) {
  const PICS = { cat: '🐱', dog: '🐶', pig: '🐷', frog: '🐸', rabbit: '🐰', bear: '🐻', fox: '🦊', monkey: '🐵', hen: '🐔', cow: '🐮' }, WORDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
  const n = Math.max(3, Math.min(10, Number(params.places) || 5)), set = params.set || {}, wait = (Array.isArray(params.animals) ? params.animals : ['cat', 'dog', 'pig']).filter(a => PICS[a]).slice(0, 6), want = params.goal || {};
  const W = 680, CW = (W - 74) / n, H = 330, LY = 158, svgRef = useRef(null), px = k => 66 + (k - 0.5) * CW, S = Math.min(64, CW * 0.8);
  const zones = {}; Array.from({ length: n }, (_, i) => i + 1).filter(k => !set[k]).forEach(k => { zones['place-' + k] = { x: px(k) - CW / 2, y: 30, w: CW, h: 170 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 14, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const met = wait.every(a => (want[a] ? dd.at[a] === 'place-' + want[a] : !dd.at[a]));
  useEffect(() => { lumina.goal(met); lumina.scene({ lineFromTheFlag: Array.from({ length: n }, (_, i) => `${WORDS[i]}: ${set[i + 1] || dd.inZone('place-' + (i + 1))[0] || 'empty'}`), waiting: wait.filter(a => !dd.at[a]) }); }, [dd.at, met]);
  const inHand = dd.held || dd.picked;
  useEffect(() => { if (inHand) lumina.say(inHand); }, [inHand]);
  const pic = (a, s) => <Drawn lift textAnchor="middle" dominantBaseline="middle" fontSize={s}>{PICS[a]}</Drawn>;
  return (
    <Panel title="Who Is in Line?" caption="Drag an animal to a place. The flag is at the front. Tap a place to hear it.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Sky w={W} h={212} time="day" /><Art.Defs /><rect y="150" width={W} height="62" fill="#3f8f4a" /><rect y="150" width={W} height="62" fill={Art.fill.shade} /><rect y="212" width={W} height={H - 212} fill="#0f172a" />
        <g transform="translate(34, 118)" style={{ pointerEvents: 'none' }}><Drawn lift textAnchor="middle" dominantBaseline="middle" fontSize="66">🚩</Drawn></g>
        {Array.from({ length: n }, (_, i) => i + 1).map(k => { const z = 'place-' + k, d = set[k] ? {} : dd.zone(z); return <g key={k}><rect {...(set[k] ? { id: 'stood-' + k } : d)} onClick={e => (dd.picked && d.onClick ? d.onClick(e) : lumina.say(WORDS[k - 1]))} x={px(k) - CW / 2 + 2} y="34" width={CW - 4} height="164" rx="12" fill={dd.hover === z ? '#f8fafc' : '#0f172a'} fillOpacity={dd.hover === z ? 0.3 : 0.16} stroke="#e2e8f0" strokeOpacity="0.55" strokeWidth="2" strokeDasharray={set[k] ? undefined : '6 5'} style={{ cursor: 'pointer' }} />
          {set[k] && <g transform={`translate(${px(k)}, ${LY - 34})`} style={{ pointerEvents: 'none' }}>{pic(set[k], S)}</g>}</g>; })}
        <rect x="8" y="222" width={W - 16} height="100" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {wait.map((a, k) => { const z = zones[dd.at[a]], p = dd.pos(a, z ? { x: z.x + z.w / 2, y: LY - 34 } : { x: W / 2 + (k - (wait.length - 1) / 2) * 102, y: 272 }); return (
          <g key={a} {...dd.item(a)} transform={`translate(${p.x}, ${p.y})`}><circle r="38" fill={dd.picked === a ? '#475569' : 'transparent'} />{pic(a, z && dd.held !== a ? S : 66)}</g>); })}
      </svg>
    </Panel>
  );
}
