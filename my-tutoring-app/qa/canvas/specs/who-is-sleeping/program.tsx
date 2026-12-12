function Display({ params, lumina }) {
  // Who is sleeping (preschool, age 3): action words. Three friends on three rugs, each doing one thing. The child taps
  // the one who is doing what the tutor says; a lamp swings over and lights that rug. Another tap moves the lamp. The
  // friends differ only in what they do (problem 4 also mixes the animals), so nothing but the action answers.
  // params.friends: [{ does: 'sleep' | 'eat' | 'jump' | 'read' | 'wash' | 'cry', who: 'bunny' | 'bear' | 'cat' }].
  // params.ask: the action asked for.
  const W = 680, H = 440;
  const SAY = { sleep: 'sleeping', eat: 'eating a carrot', jump: 'jumping', read: 'reading a book', wash: 'washing in a tub', cry: 'crying' };
  const COAT = { bunny: ['#e7e5e4', '#fbcfe8', '#78716c'], bear: ['#b7791f', '#e7c78f', '#713f12'], cat: ['#fb923c', '#fed7aa', '#9a3412'] };
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ does: 'eat' }, { does: 'sleep' }, { does: 'jump' }]).slice(0, 3).map(f => ({ does: SAY[f.does] ? f.does : 'sleep', who: COAT[f.who] ? f.who : 'bunny' }));
  const ask = params.ask || 'sleep';
  const [lit, setLit] = useState(null);
  const X = i => 120 + i * 220, RUG = 360;

  useEffect(() => {
    lumina.goal(lit !== null && friends[lit].does === ask);
    lumina.scene({ onTheRugs: friends.map(f => `a ${f.who} ${SAY[f.does]}`), lampShinesOn: lit === null ? 'nobody yet' : `the ${['left', 'middle', 'right'][lit]} rug` });
  }, [lit]);

  const ears = (who, c, inner, line) => who === 'bunny' ? [-1, 1].map(s => <g key={s} transform={`rotate(${s * 12})`}><ellipse cx={s * 15} cy="-70" rx="13" ry="36" fill={c} stroke={line} strokeWidth="2.5" /><ellipse cx={s * 15} cy="-68" rx="6" ry="25" fill={inner} /></g>)
    : who === 'bear' ? [-1, 1].map(s => <g key={s}><circle cx={s * 31} cy="-34" r="16" fill={c} stroke={line} strokeWidth="2.5" /><circle cx={s * 31} cy="-34" r="8" fill={inner} /></g>)
    : [-1, 1].map(s => <path key={s} d={`M ${s * 10} -38 L ${s * 38} -62 L ${s * 43} -20 Z`} fill={c} stroke={line} strokeWidth="2.5" strokeLinejoin="round" />);
  const head = (who, eyes, mouth) => {
    const [c, inner, line] = COAT[who];
    return <g>{ears(who, c, inner, line)}<circle r="45" fill={c} stroke={line} strokeWidth="2.5" /><circle r="45" fill="url(#wzBall)" /><ellipse cy="15" rx="24" ry="18" fill={inner} opacity="0.85" />
      {eyes === 'shut' ? [-18, 18].map(x => <path key={x} d={`M ${x - 9} -5 Q ${x} 5 ${x + 9} -5`} fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" />)
        : [-18, 18].map(x => <g key={x}><circle cx={x} cy={eyes === 'down' ? -2 : -7} r="6.5" fill="#1c1917" /><circle cx={x + 2} cy={eyes === 'down' ? 0 : -10} r="2.2" fill="#fff" /></g>)}
      <ellipse cy="7" rx="6" ry="4.5" fill={line} />
      {mouth === 'open' ? <ellipse cy="22" rx="9" ry="8" fill="#7f1d1d" /> : mouth === 'sad' ? <path d="M -12 27 Q 0 14 12 27" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" /> : <path d="M -10 17 Q 0 27 10 17" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" />}
    </g>;
  };
  const body = (who, arms) => {
    const [c, inner, line] = COAT[who];
    return <g><ellipse cy="0" rx="40" ry="46" fill={c} stroke={line} strokeWidth="2.5" /><ellipse cy="6" rx="23" ry="30" fill={inner} />
      {[-1, 1].map(s => <g key={s}><ellipse cx={s * 27} cy="42" rx="20" ry="12" fill={c} stroke={line} strokeWidth="2.5" />{arms === 'up' ? <ellipse cx={s * 46} cy="-34" rx="10" ry="25" fill={c} stroke={line} strokeWidth="2.5" transform={`rotate(${s * 28} ${s * 46} -34)`} /> : <ellipse cx={s * 32} cy="-6" rx="10" ry="23" fill={c} stroke={line} strokeWidth="2.5" transform={`rotate(${s * 34} ${s * 32} -6)`} />}</g>)}</g>;
  };
  // Each action is drawn with its feet on 0,0.
  const scene = ({ who, does }) => {
    const [c, , line] = COAT[who];
    if (does === 'sleep') return <g transform="translate(16 0) scale(.92)">
      <ellipse cx="22" cy="-34" rx="66" ry="30" fill={c} stroke={line} strokeWidth="2.5" /><g transform="translate(-40 -40) rotate(-74) scale(.92)">{head(who, 'shut')}</g>
      <path d="M -14 -60 Q 40 -78 94 -42 L 98 -2 H -14 Z" fill="#818cf8" stroke="#3730a3" strokeWidth="2.5" /><path d="M -14 -60 Q 40 -78 94 -42 L 98 -2 H -14 Z" fill="url(#wzShade)" /><path d="M -14 -48 Q 40 -66 95 -30" fill="none" stroke="#e0e7ff" strokeWidth="7" />
      <g className="wzDream" fill="none" stroke="#475569" strokeLinecap="round" strokeLinejoin="round"><path d="M 6 -98 h 16 l -16 17 h 16" strokeWidth="5" /><path d="M 36 -126 h 22 l -22 23 h 22" strokeWidth="6" /></g>
    </g>;
    if (does === 'jump') return <g><g className="wzJump"><g transform="translate(0 -96)">{body(who, 'up')}<g transform="translate(0 -68) scale(.9)">{head(who, 'open', 'open')}</g></g></g>
      <g stroke="#94a3b8" strokeWidth="5" strokeLinecap="round"><path d="M -24 -30 V -14 M 0 -34 V -12 M 24 -30 V -14" /></g></g>;
    if (does === 'wash') return <g><g transform="translate(0 -98) scale(.95)">{head(who, 'open')}</g>
      <path d="M -78 -66 H 78 Q 76 -4 48 -2 H -48 Q -76 -4 -78 -66 Z" fill="#f8fafc" stroke="#64748b" strokeWidth="3" /><path d="M -78 -66 H 78 Q 76 -4 48 -2 H -48 Q -76 -4 -78 -66 Z" fill="url(#wzShade)" /><rect x="-84" y="-74" width="168" height="13" rx="6" fill="#e2e8f0" stroke="#64748b" strokeWidth="2.5" />
      {[[-62, -80, 15], [-38, -86, 18], [-8, -80, 14], [20, -86, 17], [48, -82, 18], [68, -76, 11], [-24, -142, 12], [0, -150, 14], [24, -142, 11]].map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2" /><circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.22} fill="#fff" /></g>)}</g>;
    return <g><g transform="translate(0 -52)">{body(who)}</g><g transform="translate(0 -118) scale(.95)">{head(who, does === 'read' ? 'down' : 'open', does === 'eat' ? 'open' : does === 'cry' ? 'sad' : 'smile')}</g>
      {does === 'eat' && <g transform="translate(26 -80) rotate(38)"><path d="M -34 -9 L 24 -13 Q 34 0 24 13 L -34 7 Q -40 0 -34 -9 Z" fill="#f97316" stroke="#9a3412" strokeWidth="2.5" /><path d="M -14 -10 V -2 M 4 -11 V -3" stroke="#9a3412" strokeWidth="2.5" />{[-24, 0, 24].map(r => <path key={r} d="M 28 0 q 16 -8 30 0 q -14 8 -30 0" fill="#16a34a" transform={`rotate(${r} 28 0)`} />)}</g>}
      {does === 'read' && <g transform="translate(0 -44)"><path d="M 0 -14 Q -26 -30 -54 -18 V 26 Q -26 14 0 30 Q 26 14 54 26 V -18 Q 26 -30 0 -14 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="3" strokeLinejoin="round" /><path d="M 0 -14 V 30" stroke="#1e3a8a" strokeWidth="3" /><path d="M -27 -10 l 4 8 l 9 1 l -6 6 l 2 9 l -9 -4 l -9 4 l 2 -9 l -6 -6 l 9 -1 Z" fill="#fde047" /></g>}
      {does === 'cry' && [-1, 1].map(s => <path key={s} className="wzDrop" d={`M ${s * 24} -112 q 9 14 0 21 q -9 -7 0 -21 Z`} fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />)}
    </g>;
  };
  const RUGS = ['#f472b6', '#14b8a6', '#f59e0b'];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="wzBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
          <linearGradient id="wzShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></linearGradient>
          <linearGradient id="wzWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c7d2fe" /><stop offset="1" stopColor="#dbe4ff" /></linearGradient>
          <linearGradient id="wzBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef9c3" stopOpacity="0.9" /><stop offset="1" stopColor="#fef9c3" stopOpacity="0.25" /></linearGradient>
          <style>{`.wzJump{animation:wzJ 1.1s ease-in-out infinite}@keyframes wzJ{0%,100%{transform:translateY(8px)}50%{transform:translateY(-12px)}}.wzDream{animation:wzD 2.4s ease-in-out infinite}@keyframes wzD{0%,100%{transform:translateY(5px)}50%{transform:translateY(-5px)}}.wzDrop{animation:wzT 1.3s ease-in infinite}@keyframes wzT{0%{transform:translateY(-4px)}100%{transform:translateY(26px)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#wzWall)" />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i * 60 + 22} cy={(i % 2) * 60 + 74} r="7" fill="#fff" opacity="0.45" />)}
          <rect y="296" width={W} height="12" fill="#f8fafc" />
          <path d={`M 0 306 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#b98a5a" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 85} 306 L ${(i - 4) * 130 + 340} ${H}`} stroke="#6b3f1a" strokeOpacity="0.35" strokeWidth="2" />)}
          {friends.map((_, i) => <g key={i}><ellipse cx={X(i)} cy={RUG + 4} rx="104" ry="30" fill="#000" opacity="0.18" /><ellipse cx={X(i)} cy={RUG} rx="102" ry="29" fill={RUGS[i]} /><ellipse cx={X(i)} cy={RUG} rx="84" ry="22" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="4" /></g>)}
          {/* the lamp on its rail: the beam shows only over a chosen rug */}
          <rect x="60" y="10" width="560" height="8" rx="4" fill="#64748b" />
          <g style={{ transform: `translateX(${lit === null ? 230 : X(lit)}px)`, transition: 'transform .4s ease-out' }}>
            {lit !== null && <path d={`M -26 48 H 26 L 100 ${RUG} Q 0 ${RUG + 34} -100 ${RUG} Z`} fill="url(#wzBeam)" />}
            <path d="M 0 16 V 30" stroke="#334155" strokeWidth="6" /><path d="M -14 28 H 14 L 32 52 H -32 Z" fill="#334155" /><ellipse cy="52" rx="30" ry="6" fill={lit === null ? '#94a3b8' : '#fde047'} />
          </g>
        </g>
        {friends.map((f, i) => <g key={i} id={'friend-' + i} onClick={() => setLit(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${RUG})`}>
          <rect x="-104" y="-240" width="208" height="266" fill="transparent" /><g style={{ pointerEvents: 'none' }}>{scene(f)}</g>
        </g>)}
      </svg>
    </Panel>
  );
}
