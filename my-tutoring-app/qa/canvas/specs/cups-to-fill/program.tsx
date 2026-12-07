function Display({ params, lumina }) {
  // A tap, one measuring cup and one or two jars. Tap the tap to fill the cup; tap a jar to tip the cup into it. A tally
  // mark appears under the jar for each cup that went in. A cup tipped into a full jar spills on the floor beside that jar and gets no
  // mark. "Tip out" empties a jar. An order card shows what is wanted.
  // params.jars: [{ name, width, cap }] (cap = how many cups the jar holds; its height is drawn from width and cap, so
  // a thin jar is tall). params.card: one word per jar for the order card. params.rule: what the order means
  // ('full' | 'more-left' | 'same' | 'both-full' | 'more-but-lower').
  // Nothing shows whether the jars match the card: the lesson's Check does that.
  const jars = (Array.isArray(params.jars) && params.jars.length ? params.jars : [{ name: 'jar', width: 110, cap: 4 }]).slice(0, 2)
    .map(j => ({ name: String(j.name || 'jar'), width: Math.max(50, Math.min(220, Number(j.width) || 110)), cap: Math.max(1, Math.min(9, Number(j.cap) || 4)) }));
  const rule = String(params.rule || 'full');
  const card = Array.isArray(params.card) ? params.card : jars.map(() => 'full');
  const UNIT = 4000; // drawn area of one cup of water
  const hOf = j => (j.cap * UNIT) / j.width;

  const [cups, setCups] = useState(() => jars.map(() => 0));
  const [cupFull, setCupFull] = useState(false);
  const [spilled, setSpilled] = useState(0);
  const [spillAt, setSpillAt] = useState(0);

  const level = i => cups[i] / jars[i].cap;
  const goalMet = (() => {
    const [a, b] = cups;
    if (rule === 'full') return a === jars[0].cap;
    if (rule === 'more-left') return a > b;
    if (rule === 'same') return a > 0 && a === b;
    if (rule === 'both-full') return a === jars[0].cap && b === jars[1].cap;
    if (rule === 'more-but-lower') return a === jars[0].cap && b > a && level(1) * hOf(jars[1]) < level(0) * hOf(jars[0]);
    return false;
  })();

  useEffect(() => {
    if (rule === 'both-full' && jars.length === 2 && jars[0].cap !== jars[1].cap) {
      const big = jars[0].cap > jars[1].cap ? 0 : 1, tall = hOf(jars[0]) > hOf(jars[1]) ? 0 : 1;
      const words = [...jars.map(j => 'the ' + j.name + ' jar'), 'the same'];
      lumina.answer('the ' + jars[big].name + ' jar', tall !== big ? [{ says: 'the ' + jars[tall].name + ' jar', because: 'judged by how high the water is' }] : [], words);
    }
  }, []);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      jars: jars.map((j, i) => `${j.name} jar: ${cups[i]} cup(s) poured in (${cups[i]} tally marks), ${cups[i] >= j.cap ? 'full to the top' : cups[i] === 0 ? 'empty' : 'part full'}`).join('; '),
      orderCard: jars.map((j, i) => `${j.name}: ${card[i]}`).join(', '),
      cup: cupFull ? 'full of water' : 'empty',
      spilledOnFloor: spilled ? `${spilled} cup(s)` : 'nothing',
      ...(jars.length === 2 ? { waterStandsHigherIn: (() => { const h0 = level(0) * hOf(jars[0]), h1 = level(1) * hOf(jars[1]); return h0 === h1 ? (h0 === 0 ? 'neither jar (both empty)' : 'neither jar (same height)') : 'the ' + jars[h0 > h1 ? 0 : 1].name + ' jar'; })() } : {}),
    });
  }, [cups, cupFull, spilled, goalMet]);

  const fill = () => setCupFull(true);
  const pour = i => {
    if (!cupFull) return;
    setCupFull(false);
    if (cups[i] >= jars[i].cap) { setSpilled(s => s + 1); setSpillAt(i); return; }
    setCups(c => c.map((v, k) => (k === i ? v + 1 : v)));
  };
  const tipOut = i => setCups(c => c.map((v, k) => (k === i ? 0 : v)));

  const W = 680, H = 430, FLOOR = 318;
  const cx = i => (jars.length === 1 ? 430 : [320, 540][i]);

  const jar = i => {
    const j = jars[i], h = hOf(j), x = cx(i) - j.width / 2, top = FLOOR - h;
    const wh = level(i) * h;
    return <g key={i}>
      <g id={'jar-' + i} onClick={() => pour(i)} style={{ cursor: cupFull ? 'pointer' : 'default' }}>
        <rect x={x - 10} y={top - 14} width={j.width + 20} height={h + 14} fill="transparent" />
        {wh > 0 && <rect x={x} y={FLOOR - wh} width={j.width} height={wh} fill="#38bdf8" opacity="0.8" />}
        <path d={`M ${x} ${top - 8} L ${x} ${FLOOR} L ${x + j.width} ${FLOOR} L ${x + j.width} ${top - 8}`} fill="none" stroke="#cbd5e1" strokeWidth="4" strokeLinejoin="round" />
      </g>
      <text x={cx(i)} y={FLOOR + 24} textAnchor="middle" fontSize="15" fill="#cbd5e1">{j.name} jar</text>
      <g>{Array.from({ length: cups[i] }, (_, k) => {
        const g = Math.floor(k / 5), m = k % 5, bx = cx(i) - 40 + g * 44;
        return m < 4
          ? <line key={k} x1={bx + m * 8} x2={bx + m * 8} y1={FLOOR + 36} y2={FLOOR + 62} stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
          : <line key={k} x1={bx - 4} x2={bx + 28} y1={FLOOR + 58} y2={FLOOR + 40} stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />;
      })}</g>
      <g id={'empty-' + i} onClick={() => tipOut(i)} style={{ cursor: cups[i] ? 'pointer' : 'default' }} opacity={cups[i] ? 1 : 0.35}>
        <rect x={cx(i) - 50} y={FLOOR + 70} width="100" height="44" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
        <text x={cx(i)} y={FLOOR + 93} textAnchor="middle" dominantBaseline="middle" fontSize="16" fill="#e2e8f0">Tip out</text>
      </g>
    </g>;
  };

  return (
    <Panel title="Cups to Fill" caption="Tap the tap to fill the cup. Tap a jar to pour the cup in. Tip out empties a jar.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <line x1="20" x2={W - 20} y1={FLOOR + 2} y2={FLOOR + 2} stroke="#475569" strokeWidth="3" />
        <g id="tap" onClick={fill} style={{ cursor: 'pointer' }}>
          <rect x="20" y="40" width="150" height="70" fill="transparent" />
          <rect x="24" y="56" width="110" height="22" rx="6" fill="#94a3b8" />
          <rect x="112" y="56" width="22" height="46" rx="5" fill="#94a3b8" />
          <rect x="50" y="40" width="44" height="14" rx="5" fill="#ef4444" />
          {cupFull && <line x1="123" x2="123" y1="102" y2="150" stroke="#38bdf8" strokeWidth="5" opacity="0.4" />}
        </g>
        <g id="cup">
          <path d="M 98 152 L 104 200 L 142 200 L 148 152 Z" fill={cupFull ? '#38bdf8' : '#1e293b'} stroke="#e2e8f0" strokeWidth="3" />
          <path d="M 148 162 Q 166 168 146 188" fill="none" stroke="#e2e8f0" strokeWidth="3" />
          <text x="123" y="222" textAnchor="middle" fontSize="15" fill="#cbd5e1">cup</text>
        </g>
        {spilled > 0 && (() => { const rx = Math.min(40, 20 + spilled * 10); return <ellipse cx={cx(spillAt) - jars[spillAt].width / 2 - 6 - rx} cy={FLOOR - 2} rx={rx} ry="8" fill="#38bdf8" opacity="0.5" />; })()}
        <g>
          <rect x="450" y="14" width="210" height={30 + jars.length * 30} rx="12" fill="#f8fafc" />
          <text x="555" y="34" textAnchor="middle" fontSize="15" fill="#334155" fontWeight="700">Order</text>
          {jars.map((j, i) => <text key={i} x="466" y={60 + i * 30} fontSize="17" fill="#0f172a">{j.name} jar: {card[i]}</text>)}
        </g>
        {jars.map((_, i) => jar(i))}
      </svg>
    </Panel>
  );
}
