function Display({ params, lumina }) {
  // Copy Kitty (preschool, age 4): name an action word and see it done. Kitty shows a move (or two in a row); Puppy
  // does whatever the child tells it. The child says the word ("jump!") or taps its picture card, which says the word
  // and Puppy does it. Puppy knows six moves, so a child who says a move with no card still sees it done.
  // The kit's Buddy (both friends), useHeard and heardWord (the child's voice), and lumina.say (a card's word).
  // params.show: the move or moves Kitty shows, in order. params.cards: the three moves on cards, left to right.
  // params.place: 'room' | 'garden'.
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

  const demo = () => {
    timers.current.forEach(clearTimeout);
    setShows(n => n + 1);
    timers.current = show.map((m, i) => setTimeout(() => setKitty(c => ({ act: m, k: c.k + 1 })), 500 + i * 1500))
      .concat([setTimeout(() => setKitty(c => ({ act: null, k: c.k + 1 })), 500 + show.length * 1500)]);
  };
  useEffect(() => { demo(); return () => timers.current.forEach(clearTimeout); }, []);

  const doMove = m => { setPuppy(p => [...p.slice(-5), m]); if (m === 'eat') playSound('munch'); else if (m === 'jump') playSound('boing'); };
  const tapCard = m => { lumina.say(m); doMove(m); };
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
        <rect width={W} height={H} fill="#0f172a" />
        {garden ? <g>
          <rect width={W} height={H} rx="14" fill="#bae6fd" />
          <path d="M 0 210 Q 200 170 380 200 T 680 196 V 450 H 0 Z" fill="#86efac" />
          {[60, 620].map(x => <g key={x}><rect x={x - 6} y="120" width="12" height="90" fill="#92400e" /><circle cx={x} cy="110" r="44" fill="#4d9a3a" /></g>)}
          {[150, 250, 430, 540].map((x, i) => <g key={x}><path d={`M ${x} 232 v -24`} stroke="#15803d" strokeWidth="4" /><circle cx={x} cy="204" r="9" fill={['#f472b6', '#fbbf24', '#a78bfa', '#fb7185'][i]} /></g>)}
        </g> : <g>
          <rect width={W} height={H} rx="14" fill="#fde9c8" />
          {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 70 + 16} width="32" height="230" fill="#f5c98a" opacity="0.3" />)}
          <rect x="270" y="40" width="140" height="110" rx="6" fill="#fff" /><rect x="280" y="50" width="120" height="90" fill="#93c5fd" /><path d="M 340 50 V 140 M 280 95 H 400" stroke="#fff" strokeWidth="5" />
          <path d={`M 0 230 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#c08552" />
          <ellipse cx="340" cy="300" rx="300" ry="40" fill="#b45309" opacity="0.25" />
        </g>}

        <g id="kitty" onClick={demo}>
          <Buddy kind="cat" x={170} y={296} size={0.9} mood={kitty.act === 'sleep' ? 'sleepy' : 'happy'} act={kitty.act} actKey={kitty.k} onClick={demo} />
        </g>
        <Buddy id="puppy" kind="dog" x={510} y={296} size={0.9} mood={p === 'sleep' ? 'sleepy' : p ? 'happy' : 'calm'} act={p} actKey={puppy.length} />

        {cards.map((m, i) => {
          const x = 340 + (i - (cards.length - 1) / 2) * 120;
          return <g key={m} id={'card-' + m} onClick={() => tapCard(m)} style={{ cursor: 'pointer' }} transform={`translate(${x} 372)`}>
            <rect x="-50" y="-46" width="100" height="92" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
            <text y="18" textAnchor="middle" fontSize="48">{ICON[m]}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
