function Display({ params, lumina }) {
  // Not that one (ready for kindergarten): describing words and the word "not". Three or four bears stand in a row. They
  // differ in size, shirt and hat. The child taps the bear the tutor describes and the balloon floats to it; another tap
  // moves the balloon. Any bear takes it alike.
  // params.bears: [{ size: 'big' | 'small', shirt: 'red' | 'blue' | 'green' | 'yellow', hat: true | false }] (3-4), left to
  // right. params.who: the place (0-3) of the bear described.
  const W = 680, H = 450, FEET = 392;
  const COL = { red: ['#ef4444', '#991b1b'], blue: ['#3b82f6', '#1e3a8a'], green: ['#22c55e', '#166534'], yellow: ['#facc15', '#a16207'] };
  const bears = (Array.isArray(params.bears) && params.bears.length ? params.bears : [{ size: 'big', shirt: 'red', hat: true }, { size: 'big', shirt: 'red', hat: false }, { size: 'big', shirt: 'red', hat: true }]).slice(0, 4);
  const who = Number(params.who) || 0;
  const [at, setAt] = useState(null);
  const gap = bears.length === 4 ? 160 : 206, X = i => W / 2 + (i - (bears.length - 1) / 2) * gap, K = b => (b.size === 'small' ? 0.62 : 1);

  useEffect(() => {
    lumina.goal(at === who);
    const about = b => `a ${b.size === 'small' ? 'small' : 'big'} bear, ${b.shirt} shirt, ${b.hat ? 'with a hat' : 'no hat'}`;
    lumina.scene({ bearsLeftToRight: bears.map(about), balloonIsWith: at === null ? 'nobody yet' : `bear ${at + 1} from the left` });
  }, [at]);

  const fur = '#b7791f', line = '#713f12', tan = '#e7c78f';
  const bear = b => {
    const [c, d] = COL[b.shirt] || COL.red;
    return <g transform={`scale(${K(b)})`}>
      <ellipse rx="62" ry="10" fill="#000" opacity="0.25" />
      {[-1, 1].map(s => <g key={s}><circle cx={s * 36} cy="-188" r="17" fill={fur} stroke={Art.line(fur)} strokeWidth="2.5" /><circle cx={s * 36} cy="-188" r="9" fill={tan} /><ellipse cx={s * 25} cy="-10" rx="24" ry="13" fill={fur} stroke={Art.line(fur)} strokeWidth="2.5" /><ellipse cx={s * 48} cy="-70" rx="12" ry="28" fill={c} stroke={Art.line(c)} strokeWidth="2.5" transform={`rotate(${s * -24} ${s * 48} -70)`} /></g>)}
      <path d="M -44 -14 Q -56 -96 0 -104 Q 56 -96 44 -14 Z" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><path d="M -44 -14 Q -56 -96 0 -104 Q 56 -96 44 -14 Z" fill="url(#ntShade)" />{[-72, -50, -28].map(y => <circle key={y} cy={y} r="4" fill="#fff" />)}
      <circle cy="-150" r="51" fill={fur} stroke={Art.line(fur)} strokeWidth="2.5" /><circle cy="-150" r="51" fill="url(#ntBall)" /><ellipse cy="-132" rx="26" ry="19" fill={tan} />{[-19, 19].map(x => <g key={x}><circle cx={x} cy="-157" r="6.5" fill="#1c1917" /><circle cx={x + 2} cy="-160" r="2.3" fill="#fff" /></g>)}<ellipse cy="-141" rx="8" ry="6" fill="#1c1917" /><path d="M -10 -128 Q 0 -119 10 -128" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" />
      {b.hat && <g><path d="M -27 -192 L -24 -232 H 24 L 27 -192 Z" fill="#334155" stroke="#6eaaff" strokeWidth="2.5" /><rect x="-27" y="-204" width="54" height="10" fill="#f8fafc" /><ellipse cy="-191" rx="43" ry="8" fill="#334155" stroke="#6eaaff" strokeWidth="2.5" /></g>}
    </g>;
  };
  // The balloon's string ends at the right paw of the bear that holds it.
  const hold = at === null ? { x: bears.length === 4 ? 345 : 237, y: 196 } : { x: X(at) + 56 * K(bears[at]), y: FEET - 78 * K(bears[at]) };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="ntBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
          <linearGradient id="ntShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.25" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></linearGradient>
          <linearGradient id="ntSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#ntSky)" />
          {[[180, 48], [420, 34], [610, 62]].map(([x, y]) => <g key={x} fill="#fff" opacity="0.9"><ellipse cx={x} cy={y} rx="40" ry="12" /><circle cx={x - 8} cy={y - 8} r="15" /><circle cx={x + 14} cy={y - 5} r="11" /></g>)}
          <path d="M 0 290 Q 150 240 320 280 T 680 268 V 340 H 0 Z" fill="#153423" /><path d={`M 0 326 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#153423" />
          <path d="M 0 366 H 680 V 420 H 0 Z" fill="#67462a" /><path d="M 0 366 H 680 M 0 420 H 680" stroke="#bfae8c" strokeWidth="4" />
        </g>
        {bears.map((b, i) => <g key={i} id={'bear-' + i} onClick={() => setAt(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${FEET})`}>
          <rect x={-gap / 2 + 4} y={b.size === 'small' ? -160 : -244} width={gap - 8} height={b.size === 'small' ? 176 : 260} fill="transparent" /><g style={{ pointerEvents: 'none' }}>{bear(b)}</g>
        </g>)}
        <g id="balloon" style={{ pointerEvents: 'none', transform: `translate(${hold.x}px, ${hold.y}px)`, transition: 'transform .6s ease-in-out' }}>
          <path d="M 0 0 Q -12 -50 4 -96" fill="none" stroke="#475569" strokeWidth="3" /><path d="M -4 -92 L 14 -92 L 5 -104 Z" fill="#9333ea" /><ellipse cx="5" cy="-140" rx="32" ry="39" fill="#a855f7" stroke="#b86eff" strokeWidth="2.5" /><ellipse cx="5" cy="-140" rx="32" ry="39" fill="url(#ntBall)" /><ellipse cx="-7" cy="-156" rx="6" ry="11" fill="#fff" opacity="0.7" transform="rotate(26 -7 -156)" />
        </g>
      </svg>
    </Panel>
  );
}
