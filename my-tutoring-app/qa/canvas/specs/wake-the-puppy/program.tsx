function Display({ params, lumina }) {
  // Wake the puppy (preschool, age 3): tap the one that is named. Two or three things lie on cushions: sleeping animals,
  // a ball, a shoe. The child taps one. A tapped animal opens its eyes and sits up, a tapped toy hops, and whoever was
  // awake before lies down again. Nothing says which one was meant.
  // params.on: 2-3 of { kind: 'puppy' | 'kitty' | 'bunny' | 'ball' | 'shoe', cushion: 'red' | 'blue' | 'yellow' | 'green' },
  // left to right. params.wake: the place of the one to wake, from 0.
  const W = 680, H = 440;
  const on = (Array.isArray(params.on) && params.on.length ? params.on : [{ kind: 'puppy', cushion: 'blue' }, { kind: 'ball', cushion: 'red' }]).slice(0, 3);
  const [up, setUp] = useState(null);
  const X = i => W / 2 + (i - (on.length - 1) / 2) * 210, Y = 300;
  const CUSH = { red: ['#f87171', '#991b1b'], blue: ['#60a5fa', '#1e40af'], yellow: ['#fcd34d', '#a16207'], green: ['#4ade80', '#166534'] };
  const FUR = { puppy: ['#d19a5b', '#7a4a1e'], kitty: ['#a8b2c1', '#475569'], bunny: ['#f8fafc', '#94a3b8'] };

  useEffect(() => { lumina.goal(up === Number(params.wake)); lumina.scene({ onTheCushions: on.map(o => `${o.kind} on the ${o.cushion} cushion`), tapped: up === null ? 'nothing yet' : on[up].kind, ...(up !== null && FUR[on[up].kind] ? { awake: on[up].kind } : {}) }); }, [up]);

  const animal = (kind, awake) => { const [c, d] = FUR[kind]; return <g style={{ transform: awake ? 'translate(0px, -26px)' : 'translate(0px, 0px)', transition: 'transform .35s cubic-bezier(.4,1.6,.6,1)' }} stroke={d} strokeWidth="3.5" strokeLinejoin="round">
    {awake && [-8, 14, 56, 76].map((x, k) => <path key={x} d={`M ${x - 8} 16 V 50 q 0 8 8 8 q 8 0 8 -8 V 16 Z`} fill={k % 2 ? c : d} />)}<ellipse cx="34" cy="2" rx="58" ry="34" fill={c} /><path d={kind === 'bunny' ? 'M 88 -8 a 13 13 0 1 1 2 18 Z' : awake ? 'M 84 -4 Q 112 -20 102 -56' : 'M 84 8 Q 112 26 72 34'} fill={kind === 'bunny' ? c : 'none'} stroke={kind === 'bunny' ? d : d} strokeWidth={kind === 'bunny' ? 3.5 : 15} strokeLinecap="round" />
    {kind !== 'bunny' && <path d={awake ? 'M 84 -4 Q 112 -20 102 -56' : 'M 84 8 Q 112 26 72 34'} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round" />}
    <g style={{ transform: awake ? 'translate(-34px, -40px)' : 'translate(-40px, -8px) rotate(-6deg)', transition: 'transform .35s ease-out' }}>
      {kind === 'bunny' && [-1, 1].map(s => <g key={s} transform={`translate(${s * 17} -32) rotate(${awake ? s * 8 : s * 62})`}><ellipse cy="-28" rx="12" ry="34" fill={c} /><ellipse cy="-26" rx="5" ry="23" fill="#fbcfe8" stroke="none" /></g>)}{kind === 'kitty' && [-1, 1].map(s => <path key={s} d={`M ${s * 14} -34 L ${s * 40} -60 L ${s * 42} -16 Z`} fill={c} />)}
      <circle r="44" fill={c} />{kind === 'puppy' && [-1, 1].map(s => <path key={s} d={`M ${s * 26} -32 Q ${s * 64} -34 ${s * 58} 18 Q ${s * 44} 26 ${s * 36} -4 Z`} fill={d} />)}<ellipse cy="16" rx="23" ry="17" fill="#fff" stroke="none" opacity="0.85" />
      {[-17, 17].map(x => (awake ? <g key={x} stroke="none"><circle cx={x} cy="-6" r="7.5" fill="#1c1917" /><circle cx={x + 2.5} cy="-9" r="2.6" fill="#fff" /></g> : <path key={x} d={`M ${x - 8} -5 q 8 8 16 0`} fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" />))}
      <ellipse cy="9" rx="7.5" ry="5.5" fill={kind === 'puppy' ? '#1c1917' : '#ec7aa5'} stroke="none" />{awake ? <path d="M -11 18 Q 0 34 11 18 Z" fill="#b91c1c" stroke="#1c1917" strokeWidth="2.5" /> : <path d="M -7 20 Q 0 25 7 20" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />}{kind === 'kitty' && [-1, 1].map(s => <path key={s} d={`M ${s * 22} 10 h ${s * 24} M ${s * 22} 17 l ${s * 23} 6`} strokeWidth="2.5" strokeLinecap="round" />)}</g>
    {!awake && <path d="M 50 -62 h 16 l -16 17 h 16 M 76 -88 h 12 l -12 13 h 12" fill="none" stroke="#e0e7ff" strokeWidth="5" strokeLinecap="round" />}</g>; };
  const toy = (kind, hop) => <g style={{ transform: hop ? 'translate(0px, -34px) rotate(14deg)' : 'none', transition: 'transform .3s cubic-bezier(.4,1.8,.6,1)' }}>{kind === 'ball' ? <g transform="translate(0 -12)"><circle r="47" fill="#f472b6" stroke="#831843" strokeWidth="3.5" /><path d="M -45 -12 Q 0 12 45 -12 L 43 18 Q 0 40 -43 18 Z" fill="#fef08a" stroke="#831843" strokeWidth="3" /><ellipse cx="-15" cy="-26" rx="13" ry="7" fill="#fff" opacity="0.6" transform="rotate(-24 -15 -26)" /></g> : <text y="-8" textAnchor="middle" dominantBaseline="central" fontSize="100">👟</text>}</g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="wpWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5561a8" /><stop offset="1" stopColor="#8a93cc" /></linearGradient><linearGradient id="wpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f9a66c" /><stop offset="1" stopColor="#fde7b0" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#wpWall)" />{Array.from({ length: 24 }, (_, i) => <path key={i} transform={`translate(${(i % 8) * 88 + (Math.floor(i / 8) % 2 ? 60 : 24)} ${Math.floor(i / 8) * 84 + 30})`} d="M 0 -6 L 2 -2 L 6 0 L 2 2 L 0 6 L -2 2 L -6 0 L -2 -2 Z" fill="#fff" opacity="0.35" />)}
          <rect x="272" y="22" width="136" height="104" rx="8" fill="url(#wpSky)" stroke="#fff" strokeWidth="9" /><circle cx="340" cy="106" r="23" fill="#fb923c" /><path d="M 276 110 Q 310 92 340 108 T 404 106 V 122 H 276 Z" fill="#7fb069" /><path d="M 340 24 V 124" stroke="#fff" strokeWidth="6" />
          <path d={`M 0 268 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#b98558" /><rect y="262" width={W} height="10" fill="#f8fafc" /><ellipse cx="340" cy="366" rx="326" ry="58" fill="#e9d5f5" /><ellipse cx="340" cy="366" rx="306" ry="48" fill="none" stroke="#c9a6e4" strokeWidth="5" strokeDasharray="16 12" />
        </g>
        {on.map((o, i) => { const [c, d] = CUSH[o.cushion] || CUSH.blue; return <g key={i} id={'on-' + i} onClick={() => setUp(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${Y})`}><rect x="-98" y="-100" width="196" height="172" fill="transparent" /><ellipse cy="60" rx="98" ry="12" fill="#000" opacity="0.2" /><path d="M -88 30 Q -108 60 -78 62 Q 0 72 78 62 Q 108 60 88 30 Q 60 12 0 12 Q -60 12 -88 30 Z" fill={c} stroke={d} strokeWidth="4" strokeLinejoin="round" /><path d="M -74 34 Q 0 18 74 34" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.45" />{FUR[o.kind] ? animal(o.kind, up === i) : toy(o.kind, up === i)}</g>; })}
      </svg>
    </Panel>
  );
}
