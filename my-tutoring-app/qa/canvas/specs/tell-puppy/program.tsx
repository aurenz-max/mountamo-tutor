function Display({ params, lumina }) {
  // Tell Puppy (preschool, age 3): saying the word. A thing sits in the window of a fence; Puppy is on the other side
  // and cannot see it. The child tells Puppy what it is, out loud ("a ball!"), and Puppy runs to bring that thing. A
  // child who does not talk taps one of three picture cards, which says its word and sends Puppy the same way. Puppy
  // brings whatever it was told, right or wrong. Naming things out loud (expressive words), then a colour and a thing.
  // The kit's useHeard and heardWord (the child's voice), lumina.say (a card's word) and Buddy (Puppy), standing in
  // the kit's Art.Scene meadow; Puppy hops in a puff of dust each time it is told something, and a tapped card squashes.
  // params.show: the thing in the window. params.cards: three things on cards, left to right.
  const W = 680, H = 450;
  const THINGS = {
    ball: { words: [['ball']], say: 'ball', pic: '⚽' }, cup: { words: [['cup', 'mug']], say: 'cup', pic: '🥤' }, shoe: { words: [['shoe', 'sneaker', 'boot']], say: 'shoe', pic: '👟' },
    banana: { words: [['banana']], say: 'banana', pic: '🍌' }, apple: { words: [['apple']], say: 'apple', pic: '🍎' }, hat: { words: [['hat', 'cap']], say: 'hat', pic: '🧢' },
    'red-ball': { words: [['red'], ['ball']], say: 'red ball', ball: '#ef4444' }, 'blue-ball': { words: [['blue'], ['ball']], say: 'blue ball', ball: '#3b82f6' },
    'red-car': { words: [['red'], ['car']], say: 'red car', pic: '🚗' }, bear: { words: [['bear', 'teddy']], say: 'teddy bear', pic: '🧸' },
    robot: { words: [['robot']], say: 'robot', pic: '🤖' }, spoon: { words: [['spoon']], say: 'spoon', pic: '🥄' },
  };
  const show = THINGS[params.show] ? params.show : 'ball';
  const cards = (Array.isArray(params.cards) ? params.cards : ['cup', 'ball', 'shoe']).filter(c => THINGS[c]).slice(0, 3);
  const [told, setTold] = useState([]);
  const [puzzled, setPuzzled] = useState(0);
  const [tapped, setTapped] = useState({});
  // The most specific thing the words name: 'red ball' beats 'ball'. Every word of a thing's name must be heard.
  const named = text => {
    let best = null, size = 0;
    for (const k of Object.keys(THINGS)) {
      const ws = THINGS[k].words;
      if (ws.every(alts => heardWord(text, alts)) && ws.length > size) { best = k; size = ws.length; }
    }
    return best;
  };
  // Principle 6 (PRINCIPLES.md): a said word moves Puppy, so the child sees they were heard, but only a tapped card
  // finishes the task on the screen. Whether the word said was right is the tutor's call against lumina.answer (the
  // boss's spoken path), never this page's word matching.
  const tell = (k, by) => { setTold(t => [...t.slice(-4), { k, by }]); playSound('boing', { loud: 0.4 }); };
  useHeard((text, done) => { if (!done) return; const k = named(text); if (k) tell(k, 'voice'); else setPuzzled(n => n + 1); });
  const last = told.length ? told[told.length - 1] : null;
  const brought = last ? last.k : null;
  // The wrong answers children give (principle 6: with three, the decisions model hears the said answer blind among
  // them, beside the tutor): another picture on the cards, and for a colour and a thing, the wrong colour, the wrong
  // thing, or the thing without its colour. For one thing alone, the kind of thing in place of its name.
  const KIND = { ball: 'toy', cup: 'drink', shoe: 'sock', banana: 'fruit', apple: 'fruit', hat: 'head', bear: 'toy', robot: 'toy', spoon: 'fork' };
  useEffect(() => {
    const others = cards.filter(c => c !== show).map(c => ({ says: THINGS[c].words.length > 1 ? THINGS[c].say : THINGS[c].words[0][0], because: 'named another picture' }));
    const two = THINGS[show].words.length > 1;
    const more = two ? [{ says: THINGS[show].words[1][0], because: 'left out the colour' }]
      : KIND[show] ? [{ says: KIND[show], because: 'said what kind of thing, not its name' }] : [];
    lumina.answer(THINGS[show].say, [...others, ...more].filter(m => m.says !== THINGS[show].say).slice(0, 3));
  }, []);
  useEffect(() => {
    lumina.goal(!!last && last.by === 'hand' && last.k === show);
    lumina.scene({ inTheWindow: THINGS[show].say, cards: cards.map(c => THINGS[c].say), puppyWasTold: told.length ? told.map(t => THINGS[t.k].say) : 'nothing yet', puppyIsHolding: brought ? THINGS[brought].say : 'nothing', wordsPuppyDidNotKnow: puzzled });
  }, [told, puzzled]);

  const thing = (k, s) => THINGS[k].ball
    ? <g transform={`scale(${s})`}><circle r="40" fill={THINGS[k].ball} stroke="#0f172a" strokeWidth="4" /><circle r="38" fill={Art.fill.sheen} /><path d="M -38 -6 Q 0 18 38 -6" fill="none" stroke="#fff" strokeWidth="6" /></g>
    : <Drawn textAnchor="middle" dominantBaseline="central" fontSize={92 * s} style={k === 'red-car' ? { filter: 'hue-rotate(150deg) saturate(1.3)' } : undefined}>{THINGS[k].pic}</Drawn>;
  return (
    <Panel title="Over the Fence" caption="Say what you see, or tap its picture.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={262} life={false} sun={{ x: 610, y: 62 }}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={376} y={302} w={190} h={7} />
          {Array.from({ length: 6 }, (_, i) => <g key={i}>
            <path d={`M ${300 + i * 26} 300 V 120 l 12 -16 l 12 16 V 300 Z`} fill="#d6a36a" stroke="#ffbb6e" strokeWidth="3" />
            <path d={`M ${300 + i * 26} 300 V 120 l 12 -16 l 12 16 V 300 Z`} fill={Art.fill.cylinder} />
          </g>)}
          <rect x="296" y="150" width="160" height="14" fill="#b07a45" /><rect x="296" y="150" width="160" height="14" fill={Art.fill.shade} />
          <rect x="296" y="250" width="160" height="14" fill="#b07a45" /><rect x="296" y="250" width="160" height="14" fill={Art.fill.shade} />
          <Art.Shadow x={150} y={292} w={60} h={5} />
          <rect x="140" y="230" width="20" height="62" rx="4" fill="#b07a45" /><rect x="140" y="230" width="20" height="62" rx="4" fill={Art.fill.cylinder} />
          <g transform="translate(150 170)">
            <rect x="-86" y="-76" width="172" height="152" rx="14" fill={Art.fill.wood} />
            <rect x="-80" y="-70" width="160" height="140" rx="12" fill="#fff7ed" stroke="#cbd5e1" strokeWidth="6" />
            <rect x="-74" y="-64" width="148" height="40" rx="8" fill="#fff" opacity="0.45" />
            {thing(show, 1)}
          </g>
          <Art.Shadow x={560} y={300} w={110} h={7} />
          <Art.Bounce play={told.length} kind="hop">
            <Buddy kind="dog" x={560} y={300} size={0.9} mood={brought ? 'happy' : 'calm'} act={brought ? 'jump' : puzzled ? 'shake' : null} actKey={told.length * 10 + puzzled} />
            {brought && <g transform="translate(615 255)">{thing(brought, 0.5)}</g>}
          </Art.Bounce>
          <Art.Burst x={560} y={298} kind="dust" play={told.length} />
        </g>
        {cards.map((c, i) => {
          const x = 190 + i * 150;
          return <g key={c} id={'card-' + c} onClick={() => { lumina.say(THINGS[c].say); tell(c, 'hand'); setTapped(t => ({ ...t, [c]: (t[c] || 0) + 1 })); }} style={{ cursor: 'pointer' }}>
            <Art.Shadow x={x} y={434} w={116} h={6} />
            <Art.Bounce play={tapped[c] || 0} kind="squash">
              <rect x={x - 60} y="320" width="120" height="112" rx="14" fill="#fff" stroke="#cbd5e1" strokeWidth="3" />
              <rect x={x - 60} y="320" width="120" height="112" rx="14" fill={Art.fill.shade} opacity="0.35" style={{ pointerEvents: 'none' }} />
              <g transform={`translate(${x} 376)`} style={{ pointerEvents: 'none' }}>{thing(c, 0.8)}</g>
            </Art.Bounce>
          </g>;
        })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
