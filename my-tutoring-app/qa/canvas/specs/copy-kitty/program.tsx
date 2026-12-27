function Display({ params, lumina }) {
  // Copy Kitty (preschool, age 4): name an action word and see it done. Kitty shows a move (or two in a row); Puppy
  // does whatever the child tells it. The child says the word ("jump!") or taps its picture card, which says the word
  // and Puppy does it. Puppy knows six moves, so a child who says a move with no card still sees it done.
  // The kit's Buddy (both friends), useHeard and heardWord (the child's voice), and lumina.say (a card's word).
  // params.show: the move or moves Kitty shows, in order. params.cards: the three moves on cards, left to right.
  // params.place: 'room' | 'garden'. It stands in the kit's Art.Scene (that room or garden); a tapped card hops and pops.
  const W = 680, H = 450;
  const MOVES = { jump: ['jump', 'hop'], spin: ['spin', 'turn'], wave: ['wave'], sleep: ['sleep', 'nap'], dance: ['dance'], eat: ['eat', 'munch'] };
  const ICON = { wave: '👋', sleep: '😴', dance: '💃', eat: '🍪' };
  const show = (Array.isArray(params.show) && params.show.length ? params.show : ['jump']).filter(m => MOVES[m]);
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : ['jump', 'sleep', 'wave']).filter(m => MOVES[m]).slice(0, 3);
  const garden = params.place === 'garden';
  const [kitty, setKitty] = useState({ act: null, k: 0 });
  const [shows, setShows] = useState(0);
  const [puppy, setPuppy] = useState([]);
  const timers = useRef([]);
  const [tap, setTap] = useState({ m: null, n: 0 });

  const demo = () => {
    timers.current.forEach(clearTimeout);
    setShows(n => n + 1);
    timers.current = show.map((m, i) => setTimeout(() => setKitty(c => ({ act: m, k: c.k + 1 })), 500 + i * 1500))
      .concat([setTimeout(() => setKitty(c => ({ act: null, k: c.k + 1 })), 500 + show.length * 1500)]);
  };
  useEffect(() => { demo(); return () => timers.current.forEach(clearTimeout); }, []);

  // Principle 6 (PRINCIPLES.md): a said move makes Puppy do it, so the child sees they were heard, but only moves from
  // tapped cards finish the task on the screen. Whether the words said were right is the tutor's call against
  // lumina.answer, never this page's word matching.
  const [byHand, setByHand] = useState([]);
  const doMove = (m, hand) => { setByHand(h => [...h.slice(-5), !!hand]); setPuppy(p => [...p.slice(-5), m]); if (m === 'eat') playSound('munch'); else if (m === 'jump') playSound('boing'); };
  const tapCard = m => { setTap(t => ({ m, n: t.n + 1 })); lumina.say(m); doMove(m, true); };
  useHeard((text, done) => {
    if (!done) return;
    for (const m of Object.keys(MOVES)) if (heardWord(text, MOVES[m])) { doMove(m); return; }
  });

  useEffect(() => {
    const last = puppy.slice(-show.length), hands = byHand.slice(-show.length);
    lumina.goal(last.length === show.length && last.every((m, i) => m === show[i] && hands[i]));
    lumina.scene({ puppyDid: puppy.length ? puppy : 'nothing yet', timesKittyShowedItsMoves: shows, kittyIs: kitty.act ? 'moving' : 'standing still',
      picturesOnTheCards: cards.length });
  }, [puppy, shows, kitty.act]);
  // The wrong answers children give (principle 6: with three, the decisions model hears the said answer blind among
  // them, beside the tutor): a move from another card, or another move Puppy knows; for two moves, the wrong order,
  // or only one of them.
  useEffect(() => {
    const misrules = show.length > 1
      ? [{ says: [...show].reverse().join(' then '), because: 'said the moves in the wrong order' },
         { says: show[0], because: 'said only the first move' }, { says: show[show.length - 1], because: 'said only the last move' }]
      : [...cards, ...Object.keys(MOVES)].filter((m, i, all) => m !== show[0] && all.indexOf(m) === i).slice(0, 3)
          .map((m, i) => ({ says: m, because: i < cards.length - 1 ? 'named the move on another card' : 'named another move' }));
    lumina.answer(show.join(' then '), misrules);
  }, []);

  const p = puppy[puppy.length - 1] || null;
  return (
    <Panel title="Copy Kitty" caption="Tap Kitty to see again. Say a move, or tap a card.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={garden ? 'garden' : 'room'} ground={230} sun={{ x: 600, y: 64 }}>
        {[170, 510].map(x => <Art.Shadow key={x} x={x} y={298} w={130} />)}
        <g id="kitty" onClick={demo}>
          <Buddy kind="cat" x={170} y={296} size={0.9} mood={kitty.act === 'sleep' ? 'sleepy' : 'happy'} act={kitty.act} actKey={kitty.k} onClick={demo} />
        </g>
        <Buddy id="puppy" kind="dog" x={510} y={296} size={0.9} mood={p === 'sleep' ? 'sleepy' : p ? 'happy' : 'calm'} act={p} actKey={puppy.length} />

        {cards.map((m, i) => {
          const x = 340 + (i - (cards.length - 1) / 2) * 120;
          return <g key={m} id={'card-' + m} onClick={() => tapCard(m)} style={{ cursor: 'pointer' }} transform={`translate(${x} 372)`}>
            <Art.Bounce play={tap.m === m ? tap.n : 0} kind="hop">
              <rect x="-50" y="-46" width="100" height="92" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
              <rect x="-50" y="-46" width="100" height="92" rx="14" fill={Art.fill.shade} style={{ pointerEvents: 'none' }} />
              {m === 'jump' ? <g fill="none" stroke="#8fd0ff" strokeLinecap="round" strokeLinejoin="round"><path d="M -24 22 Q 8 22 8 -8" strokeWidth="9" /><path d="M -8 -10 L 8 -28 L 24 -10 Z" fill="#8fd0ff" strokeWidth="5" /></g>
                : m === 'spin' ? <g fill="none" stroke="#8fd0ff" strokeWidth="8" strokeLinecap="round"><path d="M -24 -4 A 25 25 0 0 1 20 -15 M 24 4 A 25 25 0 0 1 -20 15" /><path d="M 25 -29 V -10 H 7 Z M -25 29 V 10 H -7 Z" fill="#8fd0ff" strokeWidth="3" strokeLinejoin="round" /></g>
                  : <Drawn lift y="0" textAnchor="middle" dominantBaseline="central" fontSize="62">{ICON[m]}</Drawn>}
            </Art.Bounce>
          </g>;
        })}
        <Art.Burst x={340 + (cards.indexOf(tap.m) - (cards.length - 1) / 2) * 120} y={340} kind="pop" play={tap.n || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
