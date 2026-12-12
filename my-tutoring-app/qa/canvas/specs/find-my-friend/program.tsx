function Display({ params, lumina }) {
  // Find my friend (preschool, age 4): hold two or three things in mind while looking. Four friends stand in a park; they
  // differ in who they are, the hat they wear and whether they hold a balloon. The tutor says who is meant. The child
  // taps a friend, who steps forward and waves, whoever it is; another tap calls another one.
  // params.friends: 3-4 of { kind: a Buddy kind, hat: 'red' | 'blue' | 'green' | 'yellow' (or none), balloon: true },
  // left to right. params.who: the place of the one that is meant, from 0.
  const W = 680, H = 450, friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ kind: 'cat', hat: 'red' }, { kind: 'dog', hat: 'red' }]).slice(0, 4);
  const [pick, setPick] = useState(-1);
  const name = f => `${f.kind}, ${f.hat ? f.hat + ' hat' : 'no hat'}, ${f.balloon ? 'balloon' : 'no balloon'}`;

  useEffect(() => { lumina.goal(pick === Number(params.who)); lumina.scene({ friendsFromTheLeft: friends.map(name), steppedForward: pick < 0 ? 'nobody yet' : name(friends[pick]) }); }, [pick]);

  const call = i => { setPick(i); playSound('boing'); };
  const COL = { red: ['#ef4444', '#7f1d1d'], blue: ['#3b82f6', '#1e3a8a'], green: ['#22c55e', '#14532d'], yellow: ['#facc15', '#854d0e'] };
  const order = friends.map((_, i) => i).sort((a, b) => (a === pick ? 1 : 0) - (b === pick ? 1 : 0));

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="ffSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0f5" /><stop offset="1" stopColor="#eef9ff" /></linearGradient><radialGradient id="ffLeaf" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#97d36f" /><stop offset="1" stopColor="#46953f" /></radialGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#ffSky)" /><path d="M 240 62 q -4 -24 20 -22 q 8 -24 32 -14 q 26 -6 28 18 q 20 2 14 18 Z" fill="#fff" />
          {[[28, 170], [652, 164]].map(([x, y]) => <g key={x}><rect x={x - 9} y={y + 20} width="18" height="70" fill="#8a5426" /><circle cx={x} cy={y} r="50" fill="url(#ffLeaf)" stroke="#3a7d34" strokeWidth="3" /></g>)}
          <path d={`M 0 244 Q 170 220 340 240 T ${W} 234 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#8ecb6c" /><path d="M 0 342 Q 170 324 340 340 T 680 334 V 404 Q 510 398 340 410 T 0 408 Z" fill="#e8cf9c" />{[[70, 432], [210, 428], [400, 434], [600, 428]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="8" fill="#f9a8d4" /><circle cx={x} cy={y} r="3.5" fill="#fde047" /></g>)}
        </g>
        {order.map(i => { const f = friends[i], on = pick === i, [c, d] = COL[f.hat] || COL.red; return <g key={i} id={'friend-' + i} onClick={() => call(i)} style={{ cursor: 'pointer', transform: `translate(${W / 2 + (i - (friends.length - 1) / 2) * 164}px, ${on ? 424 : 356}px)`, transition: 'transform .35s ease-out' }}>
          <rect x="-76" y="-236" width="152" height="244" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}>{f.balloon && <g><path d="M 38 -56 Q 62 -120 52 -158" fill="none" stroke="#475569" strokeWidth="3" /><ellipse cx="52" cy="-188" rx="25" ry="30" fill="#c084fc" stroke="#6b21a8" strokeWidth="3.5" /><ellipse cx="43" cy="-199" rx="6" ry="9" fill="#fff" opacity="0.65" /><path d="M 46 -156 L 52 -164 L 58 -156 Z" fill="#c084fc" stroke="#6b21a8" strokeWidth="3" strokeLinejoin="round" /></g>}
            <Buddy kind={f.kind} x={0} y={0} size={0.94} mood={on ? 'happy' : 'calm'} act={on && !f.balloon ? 'wave' : null} actKey={pick} />
            {f.hat && <g transform={`translate(0 ${f.kind === 'bunny' ? -132 : -134})`} stroke={d} strokeWidth="3.5" strokeLinejoin="round"><path d="M -25 -2 L -27 -40 H 27 L 25 -2 Z" fill={c} /><ellipse cy="-40" rx="27" ry="6" fill={c} /><path d="M -26 -18 Q 0 -11 26 -18 L 25 -6 Q 0 1 -25 -6 Z" fill="#fff" strokeWidth="2" /><ellipse cy="0" rx="42" ry="9" fill={c} /></g>}</g></g>; })}
      </svg>
    </Panel>
  );
}
