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
    <Art.Shadow x={6} y={62} w={150} />
    <path d="M -56 -46 L -40 -64 H 62 Q 70 -64 70 -56 L 56 -46 Z" fill="#fffef8" /><path d="M 54 -48 L 70 -62 V 42 L 54 58 Z" fill="#a9a392" /><path d="M 54 -48 L 70 -62 V 42 L 54 58 Z" fill={Art.fill.shade} opacity="0.6" />
    <rect x="-56" y="-50" width="112" height="110" rx="14" fill="#f4ecd8" /><rect x="-56" y="-50" width="112" height="110" rx="14" fill={Art.fill.shade} opacity="0.35" /><rect x="-54" y="-48" width="108" height="106" rx="13" fill="none" stroke="#fff" strokeWidth="2.5" />
    {PIPS[n].map(([x, y]) => <g key={x + ',' + y} transform={`translate(${x * 31} ${5 + y * 31})`}><circle r="12.5" fill="#7f1414" /><circle cy="1.5" r="11" fill="#c81e1e" /><path d="M -8 7 Q 0 13 8 7" fill="none" stroke="#ff9a9a" strokeWidth="2" strokeLinecap="round" /></g>)}
  </g>;
  const bear = <Drawn thing="teddy-bear" x={0} y={-33} textAnchor="middle" dominantBaseline="middle" fontSize={76} lift />;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <clipPath id="bbView"><rect width={W} height={H} rx="14" /></clipPath>
          <style>{`.bbHop{animation:bbHop .28s ease-out}@keyframes bbHop{0%{transform:translateY(0)}45%{transform:translateY(-30px)}100%{transform:translateY(0)}}`}</style>
        </defs>
        <g clipPath="url(#bbView)">
          <g style={{ pointerEvents: 'none' }}>
            <Art.Scene w={W} h={H} place="meadow" ground={150} sun={false} moon={false} clouds={1} life={false} decor={false}>
              <Art.Tree x={70} y={186} s={0.78} kind="apple" /><Art.Tree x={612} y={188} s={0.8} kind="apple" />
            </Art.Scene>
            <path d="M 0 244 Q 60 216 170 226 T 400 220 T 680 230 V 426 Q 560 442 400 432 T 120 436 T 0 422 Z" fill={Art.fill.soil} /><path d="M 0 244 Q 60 216 170 226 T 400 220 T 680 230" fill="none" stroke="#7fd08a" strokeOpacity="0.7" strokeWidth="3" />
            <path d="M 0 256 Q 80 232 190 240 T 420 234 T 680 244 V 410 Q 540 426 390 417 T 130 421 T 0 408 Z" fill="#12405c" /><path d="M 0 256 Q 80 232 190 240 T 420 234 T 680 244 V 410 Q 540 426 390 417 T 130 421 T 0 408 Z" fill={Art.fill.shade} />
            {[[40, 270], [210, 262], [388, 258], [560, 266], [120, 392], [300, 398], [470, 396], [620, 388]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q 12 -7 24 0 q 12 7 24 0`} fill="none" stroke="#c8ecf8" strokeWidth="3" strokeLinecap="round" opacity="0.8" />)}
            <Art.Grass x={0} y={448} w={W} />
            {dice.map(die)}
          </g>
          {Array.from({ length: count }, (_, i) => <g key={i} id={'stone-' + i} onClick={() => setTo(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${Y(i)})`}><ellipse cy="11" rx="41" ry="35" fill="#04121f" opacity="0.55" /><path d="M -37 -3 V 6 A 37 32 0 0 0 37 6 V -3 Z" fill="#4d5867" /><ellipse cy="-3" rx="37" ry="32" fill="#929dad" /><ellipse cy="-3" rx="37" ry="32" fill={Art.fill.sheen} opacity="0.55" /><ellipse cy="-3" rx="35.5" ry="30.5" fill="none" stroke="#dbe4ee" strokeOpacity="0.75" strokeWidth="2" /><path d="M -24 6 q 6 5 13 3 M 8 15 q 8 0 12 -5 M 14 -18 l 7 4" fill="none" stroke="#566273" strokeWidth="2.5" strokeLinecap="round" /></g>)}
          <g style={{ pointerEvents: 'none' }} transform={`translate(${X(start) - 30} ${Y(start) - 2})`}><path d="M 0 0 V -54" stroke="#d9a066" strokeWidth="4.5" strokeLinecap="round" /><path d="M 0 -56 Q -10 -52 -26 -46 Q -10 -42 0 -34 Z" fill="#f97316" stroke="#ffc59a" strokeWidth="2" strokeLinejoin="round" /></g>
          <g id="bear" style={{ pointerEvents: 'none', transform: `translate(${X(at)}px, ${Y(at) + 4}px)`, transition: 'transform .26s linear' }}><g key={hops} className={hops ? 'bbHop' : ''}><ellipse cy="1" rx="28" ry="7" fill="#0b1220" opacity="0.45" />{bear}</g></g>
        </g>
      </svg>
    </Panel>
  );
}
