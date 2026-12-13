function Display({ params, lumina }) {
  // Tell Puppy (preschool, age 3): saying the word. A thing sits in the window of a fence; Puppy is on the other side
  // and cannot see it. The child tells Puppy what it is, out loud ("a ball!"), and Puppy runs to bring that thing. A
  // child who does not talk taps one of three picture cards, which says its word and sends Puppy the same way. Puppy
  // brings whatever it was told, right or wrong. Naming things out loud (expressive words), then a colour and a thing.
  // The kit's useHeard and heardWord (the child's voice), lumina.say (a card's word) and Buddy (Puppy).
  // params.show: the thing in the window. params.cards: three things on cards, left to right.
  const W = 680, H = 450;
  const THINGS = {
    ball: { words: [['ball']], say: 'ball', pic: '⚽' }, cup: { words: [['cup', 'mug']], say: 'cup', pic: '🥤' }, shoe: { words: [['shoe', 'sneaker', 'boot']], say: 'shoe', pic: '👟' },
    banana: { words: [['banana']], say: 'banana', pic: '🍌' }, apple: { words: [['apple']], say: 'apple', pic: '🍎' }, hat: { words: [['hat', 'cap']], say: 'hat', pic: '🧢' },
    'red-ball': { words: [['red'], ['ball']], say: 'red ball', ball: '#ef4444' }, 'blue-ball': { words: [['blue'], ['ball']], say: 'blue ball', ball: '#3b82f6' },
    'red-car': { words: [['red'], ['car']], say: 'red car', pic: '🚗' }, bear: { words: [['bear', 'teddy']], say: 'teddy bear', pic: '🧸' },
    duck: { words: [['duck', 'ducky']], say: 'duck', pic: '🦆' }, spoon: { words: [['spoon']], say: 'spoon', pic: '🥄' },
  };
  const show = THINGS[params.show] ? params.show : 'ball';
  const cards = (Array.isArray(params.cards) ? params.cards : ['cup', 'ball', 'shoe']).filter(c => THINGS[c]).slice(0, 3);
  const [told, setTold] = useState([]);
  const [puzzled, setPuzzled] = useState(0);
  // The most specific thing the words name: 'red ball' beats 'ball'. Every word of a thing's name must be heard.
  const named = text => {
    let best = null, size = 0;
    for (const k of Object.keys(THINGS)) {
      const ws = THINGS[k].words;
      if (ws.every(alts => heardWord(text, alts)) && ws.length > size) { best = k; size = ws.length; }
    }
    return best;
  };
  const tell = k => { setTold(t => [...t.slice(-4), k]); playSound('boing', { loud: 0.4 }); };
  useHeard((text, done) => { if (!done) return; const k = named(text); if (k) tell(k); else setPuzzled(n => n + 1); });
  const brought = told.length ? told[told.length - 1] : null;
  useEffect(() => { lumina.answer(THINGS[show].say); }, []);
  useEffect(() => {
    lumina.goal(brought === show);
    lumina.scene({ inTheWindow: THINGS[show].say, cards: cards.map(c => THINGS[c].say), puppyWasTold: told.length ? told.map(k => THINGS[k].say) : 'nothing yet', puppyIsHolding: brought ? THINGS[brought].say : 'nothing', wordsPuppyDidNotKnow: puzzled });
  }, [told, puzzled]);

  const thing = (k, s) => THINGS[k].ball
    ? <g transform={`scale(${s})`}><circle r="40" fill={THINGS[k].ball} stroke="#0f172a" strokeWidth="4" /><path d="M -38 -6 Q 0 18 38 -6" fill="none" stroke="#fff" strokeWidth="6" /></g>
    : <text textAnchor="middle" dominantBaseline="central" fontSize={84 * s}>{THINGS[k].pic}</text>;
  return (
    <Panel title="Over the Fence" caption="Say what you see, or tap its picture.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="#bae6fd" />
        <rect y="250" width={W} height="200" rx="14" fill="#86efac" />
        <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${300 + i * 26} 300 V 120 l 12 -16 l 12 16 V 300 Z`} fill="#d6a36a" stroke="#7c4a1e" strokeWidth="3" />)}
          <rect x="296" y="150" width="160" height="14" fill="#b07a45" /><rect x="296" y="250" width="160" height="14" fill="#b07a45" />
          <g transform="translate(150 170)"><rect x="-80" y="-70" width="160" height="140" rx="12" fill="#fff7ed" stroke="#92400e" strokeWidth="6" />{thing(show, 1)}</g>
          <Buddy kind="dog" x={560} y={300} size={0.9} mood={brought ? 'happy' : 'calm'} act={brought ? 'jump' : puzzled ? 'shake' : null} actKey={told.length * 10 + puzzled} />
          {brought && <g transform="translate(615 255)">{thing(brought, 0.5)}</g>}
        </g>
        {cards.map((c, i) => {
          const x = 190 + i * 150;
          return <g key={c} id={'card-' + c} onClick={() => { lumina.say(THINGS[c].say); tell(c); }} style={{ cursor: 'pointer' }}>
            <rect x={x - 60} y="320" width="120" height="112" rx="14" fill="#fff" stroke="#475569" strokeWidth="3" />
            <g transform={`translate(${x} 376)`} style={{ pointerEvents: 'none' }}>{thing(c, 0.8)}</g>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
