function Display({ params, lumina }) {
  // Then and Now Press: an ending changes what a word means. -s says more than one (dogs) or that someone does it
  // (Tom paints), -ing says it is happening now, -ed says it already happened. Each card is a sentence with one word
  // in the press; the child picks a stamp (-s, -ing, -ed, or no ending) and taps the word to stamp it.
  // params.cards: [{ id, pic, before, after, root, end (the ending on the word at the start, '' for none), want
  //   (the whole right word; read by the goal only, never drawn or put in the scene) }], up to 3.
  // params.ends: the stamps offered, from 's', 'ing', 'ed'. A no-ending stamp is always there.
  // Tapping a card's picture reads its sentence aloud with the word as it is now, so a child can hear "Yesterday I
  // kicking the ball" and fix it. Nothing marks a card right or wrong: the lesson's Check does that.
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : [
    { id: 'a', pic: '🐶🐶', before: 'Look at the two', after: '.', root: 'dog', end: '', want: 'dogs' },
  ]).slice(0, 3);
  const ends = (Array.isArray(params.ends) && params.ends.length ? params.ends : ['s', 'ing', 'ed']).filter(e => ['s', 'ing', 'ed'].includes(e));
  const stamps = [...ends, ''];

  const [on, setOn] = useState(() => Object.fromEntries(cards.map(c => [c.id, c.end || ''])));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = e => { picked.current = e; setPick(e); };

  const word = c => c.root + on[c.id];
  const goalMet = cards.every(c => word(c) === c.want);
  const sentence = c => `${c.before} ${word(c)}${/^[.,!?]/.test(c.after) ? '' : ' '}${c.after}`.trim();

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      cards: cards.map((c, i) => `card ${i + 1}: "${sentence(c)}"`).join('; '),
      stampsOffered: stamps.map(e => (e ? '-' + e : 'no ending')).join(', '),
      stampPicked: pick === null ? 'none' : pick ? '-' + pick : 'no ending',
    });
  }, [on, pick, goalMet]);

  const tapStamp = e => choose(e);
  const tapWord = id => { const e = picked.current; if (e === null) return; setOn(m => ({ ...m, [id]: e })); };

  const W = 700, CH = 120, GAP = 14, TOP = 16;
  const FS = 30, CW = FS * 0.56;
  const H = TOP + cards.length * (CH + GAP) + 130;
  const font = { fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' };

  // The mark for "tap to hear it": a plain speaker, not a picture.
  const speaker = (x, y, s = 1) => <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}><path d="M -10 -3.5 H -5.5 L 0 -8.5 V 8.5 L -5.5 3.5 H -10 Z" fill="#94a3b8" /><path d="M 4.5 -4.5 Q 7.5 0 4.5 4.5 M 8.5 -8 Q 13.5 0 8.5 8" /></g>;
  const card = (c, i) => {
    const y = TOP + i * (CH + GAP), mid = y + CH / 2;
    const bw = c.before.length * FS * 0.6 + 8, rootW = c.root.length * CW, endW = Math.max(on[c.id].length, 1) * CW;
    const boxW = rootW + endW + 34, boxX = 150 + bw + 12;
    const afterX = boxX + boxW + (/^[.,!?]/.test(c.after) ? 4 : 12);
    return <g key={c.id}>
      <rect x={12} y={y} width={W - 24} height={CH} rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
      <g id={'pic-' + c.id} onClick={() => lumina.say(sentence(c))} style={{ cursor: 'pointer' }}>
        <rect x={24} y={y + 10} width={112} height={CH - 20} rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
        {Array.from(String(c.pic).replace(/\uFE0F/g, '')).map((e, k, all) => <Drawn lift key={k} x={80 + (k - (all.length - 1) / 2) * 50} y={mid - 8} textAnchor="middle" dominantBaseline="central" fontSize={all.length > 1 ? 38 : 56} style={{ pointerEvents: 'none' }}>{e}</Drawn>)}
        {speaker(80, y + CH - 23, 0.95)}
      </g>
      <text x={150} y={mid} dominantBaseline="central" fontSize={FS} fontWeight="600" fill="#f8fafc" style={{ ...font, pointerEvents: 'none' }}>{c.before}</text>
      <g id={'word-' + c.id} onClick={() => tapWord(c.id)} style={{ cursor: pick !== null ? 'pointer' : 'default' }}>
        <rect x={boxX} y={mid - 30} width={boxW} height={60} rx="10" fill="#fef3c7" stroke={pick !== null ? '#22d3ee' : '#92400e'} strokeWidth="3" strokeDasharray={pick !== null ? '7 5' : undefined} />
        <text x={boxX + 14} y={mid + 2} dominantBaseline="central" fontSize={FS} fontWeight="700" style={{ ...font, pointerEvents: 'none' }}>
          <tspan fill="#1e293b">{c.root}</tspan><tspan fill="#b45309">{on[c.id]}</tspan>
        </text>
      </g>
      <text x={afterX} y={mid} dominantBaseline="central" fontSize={FS} fontWeight="600" fill="#f8fafc" style={{ ...font, pointerEvents: 'none' }}>{c.after}</text>
    </g>;
  };

  const SY = TOP + cards.length * (CH + GAP) + 14, SW = 130, SG = 18;
  const sx = j => (W - (stamps.length * SW + (stamps.length - 1) * SG)) / 2 + j * (SW + SG);

  return (
    <Panel title="Then and Now Press" caption="Tap a stamp, then tap a word to stamp its ending. Tap a picture to hear its sentence.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        {cards.map(card)}
        <rect x={12} y={SY - 8} width={W - 24} height={104} rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {stamps.map((e, j) => (
          <g key={e || 'none'} id={'stamp-' + (e || 'none')} onClick={() => tapStamp(e)} style={{ cursor: 'pointer' }}>
            <rect x={sx(j)} y={SY + 8} width={SW} height={72} rx="14" fill={pick === e ? '#0e7490' : '#7c2d12'} stroke={pick === e ? '#22d3ee' : '#fdba74'} strokeWidth={pick === e ? 4 : 2} />
            <text x={sx(j) + SW / 2} y={SY + 44} textAnchor="middle" dominantBaseline="central" fontSize={e ? 32 : 24} fontWeight="700" fill="#fff7ed" style={{ ...font, pointerEvents: 'none' }}>{e ? '-' + e : 'no ending'}</text>
          </g>
        ))}
      </svg>
    </Panel>
  );
}
