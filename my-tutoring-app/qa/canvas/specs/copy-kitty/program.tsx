function Display({ params, lumina }) {
  // Copy Kitty (preschool, age 4): name an action word and see it done. Kitty shows a move (or two in a row); Puppy
  // does whatever the child tells it. The child says the word ("jump!") or taps its picture card, which says the word
  // and Puppy does it. Puppy knows six moves, so a child who says a move with no card still sees it done.
  // The kit's Buddy (both friends), useHeard and heardWord (the child's voice), and lumina.say (a card's word).
  // params.show: the move or moves Kitty shows, in order. params.cards: the three moves on cards, left to right.
  // params.place: 'room' | 'garden'. It stands in the kit's Art.Scene (that room or garden); a tapped card hops and pops.
  const W = 680, H = 450;
  const MOVES = { jump: ['jump', 'hop'], spin: ['spin', 'turn'], wave: ['wave'], sleep: ['sleep', 'nap'], dance: ['dance'], eat: ['eat', 'munch'] };
  const ICON = { jump: '⤴️', spin: '🔄', wave: '👋', sleep: '😴', dance: '💃', eat: '🍪' };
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

  const doMove = m => { setPuppy(p => [...p.slice(-5), m]); if (m === 'eat') playSound('munch'); else if (m === 'jump') playSound('boing'); };
  const tapCard = m => { setTap(t => ({ m, n: t.n + 1 })); lumina.say(m); doMove(m); };
  useHeard((text, done) => {
    if (!done) return;
    for (const m of Object.keys(MOVES)) if (heardWord(text, MOVES[m])) { doMove(m); return; }
  });

  useEffect(() => {
    const last = puppy.slice(-show.length);
    lumina.goal(last.length === show.length && last.every((m, i) => m === show[i]));
    lumina.scene({ puppyDid: puppy.length ? puppy : 'nothing yet', timesKittyShowedItsMoves: shows, kittyIs: kitty.act ? 'moving' : 'standing still',
      picturesOnTheCards: cards.length });
  }, [puppy, shows, kitty.act]);
  useEffect(() => { lumina.answer(show.join(' then ')); }, []);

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
              <text y="18" textAnchor="middle" fontSize="48">{ICON[m]}</text>
            </Art.Bounce>
          </g>;
        })}
        <Art.Burst x={340 + (cards.indexOf(tap.m) - (cards.length - 1) / 2) * 120} y={340} kind="pop" play={tap.n || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
