function Display({ params, lumina }) {
  // Who needs it? (preschool, age 3): the words wet, dirty, cold, clean and dry, seen on three friends. One useful thing
  // lies on the path. The child brings it to a friend (drag it, or tap it and then the friend). A towel dries a wet
  // friend, soap cleans a dirty one, a blanket warms a cold one; anywhere else the thing just lies there.
  // params.friends: 3 of 'kind:state', left to right; state is 'wet' | 'dirty' | 'cold' | 'fine'.
  // params.thing: 'towel' | 'soap' | 'blanket' | 'flower'. params.who: the state that was asked for.
  // It stands in the kit's Art.Scene meadow; every drop lands in a puff of dust and a friend it reaches hops.
  const W = 680, H = 460, friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : ['bear:fine', 'dog:wet', 'cat:fine']).slice(0, 3).map(s => s.split(':')), thing = params.thing || 'towel';
  const [drops, setDrops] = useState(0);
  const svgRef = useRef(null), X = [124, 340, 556], FIX = { towel: 'wet', soap: 'dirty', blanket: 'cold' };
  const dnd = useDragDrop({ svgRef, zones: Object.fromEntries(friends.map((_, i) => ['friend-' + i, { x: X[i] - 98, y: 92, w: 196, h: 226 }])), reach: 40, onDrop: (_, z) => { if (z) playSound('pop'); setDrops(d => d + 1); } });
  const z = dnd.at.thing, at = z ? Number(z.slice(7)) : -1, now = (st, i) => (i === at && FIX[thing] === st ? 'fine' : st);
  const SAY = { wet: 'wet', dirty: 'dirty', cold: 'cold', fine: 'clean and dry' };

  useEffect(() => { lumina.goal(at >= 0 && friends[at][1] === params.who); lumina.scene({ friendsFromTheLeft: friends.map(([k, st], i) => `${k}, ${SAY[now(st, i)]}`), [thing]: at < 0 ? 'on the path' : `with the ${friends[at][0]}` }); }, [dnd.at]);

  const pic = { towel: <g><path d="M -44 -30 Q -22 -38 0 -30 T 44 -30 V 30 Q 22 38 0 30 T -44 30 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="4" strokeLinejoin="round" /><path d="M -44 -12 Q -22 -20 0 -12 T 44 -12 M -44 14 Q -22 6 0 14 T 44 14" stroke="#fff" strokeWidth="7" fill="none" /></g>,
    soap: <g><rect x="-42" y="-24" width="84" height="50" rx="20" fill="#67e8f9" stroke="#0e7490" strokeWidth="4" /><path d="M -24 -10 H 18" stroke="#fff" strokeWidth="7" strokeLinecap="round" />{[[-30, -34, 12], [-6, -42, 15], [24, -32, 11]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#f0fdff" stroke="#67c7d8" strokeWidth="2.5" /><circle cx={x - 3} cy={y - 4} r="3" fill="#fff" /></g>)}</g>,
    blanket: <g><rect x="-46" y="-34" width="92" height="68" rx="8" fill="#f97316" stroke="#7c2d12" strokeWidth="4" /><path d="M -46 -12 H 46 M -46 12 H 46 M -18 -34 V 34 M 18 -34 V 34" stroke="#fde68a" strokeWidth="6" />{[-36, -18, 0, 18, 36].map(x => <path key={x} d={`M ${x} 34 v 9`} stroke="#7c2d12" strokeWidth="4" />)}</g>,
    flower: <g><path d="M 0 8 V 44" stroke="#15803d" strokeWidth="8" strokeLinecap="round" /><path d="M 2 34 q 18 -18 26 -4 q -10 14 -26 4" fill="#22c55e" stroke="#15803d" strokeWidth="3" />{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={19 * Math.sin(a * Math.PI / 180)} cy={-12 - 19 * Math.cos(a * Math.PI / 180)} r="15" fill="#a78bfa" stroke="#5b21b6" strokeWidth="3" />)}<circle cy="-12" r="12" fill="#fde047" stroke="#a16207" strokeWidth="3" /></g> }[thing];
  const p = dnd.pos('thing', at < 0 ? { x: 596, y: 396 } : { x: X[at], y: 268 }), it = dnd.item('thing'), held = dnd.held === 'thing';
  const drop = (x, y, k) => <path key={k} d={`M ${x} ${y} q 10 15 0 20 q -10 -5 0 -20 Z`} fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={262} decor={false} sun={{ x: 610, y: 62 }}>
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 0 360 Q 170 344 340 356 T 680 350 V 436 Q 510 430 340 440 T 0 438 Z" fill="#ecd9ac" /><path d="M 0 360 Q 170 344 340 356 T 680 350 V 436 Q 510 430 340 440 T 0 438 Z" fill={Art.fill.soil} opacity="0.2" />
          <path d="M 0 362 Q 170 346 340 358 T 680 352" fill="none" stroke="#c9b27e" strokeWidth="3" />
        </g>
        {friends.map(([k, st0], i) => { const st = now(st0, i), s = k === 'bunny' ? 0.94 : 1.1, top = 310 - 146 * s; return <g key={i} {...dnd.zone('friend-' + i)} style={{ cursor: dnd.picked ? 'pointer' : 'default' }}><rect x={X[i] - 98} y="92" width="196" height="226" fill="transparent" /><g style={{ pointerEvents: 'none' }}>
          {st === 'wet' && <ellipse cx={X[i]} cy="316" rx="88" ry="15" fill="#60b8ee" stroke="#2f7fb8" strokeWidth="3" />}{st === 'dirty' && <ellipse cx={X[i]} cy="316" rx="80" ry="13" fill="#7a4a22" />}{st === 'cold' && <ellipse cx={X[i]} cy="316" rx="92" ry="17" fill="#fff" stroke="#b6cfe2" strokeWidth="3" />}
          <Art.Bounce play={at === i ? drops : null} kind="hop"><Buddy kind={k} x={X[i]} y={310} size={s} mood={st === 'fine' ? (st0 === 'fine' ? 'calm' : 'happy') : 'sad'} act={at === i ? 'nod' : null} actKey={i} /></Art.Bounce>
          {st === 'wet' && [[-56, -118], [-34, -70], [30, -84], [54, -130], [-20, -152], [14, -40], [-48, -34], [58, -50]].map(([x, y], j) => drop(X[i] + x, 310 + y, j))}
          {st === 'dirty' && [[-24, -132, 13], [26, -92, 11], [-14, -52, 17], [22, -30, 12], [-38, -78, 9], [12, -150, 9], [36, -60, 8]].map(([x, y, r], j) => <path key={j} transform={`translate(${X[i] + x * s} ${310 + y * s})`} d={`M ${-r} 0 Q ${-r} ${-r} 0 ${-r * 0.8} Q ${r * 1.2} ${-r} ${r} 2 Q ${r} ${r} 0 ${r * 0.8} Q ${-r * 1.2} ${r} ${-r} 0 Z`} fill="#6b3d17" />)}
          {st === 'cold' && <g><path d={`M ${X[i] - 34} ${top + 10} q 6 -22 34 -22 q 28 0 34 22 q -14 -8 -22 2 q -12 -10 -24 0 q -10 -10 -22 -2 Z`} fill="#fff" stroke="#b6cfe2" strokeWidth="3" />{[[-78, 130], [74, 112], [-64, 210], [80, 190], [-86, 268], [66, 262]].map(([x, y], j) => <g key={j} stroke="#5d9fd0" strokeWidth="3.5" strokeLinecap="round" transform={`translate(${X[i] + x} ${y})`}><path d="M -9 0 H 9 M -4.5 -8 L 4.5 8 M 4.5 -8 L -4.5 8" /></g>)}</g>}
        </g></g>; })}
        {at < 0 && !dnd.dragging && <Art.Shadow x={596} y={436} w={110} />}
        <g {...it} style={{ ...it.style, transform: `translate(${p.x}px, ${p.y}px)`, transition: dnd.dragging ? 'none' : 'transform .25s ease-out' }}><rect x="-54" y="-52" width="108" height="104" fill="transparent" />{held && !dnd.dragging && <circle r="62" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="8 6" />}{pic}</g>
        <Art.Burst x={at < 0 ? 596 : X[at]} y={at < 0 ? 420 : 300} kind="dust" play={drops || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
