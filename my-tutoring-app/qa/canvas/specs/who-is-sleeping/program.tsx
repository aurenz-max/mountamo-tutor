function Display({ params, lumina }) {
  // Who is sleeping (preschool, age 3): action words. Three friends on three rugs, each doing one thing. The child taps
  // the one who is doing what the tutor says; a lamp swings over and lights that rug. Another tap moves the lamp. The
  // friends differ only in what they do (problem 4 also mixes the animals), so nothing but the action answers. It stands
  // in the kit's Art.Scene room at dusk; every tap wobbles the tapped friend (Art.Bounce), whoever it is.
  // params.friends: [{ does: 'sleep' | 'eat' | 'jump' | 'read' | 'wash' | 'cry', who: 'bunny' | 'bear' | 'cat' }].
  // params.ask: the action asked for.
  const W = 680, H = 440;
  const SAY = { sleep: 'sleeping', eat: 'eating a carrot', jump: 'jumping', read: 'reading a book', wash: 'washing in a tub', cry: 'crying' };
  const COAT = { bunny: ['#cfc4b8', '#e9b7bd', '#6b5b52'], bear: ['#8f5a2b', '#dcb887', '#4a2d14'], cat: ['#d07a35', '#f3cfa4', '#7a3410'] };
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ does: 'eat' }, { does: 'sleep' }, { does: 'jump' }]).slice(0, 3).map(f => ({ does: SAY[f.does] ? f.does : 'sleep', who: COAT[f.who] ? f.who : 'bunny' }));
  const ask = params.ask || 'sleep';
  const [lit, setLit] = useState(null);
  const [taps, setTaps] = useState(0);
  const X = i => 120 + i * 220, RUG = 360;

  useEffect(() => {
    lumina.goal(lit !== null && friends[lit].does === ask);
    lumina.scene({ onTheRugs: friends.map(f => `a ${f.who} ${SAY[f.does]}`), lampShinesOn: lit === null ? 'nobody yet' : `the ${['left', 'middle', 'right'][lit]} rug` });
  }, [lit]);

  // Soft light on a round part, and short strokes of fur round its edge.
  const lit3 = (cx, cy, rx, ry, turn) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={Art.fill.sheen} transform={turn} />;
  const tufts = (c, rx, ry, cy, n) => <g fill="none" stroke={Art.line(c)} strokeWidth="2" strokeLinecap="round" opacity="0.55">{Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); return <path key={k} d={`M ${x * rx * 0.85} ${cy + y * ry * 0.85} l ${x * 7} ${y * 7 + 3}`} />; })}</g>;
  const ears = (who, c, inner, line) => who === 'bunny' ? [-1, 1].map(s => <g key={s} transform={`rotate(${s * 12})`}><ellipse cx={s * 15} cy="-70" rx="13" ry="36" fill={c} stroke={Art.line(c)} strokeWidth="2.5" />{lit3(s * 15, -70, 13, 36)}<ellipse cx={s * 15} cy="-66" rx="6.5" ry="26" fill={inner} opacity="0.9" /></g>)
    : who === 'bear' ? [-1, 1].map(s => <g key={s}><circle cx={s * 31} cy="-34" r="16" fill={c} stroke={Art.line(c)} strokeWidth="2.5" />{lit3(s * 31, -34, 16, 16)}<circle cx={s * 31} cy="-33" r="8.5" fill={inner} /></g>)
    : [-1, 1].map(s => <g key={s}><path d={`M ${s * 10} -38 L ${s * 38} -62 L ${s * 43} -20 Z`} fill={c} stroke={Art.line(c)} strokeWidth="2.5" strokeLinejoin="round" /><path d={`M ${s * 19} -40 L ${s * 35} -54 L ${s * 38} -28 Z`} fill={inner} /></g>);
  const head = (who, eyes, mouth) => {
    const [c, inner, line] = COAT[who];
    return <g>{ears(who, c, inner, line)}<circle r="45" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><circle r="45" fill="url(#wzBall)" />{tufts(c, 45, 45, 0, 24)}{who === 'cat' && <path d="M -10 -41 l 3 14 M 0 -43 v 16 M 10 -41 l -3 14 M -42 2 l 12 2 M 42 2 l -12 2" stroke={line} strokeWidth="4" strokeLinecap="round" />}<ellipse cy="15" rx="24" ry="18" fill={who === 'bunny' ? '#eee5dc' : inner} />{lit3(0, 15, 24, 18)}{who !== 'bear' && <path d="M -20 12 l -24 -4 M -20 17 l -25 3 M 20 12 l 24 -4 M 20 17 l 25 3" stroke="#f1f5f9" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />}
      {eyes === 'shut' ? [-18, 18].map(x => <path key={x} d={`M ${x - 9} -5 Q ${x} 5 ${x + 9} -5`} fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" />)
        : [-18, 18].map(x => <g key={x}><circle cx={x} cy={eyes === 'down' ? -2 : -7} r="6.5" fill="#1c1917" /><circle cx={x + 2} cy={eyes === 'down' ? 0 : -10} r="2.2" fill="#fff" /></g>)}
      <ellipse cy="7" rx="6" ry="4.5" fill={line} /><ellipse cx="-1.5" cy="5.4" rx="2.4" ry="1.2" fill="#fff" opacity="0.6" />
      {mouth === 'open' ? <ellipse cy="22" rx="9" ry="8" fill="#7f1d1d" /> : mouth === 'sad' ? <path d="M -12 27 Q 0 14 12 27" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" /> : <path d="M -10 17 Q 0 27 10 17" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" />}
    </g>;
  };
  const body = (who, arms) => {
    const [c, inner, line] = COAT[who];
    return <g><ellipse cy="0" rx="40" ry="46" fill={c} stroke={Art.line(c)} strokeWidth="2.5" />{lit3(0, 0, 40, 46)}{tufts(c, 40, 46, 0, 22)}<ellipse cy="6" rx="23" ry="30" fill={who === 'bunny' ? '#eee5dc' : inner} />{lit3(0, 6, 23, 30)}
      {[-1, 1].map(s => <g key={s}><ellipse cx={s * 27} cy="42" rx="20" ry="12" fill={c} stroke={Art.line(c)} strokeWidth="2.5" />{lit3(s * 27, 42, 20, 12)}<path d={`M ${s * 27 - 7} 47 v 5 M ${s * 27 + 1} 48 v 6 M ${s * 27 + 9} 47 v 5`} stroke={line} strokeWidth="2" strokeLinecap="round" opacity="0.6" />{arms === 'up' ? <g><ellipse cx={s * 46} cy="-34" rx="10" ry="25" fill={c} stroke={Art.line(c)} strokeWidth="2.5" transform={`rotate(${s * 28} ${s * 46} -34)`} />{lit3(s * 46, -34, 10, 25, `rotate(${s * 28} ${s * 46} -34)`)}</g> : <g><ellipse cx={s * 32} cy="-6" rx="10" ry="23" fill={c} stroke={Art.line(c)} strokeWidth="2.5" transform={`rotate(${s * 34} ${s * 32} -6)`} />{lit3(s * 32, -6, 10, 23, `rotate(${s * 34} ${s * 32} -6)`)}</g>}</g>)}</g>;
  };
  // Each action is drawn with its feet on 0,0.
  const scene = ({ who, does }) => {
    const [c, , line] = COAT[who];
    if (does === 'sleep') return <g transform="translate(16 0) scale(.92)">
      <ellipse cx="-44" cy="-22" rx="54" ry="22" fill="#d5dcea" stroke="#fff" strokeWidth="2" /><ellipse cx="-44" cy="-22" rx="54" ry="22" fill={Art.fill.sheen} /><ellipse cx="22" cy="-34" rx="66" ry="30" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><g transform="translate(-40 -40) rotate(-74) scale(.92)">{head(who, 'shut')}</g>
      <path d="M -14 -60 Q 40 -78 94 -42 L 98 -2 H -14 Z" fill="#5f6bc4" stroke="#a5b0ff" strokeWidth="2" /><path d="M -14 -60 Q 40 -78 94 -42 L 98 -2 H -14 Z" fill="url(#wzShade)" /><path d="M 14 -66 Q 6 -36 14 -2 M 42 -66 Q 34 -36 42 -2 M 70 -57 Q 64 -30 70 -2 M -14 -26 Q 42 -42 97 -16" fill="none" stroke="#1e255c" strokeOpacity="0.55" strokeWidth="2.5" /><path d="M -14 -52 Q 40 -70 95 -34" fill="none" stroke="#dfe5fb" strokeWidth="10" /><path d="M -14 -56 Q 40 -74 94 -38" fill="none" stroke="#fff" strokeWidth="2.5" />
      <g className="wzDream" fill="none" stroke="#a9c4ee" strokeLinecap="round" strokeLinejoin="round"><path d="M 6 -98 h 16 l -16 17 h 16" strokeWidth="5" /><path d="M 36 -126 h 22 l -22 23 h 22" strokeWidth="6" /></g>
    </g>;
    if (does === 'jump') return <g><g className="wzJump"><g transform="translate(0 -96)">{body(who, 'up')}<g transform="translate(0 -68) scale(.9)">{head(who, 'open', 'open')}</g></g></g>
      <g stroke="#94a3b8" strokeWidth="5" strokeLinecap="round"><path d="M -24 -30 V -14 M 0 -34 V -12 M 24 -30 V -14" /></g></g>;
    if (does === 'wash') return <g><g transform="translate(0 -98) scale(.95)">{head(who, 'open')}</g>
      <path d="M -78 -66 H 78 Q 76 -4 48 -2 H -48 Q -76 -4 -78 -66 Z" fill="#dfe6f0" stroke="#fff" strokeWidth="2" /><path d="M -78 -66 H 78 Q 76 -4 48 -2 H -48 Q -76 -4 -78 -66 Z" fill={Art.fill.cylinder} opacity="0.45" /><path d="M -78 -66 H 78 Q 76 -4 48 -2 H -48 Q -76 -4 -78 -66 Z" fill="url(#wzShade)" /><rect x="-84" y="-74" width="168" height="13" rx="6" fill="#eef2f8" stroke="#fff" strokeWidth="1.5" /><rect x="-84" y="-74" width="168" height="13" rx="6" fill={Art.fill.shade} />{[-46, 46].map(x => <g key={x}><ellipse cx={x} cy="1" rx="10" ry="6" fill="#b98a2c" stroke="#ffdf8f" strokeWidth="1.5" /><ellipse cx={x} cy="1" rx="10" ry="6" fill={Art.fill.sheen} /></g>)}
      {[[-62, -80, 15], [-38, -86, 18], [-8, -80, 14], [20, -86, 17], [48, -82, 18], [68, -76, 11], [-24, -142, 12], [0, -150, 14], [24, -142, 11]].map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill="#dcecf8" stroke="#a9d8f5" strokeWidth="1.5" /><circle cx={x} cy={y} r={r} fill={Art.fill.sheen} /><circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.22} fill="#fff" /></g>)}</g>;
    return <g><g transform="translate(0 -52)">{body(who)}</g><g transform="translate(0 -118) scale(.95)">{head(who, does === 'read' ? 'down' : 'open', does === 'eat' ? 'open' : does === 'cry' ? 'sad' : 'smile')}</g>
      {does === 'eat' && <g transform="translate(41 -70) rotate(62)"><Drawn thing="carrot" x={0} y={0} textAnchor="middle" dominantBaseline="central" fontSize="78" /></g>}
      {does === 'read' && <g transform="translate(0 -44)"><path d="M 0 -11 Q -26 -27 -58 -15 V 31 Q -26 18 0 34 Q 26 18 58 31 V -15 Q 26 -27 0 -11 Z" fill="#1f4e9c" stroke="#8db4ff" strokeWidth="2.5" strokeLinejoin="round" /><path d="M 0 -11 Q -26 -27 -58 -15 V 31 Q -26 18 0 34 Q 26 18 58 31 V -15 Q 26 -27 0 -11 Z" fill={Art.fill.shade} /><path d="M -54 -19 Q -26 -31 0 -16 Q 26 -31 54 -19" fill="none" stroke="#f4ead2" strokeWidth="5" /><path d="M 0 -12 V 33" stroke="#0f2a5c" strokeWidth="5" /><path d="M -29 -9 l 4 8 l 9 1 l -6 6 l 2 9 l -9 -4 l -9 4 l 2 -9 l -6 -6 l 9 -1 Z" fill="#e2b53c" stroke="#ffe9a0" strokeWidth="1" /></g>}
      {does === 'cry' && [-1, 1].map(s => <path key={s} className="wzDrop" d={`M ${s * 24} -112 q 9 14 0 21 q -9 -7 0 -21 Z`} fill="#38a9e4" stroke="#bfe9ff" strokeWidth="1.5" />)}
    </g>;
  };
  const RUGS = ['#f472b6', '#14b8a6', '#f59e0b'];

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="wzBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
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
            <path d="M 0 16 V 30" stroke="#94a3b8" strokeWidth="6" /><path d="M -14 28 H 14 L 32 52 H -32 Z" fill="#3b4c69" stroke="#9db6de" strokeWidth="1.5" /><path d="M -14 28 H 14 L 32 52 H -32 Z" fill={Art.fill.cylinder} opacity="0.6" /><ellipse cy="52" rx="30" ry="6" fill={lit === null ? '#94a3b8' : '#fde047'} />
          </g>
        </g>
        {friends.map((f, i) => <g key={i} id={'friend-' + i} onClick={() => { setLit(i); setTaps(t => t + 1); }} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${RUG})`}>
          <Art.Shadow x={0} y={2} w={f.does === 'jump' ? 96 : 150} /><rect x="-104" y="-240" width="208" height="266" fill="transparent" /><g style={{ pointerEvents: 'none' }}><Art.Bounce play={lit === i ? taps : 0} kind="wobble">{scene(f)}</Art.Bounce></g>
        </g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
