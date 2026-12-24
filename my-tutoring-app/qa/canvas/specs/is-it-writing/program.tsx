function Display({ params, lumina }) {
  // Is it writing? (preschool, age 4): before reading, a child learns that writing looks different from pictures, numbers
  // and scribbles. Three cards lie on the table. The child taps one and the friend puts it on the big board, whichever it
  // is; another tap changes it. No letter has to be known by its name.
  // params.friend: a Buddy kind. params.cards: 3, left to right, each 'write:dog' | 'write:B K M' | 'number:4 7 2' |
  // 'picture:emoji' | 'shapes' | 'zigzag' | 'loops'. params.want: the place of the one asked for, from 0.
  // params.wall: the wall's colour.
  // It stands in the kit's Art.Scene (a room by day in the wall's colour); any card put on the board lands with a pop.
  const W = 680, H = 460, cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : ['picture:🌙', 'write:moon', 'shapes']).slice(0, 3);
  const [pick, setPick] = useState(-1);
  const [taps, setTaps] = useState(0); // juice: every card put up, whichever it is
  const SAY = c => { const [k, v] = c.split(':'); return { write: 'letters', number: 'numbers', picture: 'a picture', shapes: 'shapes', zigzag: 'a zigzag line', loops: 'a curly line' }[k] || v; };

  useEffect(() => { lumina.goal(pick === Number(params.want)); lumina.scene({ friend: params.friend, cardsFromTheLeft: cards.map(SAY), onTheBoard: pick < 0 ? 'nothing yet' : SAY(cards[pick]) }); }, [pick]);

  const tap = i => { setPick(i); setTaps(k => k + 1); playSound('pop'); };
  const INK = '#1e3a8a';
  // drawn round 0,0 in a space of 130 by 70
  const mark = c => { const [k, v] = c.split(':'); return k === 'write' || k === 'number' ? <text textAnchor="middle" dominantBaseline="central" fontSize={v.length > 3 ? 38 : 50} fontWeight="700" fontFamily="Verdana, 'Segoe UI', sans-serif" fill={INK}>{v}</text>
    : k === 'picture' ? <Drawn textAnchor="middle" dominantBaseline="central" fontSize="62">{v}</Drawn>
      : k === 'shapes' ? <g fill="none" stroke={INK} strokeWidth="7" strokeLinejoin="round"><circle cx="-42" r="15" /><path d="M 0 -17 L 18 14 H -18 Z" /><rect x="28" y="-15" width="30" height="30" /></g>
        : k === 'zigzag' ? <path d="M -56 10 L -42 -14 L -28 12 L -14 -14 L 0 12 L 14 -14 L 28 12 L 42 -14 L 56 10" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          : <path d="M -58 10 c 26 4 30 -30 14 -28 c -16 2 -8 32 16 28 c 26 -4 28 -32 14 -28 c -16 4 -6 32 16 28 c 26 -4 28 -32 14 -28 c -16 4 -6 32 16 28 q 14 -3 22 -14" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />; };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="iwTable" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#704421" /><stop offset="1" stopColor="#4c321c" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="room" ground={268} window={false} wall={params.wall || '#bfe0d2'}>
        <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 72 + 8} width="22" height="262" fill="#fff" opacity="0.06" />)}
          {/* a shelf of books */}<rect x="26" y="176" width="112" height="8" rx="3" fill="#000" opacity="0.15" filter={Art.filter.soft} /><rect x="24" y="168" width="112" height="10" rx="3" fill="#8a5426" /><rect x="24" y="168" width="112" height="10" rx="3" fill={Art.fill.wood} />{[['#ef4444', 60], ['#3b82f6', 72], ['#facc15', 54], ['#22c55e', 66], ['#a855f7', 58]].map(([c, h], i) => <rect key={c} x={34 + i * 19} y={168 - h} width="17" height={h} rx="3" fill={c} stroke={Art.line(c)} strokeWidth="2" opacity="0.9" />)}
          <Art.Shadow x={200} y={318} w={170} /><Buddy kind={params.friend} x={200} y={318} size={1.16} act={pick >= 0 ? 'nod' : null} actKey={pick} />
          {/* the big board on its legs */}<Art.Shadow x={326} y={324} w={50} /><Art.Shadow x={614} y={324} w={50} /><path d="M 350 250 L 326 322 M 590 250 L 614 322" stroke="#6b3d1a" strokeWidth="13" strokeLinecap="round" /><rect x="314" y="58" width="324" height="212" rx="10" fill="#000" opacity="0.18" filter={Art.filter.soft} /><rect x="308" y="50" width="324" height="212" rx="10" fill="#8a5426" stroke="#ffb16e" strokeWidth="5" /><rect x="308" y="50" width="324" height="212" rx="10" fill={Art.fill.wood} opacity="0.7" /><rect x="324" y="66" width="292" height="180" rx="4" fill="#fffdf5" />
          {pick >= 0 && <g transform="translate(470 156) scale(2)">{mark(cards[pick])}</g>}
          <path d={`M 0 332 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#iwTable)" /><path d={`M 0 332 H ${W} V ${H} H 0 Z`} fill={Art.fill.woodLight} opacity="0.35" /><path d="M 0 332 H 680" stroke="#8a5426" strokeWidth="6" />
        </g>
        {cards.map((c, i) => <g key={i} transform={`translate(${W / 2 + (i - (cards.length - 1) / 2) * 206} 396)`}><rect x="-84" y="-38" width="168" height="90" rx="10" fill="#000" opacity="0.2" filter={Art.filter.soft} /><rect id={'card-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer' }} x="-84" y="-44" width="168" height="90" rx="10" fill="#fffdf5" stroke={pick === i ? '#fff' : '#94a3b8'} strokeWidth={pick === i ? 8 : 4} /><g style={{ pointerEvents: 'none' }}>{mark(c)}</g></g>)}
        <Art.Burst x={470} y={156} kind="pop" play={taps || null} size={1.3} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
