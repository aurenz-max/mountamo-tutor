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

  const bear = b => {
    const [c] = COL[b.shirt] || COL.red;
    return <g transform={`scale(${K(b)})`}>
      <Buddy kind="bear" x={0} y={0} size={1.25} suit={c} />{[-76, -56, -36].map(y => <circle key={y} cy={y} r="4" fill="#fff" />)}
      {b.hat && <g transform="translate(0 8)"><path d="M -27 -192 L -24 -232 H 24 L 27 -192 Z" fill="#334155" stroke="#0f172a" strokeWidth="2.5" /><rect x="-27" y="-204" width="54" height="10" fill="#f8fafc" /><ellipse cy="-191" rx="43" ry="8" fill="#334155" stroke="#0f172a" strokeWidth="2.5" /></g>}
    </g>;
  };
  // The balloon's string ends at the right paw of the bear that holds it.
  const hold = at === null ? { x: bears.length === 4 ? 345 : 237, y: 196 } : { x: X(at) + 56 * K(bears[at]), y: FEET - 50 * K(bears[at]) };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="ntBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={300} decor={false} sun={false} clouds={3}>
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 0 366 H 680 V 420 H 0 Z" fill="#e7dcc4" /><path d="M 0 366 H 680 M 0 420 H 680" stroke="#bfae8c" strokeWidth="4" />
        </g>
        {bears.map((b, i) => <g key={i} id={'bear-' + i} onClick={() => setAt(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${FEET})`}>
          <rect x={-gap / 2 + 4} y={b.size === 'small' ? -160 : -244} width={gap - 8} height={b.size === 'small' ? 176 : 260} fill="transparent" /><g style={{ pointerEvents: 'none' }}>{bear(b)}</g>
        </g>)}
        <g id="balloon" style={{ pointerEvents: 'none', transform: `translate(${hold.x}px, ${hold.y}px)`, transition: 'transform .6s ease-in-out' }}>
          <path d="M 0 0 Q -12 -50 4 -96" fill="none" stroke="#475569" strokeWidth="3" /><path d="M -4 -92 L 14 -92 L 5 -104 Z" fill="#9333ea" /><ellipse cx="5" cy="-140" rx="32" ry="39" fill="#a855f7" stroke="#6b21a8" strokeWidth="2.5" /><ellipse cx="5" cy="-140" rx="32" ry="39" fill="url(#ntBall)" /><ellipse cx="-7" cy="-156" rx="6" ry="11" fill="#fff" opacity="0.7" transform="rotate(26 -7 -156)" />
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
