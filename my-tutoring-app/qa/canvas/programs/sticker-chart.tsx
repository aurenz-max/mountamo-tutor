function Display({ params, lumina }) {
  // A pile of fruit, a crate, and a chart with one row per kind of fruit and a row of empty squares. The child taps a
  // fruit to move it from the pile into the crate (or back), and taps a square to press a sticker on it (or peel it off).
  // No numbers are printed. Squares are all one size, so a row of big fruit is no longer than a row of small fruit.
  // params.kinds: the fruit of each chart row, top first. params.pile: the fruits, in pile order.
  // params.big: fruits drawn large. params.inCrate: true starts every fruit in the crate.
  // params.stickers: { row: [square, ...] } stickers already on the chart.
  // params.fill 'crate' turns the task round: the chart is already made (params.stickers, which cannot be changed) and
  //   the child taps fruit from the pile into the crate until the crate holds what the chart shows. params.most then
  //   asks for one more tap: the kind the chart shows the most of (its picture at the start of the row).
  // params.names: { emoji: name } for things that are not fruit (an umbrella, sunglasses).
  // Nothing shows whether the chart is right: the lesson's Check does that.
  const NAME = { '🍎': 'apple', '🍌': 'banana', '🍇': 'grapes', '🍐': 'pear', '🍊': 'orange', '🍉': 'watermelon', '🍓': 'strawberry', '🍋': 'lemon',
    ...(params.names && typeof params.names === 'object' ? params.names : {}) };
  const toCrate = params.fill === 'crate';
  const askMost = params.most === true;
  const kinds = (Array.isArray(params.kinds) && params.kinds.length ? params.kinds : ['🍎', '🍌']).slice(0, 3);
  const pile = (Array.isArray(params.pile) && params.pile.length ? params.pile : ['🍎', '🍎', '🍌']).slice(0, 10);
  const big = Array.isArray(params.big) ? params.big : [];
  const SQUARES = 6;
  const start = {};
  if (params.stickers && typeof params.stickers === 'object') for (const [r, list] of Object.entries(params.stickers)) for (const j of list) start[r + '-' + j] = true;

  const [crate, setCrate] = useState(() => (params.inCrate === true ? pile.map((_, i) => i) : [])); // pile indices in the crate, in the order moved
  const [stuck, setStuck] = useState(start); // 'row-square' -> true
  const [most, setMost] = useState(null); // the row tapped as having the most (params.most)

  const want = kinds.map(k => pile.filter(f => f === k).length);
  const rowSquares = r => Array.from({ length: SQUARES }, (_, j) => j).filter(j => stuck[r + '-' + j]);
  const chartCount = kinds.map((_, r) => rowSquares(r).length);
  const crateCount = kinds.map(k => crate.filter(i => pile[i] === k).length);
  const top = Math.max(...chartCount), mostRow = chartCount.indexOf(top);
  const built = toCrate
    ? kinds.every((_, r) => crateCount[r] === chartCount[r]) && crate.every(i => kinds.includes(pile[i]))
    : kinds.every((_, r) => { const s = rowSquares(r); return s.length === want[r] && s.every((j, k) => j === k); });
  const goalMet = built && (!askMost || most === mostRow);

  useEffect(() => {
    lumina.goal(goalMet);
    const inCrate = new Set(crate);
    const left = pile.filter((_, i) => !inCrate.has(i));
    const tally = list => kinds.map(k => `${NAME[k] || k} ${list.filter(f => f === k).length}`).join(', ');
    lumina.scene({
      fruitStillInPile: left.length ? tally(left) : 'none',
      fruitInCrate: crate.length ? tally(crate.map(i => pile[i])) : 'none',
      chartRows: kinds.map((k, r) => `${NAME[k] || k}: stickers on squares ${rowSquares(r).map(j => j + 1).join(', ') || 'none'} of ${SQUARES}`).join('; '),
      ...(toCrate ? { task: 'fill the crate to match the chart (the chart cannot be changed)' } : {}),
      ...(askMost ? { rowTappedAsMost: most === null ? 'none' : (NAME[kinds[most]] || kinds[most]) } : {}),
    });
  }, [crate, stuck, most, goalMet]);

  const toggleFruit = i => setCrate(c => (c.includes(i) ? c.filter(x => x !== i) : [...c, i]));
  const toggleSquare = (r, j) => !toCrate && setStuck(s => { const n = { ...s }; if (n[r + '-' + j]) delete n[r + '-' + j]; else n[r + '-' + j] = true; return n; });

  const W = 680, H = 360;
  const PILE = { x: 20, y: 20, w: 250, h: 180 }, CRATE = { x: 20, y: 216, w: 250, h: 124 };
  const CH = { x: 292, y: 40 }, SQ = 48, ROW = 70;
  const pilePos = i => ({ x: PILE.x + 38 + (i % 4) * 58 + (Math.floor(i / 4) % 2) * 18, y: PILE.y + 44 + Math.floor(i / 4) * 56 });
  const cratePos = k => ({ x: CRATE.x + 30 + (k % 5) * 47, y: CRATE.y + 36 + Math.floor(k / 5) * 46 });
  const inCrate = new Set(crate);

  const fruit = i => {
    const k = crate.indexOf(i);
    const p = k >= 0 ? cratePos(k) : pilePos(i);
    const size = big.includes(pile[i]) ? (k >= 0 ? 40 : 52) : (k >= 0 ? 26 : 30);
    return <g key={i} id={'fruit-' + i} onClick={() => toggleFruit(i)} style={{ cursor: 'pointer' }}>
      <circle cx={p.x} cy={p.y} r="24" fill="transparent" />
      <Drawn x={p.x} y={p.y + 2} textAnchor="middle" dominantBaseline="middle" fontSize={size * 1.15} lift>{pile[i]}</Drawn>
    </g>;
  };

  return (
    <Panel title="Sticker Chart" caption={toCrate ? 'Tap ' + (params.names ? 'a thing' : 'a fruit') + ' to put it in the crate, tap it again to take it out.' + (askMost ? ' Tap a picture at the start of a row to choose it.' : '') : 'Tap ' + (params.names ? 'a thing' : 'a fruit') + ' to put it in the crate. Tap a square to press a sticker on it, tap again to peel it off.' + (askMost ? ' Tap a picture at the start of a row to choose it.' : '')}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        <ellipse cx={PILE.x + PILE.w / 2} cy={PILE.y + PILE.h - 12} rx={PILE.w / 2 - 6} ry="16" fill="#1e293b" stroke="#475569" />
        <text x={PILE.x + 6} y={PILE.y + 8} fontSize="15" fill="#cbd5e1">pile</text>
        <rect x={CRATE.x} y={CRATE.y} width={CRATE.w} height={CRATE.h} rx="10" fill={Art.fill.wood} stroke="#fdba74" strokeWidth="2" />
        {[1, 2].map(k => <line key={k} x1={CRATE.x} x2={CRATE.x + CRATE.w} y1={CRATE.y + k * CRATE.h / 3} y2={CRATE.y + k * CRATE.h / 3} stroke="#451a03" strokeOpacity="0.6" strokeWidth="2" />)}
        <text x={CRATE.x + CRATE.w - 10} y={CRATE.y + CRATE.h - 10} textAnchor="end" fontSize="15" fill="#fde68a">crate</text>
        <rect x={CH.x - 12} y={CH.y - 24} width={W - CH.x - 8} height={kinds.length * ROW + 34} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {kinds.map((k, r) => <g key={'row' + r}>
          <g id={'kind-' + r} onClick={() => askMost && setMost(m => (m === r ? null : r))} style={{ cursor: askMost ? 'pointer' : 'default' }}>
            {askMost && <circle cx={CH.x + 24} cy={CH.y + r * ROW + SQ / 2 + 2} r="27" fill={most === r ? '#334155' : 'transparent'} stroke={most === r ? '#e2e8f0' : '#475569'} strokeWidth={most === r ? 4 : 2} />}
            <Drawn x={CH.x + 24} y={CH.y + r * ROW + SQ / 2 + 4} textAnchor="middle" dominantBaseline="middle" fontSize="38" lift>{k}</Drawn>
          </g>
          {Array.from({ length: SQUARES }, (_, j) => {
            const x = CH.x + 58 + j * (SQ + 2), y = CH.y + r * ROW + 4;
            const on = stuck[r + '-' + j];
            return <g key={j} id={`sq-${r}-${j}`} onClick={() => toggleSquare(r, j)} style={{ cursor: 'pointer' }}>
              <rect x={x} y={y} width={SQ} height={SQ} fill="#0f172a" stroke="#64748b" strokeWidth="2" />
              {on && <circle cx={x + SQ / 2} cy={y + SQ / 2} r="19" fill="#1e3a5f" stroke="#7dd3fc" strokeWidth="2" />}
              {on && <Drawn x={x + SQ / 2} y={y + SQ / 2 + 2} textAnchor="middle" dominantBaseline="middle" fontSize="30" style={{ pointerEvents: 'none' }}>⭐</Drawn>}
            </g>;
          })}
        </g>)}
        {pile.map((_, i) => fruit(i))}
      </svg>
    </Panel>
  );
}
