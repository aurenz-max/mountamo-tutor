function Display({ params, lumina }) {
  // Who is sleeping (preschool, age 3): action words. Three friends on three rugs, each doing one thing. The child taps
  // the one who is doing what the tutor says; a lamp swings over and lights that rug. Another tap moves the lamp. The
  // friends differ only in what they do (problem 4 also mixes the animals), so nothing but the action answers. It stands
  // in the kit's Art.Scene room at dusk; every tap wobbles the tapped friend (Art.Bounce), whoever it is.
  // params.friends: [{ does: 'sleep' | 'eat' | 'jump' | 'read' | 'wash' | 'cry', who: 'bunny' | 'bear' | 'cat' }].
  // params.ask: the action asked for.
  const W = 680, H = 440;
  const SAY = { sleep: 'sleeping', eat: 'eating a carrot', jump: 'jumping', read: 'reading a book', wash: 'washing in a tub', cry: 'crying' };
  const COAT = { bunny: '#dfe2e8', bear: '#b97f3f', cat: '#e39a34' };
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ does: 'eat' }, { does: 'sleep' }, { does: 'jump' }]).slice(0, 3).map(f => ({ does: SAY[f.does] ? f.does : 'sleep', who: COAT[f.who] ? f.who : 'bunny' }));
  const ask = params.ask || 'sleep';
  const [lit, setLit] = useState(null);
  const [taps, setTaps] = useState(0);
  const X = i => 120 + i * 220, RUG = 360;

  useEffect(() => {
    lumina.goal(lit !== null && friends[lit].does === ask);
    lumina.scene({ onTheRugs: friends.map(f => `a ${f.who} ${SAY[f.does]}`), lampShinesOn: lit === null ? 'nobody yet' : `the ${['left', 'middle', 'right'][lit]} rug` });
  }, [lit]);

  // Each action is drawn with its feet on 0,0.
  const scene = ({ who, does }) => {
    if (does === 'sleep') return <g transform="translate(16 0) scale(.92)">
      <ellipse cx="22" cy="-34" rx="66" ry="30" fill={COAT[who]} /><ellipse cx="22" cy="-34" rx="66" ry="30" fill={Art.fill.shade} /><Buddy part="head" kind={who} x={-40} y={-42} size={1.08} turn={-74} mood="sleepy" />
      <path d="M -14 -60 Q 40 -78 94 -42 L 98 -2 H -14 Z" fill="#818cf8" stroke="#3730a3" strokeWidth="2.5" /><path d="M -14 -60 Q 40 -78 94 -42 L 98 -2 H -14 Z" fill="url(#wzShade)" /><path d="M -14 -48 Q 40 -66 95 -30" fill="none" stroke="#e0e7ff" strokeWidth="7" />
      <g className="wzDream" fill="none" stroke="#475569" strokeLinecap="round" strokeLinejoin="round"><path d="M 6 -98 h 16 l -16 17 h 16" strokeWidth="5" /><path d="M 36 -126 h 22 l -22 23 h 22" strokeWidth="6" /></g>
    </g>;
    if (does === 'jump') return <g><g className="wzJump"><Buddy kind={who} x={0} y={-42} size={0.95} arms="up" mood="happy" floor={false} /></g>
      <g stroke="#94a3b8" strokeWidth="5" strokeLinecap="round"><path d="M -24 -30 V -14 M 0 -34 V -12 M 24 -30 V -14" /></g></g>;
    if (does === 'wash') return <g><Buddy part="head" kind={who} x={0} y={-104} size={1.08} />
      <path d="M -78 -66 H 78 Q 76 -4 48 -2 H -48 Q -76 -4 -78 -66 Z" fill="#f8fafc" stroke="#64748b" strokeWidth="3" /><path d="M -78 -66 H 78 Q 76 -4 48 -2 H -48 Q -76 -4 -78 -66 Z" fill="url(#wzShade)" /><rect x="-84" y="-74" width="168" height="13" rx="6" fill="#e2e8f0" stroke="#64748b" strokeWidth="2.5" />
      {[[-62, -80, 15], [-38, -86, 18], [-8, -80, 14], [20, -86, 17], [48, -82, 18], [68, -76, 11], [-24, -142, 12], [0, -150, 14], [24, -142, 11]].map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2" /><circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.22} fill="#fff" /></g>)}</g>;
    return <g><Buddy kind={who} x={0} y={0} size={1.05} mood={does === 'cry' ? 'sad' : 'calm'} act={does === 'eat' ? 'eat' : undefined} />
      {does === 'eat' && <g transform="translate(32 -84) rotate(38)"><path d="M -34 -9 L 24 -13 Q 34 0 24 13 L -34 7 Q -40 0 -34 -9 Z" fill="#f97316" stroke="#9a3412" strokeWidth="2.5" /><path d="M -14 -10 V -2 M 4 -11 V -3" stroke="#9a3412" strokeWidth="2.5" />{[-24, 0, 24].map(r => <path key={r} d="M 28 0 q 16 -8 30 0 q -14 8 -30 0" fill="#16a34a" transform={`rotate(${r} 28 0)`} />)}</g>}
      {does === 'read' && <g transform="translate(0 -44)"><path d="M 0 -14 Q -26 -30 -54 -18 V 26 Q -26 14 0 30 Q 26 14 54 26 V -18 Q 26 -30 0 -14 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="3" strokeLinejoin="round" /><path d="M 0 -14 V 30" stroke="#1e3a8a" strokeWidth="3" /><path d="M -27 -10 l 4 8 l 9 1 l -6 6 l 2 9 l -9 -4 l -9 4 l 2 -9 l -6 -6 l 9 -1 Z" fill="#fde047" /></g>}
      {does === 'cry' && [-1, 1].map(s => <path key={s} className="wzDrop" d={`M ${s * 26} -112 q 9 14 0 21 q -9 -7 0 -21 Z`} fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />)}
    </g>;
  };
  const RUGS = ['#f472b6', '#14b8a6', '#f59e0b'];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="wzShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></linearGradient>
          <linearGradient id="wzBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.9" /><stop offset="1" stopColor="#fef9c3" stopOpacity="0.25" /></linearGradient>
          <style>{`.wzJump{animation:wzJ 1.1s ease-in-out infinite}@keyframes wzJ{0%,100%{transform:translateY(8px)}50%{transform:translateY(-12px)}}.wzDream{animation:wzD 2.4s ease-in-out infinite}@keyframes wzD{0%,100%{transform:translateY(5px)}50%{transform:translateY(-5px)}}.wzDrop{animation:wzT 1.3s ease-in infinite}@keyframes wzT{0%{transform:translateY(-4px)}100%{transform:translateY(26px)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="room" time="dusk" ground={306} window={{ x: 414, y: 74, w: 74, h: 74 }}>
        <g style={{ pointerEvents: 'none' }}>
          {friends.map((_, i) => <Art.Rug key={i} x={X(i)} y={RUG} rx={102} ry={29} color={RUGS[i]} />)}
          {/* the lamp on its rail: the beam shows only over a chosen rug */}
          <rect x="60" y="10" width="560" height="8" rx="4" fill="#64748b" /><rect x="60" y="10" width="560" height="8" rx="4" fill={Art.fill.metal} opacity="0.6" />
          <g style={{ transform: `translateX(${lit === null ? 230 : X(lit)}px)`, transition: 'transform .4s ease-out' }}>
            {lit !== null && <path d={`M -26 48 H 26 L 100 ${RUG} Q 0 ${RUG + 34} -100 ${RUG} Z`} fill="url(#wzBeam)" />}
            {lit !== null && <Art.Glow x={0} y={54} r={50} color="#fde047" />}
            <path d="M 0 16 V 30" stroke="#334155" strokeWidth="6" /><path d="M -14 28 H 14 L 32 52 H -32 Z" fill="#334155" /><ellipse cy="52" rx="30" ry="6" fill={lit === null ? '#94a3b8' : '#fde047'} />
          </g>
        </g>
        {friends.map((f, i) => <g key={i} id={'friend-' + i} onClick={() => { setLit(i); setTaps(t => t + 1); }} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${RUG})`}>
          <rect x="-104" y="-240" width="208" height="266" fill="transparent" /><g style={{ pointerEvents: 'none' }}><Art.Bounce play={lit === i ? taps : 0} kind="wobble">{scene(f)}</Art.Bounce></g>
        </g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
