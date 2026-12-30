// Food chain (K science). Places in a row across a meadow, an arrow from each to the next: the arrow means "is eaten by". Living
// things wait on the tray. The child puts them in eating order, plant first. Any chain that really happens is right. With loop on,
// the last place is under the ground, where a worm or a mushroom turns what has died into soil that feeds the plant again.
// params.slots: how many places (3 to 5). params.things: 3 to 6 keys of LIVES. params.sun: the first place is the sun's (true or false).
// params.loop: the last place is the soil maker's (true or false). params.shows: an eater beside its food bites (the first problems only).
// params.title: the Panel's title. params.say: { eater, choices } for a spoken question; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, H = 486, TRAY = 430, CY = params.loop === true ? 130 : 188;
  // drawing, spoken name, kind, what it eats
  const LIVES = {
    sun: ['sun', 'sun', 'sun', ''], grass: [null, 'grass', 'plant', 'sun'], leaf: ['leaf', 'leaf', 'plant', 'sun'], wheat: ['wheat', 'wheat', 'plant', 'sun'], flower: ['sunflower', 'sunflower', 'plant', 'sun'], lettuce: ['lettuce', 'lettuce', 'plant', 'sun'],
    rabbit: ['rabbit', 'rabbit', 'animal', 'grass leaf lettuce wheat flower'], grasshopper: ['grasshopper', 'grasshopper', 'animal', 'grass leaf wheat lettuce'], caterpillar: ['caterpillar', 'caterpillar', 'animal', 'leaf lettuce'], snail: ['snail', 'snail', 'animal', 'leaf lettuce'], mouse: ['mouse', 'mouse', 'animal', 'wheat flower'], cow: ['cow', 'cow', 'animal', 'grass'],
    frog: ['frog', 'frog', 'animal', 'grasshopper caterpillar snail'], bird: ['bird', 'bird', 'animal', 'caterpillar grasshopper snail'], hen: ['hen', 'hen', 'animal', 'wheat grasshopper caterpillar'],
    fox: ['fox', 'fox', 'animal', 'rabbit mouse hen bird'], owl: ['owl', 'owl', 'animal', 'mouse rabbit frog'], snake: ['snake', 'snake', 'animal', 'frog mouse bird'],
    worm: ['worm', 'worm', 'soil maker', '*'], mushroom: ['mushroom', 'mushroom', 'soil maker', '*'], rock: ['rock', 'rock', 'thing', ''],
  };
  const n = Math.max(3, Math.min(5, Number(params.slots) || 3)), sun = params.sun === true, loop = params.loop === true;
  const given = (Array.isArray(params.things) ? params.things : []).filter(t => LIVES[t]).slice(0, 6), things = given.length >= n ? given : ['fox', 'grass', 'rabbit'];
  const eats = (a, b) => (LIVES[a][3] === '*' ? ['plant', 'animal'].includes(LIVES[b][2]) : LIVES[a][3].split(' ').includes(b));
  const row = loop ? n - 1 : n, gapX = (W - 40) / row, S = Math.min(loop ? 112 : 132, gapX - 44);
  const SLOT = i => (loop && i === n - 1 ? { x: W / 2, y: 302 } : { x: 20 + gapX * (i + 0.5), y: CY });
  const svgRef = useRef(null);
  const ZONES = Object.fromEntries(Array.from({ length: n }, (_, i) => ['p' + (i + 1), { x: SLOT(i).x - S / 2, y: SLOT(i).y - S / 2, w: S, h: S }]));
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 24, onDrop: (t, z) => { if (z) { things.forEach(o => { if (o !== t && dnd.at[o] === z) dnd.move(o, null); }); playSound('pop', { loud: 0.35 }); } } });
  useEffect(() => { if (dnd.picked) lumina.say(LIVES[dnd.picked][1]); }, [dnd.picked]);
  const at = t => (dnd.dragging && dnd.held === t ? null : dnd.at[t] || null);
  const chain = Array.from({ length: n }, (_, i) => things.find(t => at(t) === 'p' + (i + 1)) || null);
  const links = chain.map((t, i) => (i && t && chain[i - 1] ? eats(t, chain[i - 1]) : false));
  const now = chain.join(), bites = params.shows === true ? links.filter(Boolean).length : 0;
  useEffect(() => { if (bites) playSound('munch', { loud: 0.4 }); }, [bites]);
  useEffect(() => {
    lumina.goal(chain.every(Boolean) && LIVES[chain[0]][2] === (sun ? 'sun' : 'plant') && links.slice(1).every(Boolean) && (!loop || LIVES[chain[n - 1]][2] === 'soil maker'));
    lumina.scene({ arrowsMean: 'is eaten by, from left to right' + (loop ? '; the last place is under the ground, with an arrow back to the plant' : ''), places: chain.map((t, i) => `place ${i + 1}${loop && i === n - 1 ? ' (under the ground)' : ''}: ${t ? LIVES[t][1] : 'empty'}`), onTheTray: things.filter(t => !at(t)).map(t => LIVES[t][1]) });
  }, [now]);
  useEffect(() => {
    const q = params.say;
    if (!q || !LIVES[q.eater] || !Array.isArray(q.choices)) return;
    const ch = q.choices.filter(c => LIVES[c]), right = ch.filter(c => eats(q.eater, c));
    if (right.length === 1) lumina.answer(LIVES[right[0]][1], Array.isArray(params.wrong) ? params.wrong : [], ch.map(c => LIVES[c][1]));
  }, []);

  const pic = (t, x, y, s) => (LIVES[t][0] ? <Drawn thing={LIVES[t][0]} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn>
    : <g transform={`translate(${x} ${y + s * 0.42}) scale(${s / 80})`}>{[-30, -20, -10, 0, 10, 20, 30].map((d, k) => <path key={d} d={`M ${d * 0.7 - 5} 0 Q ${d} -30 ${d * 1.25} ${-62 + Math.abs(d) * 0.7} Q ${d + 7} -26 ${d * 0.7 + 5} 0 Z`} fill={k % 2 ? '#37b24d' : '#51cf66'} stroke="#b2f2bb" strokeWidth="1.2" />)}</g>);
  const arrow = (x1, y1, x2, y2, key) => { const a = Math.atan2(y2 - y1, x2 - x1), hx = x2 - Math.cos(a) * 5, hy = y2 - Math.sin(a) * 5; return <g key={key} stroke="#fde68a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={`M ${x1} ${y1} L ${hx} ${hy}`} /><path d={`M ${hx - Math.cos(a - 0.6) * 15} ${hy - Math.sin(a - 0.6) * 15} L ${hx} ${hy} L ${hx - Math.cos(a + 0.6) * 15} ${hy - Math.sin(a + 0.6) * 15}`} /></g>; };
  const tg = Math.min(112, (W - 40) / things.length);
  const life = (t, i) => {
    const p = at(t), k = p ? Number(p[1]) - 1 : 0, held = dnd.held === t, home = p ? { ...SLOT(k), s: S * 0.78 } : { x: W / 2 + (i - (things.length - 1) / 2) * tg, y: TRAY, s: 72 }, q = dnd.pos(t, home);
    return <g key={t} {...dnd.item(t)} aria-label={LIVES[t][1]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)`, transition: held && dnd.dragging ? 'none' : 'transform .3s ease-out' }}>
      <circle r="42" fill="#fff" fillOpacity={held ? 0.18 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" />
      <g style={{ pointerEvents: 'none' }} className={params.shows === true && p && links[k] ? 'fcBite' : ''}>{pic(t, 0, 0, home.s)}</g></g>;
  };
  return (
    <Panel title={params.title || 'Food Chain'} caption="Drag each picture to a place. Tap a picture to hear its name.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`.fcBite{animation:fcBite .4s ease-in-out 3}@keyframes fcBite{50%{transform:translateX(-16px) rotate(-7deg)}}`}</style>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        <clipPath id="fcClip"><rect x="8" y="4" width={W - 16} height="366" rx="16" /></clipPath>
        <g clipPath="url(#fcClip)" style={{ pointerEvents: 'none' }}><rect width={W} height="372" fill="#2578c0" /><Art.Cloud x={130} y={40} s={0.5} /><Art.Cloud x={520} y={34} s={0.6} />
          <path d="M 0 130 Q 200 86 420 122 T 680 112 V 372 H 0 Z" fill="#256b45" /><path d="M 0 160 Q 340 142 680 160 V 372 H 0 Z" fill="#3f9a4f" /><rect y="150" width={W} height="222" fill={Art.fill.shade} opacity="0.3" />
          {loop && <g><path d="M 0 244 Q 340 234 680 244 V 372 H 0 Z" fill="#5b3a22" />{[70, 170, 250, 440, 520, 610].map((x, k) => <ellipse key={x} cx={x} cy={280 + (k % 3) * 28} rx="10" ry="6" fill="#94714f" />)}</g>}
          {!loop && [60, 150, 330, 470, 610].map((x, k) => <path key={x} d={`M ${x - 10} ${300 + (k % 2) * 34} l 4 -18 l 5 14 l 5 -20 l 4 20 l 6 -13 l 2 17`} stroke="#6ee07a" strokeWidth="3.5" fill="none" strokeLinejoin="round" />)}</g>
        {chain.map((t, i) => { const s = SLOT(i), z = 'p' + (i + 1), over = dnd.hover === z; return <g key={i}><rect x={s.x - S / 2} y={s.y - S / 2} width={S} height={S} rx="18" fill="#0f172a" fillOpacity="0.42" stroke={over ? '#fff' : '#dbe7ff'} strokeWidth={over ? 5 : 3} strokeDasharray={t ? 'none' : '9 7'} /><rect {...dnd.zone(z)} x={s.x - S / 2} y={s.y - S / 2} width={S} height={S} rx="18" fill="transparent" /></g>; })}
        <g style={{ pointerEvents: 'none' }}>{Array.from({ length: row - 1 }, (_, i) => arrow(SLOT(i).x + S / 2 + 5, CY, SLOT(i + 1).x - S / 2 - 3, CY, i))}
          {loop && arrow(SLOT(row - 1).x, CY + S / 2 + 8, W / 2 + S / 2 + 6, 296, 'down')}{loop && arrow(W / 2 - S / 2 - 6, 296, SLOT(sun ? 1 : 0).x, CY + S / 2 + 8, 'back')}</g>
        <rect x="8" y={TRAY - 50} width={W - 16} height="100" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {things.map((t, i) => (dnd.held === t ? null : life(t, i)))}{things.map((t, i) => (dnd.held === t ? life(t, i) : null))}
      </svg>
    </Panel>
  );
}
