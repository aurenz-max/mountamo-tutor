function Display({ params, lumina }) {
  // Peekaboo! (preschool, age 3): know the whole from a part. A friend hides in a box so only the ears show, or behind a
  // door so only one side shows. Three face cards lie below. The child taps a card and that friend comes and stands
  // beside the hiding place, whoever it is, so the two can be looked at together; another tap calls another one.
  // params.hiding: a Buddy kind. params.place: 'box' | 'door'. params.cards: 3 Buddy kinds, left to right.
  // params.color: one colour for all of them, so only the shape tells (optional).
  const W = 680, H = 460, cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : ['bunny', 'bear', 'frog']).slice(0, 3);
  const [pick, setPick] = useState(-1);
  const box = params.place !== 'door', tint = params.color ? { color: params.color } : {};

  useEffect(() => { lumina.goal(cards[pick] === params.hiding); lumina.scene({ hidingPlace: box ? 'in a box, only the top of the head shows' : 'behind a door, only one side shows', ...(params.color ? { colour: 'everybody is the same colour today' } : {}), cards, standingBeside: pick < 0 ? 'nobody yet' : cards[pick] }); }, [pick]);

  const call = i => { setPick(i); playSound('boing'); };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="pbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={box ? '#a5d8f3' : '#f6c9a8'} /><stop offset="1" stopColor={box ? '#e3f4fc' : '#fdeadb'} /></linearGradient><linearGradient id="pbBox" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e0a868" /><stop offset="1" stopColor="#b97a3c" /></linearGradient><clipPath id="pbTop"><rect x="60" y="0" width="300" height="178" /></clipPath><clipPath id="pbSide"><rect x="222" y="0" width="200" height="330" /></clipPath></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#pbWall)" />{Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(i % 8) * 92 + (Math.floor(i / 8) % 2 ? 60 : 16)} cy={Math.floor(i / 8) * 76 + 36} r="9" fill="#fff" opacity="0.4" />)}
          <path d="M 0 264 H 680 V 340 H 0 Z" fill="#c9935c" /><path d="M 0 264 H 680" stroke="#fff" strokeWidth="8" />
          <ellipse cx="210" cy="316" rx="130" ry="13" fill="#000" opacity="0.18" />
          {box ? <g>
            <path d="M 116 178 L 78 142 L 92 132 L 136 172 Z M 304 178 L 342 142 L 328 132 L 284 172 Z" fill="#d39a58" stroke="#7a4a1e" strokeWidth="4" strokeLinejoin="round" /><rect x="116" y="164" width="188" height="20" fill="#7a4a1e" />
            <g clipPath="url(#pbTop)"><Buddy kind={params.hiding} x={210} y={318} size={1.2} {...tint} /></g>
            <rect x="106" y="176" width="208" height="140" rx="6" fill="url(#pbBox)" stroke="#7a4a1e" strokeWidth="5" /><path d="M 190 178 V 314 M 230 178 V 314" stroke="#f3d9ae" strokeWidth="3" opacity="0.8" /><rect x="191" y="178" width="38" height="136" fill="#f3d9ae" opacity="0.45" /><path d="M 136 288 v -22 m -9 9 l 9 -10 l 9 10" fill="none" stroke="#7a4a1e" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </g> : <g>
            <rect x="86" y="44" width="244" height="272" rx="6" fill="#4b3a66" stroke="#fff" strokeWidth="12" />
            <g clipPath="url(#pbSide)"><Buddy kind={params.hiding} x={214} y={310} size={1.14} {...tint} /></g>
            <path d="M 92 50 L 222 34 V 330 L 92 314 Z" fill="#3fa796" stroke="#1b5e53" strokeWidth="5" strokeLinejoin="round" /><path d="M 112 76 L 202 66 V 168 L 112 168 Z M 112 196 H 202 V 298 L 112 288 Z" fill="#62c4b2" stroke="#1b5e53" strokeWidth="3" strokeLinejoin="round" /><circle cx="204" cy="184" r="8" fill="#fde047" stroke="#854d0e" strokeWidth="3" />
          </g>}
          {pick >= 0 && <Buddy key={pick} kind={cards[pick]} x={492} y={314} size={1.2} mood="happy" act="wave" actKey={pick} {...tint} />}
          <path d={`M 0 336 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#4c5fa8" /><path d={`M 0 336 H ${W}`} stroke="#2e3c78" strokeWidth="5" />
        </g>
        {cards.map((k, i) => <g key={i} transform={`translate(${W / 2 + (i - (cards.length - 1) / 2) * 184} 399)`}><rect x="-66" y="-50" width="132" height="108" rx="18" fill="#000" opacity="0.25" /><rect id={'card-' + i} onClick={() => call(i)} style={{ cursor: 'pointer' }} x="-66" y="-54" width="132" height="108" rx="18" fill="#fffaf0" stroke={pick === i ? '#f1f5f9' : '#a9b4d6'} strokeWidth={pick === i ? 8 : 4} /><svg x="-51" y="-51" width="102" height="102" viewBox={k === 'bunny' ? '-71 -222 142 142' : '-60 -176 120 120'} style={{ pointerEvents: 'none' }}><Buddy kind={k} x={0} y={0} size={1} {...tint} /></svg></g>)}
      </svg>
    </Panel>
  );
}
