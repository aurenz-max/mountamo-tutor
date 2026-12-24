function Display({ params, lumina }) {
  // What could help? (preschool, age 4): a story has a problem and something solves it. A friend is stuck up a tree, on
  // the wrong side of a river, in the dark or out in the rain. Three things lie on the grass. The child brings one to the
  // friend and it does what such a thing does: a ladder leans on the tree and the friend climbs down, a ball just lies
  // there. Another thing takes its place. It stands in the kit's Art.Scene (a meadow, or a room at night for the dark);
  // the things lie on its grass or floor, and every thing brought to the friend lands with a puff.
  // params.problem: 'tree' | 'river' | 'dark' | 'rain'. params.friend: a Buddy kind. params.things: 3 of 'emoji|name',
  // or 'ladder', left to right. params.helps: the place of the thing that helps, from 0.
  const W = 680, H = 470, problem = params.problem || 'tree', things = (Array.isArray(params.things) ? params.things : ['ladder', '⚽|ball', '🥄|spoon']).slice(0, 3).map(s => (s === 'ladder' ? ['ladder', 'ladder'] : s.split('|')));
  const ids = things.map((_, i) => 'thing-' + i), svgRef = useRef(null);
  const ZONE = { tree: { x: 300, y: 40, w: 300, h: 280 }, river: { x: 20, y: 110, w: 420, h: 210 }, dark: { x: 180, y: 70, w: 320, h: 250 }, rain: { x: 210, y: 70, w: 260, h: 250 } }[problem];
  const [brought, setBrought] = useState(0);
  const dnd = useDragDrop({ svgRef, zones: { place: ZONE }, reach: 40, onDrop: (id, z) => { if (z) { playSound('pop'); setBrought(b => b + 1); ids.forEach(o => { if (o !== id) dnd.move(o, null); }); } } });
  const used = ids.indexOf(dnd.inZone('place').slice(-1)[0]), works = used >= 0 && used === Number(params.helps);
  const STUCK = { tree: 'up in the tree', river: 'on this side of the river, a friend waves on the other side', dark: 'in a dark room', rain: 'out in the rain, getting wet' }, AFTER = { tree: 'down on the grass', river: 'on the other side of the river', dark: 'in a room with light', rain: 'under cover, not getting wet' };

  useEffect(() => { lumina.goal(works); lumina.scene({ friend: params.friend, friendIs: works ? AFTER[problem] : STUCK[problem], onTheGrass: things.filter((_, i) => i !== used).map(t => t[1]), broughtToTheFriend: used < 0 ? 'nothing yet' : things[used][1] }); }, [dnd.at]);

  const ladder = (h, n) => <g fill="none" strokeLinecap="round"><path d={`M -17 0 V ${-h} M 17 0 V ${-h}`} stroke="#5b3413" strokeWidth="11" /><path d={`M -17 0 V ${-h} M 17 0 V ${-h}`} stroke="#e0a868" strokeWidth="6" />{Array.from({ length: n }, (_, i) => <path key={i} d={`M -17 ${-(i + 0.6) * h / n} H 17`} stroke="#b9763a" strokeWidth="7" />)}</g>;
  // where the friend is, before and after; where a thing that is brought lies
  const F = { tree: works ? [384, 316, 0.86] : [486, 168, 0.72], river: works ? [514, 300, 0.84] : [104, 300, 0.84], dark: [340, 314, 1.1], rain: [340, 318, 1.15] }[problem];
  const PUT = { tree: works ? null : [370, 284], river: works ? [398, 262] : [206, 276], dark: works ? [424, 246] : [452, 284], rain: works ? [340, 130] : [452, 286] }[problem];
  const night = problem === 'dark', lit = night && works, rain = problem === 'rain', mood = works ? 'calm' : { tree: 'scared', river: 'calm', dark: 'scared', rain: 'sad' }[problem];
  const drops = Array.from({ length: 34 }, (_, i) => [(i * 137) % 680, (i * 71) % 290]);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="whLeaf" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#97d36f" /><stop offset="1" stopColor="#3f8c3a" /></radialGradient></defs>
        <Art.Scene w={W} h={H} place={night ? 'room' : 'meadow'} time={night ? 'night' : 'day'} ground={270} window={false} wall={night ? (lit ? '#f3d7a0' : '#8b86b5') : undefined} decor={false} life={!rain && !night} sun={rain ? false : { x: 60, y: 50 }} clouds={0}>
        <g style={{ pointerEvents: 'none' }}>
          {night ? <g><rect x="70" y="60" width="112" height="112" rx="6" fill="#141a44" stroke="#fff" strokeWidth="9" /><path d="M 126 62 V 170" stroke="#fff" strokeWidth="5" />{[[92, 90], [150, 84], [104, 138], [160, 142]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#fff" />)}<Art.Shadow x={582} y={300} w={130} /><rect x="530" y="120" width="104" height="180" rx="6" fill="#a8682f" stroke="#ffb26e" strokeWidth="5" /><rect x="530" y="120" width="104" height="180" rx="6" fill={Art.fill.wood} opacity="0.5" /><path d="M 582 122 V 298" stroke="#5b3413" strokeWidth="4" /><circle cx="570" cy="212" r="5" fill="#fde047" /><circle cx="594" cy="212" r="5" fill="#fde047" /></g>
            : rain ? <g><rect width={W} height="270" fill="#475569" opacity="0.45" /><path d="M 60 90 q -10 -40 34 -38 q 12 -38 58 -22 q 46 -14 56 26 q 34 2 26 34 Z M 420 84 q -10 -40 34 -38 q 12 -38 58 -22 q 46 -14 56 26 q 34 2 26 34 Z" fill="#5b6b82" /><path d="M 60 90 q -10 -40 34 -38 q 12 -38 58 -22 q 46 -14 56 26 q 34 2 26 34 Z M 420 84 q -10 -40 34 -38 q 12 -38 58 -22 q 46 -14 56 26 q 34 2 26 34 Z" fill={Art.fill.shade} /></g>
              : <Art.Cloud x={210} y={70} s={0.9} />}
          {problem === 'tree' && <g><Art.Shadow x={533} y={318} w={130} /><path d="M 500 318 Q 512 210 496 110 H 556 Q 548 210 566 318 Z" fill="#8a5426" stroke="#ffb16e" strokeWidth="4" /><path d="M 500 318 Q 512 210 496 110 H 556 Q 548 210 566 318 Z" fill={Art.fill.cylinder} /><g fill="url(#whLeaf)" stroke="#2f6e2c" strokeWidth="3"><circle cx="596" cy="104" r="52" /><circle cx="548" cy="58" r="56" /><circle cx="620" cy="50" r="40" /></g><g fill={Art.fill.sheen} style={{ pointerEvents: 'none' }}><circle cx="596" cy="104" r="52" /><circle cx="548" cy="58" r="56" /><circle cx="620" cy="50" r="40" /></g><path d="M 520 176 Q 470 172 416 178" stroke="#8a5426" strokeWidth="18" fill="none" strokeLinecap="round" /></g>}
          {problem === 'river' && <g><path d="M 258 268 Q 236 310 268 350 Q 364 370 470 350 Q 440 310 458 268 Z" fill="#a16207" opacity="0.35" transform="translate(0 6)" /><path d="M 258 270 Q 236 310 268 350 Q 364 370 470 350 Q 440 310 458 270 Z" fill="#4aa3e0" /><path d="M 258 270 Q 236 310 268 350 Q 364 370 470 350 Q 440 310 458 270 Z" fill={Art.fill.water} opacity="0.6" /><path d="M 290 290 q 14 -8 28 0 t 28 0 M 350 318 q 14 -8 28 0 t 28 0 M 300 336 q 12 -7 24 0" stroke="#d5efff" strokeWidth="5" fill="none" strokeLinecap="round" /><Buddy kind={params.friend === 'bear' ? 'cat' : 'bear'} x={608} y={300} size={0.84} mood="happy" act="wave" actKey={1} /></g>}
          {works && problem === 'tree' && <g transform="translate(420 322) rotate(5)">{ladder(162, 6)}</g>}
          <g style={{ transform: `translate(${F[0]}px, ${F[1]}px)`, transition: 'transform .7s ease-in-out' }}><Buddy kind={params.friend} x={0} y={0} size={F[2]} mood={mood} act={used >= 0 && !works ? 'nod' : null} actKey={used} /></g>
          {PUT && used >= 0 && <g transform={`translate(${PUT[0]} ${PUT[1]})`}>{works && problem === 'dark' && <g fill="#fff9d6"><circle r="104" opacity="0.35" /><circle r="62" opacity="0.6" /></g>}{works && rain ? <g><path d="M 66 -20 V 130 q 0 18 -16 18 q -13 0 -13 -14" fill="none" stroke="#5b3413" strokeWidth="8" strokeLinecap="round" /><path d="M -100 6 Q -86 -84 10 -88 Q 106 -84 120 6 Q 96 -14 65 4 Q 38 -14 10 4 Q -18 -14 -45 4 Q -76 -14 -100 6 Z" fill="#8b5cf6" stroke="#9a6eff" strokeWidth="5" strokeLinejoin="round" /><path d="M 10 -86 Q -40 -50 -45 2 M 10 -86 Q 60 -50 65 2" fill="none" stroke="#4c1d95" strokeWidth="3" /><path d="M 10 -88 v -14" stroke="#5b3413" strokeWidth="8" strokeLinecap="round" /></g> : <text textAnchor="middle" dominantBaseline="central" fontSize={works && problem === 'river' ? 96 : 64}>{things[used][0] === 'ladder' ? '' : things[used][0]}</text>}</g>}
          {rain && drops.filter(([x, y]) => !(works && y > 90 && Math.abs(x - 350) < 112)).map(([x, y]) => <path key={x} d={`M ${x} ${y} l -5 17`} stroke="#dbeafe" strokeWidth="4" strokeLinecap="round" />)}
          {night && !lit && <rect width={W} height={H} fill="#0d1238" opacity="0.5" />}
        </g>
        <rect {...dnd.zone('place')} x={ZONE.x} y={ZONE.y} width={ZONE.w} height={ZONE.h} rx="18" fill="#fff" fillOpacity="0.001" style={{ cursor: dnd.picked ? 'pointer' : 'default' }} />
        <Art.Burst x={PUT ? PUT[0] : F[0]} y={PUT ? PUT[1] + 20 : F[1]} kind="dust" play={brought || null} size={1.3} />
        {things.map((_, i) => <Art.Shadow key={i} x={W / 2 + (i - 1) * 190} y={456} w={96} />)}
        {things.map(([e], i) => { if (used === i && !dnd.dragging) return null; const id = ids[i], it = dnd.item(id), held = dnd.held === id, p = dnd.pos(id, { x: W / 2 + (i - 1) * 190, y: 410 }); return <g key={id} {...it} style={{ ...it.style, transform: `translate(${p.x}px, ${p.y}px)`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><circle r="48" fill="#fffaf0" stroke={held ? '#fff' : '#a9b4d6'} strokeWidth={held ? 7 : 4} /><circle r="48" fill={Art.fill.sheen} opacity="0.5" />{e === 'ladder' ? <g transform="translate(0 36) scale(0.9)">{ladder(80, 4)}</g> : <text textAnchor="middle" dominantBaseline="central" fontSize="58">{e}</text>}</g>; })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
