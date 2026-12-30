function Display({ params, lumina }) {
  // A tap, one measuring cup and one or two jars. Tap the tap to fill the cup; tap a jar to tip the cup into it. A tally
  // mark appears under the jar for each cup that went in. A cup tipped into a full jar spills on the floor beside that jar and gets no
  // mark. "Tip out" empties a jar. An order card shows what is wanted.
  // params.jars: [{ name, width, cap }] (cap = how many cups the jar holds; its height is drawn from width and cap, so
  // a thin jar is tall). params.card: one word per jar for the order card. params.rule: what the order means
  // ('full' | 'more-left' | 'same' | 'both-full' | 'more-but-lower').
  // Judging jars (params.pick): the child taps the star under a jar to choose it. 'full' and 'empty': every jar that is
  //   (taps toggle). 'more' and 'less': the jar holding more or less water. 'order': tap from least water to most
  //   (each star shows its turn; a tap on a chosen star clears the order). 'holds-more': the jar that holds more cups
  //   when full. params.start: cups already in each jar. params.noTap: no tap and cup, only looking.
  //   params.guess: before any pouring, tap a star as a guess (never judged). Up to three jars; rule 'all-full' or
  //   'none' (only the pick counts).
  // Nothing shows whether the jars match the card: the lesson's Check does that.
  const jars = (Array.isArray(params.jars) && params.jars.length ? params.jars : [{ name: 'jar', width: 110, cap: 4 }]).slice(0, 3)
    .map(j => ({ name: String(j.name || 'jar'), width: Math.max(50, Math.min(220, Number(j.width) || 110)), cap: Math.max(1, Math.min(9, Number(j.cap) || 4)) }));
  const rule = String(params.rule || 'full');
  const card = Array.isArray(params.card) ? params.card : jars.map(() => 'full');
  const BIG = jars.length === 1 ? 1.65 : jars.length === 2 ? 1.25 : 1; // every jar is drawn this much bigger than its width in params
  const UNIT = 4000 * BIG; // drawn area of one cup of water, for a jar BIG times as wide
  const hOf = j => (j.cap * UNIT) / j.width;

  const start = Array.isArray(params.start) ? params.start : [];
  const [cups, setCups] = useState(() => jars.map((j, i) => Math.max(0, Math.min(j.cap, Number(start[i]) || 0))));
  const PICKS = ['full', 'empty', 'more', 'less', 'order', 'holds-more'];
  const pickRule = PICKS.includes(params.pick) ? params.pick : null;
  const noTap = params.noTap === true, guessing = params.guess === true;
  const [picked, setPicked] = useState([]); // jar indices, in the order tapped
  const [guess, setGuess] = useState(null);
  const poured = useRef(false);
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
    if (rule === 'all-full') return jars.every((j, i) => cups[i] === j.cap);
    if (rule === 'none') return true;
    return false;
  })();
  // The jars the pick is right for, from the jars as they stand (a pick judges what the child sees, not the start).
  const rightPick = (() => {
    const idx = jars.map((_, i) => i), most = Math.max(...cups), least = Math.min(...cups), capMost = Math.max(...jars.map(j => j.cap));
    if (pickRule === 'full') return { set: idx.filter(i => cups[i] === jars[i].cap) };
    if (pickRule === 'empty') return { set: idx.filter(i => cups[i] === 0) };
    if (pickRule === 'more') return { one: idx.filter(i => cups[i] === most) };
    if (pickRule === 'less') return { one: idx.filter(i => cups[i] === least) };
    if (pickRule === 'holds-more') return { one: idx.filter(i => jars[i].cap === capMost) };
    if (pickRule === 'order') return { order: [...idx].sort((x, y) => cups[x] - cups[y]) };
    return null;
  })();
  const pickMet = !rightPick ? true
    : rightPick.set ? picked.length === rightPick.set.length && rightPick.set.every(i => picked.includes(i))
    : rightPick.one ? picked.length === 1 && rightPick.one.length === 1 && picked[0] === rightPick.one[0]
    : picked.length === jars.length && new Set(cups).size === jars.length && picked.every((p, k) => p === rightPick.order[k]);
  const tapStar = i => {
    if (guessing && guess === null && !poured.current) { setGuess(i); return; }
    if (pickRule === 'order') setPicked(p => (p.includes(i) ? [] : [...p, i]));
    else if (pickRule === 'full' || pickRule === 'empty') setPicked(p => (p.includes(i) ? p.filter(x => x !== i) : [...p, i]));
    else setPicked(p => (p[0] === i ? [] : [i]));
  };

  useEffect(() => {
    if (rule === 'both-full' && jars.length === 2 && jars[0].cap !== jars[1].cap) {
      const big = jars[0].cap > jars[1].cap ? 0 : 1, tall = hOf(jars[0]) > hOf(jars[1]) ? 0 : 1;
      const words = [...jars.map(j => 'the ' + j.name + ' jar'), 'the same'];
      lumina.answer('the ' + jars[big].name + ' jar', tall !== big ? [{ says: 'the ' + jars[tall].name + ' jar', because: 'judged by how high the water is' }] : [], words);
    }
  }, []);

  useEffect(() => {
    lumina.goal(goalMet && pickMet);
    lumina.scene({
      jars: jars.map((j, i) => `${j.name} jar: ${cups[i]} cup(s) poured in (${cups[i]} tally marks), ${cups[i] >= j.cap ? 'full to the top' : cups[i] === 0 ? 'empty' : 'part full'}`).join('; '),
      orderCard: jars.map((j, i) => `${j.name}: ${card[i]}`).join(', '),
      cup: cupFull ? 'full of water' : 'empty',
      spilledOnFloor: spilled ? `${spilled} cup(s)` : 'nothing',
      ...(pickRule ? { starsTapped: picked.length ? picked.map(i => jars[i].name + ' jar').join(', ') : 'none' } : {}),
      ...(guessing ? { guess: guess === null ? 'not yet' : jars[guess].name + ' jar' } : {}),
      ...(jars.length === 2 ? { waterStandsHigherIn: (() => { const h0 = level(0) * hOf(jars[0]), h1 = level(1) * hOf(jars[1]); return h0 === h1 ? (h0 === 0 ? 'neither jar (both empty)' : 'neither jar (same height)') : 'the ' + jars[h0 > h1 ? 0 : 1].name + ' jar'; })() } : {}),
    });
  }, [cups, cupFull, spilled, picked, guess, goalMet, pickMet]);

  const fill = () => { if (!(guessing && guess === null)) setCupFull(true); };
  const pour = i => {
    if (!cupFull) return;
    poured.current = true;
    setCupFull(false);
    if (cups[i] >= jars[i].cap) { setSpilled(s => s + 1); setSpillAt(i); return; }
    setCups(c => c.map((v, k) => (k === i ? v + 1 : v)));
  };
  const tipOut = i => setCups(c => c.map((v, k) => (k === i ? 0 : v)));

  const W = 680, H = 444, FLOOR = 326;
  const cx = i => (jars.length === 1 ? 445 : jars.length === 2 ? [292, 516][i] : noTap ? [170, 340, 510][i] : [290, 445, 600][i]);

  // The bench in Lumina's look: lit glass, water with a surface, real flames, brushed steel, a wooden board.
  const still = { pointerEvents: 'none' };
  const water3 = (x, y, w, h) => h > 0 && <g style={still}>
    <rect x={x} y={y} width={w} height={h} fill={Art.fill.water} opacity="0.5" />
    <rect x={x + w * 0.07} y={y + 2} width={w * 0.09} height={Math.max(0, h - 4)} rx="3" fill="#fff" opacity="0.13" />
    <ellipse cx={x + w / 2} cy={y} rx={w / 2} ry={Math.min(4, h / 2)} fill="#bae6fd" opacity="0.5" />
  </g>;
  const glass3 = d => <g style={still} strokeLinejoin="round" strokeLinecap="round"><path d={d} fill="#bae6fd" fillOpacity="0.06" stroke="#bae6fd" strokeOpacity="0.16" strokeWidth="9" /><path d={d} fill="none" stroke="#dbeafe" strokeWidth="2.6" /></g>;
  const flame3 = (x, y, s, key) => <g key={key} transform={`translate(${x} ${y}) scale(${s || 1})`} style={still}>
    <circle cy="-9" r="19" fill={Art.fill.glow} />
    <path d="M -9 0 Q -13 -10 -4 -17 Q -4 -12 0 -11 Q 3 -17 0 -24 Q 13 -14 9 0 Z" fill="#f97316" stroke="#fdba74" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M -5 0 Q -7 -7 0 -14 Q 7 -7 5 0 Z" fill="#fde047" /><path d="M -5 0 Q 0 -6 5 0 Z" fill="#60a5fa" />
  </g>;
  const steel = (x, y, w, h, rx) => <g style={still}><rect x={x} y={y} width={w} height={h} rx={rx} fill="#475569" /><rect x={x} y={y} width={w} height={h} rx={rx} fill={Art.fill.metal} opacity="0.45" stroke="#e2e8f0" strokeWidth="1.6" /></g>;
  const board = (x, y, w, h) => <g style={still}><rect x={x} y={y} width={w} height={h} rx="3" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.6" /><path d={`M ${x + 14} ${y + h * 0.55} H ${x + w * 0.4} M ${x + w * 0.52} ${y + h * 0.45} H ${x + w - 18}`} stroke="#e0a26a" strokeOpacity="0.35" strokeWidth="1.2" /></g>;
  const jar = i => {
    const j = { ...jars[i], width: jars[i].width * BIG }, h = hOf(jars[i]), x = cx(i) - j.width / 2, top = FLOOR - h;
    const wh = level(i) * h;
    return <g key={i}>
      <g id={'jar-' + i} onClick={() => pour(i)} style={{ cursor: cupFull ? 'pointer' : 'default' }}>
        <rect x={x - 10} y={top - 14} width={j.width + 20} height={h + 14} fill="transparent" />
        {water3(x, FLOOR - wh, j.width, wh)}
        {glass3(`M ${x} ${top - 8} L ${x} ${FLOOR} L ${x + j.width} ${FLOOR} L ${x + j.width} ${top - 8}`)}
      </g>
      <text x={cx(i)} y={FLOOR + 28} textAnchor="middle" fontSize="18" fill="#cbd5e1">{j.name} jar</text>
      <g>{Array.from({ length: noTap ? 0 : cups[i] }, (_, k) => {
        const g = Math.floor(k / 5), m = k % 5, bx = cx(i) - 40 + g * 44;
        return m < 4
          ? <line key={k} x1={bx + m * 8} x2={bx + m * 8} y1={FLOOR + 36} y2={FLOOR + 62} stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
          : <line key={k} x1={bx - 4} x2={bx + 28} y1={FLOOR + 58} y2={FLOOR + 40} stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />;
      })}</g>
      {pickRule ? <g id={'pick-' + i} onClick={() => tapStar(i)} style={{ cursor: 'pointer' }} transform={`translate(${cx(i)} ${FLOOR + 92})`}>
        <circle r="24" fill={picked.includes(i) ? '#334155' : '#1e293b'} stroke={picked.includes(i) ? '#e2e8f0' : '#475569'} strokeWidth={picked.includes(i) ? 4 : 2} />
        {guess === i && <circle r="31" fill="none" stroke="#fbbf24" strokeWidth="3" strokeDasharray="5 5" />}
        {pickRule === 'order' && picked.includes(i)
          ? <text y="1" textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="700" fill="#e2e8f0">{picked.indexOf(i) + 1}</text>
          : <Drawn y="1" textAnchor="middle" dominantBaseline="middle" fontSize="28">⭐</Drawn>}
      </g> : <g id={'empty-' + i} onClick={() => tipOut(i)} style={{ cursor: cups[i] ? 'pointer' : 'default' }} opacity={cups[i] ? 1 : 0.35}>
        <rect x={cx(i) - 50} y={FLOOR + 70} width="100" height="44" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
        <text x={cx(i)} y={FLOOR + 93} textAnchor="middle" dominantBaseline="middle" fontSize="18" fill="#e2e8f0">Tip out</text>
      </g>}
    </g>;
  };

  return (
    <Panel title="Cups to Fill" caption={noTap ? 'Tap the star under a jar to choose it.' : pickRule ? 'Tap the tap to fill the cup. Tap a jar to pour the cup in. Tap the star under a jar to choose it.' : 'Tap the tap to fill the cup. Tap a jar to pour the cup in. Tip out empties a jar.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {board(20, FLOOR + 1, W - 40, 8)}
        {!noTap && <g transform="translate(-6 32) scale(1.25)">
        <g id="tap" onClick={fill} style={{ cursor: 'pointer' }}>
          <rect x="20" y="40" width="150" height="70" fill="transparent" />
          <rect x="18" y="50" width="12" height="36" rx="3" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.5" />
          <path d="M 28 58 H 116 Q 136 58 136 78 V 98 H 111 V 86 Q 111 80 104 80 H 28 Z" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.8" strokeLinejoin="round" /><rect x="107" y="96" width="33" height="7" rx="2.5" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.4" />
          <rect x="68" y="48" width="9" height="12" fill={Art.fill.metal} /><rect x="48" y="39" width="49" height="12" rx="6" fill="#c22f3c" /><rect x="48" y="39" width="49" height="12" rx="6" fill={Art.fill.shade} stroke="#fca5a5" strokeWidth="1.6" />
          {cupFull && <line x1="123" x2="123" y1="102" y2="150" stroke="#38bdf8" strokeWidth="5" opacity="0.4" />}
        </g>
        <g id="cup">
          {cupFull && <g><path d="M 98.6 156 L 104 200 L 142 200 L 147.4 156 Z" fill={Art.fill.water} opacity="0.85" /><ellipse cx="123" cy="156" rx="24" ry="3.4" fill="#bae6fd" /></g>}
          <path d="M 147 162 Q 168 168 145 189" fill="none" stroke="#dbeafe" strokeWidth="3.6" />{glass3('M 98 151 L 104 200 L 142 200 L 148 151')}
          <text x="123" y="222" textAnchor="middle" fontSize="15" fill="#cbd5e1">cup</text>
        </g>
        </g>}
        {spilled > 0 && (() => { const rx = Math.min(40, 20 + spilled * 10); return <ellipse cx={cx(spillAt) - (jars[spillAt].width * BIG) / 2 - 6 - rx} cy={FLOOR - 2} rx={rx} ry="8" fill="#38bdf8" opacity="0.5" />; })()}
        {!(pickRule && !Array.isArray(params.card)) && <g>
          <rect x="20" y="10" width="640" height="48" rx="12" fill="#1c2c4e" stroke="#8fb4e8" strokeWidth="1.8" />
          <text x="42" y="40" fontSize="18" fill="#bfdbfe" fontWeight="700">Order</text>
          {jars.map((j, i) => <text key={i} x={cx(i)} y="40" textAnchor="middle" fontSize="18" fill="#f1f5f9">{j.name} jar: {card[i]}</text>)}
        </g>}
        {jars.map((_, i) => jar(i))}
      </svg>
    </Panel>
  );
}
