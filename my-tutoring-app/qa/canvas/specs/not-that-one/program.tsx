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

  const fur = '#8f5a2b', tan = '#dcb887';
  // Short strokes of fur round a shape's lower edge.
  const tufts = (rx, ry, cy, n) => <g fill="none" stroke="#c98f55" strokeWidth="2" strokeLinecap="round" opacity="0.75">{Array.from({ length: n }, (_, k) => { const a = (k + 0.5) / n * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); return <path key={k} d={`M ${x * rx * 0.86} ${cy + y * ry * 0.86} l ${x * 7} ${y * 7 + 3}`} />; })}</g>;
  const bear = b => {
    const [c, d] = COL[b.shirt] || COL.red;
    return <g transform={`scale(${K(b)})`}>
      <Art.Shadow x={0} y={2} w={150} />
      {[-1, 1].map(s => <g key={s}><circle cx={s * 36} cy="-188" r="17" fill={fur} stroke={Art.line(fur)} strokeWidth="2.5" /><circle cx={s * 36} cy="-188" r="17" fill={Art.fill.sheen} /><circle cx={s * 36} cy="-187" r="9" fill={tan} /><ellipse cx={s * 25} cy="-10" rx="24" ry="13" fill={fur} stroke={Art.line(fur)} strokeWidth="2.5" /><ellipse cx={s * 25} cy="-10" rx="24" ry="13" fill={Art.fill.sheen} /><circle cx={s * 58} cy="-46" r="11" fill={fur} stroke={Art.line(fur)} strokeWidth="2" /><circle cx={s * 58} cy="-46" r="11" fill={Art.fill.sheen} /><ellipse cx={s * 48} cy="-70" rx="12" ry="28" fill={c} stroke={Art.line(c)} strokeWidth="2.5" transform={`rotate(${s * -24} ${s * 48} -70)`} /><ellipse cx={s * 48} cy="-70" rx="12" ry="28" fill={Art.fill.sheen} transform={`rotate(${s * -24} ${s * 48} -70)`} /></g>)}
      <path d="M -44 -14 Q -56 -96 0 -104 Q 56 -96 44 -14 Z" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><path d="M -44 -14 Q -56 -96 0 -104 Q 56 -96 44 -14 Z" fill="url(#ntShade)" /><path d="M -41 -60 q 8 22 0 42 M 41 -60 q -8 22 0 42 M -20 -30 q 4 8 2 15 M 22 -30 q -4 8 -2 15" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="3" strokeLinecap="round" /><path d="M 0 -96 V -15" stroke="#000" strokeOpacity="0.25" strokeWidth="2" /><path d="M -45 -20 Q 0 -10 45 -20" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 4" />{[-72, -50, -28].map(y => <g key={y}><circle cy={y} r="4.5" fill="#f8fafc" /><circle cy={y} r="4.5" fill={Art.fill.sheen} /></g>)}<path d="M -26 -98 L -6 -84 L 0 -96 L 6 -84 L 26 -98 Q 0 -108 -26 -98 Z" fill={c} stroke={Art.line(c)} strokeWidth="2" strokeLinejoin="round" />
      <circle cy="-150" r="51" fill={fur} stroke={Art.line(fur)} strokeWidth="2.5" /><circle cy="-150" r="51" fill="url(#ntBall)" />{tufts(51, 51, -150, 26)}<ellipse cy="-132" rx="26" ry="19" fill={tan} /><ellipse cy="-132" rx="26" ry="19" fill={Art.fill.sheen} />{[-19, 19].map(x => <g key={x}><circle cx={x} cy="-157" r="6.5" fill="#1c1917" /><circle cx={x + 2} cy="-160" r="2.3" fill="#fff" /></g>)}<ellipse cy="-141" rx="8" ry="6" fill="#1c1917" /><ellipse cx="-2" cy="-143.5" rx="3" ry="1.6" fill="#fff" opacity="0.7" /><path d="M -10 -128 Q 0 -119 10 -128" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" />
      {b.hat && <g><path d="M -27 -192 L -24 -232 H 24 L 27 -192 Z" fill="#2c3950" stroke="#8fb4ee" strokeWidth="2" /><path d="M -27 -192 L -24 -232 H 24 L 27 -192 Z" fill={Art.fill.cylinder} opacity="0.6" /><ellipse cy="-232" rx="24" ry="4.5" fill="#46587a" stroke="#8fb4ee" strokeWidth="1.5" /><rect x="-27" y="-204" width="54" height="10" fill="#f8fafc" /><ellipse cy="-191" rx="43" ry="8" fill="#2c3950" stroke="#8fb4ee" strokeWidth="2" /><path d="M -34 -194 Q 0 -200 26 -195" fill="none" stroke="#c4d8f8" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" /></g>}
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
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={326} sun={false} clouds={1} life={false} decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the path they stand on: trodden earth with a few stones */}
          <path d="M 0 364 Q 170 358 340 364 T 680 363 V 420 Q 510 427 340 420 T 0 422 Z" fill="#6a4a2d" /><path d="M 0 364 Q 170 358 340 364 T 680 363 V 420 Q 510 427 340 420 T 0 422 Z" fill={Art.fill.shade} opacity="0.7" /><path d="M 0 364 Q 170 358 340 364 T 680 363" fill="none" stroke="#b89468" strokeWidth="2.5" />
          {Array.from({ length: 26 }, (_, k) => <ellipse key={k} cx={(k * 83) % 672 + 4} cy={372 + (k * 29) % 44} rx={3 + k % 4} ry={1.6 + (k % 3) * 0.6} fill={['#8d6b47', '#4a321d', '#a58560'][k % 3]} />)}
        </g>
        {bears.map((b, i) => <g key={i} id={'bear-' + i} onClick={() => setAt(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${FEET})`}>
          <rect x={-gap / 2 + 4} y={b.size === 'small' ? -160 : -244} width={gap - 8} height={b.size === 'small' ? 176 : 260} fill="transparent" /><g style={{ pointerEvents: 'none' }}>{bear(b)}</g>
        </g>)}
        <g id="balloon" style={{ pointerEvents: 'none', transform: `translate(${hold.x}px, ${hold.y}px)`, transition: 'transform .6s ease-in-out' }}>
          <path d="M 0 0 Q -12 -50 4 -96" fill="none" stroke="#cbd5e1" strokeWidth="2" /><path d="M -4 -92 L 14 -92 L 5 -104 Z" fill="#9333ea" /><ellipse cx="5" cy="-140" rx="32" ry="39" fill="#a855f7" stroke="#b86eff" strokeWidth="2.5" /><ellipse cx="5" cy="-140" rx="32" ry="39" fill="url(#ntBall)" /><ellipse cx="-7" cy="-156" rx="6" ry="11" fill="#fff" opacity="0.7" transform="rotate(26 -7 -156)" />
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
