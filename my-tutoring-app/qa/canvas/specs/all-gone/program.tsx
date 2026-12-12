function Display({ params, lumina }) {
  // All gone! (preschool, age 4): none is a number of things too. Birds sit on three branches, or ducks swim on three
  // ponds, and one place has none. A squirrel (a frog at the ponds) looks for a place to sit. The child taps a place and it
  // hops there, beside whoever is there. Another tap moves it on.
  // params.counts: three different numbers, 0-4, left to right. params.want: the number asked for. params.ponds: true for
  // ducks on ponds.
  const W = 680, H = 450, ponds = !!params.ponds;
  const counts = (Array.isArray(params.counts) && params.counts.length === 3 ? params.counts : [2, 0, 1]).map(n => Math.max(0, Math.min(4, Number(n) || 0)));
  const X = [124, 340, 556], Y = ponds ? [262, 228, 262] : [214, 162, 214];
  const [pick, setPick] = useState(null);
  const say = ponds ? 'ducks' : 'birds', who = ponds ? 'frog' : 'squirrel', SIDE = ['on the left', 'in the middle', 'on the right'];

  useEffect(() => { lumina.goal(pick !== null && counts[pick] === Number(params.want)); lumina.scene({ [`${say}FromTheLeft`]: counts, [who]: pick === null ? 'waiting on the grass' : `${SIDE[pick]}, where there are ${counts[pick]} ${say}` }); }, [pick]);

  const SPOT = { 0: [], 1: [[-22, 0]], 2: [[-58, 0], [-8, 0]], 3: [[-66, 0], [-22, 0], [22, 0]], 4: [[-72, 0], [-34, 0], [4, 0], [42, 0]] };
  const bird = (x, y, s = 1) => <g key={x + ',' + y} transform={`translate(${x} ${y}) scale(${s})`}><path d="M 16 2 L 34 10 L 14 14 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2.5" strokeLinejoin="round" /><ellipse rx="19" ry="21" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="3" /><ellipse cx="-4" cy="8" rx="11" ry="11" fill="#fef3c7" /><path d="M 4 -2 Q 20 4 12 14 Q 2 12 4 -2 Z" fill="#2563eb" /><circle cx="-7" cy="-8" r="4" fill="#1c1917" /><path d="M -18 -7 L -29 -2 L -17 2 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2" /><path d="M -5 20 v 8 M 5 20 v 8" stroke="#92400e" strokeWidth="3" /></g>;
  const duck = (x, y) => <g key={x + ',' + y} transform={`translate(${x} ${y})`}><path d="M -18 -4 Q -20 16 4 17 Q 25 16 25 -5 Q 14 4 2 -2 Q 4 -8 1 -11 Q 3 -28 -11 -28 Q -25 -27 -22 -12 Q -21 -7 -18 -4 Z" fill="#fcd34d" stroke="#a16207" strokeWidth="2.5" strokeLinejoin="round" /><path d="M -22 -18 L -34 -13 L -22 -9 Z" fill="#f97316" stroke="#9a3412" strokeWidth="2" /><circle cx="-13" cy="-18" r="2.8" fill="#1c1917" /></g>;
  const guest = pick === null ? { x: 340, y: ponds ? 392 : 384 } : ponds ? { x: X[pick] + 62, y: Y[pick] - 34 } : { x: X[pick] + (pick === 2 ? 72 : 74), y: Y[pick] - 42 };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="agSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9ad7f7" /><stop offset="1" stopColor="#fdf3d6" /></linearGradient><radialGradient id="agLeaf" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#97d36f" /><stop offset="1" stopColor="#46953f" /></radialGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#agSky)" /><circle cx="620" cy="52" r="26" fill="#fde047" /><path d="M 40 62 q -4 -24 20 -22 q 8 -24 32 -14 q 26 -6 28 18 q 20 2 14 18 Z" fill="#fff" />
          <path d={`M 0 ${ponds ? 150 : 330} Q 170 ${ponds ? 126 : 312} 340 ${ponds ? 148 : 330} T ${W} ${ponds ? 140 : 324} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#8fcb6b" />{[[40, 424], [150, 430], [250, 418], [440, 426], [540, 420], [650, 428]].map(([x, y]) => <path key={x} d={`M ${x} ${y} l -5 -13 M ${x} ${y} v -16 M ${x} ${y} l 5 -13`} stroke="#4d8a38" strokeWidth="3" strokeLinecap="round" />)}
          {!ponds && <g>{/* three young trees, each with one branch */}{X.map((x, i) => <g key={i}><ellipse cx={x} cy="348" rx="46" ry="9" fill="#000" opacity="0.18" /><path d={`M ${x - 13} 346 Q ${x - 5} 270 ${x - 10} ${Y[i] - 70} H ${x + 10} Q ${x + 5} 270 ${x + 15} 346 Z`} fill="#96602f" stroke="#4a2a10" strokeWidth="3" /><g fill="url(#agLeaf)" stroke="#3a7d34" strokeWidth="2.5"><circle cx={x - 40} cy={Y[i] - 86} r="32" /><circle cx={x + 40} cy={Y[i] - 86} r="32" /><circle cx={x} cy={Y[i] - 102} r="40" /></g></g>)}</g>}
        </g>
        {(t => [(t + 1) % 3, t, (t + 2) % 3])(Math.max(0, counts.indexOf(Number(params.want)))).map(i => <g key={i} id={'place-' + i} onClick={() => setPick(i)} style={{ cursor: 'pointer' }} transform={`translate(${X[i]} ${Y[i]})`}>
          <rect x="-104" y="-70" width="208" height={ponds ? 120 : 108} fill="transparent" />
          {ponds ? <g><ellipse cy="10" rx="102" ry="42" fill="#9a7a45" /><ellipse cy="8" rx="92" ry="34" fill="#4fb0e2" /><path d="M -60 22 q 12 -7 24 0 t 24 0 M 14 -14 q 12 -7 24 0 t 24 0" fill="none" stroke="#dff3fd" strokeWidth="3.5" strokeLinecap="round" />{SPOT[counts[i]].map(([x], k) => duck(x * 1.02, k % 2 ? 14 : 0))}</g>
            : <g><path d="M -98 4 Q -50 -6 0 2 Q 50 -6 100 2 L 98 14 Q 50 8 0 18 Q -50 8 -98 16 Z" fill="#96602f" stroke="#4a2a10" strokeWidth="3" strokeLinejoin="round" /><ellipse cx="-100" cy="2" rx="13" ry="7" fill="#6fb551" stroke="#3a7d34" strokeWidth="2" transform="rotate(-24 -100 2)" />{SPOT[counts[i]].map(([x]) => bird(x, -26, 0.94))}</g>}
        </g>)}
        <g style={{ pointerEvents: 'none', transform: `translate(${guest.x}px, ${guest.y}px)`, transition: 'transform .4s ease-out' }}><ellipse cy="30" rx="26" ry="5" fill="#000" opacity="0.2" /><text textAnchor="middle" dominantBaseline="central" fontSize="64">{ponds ? '🐸' : '🐿️'}</text></g>
      </svg>
    </Panel>
  );
}
