function Display({ params, lumina }) {
  // Who am I? Eight picture cards lie face up. The clues come one at a time: the first shows at the start, and the
  // child taps "next clue" for the next. After each clue the child taps every card the clue rules out to turn it face
  // down (tap again to turn it back up). The card left standing when every clue is read is the answer.
  // params.cards: [{ k, e, name }]. params.clues: the clue sentences in order. params.answer: the card every clue fits.
  // params.first: the card a child who stops listening early says; params.because: why (default: the first clue fits it).
  // Nothing shows whether a card is right: the lesson's Check does that.
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : [{ k: 'sun', e: '☀️', name: 'sun' }, { k: 'banana', e: '🍌', name: 'banana' }]).slice(0, 8);
  const clues = (Array.isArray(params.clues) && params.clues.length ? params.clues : ['I am yellow.', 'Monkeys eat me.']).map(String).slice(0, 4);
  const answer = cards.find(c => c.k === params.answer) || cards[0];
  const first = cards.find(c => c.k === params.first);

  const [read, setRead] = useState(1);
  const [down, setDown] = useState({});

  const standing = cards.filter(c => !down[c.k]);
  const goalMet = read === clues.length && standing.length === 1 && standing[0].k === answer.k;
  useEffect(() => {
    lumina.answer(answer.name, first && first.k !== answer.k ? [{ says: first.name, because: params.because ? String(params.because) : 'took the card the first clue fits and stopped listening' }] : []);
  }, []);
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      cluesRead: clues.slice(0, read).map((c, i) => `clue ${i + 1}: ${c}`).join(' '),
      newClue: clues[read - 1],
      cluesLeft: clues.length - read,
      faceUp: standing.map(c => c.name).join(', ') || 'none',
      faceDown: cards.filter(c => down[c.k]).map(c => c.name).join(', ') || 'none',
    });
  }, [read, down, goalMet]);

  const flip = k => setDown(D => ({ ...D, [k]: !D[k] }));
  const next = () => setRead(r => Math.min(clues.length, r + 1));

  const W = 680;
  const CLUE_Y = 14, LINE = 34, CLUE_H = clues.length * LINE + 16;
  const CARD_Y = CLUE_Y + CLUE_H + 22, CS = 132, CG = 14;
  const cols = Math.min(4, cards.length);
  const cx = i => (W - (cols * CS + (cols - 1) * CG)) / 2 + (i % cols) * (CS + CG);
  const cy = i => CARD_Y + Math.floor(i / cols) * (CS + CG);
  const H = CARD_Y + Math.ceil(cards.length / cols) * (CS + CG) + 6;
  const more = read < clues.length;

  return (
    <Panel title="Who Am I?" caption="Tap a card to turn it over. Tap next clue to hear the next clue.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        <rect x="20" y={CLUE_Y} width={W - 40} height={CLUE_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {clues.slice(0, read).map((c, i) => <g key={i}>
          <circle cx="48" cy={CLUE_Y + 25 + i * LINE} r="12" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="48" y={CLUE_Y + 26 + i * LINE} textAnchor="middle" dominantBaseline="central" fontSize="14" fill="#e2e8f0">{i + 1}</text>
          <text x="72" y={CLUE_Y + 26 + i * LINE} dominantBaseline="central" fontSize="20" fill={i === read - 1 ? '#f8fafc' : '#94a3b8'}>{c}</text>
        </g>)}
        {more && <g id="next" onClick={next} style={{ cursor: 'pointer' }}>
          <rect x={W - 178} y={CLUE_Y + 8 + (read - 1) * LINE} width="142" height="44" rx="12" fill="#334155" stroke="#e2e8f0" strokeWidth="2" />
          <path d={`M${W - 162} ${CLUE_Y + 31 + (read - 1) * LINE} h16 m-6 -7 l7 7 l-7 7`} stroke="#e2e8f0" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }} />
          <text x={W - 97} y={CLUE_Y + 31 + (read - 1) * LINE} textAnchor="middle" dominantBaseline="central" fontSize="18" fill="#e2e8f0" style={{ pointerEvents: 'none' }}>next clue</text>
        </g>}
        {cards.map((c, i) => {
          const x = cx(i), y = cy(i), d = !!down[c.k];
          return <g key={c.k} onClick={() => flip(c.k)} style={{ cursor: 'pointer' }}>
            <rect id={'card-' + c.k} x={x} y={y} width={CS} height={CS} rx="14" fill={d ? '#312e81' : '#1e293b'} stroke={d ? '#6366f1' : '#94a3b8'} strokeWidth="2" />
            {d
              ? <g style={{ pointerEvents: 'none' }}><g opacity="0.3"><Drawn x={x + CS / 2} y={y + CS / 2} textAnchor="middle" dominantBaseline="central" fontSize="66">{c.e}</Drawn></g><path d={`M${x + 20} ${y + 20} l${CS - 40} ${CS - 40} M${x + CS - 20} ${y + 20} l${-(CS - 40)} ${CS - 40}`} stroke="#6366f1" strokeWidth="4" opacity="0.8" /></g>
              : <Drawn lift x={x + CS / 2} y={y + CS / 2 - 2} textAnchor="middle" dominantBaseline="central" fontSize="86" style={{ pointerEvents: 'none' }}>{c.e}</Drawn>}
          </g>;
        })}
      </svg>
    </Panel>
  );
}
