// Moon shapes (K science). One to three round moons in a night sky, each with a dark part the child slides across by its handle. Full
// is all lit, half is half lit, and a crescent is a thin curved piece. The child makes the shape on the card, or the shape that is named.
// Close is close enough: any thin piece is a crescent.
// params.moons: 1 to 3 of { make: 'full' | 'half' | 'crescent', card: true | false }: card shows the shape to copy, otherwise its name is printed and said.
// params.start: how much is lit at first, 0 to 1. params.title: the Panel's title. params.say: { choices } names the first card's shape; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, H = 430, LIT = { full: 1, half: 0.5, crescent: 0.2 }, given = (Array.isArray(params.moons) ? params.moons : []).filter(m => m && LIT[m.make]).slice(0, 3), moons = given.length ? given : [{ make: 'half', card: true }];
  const s0 = Math.max(0, Math.min(1, Number.isFinite(Number(params.start)) && params.start != null ? Number(params.start) : 0.75)), [lit, setLit] = useState(() => moons.map(() => s0)), n = moons.length, CW = (W - 16) / n, R = n === 3 ? 74 : 88, TW = Math.min(190, CW - 34);
  const kind = v => (v >= 0.92 ? 'full' : v >= 0.4 && v <= 0.6 ? 'half' : v >= 0.06 && v <= 0.33 ? 'crescent' : v < 0.06 ? 'dark' : 'between'), now = lit.map(v => v.toFixed(2)).join();
  useEffect(() => { lumina.goal(moons.every((m, i) => kind(lit[i]) === m.make)); lumina.scene({ moons: moons.map((m, i) => `moon ${i + 1}: ${{ full: 'the whole circle is lit', half: 'about half of the circle is lit', crescent: 'a thin curved piece is lit', dark: 'none of it is lit', between: lit[i] > 0.6 ? 'most of it is lit, but not all' : 'a bit less than half is lit' }[kind(lit[i])]}; ${m.card ? `its card shows ${{ full: 'a whole lit circle', half: 'a circle lit on one side', crescent: 'a thin curved piece' }[m.make]}` : `it should be ${m.make}`}`) }); }, [now]);
  useEffect(() => { const q = params.say; if (q && Array.isArray(q.choices)) lumina.answer(moons[0].make, Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  // the lit piece on the right: the outer edge, then back along the curve between light and dark
  const shape = (x, y, r, v) => { const k = 1 - 2 * v; return `M ${x} ${y - r} A ${r} ${r} 0 0 1 ${x} ${y + r} A ${Math.max(0.01, Math.abs(k) * r)} ${r} 0 0 ${k > 0 ? 0 : 1} ${x} ${y - r} Z`; };
  const face = (x, y, r, v, id) => <g><circle cx={x} cy={y} r={r} fill="#1e2747" stroke="#64748b" strokeWidth="2.5" /><clipPath id={id}><path d={shape(x, y, r, v)} /></clipPath><g clipPath={`url(#${id})`}><circle cx={x} cy={y} r={r} fill="#fdf3cf" />{[[0.35, -0.3, 0.2], [0.55, 0.25, 0.14], [-0.3, 0.1, 0.24], [0.1, 0.55, 0.15], [-0.45, -0.45, 0.13], [0.82, -0.05, 0.08]].map(([a, b, c]) => <circle key={a} cx={x + a * r} cy={y + b * r} r={c * r} fill="#e6d59a" />)}</g></g>;
  return (
    <Panel title={params.title || 'Moon Shapes'} caption="Slide the round handle to change how much of the moon is lit.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><rect x="8" y="8" width={W - 16} height={H - 16} rx="16" fill="#0b1238" />{Array.from({ length: 46 }, (_, k) => <circle key={k} cx={20 + (k * 149) % 640} cy={20 + (k * 83) % 300} r={1 + (k % 3) * 0.7} fill="#fff" opacity="0.7" />)}<path d={`M 8 356 Q 200 326 400 350 T 672 340 V 406 Q 672 422 656 422 H 24 Q 8 422 8 406 Z`} fill="#16213f" />
        {moons.map((m, i) => { const x = 8 + CW * (i + 0.5), two = n === 1, mx = two ? x + 110 : x, y = 206, tx = mx - TW / 2; return <g key={i}>
          {m.card ? <g style={{ pointerEvents: 'none' }}><rect x={two ? 70 : x - 46} y={two ? 100 : 14} width={two ? 210 : 92} height={two ? 210 : 88} rx="14" fill="#33406e" stroke="#c58a4e" strokeWidth="5" />{face(two ? 175 : x, two ? 205 : 58, two ? 78 : 32, LIT[m.make], 'msc' + i)}</g>
            : <g id={'name-' + (i + 1)} onClick={() => lumina.say(m.make)} style={{ cursor: 'pointer' }}><rect x={(two ? 175 : x) - 70} y={two ? 180 : 34} width="140" height="50" rx="25" fill="#fbbf24" stroke="#fef3c7" strokeWidth="3" /><text x={two ? 175 : x} y={two ? 213 : 67} fontSize="24" fontWeight="800" textAnchor="middle" fill="#1f2937">{m.make}</text></g>}
          <g style={{ pointerEvents: 'none' }}><Art.Glow x={mx} y={y} r={R * 1.5} color="#fef3c7" />{face(mx, y, R, lit[i], 'msm' + i)}</g>
          <rect x={tx} y="372" width={TW} height="14" rx="7" fill="#33406e" stroke="#8fb4e8" strokeWidth="2" /><g style={{ pointerEvents: 'none' }}><circle cx={tx - 4} cy="379" r="0" /></g>
          <Handle id={'slide-' + (i + 1)} x={tx + TW * (1 - lit[i])} y={379} r={22} onDrag={p => setLit(a => a.map((v, q) => (q === i ? Math.max(0, Math.min(1, 1 - (p.x - tx) / TW)) : v)))}><circle r="22" fill="#fbbf24" stroke="#fff" strokeWidth="3" /><path d="M -6 -8 l -7 8 l 7 8 M 6 -8 l 7 8 l -7 8" stroke="#1f2937" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Handle></g>; })}
      </svg>
    </Panel>
  );
}
