function Display({ params, lumina }) {
  // Front or back? (preschool, age 4): first and last, by the way things travel. Three animals ride a train, one in each
  // car, or walk in a line to a pond. The child taps the one that is first, or last. A bell rings over the one tapped, the
  // same for every animal, and another tap moves it.
  // params.riders: three emoji, left to right. params.going: 'right' | 'left'. params.want: 'first' | 'last'.
  // params.walk: true for animals walking to a pond (their pictures look left).
  const W = 680, H = 430, right = params.going !== 'left', walk = !!params.walk;
  const riders = (Array.isArray(params.riders) && params.riders.length === 3 ? params.riders : ['🐶', '🐰', '🐻']);
  const first = right ? 2 : 0, target = params.want === 'last' ? 2 - first : first;
  const [pick, setPick] = useState(null);

  useEffect(() => { lumina.goal(pick === target); lumina.scene({ picture: walk ? 'animals walking to a pond' : 'animals riding a train', fromLeftToRight: riders, goingTo: right ? 'the right' : 'the left', bellOver: pick === null ? 'nobody yet' : riders[pick] }); }, [pick]);

  const GY = 318, X = walk ? i => (right ? 100 : 270) + i * 155 : i => (right ? 92 : 264) + i * 162, dir = right ? 1 : -1;
  const COL = [['#60a5fa', '#1e40af'], ['#fbbf24', '#92400e'], ['#4ade80', '#166534']];
  const wheel = (x, r) => <g key={x}><circle cx={x} cy={GY - r + 4} r={r} fill="#1e293b" /><circle cx={x} cy={GY - r + 4} r={r * 0.55} fill="#e2e8f0" /><circle cx={x} cy={GY - r + 4} r={r * 0.18} fill="#1e293b" /></g>;
  const rider = i => <g key={i} id={'rider-' + i} onClick={() => setPick(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} 0)`}>
    <rect x="-62" y="150" width="124" height="170" fill="transparent" />
    {walk ? <g><ellipse cy={GY + 4} rx="48" ry="8" fill="#000" opacity="0.22" /><g transform={right ? 'scale(-1 1)' : undefined}><text y={GY - 42} textAnchor="middle" dominantBaseline="central" fontSize="98">{riders[i]}</text></g></g> : <g>
      <ellipse cy={GY + 8} rx="72" ry="7" fill="#000" opacity="0.22" /><text y="218" textAnchor="middle" dominantBaseline="central" fontSize="86">{riders[i]}</text>
      <path d={`M -66 246 H 66 L 58 ${GY - 14} H -58 Z`} fill={COL[i][0]} stroke={COL[i][1]} strokeWidth="4" strokeLinejoin="round" /><path d="M -56 256 H 56" stroke="#fff" strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" />{[-36, 36].map(x => wheel(x, 17))}</g>}
    {pick === i && <g transform={`translate(0 ${walk ? 170 : 130})`}><path d="M -26 14 Q -20 8 -20 -10 Q -18 -34 0 -34 Q 18 -34 20 -10 Q 20 8 26 14 Z" fill="#fbbf24" stroke="#92400e" strokeWidth="3.5" strokeLinejoin="round" /><circle cy="20" r="7" fill="#92400e" /><circle cy="-38" r="6" fill="none" stroke="#92400e" strokeWidth="4" /><path d="M -36 -22 Q -44 -8 -38 8 M 36 -22 Q 44 -8 38 8" fill="none" stroke="#1d4ed8" strokeWidth="5" strokeLinecap="round" /></g>}
  </g>;
  const EX = right ? 92 + 3 * 162 + 14 : 264 - 162 - 14;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="fbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fcdf5" /><stop offset="1" stopColor="#e9f6fd" /></linearGradient><clipPath id="fbView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#fbView)"><g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#fbSky)" />{[[130, 52], [430, 40]].map(([x, y]) => <path key={x} d={`M ${x - 46} ${y + 12} q -4 -24 20 -22 q 8 -24 32 -14 q 26 -6 28 18 q 20 2 14 18 Z`} fill="#fff" />)}
          <path d={`M 0 250 Q 110 170 240 236 T 470 226 T ${W} 220 V ${H} H 0 Z`} fill="#b4dc95" /><path d={`M 0 ${GY - 16} Q 170 ${GY - 26} 340 ${GY - 16} T ${W} ${GY - 18} V ${H} H 0 Z`} fill="#8cc468" />
          {walk ? <g>{/* the pond they walk to, and the line of steps behind them */}<ellipse cx={right ? 620 : 60} cy={GY + 18} rx="112" ry="40" fill="#8a6b3c" /><ellipse cx={right ? 622 : 58} cy={GY + 16} rx="100" ry="32" fill="#5cb8ea" /><path d={right ? `M 566 ${GY + 8} q 12 -8 24 0 t 24 0 M 590 ${GY + 26} q 12 -8 24 0 t 24 0` : `M 24 ${GY + 8} q 12 -8 24 0 t 24 0 M 50 ${GY + 26} q 12 -8 24 0 t 24 0`} fill="none" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />{[0, 1, 2].map(i => <path key={i} d={`M ${(right ? 660 : 18) - dir * i * 15} ${GY - 8} V ${GY - 74 - i * 8}`} stroke="#4d7c35" strokeWidth="5" />)}{[0, 1, 2].map(i => <rect key={i} x={(right ? 654 : 12) - dir * i * 15} y={GY - 102 - i * 8} width="12" height="34" rx="6" fill="#78350f" />)}</g> : <g>
            <rect y={GY + 4} width={W} height="22" fill="#b9a27c" />{Array.from({ length: 20 }, (_, i) => <rect key={i} x={i * 36 + 4} y={GY + 8} width="20" height="12" rx="2" fill="#7a4a21" />)}<rect y={GY + 2} width={W} height="7" fill="#64748b" /><rect y={GY + 2} width={W} height="2.5" fill="#e2e8f0" />
            {/* the engine, at the front */}<path d={`M ${X(0)} ${GY - 24} H ${EX}`} stroke="#1e293b" strokeWidth="7" /><path d={right ? `M ${X(0)} ${GY - 24} H ${EX}` : `M ${EX} ${GY - 24} H ${X(2)}`} stroke="#1e293b" strokeWidth="7" />
            <g transform={`translate(${EX} 0) scale(${dir} 1)`}><ellipse cy={GY + 8} rx="78" ry="7" fill="#000" opacity="0.22" /><rect x="-62" y="176" width="56" height="122" rx="7" fill="#dc2626" stroke="#7f1d1d" strokeWidth="4" /><rect x="-50" y="192" width="32" height="36" rx="5" fill="#bae6fd" stroke="#7f1d1d" strokeWidth="3" /><rect x="-72" y="164" width="76" height="16" rx="7" fill="#1e3a8a" /><rect x="-10" y="226" width="78" height="72" rx="20" fill="#ef4444" stroke="#7f1d1d" strokeWidth="4" /><path d="M 4 238 H 52" stroke="#fff" strokeOpacity="0.5" strokeWidth="7" strokeLinecap="round" /><path d="M 34 228 V 196 H 26 L 22 178 H 64 L 60 196 H 52 V 228 Z" fill="#1e3a8a" /><path d={`M 62 ${GY - 4} H 84 L 64 ${GY - 34} Z`} fill="#fbbf24" stroke="#92400e" strokeWidth="3" strokeLinejoin="round" />{wheel(-38, 23)}{wheel(8, 17)}{wheel(46, 17)}{[[34, 156, 11], [10, 136, 15], [-22, 116, 19]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity="0.9" />)}</g></g>}
          <path d={`M 0 ${GY + (walk ? 64 : 26)} H ${W} V ${H} H 0 Z`} fill="#79b455" />{[[40, 410], [180, 404], [350, 414], [510, 406], [650, 412]].map(([x, y], i) => <g key={x}><path d={`M ${x} ${y} v -18`} stroke="#3f7d2a" strokeWidth="3" />{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={x + 6 * Math.cos(a * Math.PI / 180)} cy={y - 22 + 6 * Math.sin(a * Math.PI / 180)} r="5" fill={i % 2 ? '#f472b6' : '#fff'} />)}<circle cx={x} cy={y - 22} r="4" fill="#fbbf24" /></g>)}
        </g>
        {[target, 2 - target, 1].map(rider)}</g>
      </svg>
    </Panel>
  );
}
