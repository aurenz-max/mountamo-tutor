function Display({ params, lumina }) {
  // Memory pairs (preschool, age 4). Cards lie face down on a play table. Tap a card to turn it; tap a second one: two
  // that go together stay face up, two that do not wiggle and turn back after a moment (a tap during that turns them
  // back at once and opens the new card).
  // params.cards: [{ pic, pair, name, small }] in grid order (rows left to right); cards with the same `pair` go together,
  // so a mother and her baby can be a pair. A plain string is its own pair key. params.cols: 2 or 3. params.back: card back colour.
  // The play mat lies on the kit's Art.Scene table; every card turned puffs a small pop, the same for any card.
  const W = 680, H = 430;
  const raw = Array.isArray(params.cards) && params.cards.length ? params.cards : ['🐸', '🐟', '🐸', '🐟'];
  const cards = raw.slice(0, 6).map(c => (typeof c === 'string' ? { pic: c, pair: c, name: c } : { pic: c.pic || '🐸', pair: c.pair || c.pic, name: c.name || c.pair || c.pic, small: !!c.small }));
  const cols = Number(params.cols) || (cards.length > 4 ? 3 : 2);
  const back = params.back || '#4f46e5';
  const CW = 124, CH = 152, GAP = 26;
  const rows = Math.ceil(cards.length / cols);
  const X0 = (W - (cols * CW + (cols - 1) * GAP)) / 2, Y0 = 209 - (rows * CH + (rows - 1) * GAP) / 2;
  const partner = i => cards.findIndex((c, k) => k !== i && c.pair === cards[i].pair);

  const [matched, setMatched] = useState([]); // indices that stay face up
  const [open, setOpen] = useState([]);       // the one or two cards turned now
  const [wrong, setWrong] = useState(false);  // the two open cards do not go together and are about to turn back
  const [seen, setSeen] = useState([]);       // every card that has been face up
  const [hop, setHop] = useState(null);
  const [press, setPress] = useState(null);
  const [flip, setFlip] = useState({ n: 0, i: 0 });
  const timer = useRef(null);
  const told = useRef(false);
  const svgRef = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const down = cards.length - matched.length - open.length;
    lumina.goal(matched.length === cards.length);
    lumina.scene({
      cardsOnTheTable: cards.length === 6 ? 'two rows of three' : 'two rows of two',
      cardsFaceDown: down === cards.length ? 'all of them' : down === 0 ? 'none' : down,
      picturesStayingFaceUp: matched.length ? matched.map(i => cards[i].name) : 'none',
      picturesJustTurned: open.length ? open.map(i => cards[i].name) : 'none',
      cardBacks: ({ '#4f46e5': 'blue', '#0f766e': 'green', '#be123c': 'red', '#b45309': 'orange' })[back] || 'patterned',
    });
  }, [matched, open]);

  const tap = i => {
    if (matched.includes(i)) { setHop(h => ({ i, n: (h ? h.n : 0) + 1 })); return; }
    if (open.length === 2) { // two unlike cards are still showing: turn them back now and open this one
      clearTimeout(timer.current); setWrong(false);
      setOpen([i]); setSeen(s => (s.includes(i) ? s : [...s, i]));
      return;
    }
    if (open.length === 0) { setOpen([i]); setSeen(s => (s.includes(i) ? s : [...s, i])); return; }
    const j = open[0];
    if (j === i) return;
    setSeen(s => (s.includes(i) ? s : [...s, i]));
    if (cards[j].pair === cards[i].pair) { setMatched(m => [...m, j, i]); setOpen([]); return; }
    // Not a pair. If the first card's partner had already been seen, the child could have found it: the first try.
    const p = partner(j);
    if (!told.current && p >= 0 && seen.includes(p)) { told.current = true; lumina.event('wrong-try', `${cards[j].name} then ${cards[i].name}`); }
    setOpen([j, i]); setWrong(true);
    timer.current = setTimeout(() => { setOpen([]); setWrong(false); }, 1100);
  };

  const point = e => svgPoint(svgRef.current, e);
  const down = (i, e) => { if (press) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setPress({ i, x0: p.x, y0: p.y, finger: e.pointerId }); };
  const up = e => {
    if (!press || e.pointerId !== press.finger) return;
    const p = point(e), i = press.i;
    setPress(null);
    if (Math.abs(p.x - press.x0) + Math.abs(p.y - press.y0) < 12) { if (!matched.includes(i) && !open.includes(i)) setFlip(f => ({ n: f.n + 1, i })); tap(i); }
  };

  const card = (c, i) => {
    const x = X0 + (i % cols) * (CW + GAP), y = Y0 + Math.floor(i / cols) * (CH + GAP);
    const up2 = matched.includes(i) || open.includes(i);
    const wig = wrong && open.includes(i);
    const hopping = hop && hop.i === i;
    return <g key={i} id={'card-' + i} onPointerDown={e => down(i, e)} transform={`translate(${x + CW / 2} ${y + CH / 2})`} style={{ cursor: 'pointer', touchAction: 'none' }}>
      <rect x={-CW / 2 + 6} y={-CH / 2 + 10} width={CW} height={CH} rx="14" fill="#000" opacity="0.3" />
      <g key={(up2 ? 'u' : 'd') + (wig ? 'w' : '') + (hopping ? hop.n : '')} className={wig ? 'mpWig' : hopping ? 'mpHop' : 'mpFlip'}>
        {up2 ? <g>
          <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx="14" fill="#fffbeb" stroke="#64748b" strokeWidth="3" />
          <rect x={-CW / 2 + 9} y={-CH / 2 + 9} width={CW - 18} height={CH - 18} rx="9" fill="none" stroke="#fcd34d" strokeWidth="2" />
          <ellipse cy={c.small ? 34 : 44} rx={c.small ? 22 : 38} ry="6" fill="#000" opacity="0.12" />
          {params.emoji ? <text y={c.small ? 14 : 6} textAnchor="middle" dominantBaseline="middle" fontSize={c.small ? 46 : 72}>{c.pic}</text> : <Drawn y={c.small ? 4 : -2} textAnchor="middle" dominantBaseline="middle" fontSize={c.small ? 54 : 84}>{c.pic}</Drawn>}
        </g> : <g>
          <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx="14" fill={back} stroke="#64748b" strokeWidth="3" />
          <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx="14" fill="url(#mpShade)" />
          <rect x={-CW / 2 + 10} y={-CH / 2 + 10} width={CW - 20} height={CH - 20} rx="9" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" />
          {[[-26, -42], [26, -42], [0, 0], [-26, 42], [26, 42]].map(([sx, sy], k) => <path key={k} transform={`translate(${sx} ${sy}) scale(0.5)`} d="M 0 -24 L 7 -8 L 24 -7 L 11 4 L 15 21 L 0 12 L -15 21 L -11 4 L -24 -7 L -7 -8 Z" fill="#fde68a" opacity="0.8" />)}
        </g>}
      </g>
    </g>;
  };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerUp={up} onPointerCancel={() => setPress(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="mpShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.32" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <radialGradient id="mpFelt" cx="0.5" cy="0.45" r="0.7"><stop offset="0" stopColor="#17613a" /><stop offset="1" stopColor="#0a2f1d" /></radialGradient>
          <style>{`.mpFlip{animation:mpF .28s ease-out;transform-box:fill-box;transform-origin:center}@keyframes mpF{0%{transform:scaleX(0.05)}100%{transform:scaleX(1)}}.mpWig{animation:mpW .5s ease-in-out .25s;transform-box:fill-box;transform-origin:center}@keyframes mpW{20%{transform:rotate(-6deg)}40%{transform:rotate(6deg)}60%{transform:rotate(-4deg)}80%{transform:rotate(3deg)}}.mpHop{animation:mpH .4s ease-out}@keyframes mpH{40%{transform:translateY(-14px)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="table">
        <g style={{ pointerEvents: 'none' }}>
          <rect x="44" y="34" width={W - 88} height={H - 64} rx="26" fill="#000" opacity="0.25" />
          <rect x="38" y="26" width={W - 88} height={H - 64} rx="26" fill="#78350f" /><rect x="38" y="26" width={W - 88} height={H - 64} rx="26" fill={Art.fill.wood} opacity="0.7" />
          <rect x="50" y="38" width={W - 112} height={H - 88} rx="18" fill="url(#mpFelt)" />
          <rect x="62" y="50" width={W - 136} height={H - 112} rx="12" fill="none" stroke="#bbf7d0" strokeOpacity="0.35" strokeWidth="3" strokeDasharray="10 8" />
        </g>
        {cards.map(card)}
        <Art.Burst x={X0 + (flip.i % cols) * (CW + GAP) + CW / 2} y={Y0 + Math.floor(flip.i / cols) * (CH + GAP) + CH / 2} kind="pop" size={0.9} color="#fde68a" play={flip.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
