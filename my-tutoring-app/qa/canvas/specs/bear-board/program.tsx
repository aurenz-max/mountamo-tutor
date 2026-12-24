function Display({ params, lumina }) {
  // Bear's stepping stones (ready for kindergarten): move as many as the dice says. Bear stands on a stone in a garden
  // pond; a little flag marks where Bear began. A dice (or two) lies on the grass. The child taps a stone and Bear hops
  // there one stone at a time; tapping the next stone again and again works too. Every stone looks alike.
  // params.dice: one or two numbers, 1-5. params.start: the stone Bear begins on, 0 = the first. params.stones: 6-8.
  const W = 680, H = 450;
  const dice = (Array.isArray(params.dice) && params.dice.length ? params.dice : [2]).slice(0, 2).map(d => Math.max(1, Math.min(5, Number(d) || 1)));
  const count = Math.max(6, Math.min(8, Number(params.stones) || 8)), start = Math.max(0, Math.min(count - 2, Number(params.start) || 0));
  const want = start + dice.reduce((a, b) => a + b, 0);
  const [to, setTo] = useState(start); // the stone the child sent Bear to
  const [at, setAt] = useState(start); // the stone Bear is on while he hops
  const [hops, setHops] = useState(0);

  useEffect(() => { if (at === to) return; const t = setTimeout(() => { setAt(a => a + Math.sign(to - a)); setHops(n => n + 1); }, 300); return () => clearTimeout(t); }, [at, to]);
  useEffect(() => { lumina.goal(to === want); lumina.scene({ diceDots: dice, stonesInTheRow: count, bearBeganOnStone: start + 1, bearIsOnStone: to + 1 }); }, [to]);

  const gap = 652 / count, X = i => 14 + gap * (i + 0.5), Y = i => 312 + (i % 2 ? 24 : -12);
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] };
  const die = (n, i) => <g key={i} transform={`translate(${340 + (i - (dice.length - 1) / 2) * 160} 112)`}>
    <ellipse cx="6" cy="66" rx="66" ry="9" fill="#000" opacity="0.22" />
    <path d="M -56 -50 L -40 -66 H 70 L 56 -50 Z" fill="#fff" stroke="#64748b" strokeWidth="2.5" strokeLinejoin="round" /><path d="M 56 -50 L 70 -66 V 44 L 56 60 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="2.5" strokeLinejoin="round" />
    <rect x="-56" y="-50" width="112" height="110" rx="10" fill="#fffdf5" stroke="#64748b" strokeWidth="2.5" />
    {PIPS[n].map(([x, y]) => <circle key={x + ',' + y} cx={x * 31} cy={5 + y * 31} r="12" fill="#b91c1c" stroke="#ff6e6e" strokeWidth="1.5" />)}
  </g>;
  const bear = <g stroke="#5b3413" strokeWidth="2.5">
    {[-1, 1].map(k => <g key={k}><ellipse cx={k * 13} cy="-5" rx="11" ry="8" fill="#a86a32" /><ellipse cx={k * 23} cy="-34" rx="7" ry="13" fill="#a86a32" transform={`rotate(${k * -28} ${k * 23} -34)`} /><circle cx={k * 17} cy="-83" r="9" fill="#a86a32" /><circle cx={k * 17} cy="-83" r="4" fill="#e7b98a" stroke="none" /></g>)}
    <ellipse cy="-29" rx="22" ry="25" fill="#b5763a" /><ellipse cy="-25" rx="13" ry="16" fill="#f0cfa4" stroke="none" />
    <circle cy="-66" r="24" fill="#b5763a" /><ellipse cy="-58" rx="12" ry="9" fill="#f0cfa4" stroke="none" />
    <g stroke="none" fill="#1c1917"><circle cx="-9" cy="-70" r="3.4" /><circle cx="9" cy="-70" r="3.4" /><ellipse cy="-62" rx="4.5" ry="3.2" /></g><path d="M -6 -56 Q 0 -50 6 -56" fill="none" strokeLinecap="round" />
    <path d="M -19 -46 Q 0 -36 19 -46 L 17 -40 Q 0 -30 -17 -40 Z" fill="#2563eb" stroke="#6e9bff" strokeWidth="2" />
  </g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="bbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="bbPond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e5267" /><stop offset="1" stopColor="#153547" /></linearGradient>
          <clipPath id="bbView"><rect width={W} height={H} rx="14" /></clipPath>
          <style>{`.bbHop{animation:bbHop .28s ease-out}@keyframes bbHop{0%{transform:translateY(0)}45%{transform:translateY(-30px)}100%{transform:translateY(0)}}`}</style>
        </defs>
        <g clipPath="url(#bbView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#bbSky)" />
            <path d="M 0 128 Q 120 84 260 118 T 520 108 T 680 122 V 260 H 0 Z" fill="#153423" /><path d="M 0 168 Q 200 146 400 164 T 680 158 V 450 H 0 Z" fill="#153423" />
            {[[70, 1], [612, 1.1]].map(([x, s]) => <g key={x} transform={`translate(${x} 178) scale(${s})`}><ellipse cy="4" rx="42" ry="7" fill="#000" opacity="0.15" /><path d="M -8 4 L -5 -46 H 5 L 8 4 Z" fill="#8a5526" stroke="#ffb26e" strokeWidth="2" /><circle cx="-20" cy="-62" r="27" fill="#4f9a41" /><circle cx="22" cy="-60" r="26" fill="#458a39" /><circle cy="-84" r="29" fill="#5cab4c" />{[[-18, -68], [12, -84], [24, -54]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="5" fill="#ef4444" />)}</g>)}
            <path d="M 0 246 Q 60 218 170 228 T 400 222 T 680 232 V 424 Q 560 440 400 430 T 120 434 T 0 420 Z" fill="#5b391e" /><path d="M 0 256 Q 80 232 190 240 T 420 234 T 680 244 V 410 Q 540 426 390 417 T 130 421 T 0 408 Z" fill="url(#bbPond)" />
            {[[40, 270], [210, 262], [388, 258], [560, 266], [120, 392], [300, 398], [470, 396], [620, 388]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q 12 -7 24 0 q 12 7 24 0`} fill="none" stroke="#c8ecf8" strokeWidth="3" strokeLinecap="round" opacity="0.8" />)}
            <path d="M 0 426 Q 170 436 340 430 T 680 428 V 450 H 0 Z" fill="#153423" />
            {dice.map(die)}
          </g>
          {Array.from({ length: count }, (_, i) => <g key={i} id={'stone-' + i} onClick={() => setTo(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${Y(i)})`}><ellipse cy="10" rx="39" ry="35" fill="#1d5f86" opacity="0.5" /><ellipse cy="4" rx="37" ry="34" fill="#7d8797" /><ellipse cy="-3" rx="37" ry="32" fill="#b9c1cd" stroke="#64748b" strokeWidth="2.5" /><path d="M -20 -14 Q -4 -26 16 -18" fill="none" stroke="#e8edf3" strokeWidth="5" strokeLinecap="round" /></g>)}
          <g style={{ pointerEvents: 'none' }} transform={`translate(${X(start) - 24} ${Y(start) - 2})`}><path d="M 0 0 V -54" stroke="#5b3413" strokeWidth="4" strokeLinecap="round" /><path d="M 0 -54 L -22 -45 L 0 -35 Z" fill="#f97316" stroke="#ffa96e" strokeWidth="2" strokeLinejoin="round" /></g>
          <g id="bear" style={{ pointerEvents: 'none', transform: `translate(${X(at)}px, ${Y(at) + 4}px)`, transition: 'transform .26s linear' }}><g key={hops} className={hops ? 'bbHop' : ''}><ellipse cy="1" rx="24" ry="6" fill="#000" opacity="0.2" />{bear}</g></g>
        </g>
      </svg>
    </Panel>
  );
}
