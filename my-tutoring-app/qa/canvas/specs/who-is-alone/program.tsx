function Display({ params, lumina }) {
  // Who is alone? (preschool, age 3): notice the one who has nobody. Friends are in three places in the park, some
  // together and one alone. The child brings the ball to one of the places (drag it, or tap the ball and then the place).
  // Whoever gets the ball jumps, wherever it goes, and it can be taken somewhere else.
  // params.groups: 3 lists of Buddy kinds, left to right; a kind ending in ':zzz' is asleep. params.alone: the place of the
  // one that is meant, from 0. params.sky: 'day' | 'evening'.
  const W = 680, H = 460, groups = (Array.isArray(params.groups) && params.groups.length ? params.groups : [['bear', 'cat'], ['bunny'], ['dog', 'frog']]).slice(0, 3);
  const svgRef = useRef(null), X = [122, 340, 558], evening = params.sky === 'evening';
  const dnd = useDragDrop({ svgRef, zones: Object.fromEntries(groups.map((_, i) => ['place-' + i, { x: X[i] - 100, y: 130, w: 200, h: 190 }])), reach: 40, onDrop: (_, z) => { if (z) playSound('boing'); } });
  const z = dnd.at.ball, at = z ? Number(z.slice(6)) : -1, [n, setN] = useState(0);
  const who = g => g.map(k => (k.endsWith(':zzz') ? `${k.slice(0, -4)}, asleep` : k)).join(' and ');

  useEffect(() => { setN(v => v + 1); lumina.goal(at >= 0 && at === Number(params.alone)); lumina.scene({ placesFromTheLeft: groups.map(who), ballIs: at < 0 ? 'on the path' : `with ${who(groups[at])}` }); }, [dnd.at]);

  const p = dnd.pos('ball', at < 0 ? { x: 600, y: 402 } : { x: X[at], y: 316 }), it = dnd.item('ball'), held = dnd.held === 'ball';

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="waSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={evening ? '#8f86c9' : '#8fd0f5'} /><stop offset="1" stopColor={evening ? '#f7c6a4' : '#eef9ff'} /></linearGradient><radialGradient id="waLeaf" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#97d36f" /><stop offset="1" stopColor="#46953f" /></radialGradient><radialGradient id="waBall" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#dbe4f0" /></radialGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#waSky)" />{evening ? <circle cx="341" cy="84" r="34" fill="#fbbf6b" /> : <path d="M 210 72 q -4 -24 20 -22 q 8 -24 32 -14 q 26 -6 28 18 q 20 2 14 18 Z" fill="#fff" />}
          {[[232, 130], [450, 124]].map(([x, y]) => <g key={x}><path d={`M ${x - 9} ${y + 30} L ${x - 13} 218 H ${x + 13} L ${x + 9} ${y + 30} Z`} fill="#8a5426" /><circle cx={x} cy={y} r="46" fill="url(#waLeaf)" stroke="#3a7d34" strokeWidth="3" /></g>)}
          <path d={`M 0 212 Q 170 194 340 208 T ${W} 204 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#8ecb6c" /><path d="M 0 372 Q 170 354 340 368 T 680 362 V 436 Q 510 428 340 440 T 0 438 Z" fill="#ecd9ac" />
        </g>
        {groups.map((g, i) => <g key={i} {...dnd.zone('place-' + i)} style={{ cursor: dnd.picked ? 'pointer' : 'default' }}><rect x={X[i] - 100} y="130" width="200" height="190" fill="transparent" /><ellipse cx={X[i]} cy="298" rx="98" ry="27" fill={['#f9a8c0', '#a9c4f5', '#fcd58a'][i]} stroke="#fff" strokeWidth="5" />
          <g style={{ pointerEvents: 'none' }}>{g.map((k, j) => { const asleep = k.endsWith(':zzz'); return <Buddy key={j} kind={asleep ? k.slice(0, -4) : k} x={X[i] + (j - (g.length - 1) / 2) * (g.length > 2 ? 62 : 84)} y={296} size={g.length > 2 ? 0.66 : 0.8} mood={asleep ? 'sleepy' : g.length > 1 ? 'happy' : 'calm'} act={asleep ? 'sleep' : at === i ? 'jump' : null} actKey={n} />; })}</g></g>)}
        <g {...it} style={{ ...it.style, transform: `translate(${p.x}px, ${p.y}px)`, transition: dnd.dragging ? 'none' : 'transform .3s ease-out' }}><circle r="44" fill="transparent" /><ellipse cy="32" rx="28" ry="6" fill="#000" opacity="0.2" /><circle r="33" fill="url(#waBall)" stroke="#334155" strokeWidth="3" /><path d="M -31 -11 Q 0 -27 31 -11 Q 36 4 29 16 Q 0 2 -29 16 Q -36 4 -31 -11 Z" fill="#ef4444" stroke="#334155" strokeWidth="2.5" /><path d="M -19 -20 q 6 -6 14 -7" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />{held && !dnd.dragging && <circle r="42" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="8 6" />}</g>
      </svg>
    </Panel>
  );
}
