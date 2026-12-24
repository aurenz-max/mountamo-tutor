function Display({ params, lumina }) {
  // A big thing in space drawn to scale with the small things the child lines up under it. Two dashed lines drop from
  // the big thing's left and right edges to a measuring line; the child drags the end of a row of small things to make
  // it longer or shorter. The row is as wide as the big thing when it reaches from one dashed line to the other.
  // params.big: 'jupiter' | 'saturn' (tip to tip of its rings) | 'sun'; params.unit: 'earth' | 'jupiter';
  // params.misrules: wrong counts with the rule behind each.
  const BIG = {
    jupiter: { name: 'Jupiter', across: 11.2, unitPx: 30 },
    saturn: { name: "Saturn's rings", across: 21.0, unitPx: 26 },
    sun: { name: 'the Sun', across: 9.73, unitPx: 55 },
  };
  const big = BIG[params?.big] ? params.big : 'jupiter';
  const unit = params?.unit === 'jupiter' ? 'jupiter' : 'earth';
  const misrules = Array.isArray(params?.misrules) ? params.misrules : [];
  const B = BIG[big];
  const d = B.unitPx, D = B.across * d;
  const W = 680, H = 470, CX = 340, CY = 190, ROW_Y = 400;
  const x0 = CX - D / 2, x1 = CX + D / 2;
  const maxN = Math.floor((W - 12 - x0) / d);
  const [n, setN] = useState(1);
  const unitName = unit === 'jupiter' ? 'Jupiter' : 'Earth';
  const answer = Math.round(B.across);

  useEffect(() => {
    lumina.answer(answer, misrules);
    lumina.goal(Math.abs(n * d - D) <= d * 0.6);
    lumina.scene({
      view: big === 'sun' ? 'part of the Sun, drawn to size with Jupiter' : big === 'saturn' ? 'Saturn and its rings, drawn to size with Earth' : 'Jupiter, drawn to size with Earth',
      bigThing: big === 'saturn' ? 'Saturn with its rings stretching out on both sides' : B.name,
      dashedLines: 'two dashed lines drop from the left and right edges of ' + (big === 'saturn' ? 'the rings' : B.name) + ' to the measuring line',
      row: 'a row of ' + n + ' ' + unitName + (n === 1 ? '' : 's') + ' on the measuring line, starting at the left dashed line',
    });
  }, [n]);

  const stretch = (p) => setN(Math.max(1, Math.min(maxN, Math.round((p.x - x0) / d))));

  // The worlds in Lumina's look, one drawing each for every canvas about space: ball3(name, r) is a lit ball round 0,0.
  const LOOK3 = {
    Earth: ['#1d5fd0', '#9cc9ff'], 
    Jupiter: ['#dcb88c', '#ffe8c8'], Saturn: ['#dfbd6c', '#fff0c0'], 
  };
  const FACE3 = {
    Earth: <g><path d="M -62 -52 Q -34 -78 -8 -66 Q 10 -46 -12 -34 Q -20 -14 -38 -18 Q -46 -4 -32 6 Q -8 8 -6 30 Q -14 60 -30 76 Q -46 52 -52 24 Q -70 0 -76 -20 Z M 20 -46 Q 46 -60 66 -42 Q 80 -14 70 12 Q 52 40 36 22 Q 30 0 18 -6 Q 6 -26 20 -46 Z M 52 50 q 14 -8 22 0 q -8 14 -20 12 Z" fill="#2f9e5b" stroke="#8ee6ae" strokeWidth="2.4" strokeLinejoin="round" /><path d="M -40 -94 Q 0 -78 40 -94 L 0 -110 Z M -34 96 Q 0 84 34 96 L 0 110 Z" fill="#f1f7ff" /><path d="M -84 10 Q -62 2 -44 14 M 4 44 Q 30 34 56 40 M -14 -52 Q 10 -62 30 -58" stroke="#fff" strokeOpacity="0.6" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
    Jupiter: <g><g fill="none"><path d="M -100 -58 Q 0 -48 100 -58" stroke="#b5794a" strokeWidth="13" /><path d="M -100 -26 Q 0 -14 100 -26" stroke="#96502b" strokeWidth="18" /><path d="M -100 6 Q 0 18 100 6" stroke="#f6dfbd" strokeWidth="13" /><path d="M -100 34 Q 0 48 100 34" stroke="#a65d31" strokeWidth="16" /><path d="M -100 66 Q 0 80 100 66" stroke="#c08a5a" strokeWidth="10" /></g><ellipse cx="36" cy="38" rx="20" ry="12" fill="#c43d22" stroke="#ffd9bd" strokeWidth="4" /></g>,
    Saturn: <g fill="none"><path d="M -100 -52 Q 0 -42 100 -52" stroke="#b98f3c" strokeOpacity="0.8" strokeWidth="13" /><path d="M -100 -20 Q 0 -8 100 -20" stroke="#fae4a4" strokeWidth="14" /><path d="M -100 22 Q 0 34 100 22" stroke="#b98f3c" strokeOpacity="0.8" strokeWidth="13" /><path d="M -100 56 Q 0 68 100 56" stroke="#cda550" strokeWidth="11" /></g>,
  };
  const space3Defs = <defs key="d3"><clipPath id="ball3"><circle r="100" /></clipPath><radialGradient id="sun3" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff3b8" /><stop offset="0.55" stopColor="#fdd94a" /><stop offset="0.86" stopColor="#fbb42a" /><stop offset="1" stopColor="#f08c1c" /></radialGradient></defs>;
  const ball3 = (n, r, flat) => <g style={{ pointerEvents: 'none' }}><g transform={`scale(${r / 100})`}><circle r="100" fill={LOOK3[n][0]} /><g clipPath="url(#ball3)">{FACE3[n]}</g>{!flat && <circle r="100" fill={Art.fill.sheen} />}</g><circle r={r} fill="none" stroke={LOOK3[n][1]} strokeWidth={Math.min(2, 0.9 + r / 40)} /></g>;
  // The half turned away from the Sun, when the Sun is on the left.
  const night3 = r => <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#040a1f" opacity="0.76" style={{ pointerEvents: 'none' }} />;
  const sunBall = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r * 1.45} fill={Art.fill.glow} opacity="0.7" /><circle cx={x} cy={y} r={r} fill="url(#sun3)" stroke="#fff0b0" strokeWidth="2" /></g>;
  const space3 = (w, h) => <g style={{ pointerEvents: 'none' }}><Art.Defs />{space3Defs}<Art.Sky w={w} h={h} time="night" /><rect width={w} height={h} fill="#040a1f" opacity="0.35" /></g>;
  const earth = (r) => ball3('Earth', r);
  const jupiter = (r) => ball3('Jupiter', r);
  const tile = unit === 'jupiter' ? (k) => jupiter(d / 2 - 1, false) : (k) => earth(d / 2 - 1);

  const marks = [];
  for (let k = 1; k <= maxN; k++) marks.push(k);

  return (
    <Panel title="How Big Is It?" caption="Drag the end of the row to make it longer or shorter.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs><clipPath id="sun-band"><rect x="0" y="40" width={W} height="300" /></clipPath></defs>
        {space3(W, H)}
        {[[30, 30], [650, 40], [620, 330], [40, 300], [600, 120]].map(([sx, sy], k) => <circle key={k} cx={sx} cy={sy} r="1.6" fill="#e2e8f0" opacity="0.6" />)}

        {big === 'jupiter' && <g transform={'translate(' + CX + ' ' + CY + ')'}>{jupiter(D / 2, true)}</g>}
        {big === 'saturn' && (
          <g transform={'translate(' + CX + ' ' + CY + ')'}>
            <ellipse cx="0" cy="0" rx={D / 2 - D * 0.035} ry={D * 0.11} fill="none" stroke="#d6c08a" strokeWidth={D * 0.07} strokeOpacity="0.85" /><ellipse cx="0" cy="0" rx={D / 2 - D * 0.04} ry={D * 0.106} fill="none" stroke="#5d4a22" strokeWidth={D * 0.006} /><ellipse cx="0" cy="0" rx={D / 2 - D * 0.012} ry={D * 0.132} fill="none" stroke="#fff3cc" strokeOpacity="0.7" strokeWidth={D * 0.006} />
            {ball3('Saturn', (9.45 * d) / 2)}
            <path d={'M ' + -(D / 2 - D * 0.035) + ' 0 A ' + (D / 2 - D * 0.035) + ' ' + D * 0.11 + ' 0 0 0 ' + (D / 2 - D * 0.035) + ' 0'} fill="none" stroke="#d6c08a" strokeWidth={D * 0.07} /><path d={'M ' + -(D / 2 - D * 0.04) + ' 0 A ' + (D / 2 - D * 0.04) + ' ' + D * 0.106 + ' 0 0 0 ' + (D / 2 - D * 0.04) + ' 0'} fill="none" stroke="#5d4a22" strokeWidth={D * 0.006} /><path d={'M ' + -(D / 2 - D * 0.012) + ' 0 A ' + (D / 2 - D * 0.012) + ' ' + D * 0.132 + ' 0 0 0 ' + (D / 2 - D * 0.012) + ' 0'} fill="none" stroke="#fff3cc" strokeOpacity="0.8" strokeWidth={D * 0.006} />
          </g>
        )}
        {big === 'sun' && (
          <g clipPath="url(#sun-band)">
            {sunBall(CX, CY, D / 2)}
          </g>
        )}
        <text x={big === 'sun' ? CX : 24} y={big === 'sun' ? CY + 6 : 34} fill={big === 'sun' ? '#78350f' : '#e2e8f0'} fontSize="18" fontWeight="700" textAnchor={big === 'sun' ? 'middle' : 'start'}>{big === 'saturn' ? 'Saturn' : big === 'sun' ? 'Sun' : 'Jupiter'}</text>

        <line x1={x0} y1={CY} x2={x0} y2={ROW_Y + 30} stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />
        <line x1={x1} y1={CY} x2={x1} y2={ROW_Y + 30} stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />
        <line x1="12" y1={ROW_Y + d / 2 + 6} x2={W - 12} y2={ROW_Y + d / 2 + 6} stroke="#8fb4e8" strokeWidth="2" />
        {marks.map((k) => <circle key={k} id={'mark-' + k} cx={x0 + k * d} cy={ROW_Y} r="1" fill="transparent" pointerEvents="none" />)}

        {Array.from({ length: n }, (_, k) => (
          <g key={k} transform={'translate(' + (x0 + k * d + d / 2) + ' ' + ROW_Y + ')'} pointerEvents="none">{tile(k)}</g>
        ))}
        <Handle id="row-end" x={x0 + n * d} y={ROW_Y} r={22} onDrag={stretch} onDrop={stretch}>
          <rect x="-5" y={-d / 2 - 10} width="10" height={d + 20} rx="5" fill="#22d3ee" />
        </Handle>
        <text x={12} y={H - 10} fill="#cbd5e1" fontSize="14">{'1 ' + unitName + ' = '}</text>
        <g transform={'translate(' + (unitName === 'Earth' ? 80 : 98) + ' ' + (H - 15) + ')'}>{unit === 'jupiter' ? jupiter(9, false) : earth(9)}</g>
      </svg>
    </Panel>
  );
}
