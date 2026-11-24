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

  const earth = (r) => (
    <g>
      <circle cx="0" cy="0" r={r} fill="#3b82f6" stroke="#0f172a" strokeWidth="1.2" />
      <path d={'M ' + -r * 0.35 + ' ' + -r * 0.55 + ' q ' + r * 0.5 + ' ' + r * 0.1 + ' ' + r * 0.45 + ' ' + r * 0.6 + ' q ' + -r * 0.35 + ' ' + r * 0.2 + ' ' + -r * 0.55 + ' ' + -r * 0.1 + ' Z'} fill="#4ade80" />
    </g>
  );
  const jupiter = (r, spot) => (
    <g>
      <circle cx="0" cy="0" r={r} fill="#d6a46b" stroke="#0f172a" strokeWidth="1.5" />
      {[-0.55, -0.25, 0.1, 0.42].map((k, i) => (
        <rect key={i} x={-r * Math.sqrt(1 - k * k) + 2} y={k * r - r * 0.05} width={2 * r * Math.sqrt(1 - k * k) - 4} height={r * 0.1} fill={i % 2 ? '#b45309' : '#92400e'} fillOpacity="0.8" />
      ))}
      {spot && <ellipse cx={r * 0.3} cy={r * 0.25} rx={r * 0.13} ry={r * 0.08} fill="#b91c1c" />}
    </g>
  );
  const tile = unit === 'jupiter' ? (k) => jupiter(d / 2 - 1, false) : (k) => earth(d / 2 - 1);

  const marks = [];
  for (let k = 1; k <= maxN; k++) marks.push(k);

  return (
    <Panel title="How Big Is It?" caption="Drag the end of the row to make it longer or shorter.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs><clipPath id="sun-band"><rect x="0" y="40" width={W} height="300" /></clipPath></defs>
        <rect width={W} height={H} fill="#0f172a" />
        {[[30, 30], [650, 40], [620, 330], [40, 300], [600, 120]].map(([sx, sy], k) => <circle key={k} cx={sx} cy={sy} r="1.6" fill="#e2e8f0" opacity="0.6" />)}

        {big === 'jupiter' && <g transform={'translate(' + CX + ' ' + CY + ')'}>{jupiter(D / 2, true)}</g>}
        {big === 'saturn' && (
          <g transform={'translate(' + CX + ' ' + CY + ')'}>
            <ellipse cx="0" cy="0" rx={D / 2 - D * 0.035} ry={D * 0.11} fill="none" stroke="#d6c08a" strokeWidth={D * 0.07} strokeOpacity="0.8" />
            <circle cx="0" cy="0" r={(9.45 * d) / 2} fill="#eab308" stroke="#0f172a" strokeWidth="1.5" />
            <path d={'M ' + -(D / 2 - D * 0.035) + ' 0 A ' + (D / 2 - D * 0.035) + ' ' + D * 0.11 + ' 0 0 0 ' + (D / 2 - D * 0.035) + ' 0'} fill="none" stroke="#d6c08a" strokeWidth={D * 0.07} strokeOpacity="0.9" />
          </g>
        )}
        {big === 'sun' && (
          <g clipPath="url(#sun-band)">
            <circle cx={CX} cy={CY} r={D / 2 + 14} fill="#fbbf24" fillOpacity="0.2" />
            <circle cx={CX} cy={CY} r={D / 2} fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
          </g>
        )}
        <text x={big === 'sun' ? CX : 24} y={big === 'sun' ? CY + 6 : 34} fill={big === 'sun' ? '#78350f' : '#e2e8f0'} fontSize="18" fontWeight="700" textAnchor={big === 'sun' ? 'middle' : 'start'}>{big === 'saturn' ? 'Saturn' : big === 'sun' ? 'Sun' : 'Jupiter'}</text>

        <line x1={x0} y1={CY} x2={x0} y2={ROW_Y + 30} stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />
        <line x1={x1} y1={CY} x2={x1} y2={ROW_Y + 30} stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />
        <line x1="12" y1={ROW_Y + d / 2 + 6} x2={W - 12} y2={ROW_Y + d / 2 + 6} stroke="#475569" strokeWidth="2" />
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
