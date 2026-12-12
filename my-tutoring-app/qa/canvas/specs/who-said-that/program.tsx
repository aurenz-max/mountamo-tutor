function Display({ params, lumina }) {
  // Who said that (preschool, age 3). A barn yard with a hay stage. The tutor makes a sound; the child taps who makes it,
  // and that one jumps onto the stage. Another tap sends a different one up. Every one jumps the same way: Check judges.
  // params.who: three of the WHO keys, left to right. params.sound: the key whose sound the ask makes.
  // params.place: 'farm' | 'room' (the second place is for things that make a sound and are not animals).
  const W = 680, H = 440, GROUND = 250;
  const WHO = {
    cow: ['🐄', 'cow'], duck: ['🦆', 'duck'], cat: ['🐈', 'cat'], dog: ['🐕', 'dog'], sheep: ['🐑', 'sheep'], pig: ['🐖', 'pig'],
    lion: ['🦁', 'lion'], train: ['🚂', 'train'], drum: ['🥁', 'drum'], bell: ['🔔', 'bell'], frog: ['🐸', 'frog'],
  };
  const who = (Array.isArray(params.who) && params.who.length ? params.who : ['cow', 'duck', 'cat']).filter(k => WHO[k]).slice(0, 3);
  const sound = params.sound || who[0];
  const room = params.place === 'room';
  const [up, setUp] = useState(null);
  const [hops, setHops] = useState(0);

  useEffect(() => {
    lumina.goal(up !== null && who[up] === sound);
    lumina.scene({ inTheYard: who.filter((k, i) => i !== up).map(k => WHO[k][1]), onTheStage: up === null ? 'nobody yet' : WHO[who[up]][1] });
  }, [up]);

  const tap = i => { setUp(i); setHops(n => n + 1); };
  const home = i => ({ x: W / 2 + (i - (who.length - 1) / 2) * 200, y: 350 });
  const stage = { x: W / 2, y: 168 };
  const straw = [[-86, 12], [-60, 34], [-34, 8], [-10, 40], [16, 14], [40, 36], [66, 10], [88, 30]];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="wsShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <linearGradient id="wsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={room ? '#fde9c8' : '#7dd3fc'} /><stop offset="1" stopColor={room ? '#f9d9a6' : '#e0f2fe'} /></linearGradient>
          <linearGradient id="wsGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={room ? '#c08552' : '#84cc16'} /><stop offset="1" stopColor={room ? '#8a5426' : '#3f7d0c'} /></linearGradient>
          <style>{`.wsHop{animation:wsHop .5s ease-out}@keyframes wsHop{0%{transform:translateY(40px)}45%{transform:translateY(-34px)}75%{transform:translateY(0)}88%{transform:translateY(-8px)}100%{transform:translateY(0)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#wsSky)" />
          {room ? <g>
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 70 + 16} width="32" height={GROUND} fill="#f5c98a" opacity="0.28" />)}
            <rect x="48" y="40" width="128" height="104" rx="6" fill="#fff" /><rect x="58" y="50" width="108" height="84" fill="#93c5fd" /><circle cx="134" cy="74" r="12" fill="#fde047" /><path d="M 112 50 V 134 M 58 92 H 166" stroke="#fff" strokeWidth="5" />
            <rect x="504" y="120" width="132" height="10" rx="2" fill="#b5763a" />{[[514, 40, '#ef4444'], [530, 50, '#3b82f6'], [546, 36, '#f59e0b'], [562, 46, '#10b981']].map(([x, h, c]) => <rect key={x} x={x} y={120 - h} width="14" height={h} rx="2" fill={c} />)}
          </g> : <g>
            <circle cx="612" cy="52" r="26" fill="#fde047" /><path d="M 0 250 V 206 Q 120 150 250 204 T 500 196 T 680 204 V 250 Z" fill="#a3d65c" />
            {[[300, 44], [470, 66]].map(([x, y]) => <g key={x} fill="#fff" opacity="0.9"><circle cx={x} cy={y} r="15" /><circle cx={x + 20} cy={y - 7} r="19" /><circle cx={x + 42} cy={y} r="14" /></g>)}
            {/* the barn: side, roof, loft window and doors */}
            <path d="M 36 252 V 116 L 104 58 L 172 116 V 252 Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="3" /><path d="M 36 252 V 116 L 104 58 L 172 116 V 252 Z" fill="url(#wsShade)" />
            <path d="M 24 124 L 104 54 L 184 124" fill="none" stroke="#f8fafc" strokeWidth="9" strokeLinejoin="round" />
            <rect x="88" y="100" width="32" height="30" fill="#451a03" stroke="#f8fafc" strokeWidth="4" /><rect x="68" y="170" width="72" height="82" fill="#7f1d1d" stroke="#f8fafc" strokeWidth="5" /><path d="M 68 170 L 140 252 M 140 170 L 68 252" stroke="#f8fafc" strokeWidth="5" />
            {Array.from({ length: 6 }, (_, i) => <g key={i}><rect x={492 + i * 34} y="200" width="9" height="54" rx="3" fill="#f8fafc" /></g>)}<rect x="484" y="212" width="196" height="8" fill="#f8fafc" /><rect x="484" y="232" width="196" height="8" fill="#e2e8f0" />
          </g>}
          <path d={`M 0 ${GROUND} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#wsGround)" />
          {!room && Array.from({ length: 14 }, (_, i) => <path key={i} d={`M ${24 + i * 50} ${290 + (i % 3) * 56} l -5 -13 m 5 13 l 0 -16 m 0 16 l 5 -13`} stroke="#365314" strokeOpacity="0.5" strokeWidth="2.5" fill="none" />)}
        </g>
        {/* the stage: one hay bale, or a round rug box in the room */}
        <g id="stage" style={{ pointerEvents: 'none' }}>
          <ellipse cx={W / 2} cy="286" rx="132" ry="13" fill="#000" opacity="0.28" />
          <path d="M 222 226 L 242 206 H 478 L 458 226 Z" fill={room ? '#c4b5fd' : '#fde68a'} /><path d="M 458 226 L 478 206 V 264 L 458 284 Z" fill={room ? '#5b21b6' : '#b7791f'} />
          <rect x="222" y="226" width="236" height="58" fill={room ? '#8b5cf6' : '#eab308'} /><rect x="222" y="226" width="236" height="58" fill="url(#wsShade)" />
          {!room && straw.map(([x, y]) => <path key={x} d={`M ${340 + x} ${232 + y} l 22 5`} stroke="#a16207" strokeWidth="2.5" />)}
          {[270, 410].map(x => <rect key={x} x={x - 5} y="226" width="10" height="58" fill={room ? '#ddd6fe' : '#92400e'} opacity="0.75" />)}
        </g>
        {who.map((k, i) => {
          const on = up === i, p = on ? stage : home(i);
          return <g key={k} id={'who-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .35s ease-out' }}>
            <circle r="66" fill="transparent" />
            {!on && <ellipse cy="52" rx="50" ry="10" fill="#000" opacity="0.28" />}
            <g key={on ? 'u' + hops : 'd'} className={on ? 'wsHop' : ''}><text y="2" textAnchor="middle" dominantBaseline="central" fontSize="108" style={{ pointerEvents: 'none' }}>{WHO[k][0]}</text></g>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
