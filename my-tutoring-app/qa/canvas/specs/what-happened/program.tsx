function Display({ params, lumina }) {
  // What happened? (preschool, age 4): what came before made what is here now. The right-hand picture shows how things are
  // now and the left-hand one is empty. The child drags one of three cards into the empty picture, and the two stand side
  // by side as a story. Any card goes in, and a new one sends the old one back.
  // params.now: 'chick' | 'melted' | 'wet-dog' | 'popped'. params.cards: 3 of { pic: an emoji, name }. params.before: the
  // place of the card that fits, from 0. Stands in the kit's Art.Scene (a room, the two pictures hung on its wall); a card
  // let go lands with a squash and a puff, wherever it goes.
  const W = 680, H = 460, cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : [{ pic: '🥚', name: 'egg' }, { pic: '🍎', name: 'apple' }, { pic: '🎁', name: 'present' }]).slice(0, 3);
  const [pick, setPick] = useState(-1);
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState({ n: 0, i: 0 });
  const svgRef = useRef(null);
  const NOW = { chick: 'a yellow chick beside a broken shell', melted: 'an ice cream that has melted into a puddle', 'wet-dog': 'a dog that is dripping wet', popped: 'bits of a red balloon and its string on the floor' };

  useEffect(() => { lumina.goal(pick === Number(params.before)); lumina.scene({ pictureNow: NOW[params.now], cards: cards.map(c => c.name), pictureBefore: pick < 0 ? 'still empty' : cards[pick].name }); }, [pick]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const inn = p.y < 310 && p.x < 350; setLands(q => ({ n: q.n + 1, i })); setPick(v => (inn ? i : v === i ? -1 : v)); };
  const card = i => { const held = drag && drag.i === i, inn = !held && pick === i, p = held ? drag : inn ? { x: 172, y: 154 } : { x: W / 2 + (i - (cards.length - 1) / 2) * 180, y: 386 }; return <g key={i} id={'card-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><rect x="-58" y="-48" width="116" height="104" rx="14" fill="#000" opacity={inn ? 0 : 0.22} /><rect x="-58" y="-54" width="116" height="106" rx="14" fill={inn ? 'transparent' : '#fff'} stroke={inn ? 'none' : '#94a3b8'} strokeWidth="4" /><Art.Bounce play={lands.i === i ? lands.n : 0} kind="squash"><Drawn style={{ transform: inn ? 'scale(1.6)' : 'scale(1)', transition: 'transform .3s' }} textAnchor="middle" dominantBaseline="central" fontSize="78">{cards[i].pic}</Drawn></Art.Bounce></g>; };
  const landAt = lands.n ? (pick === lands.i ? { x: 172, y: 154 } : { x: W / 2 + (lands.i - (cards.length - 1) / 2) * 180, y: 386 }) : { x: 0, y: 0 };
  const drop = (x, y, s = 1) => <path key={x + ',' + y} transform={`translate(${x} ${y}) scale(${s})`} d="M 0 -13 Q 10 3 0 10 Q -10 3 0 -13 Z" fill="#60b7e8" stroke="#6ecbff" strokeWidth="2" />;
  const SCENE = {
    chick: <g><ellipse cy="76" rx="104" ry="13" fill="#000" opacity="0.16" /><path d="M -96 40 L -82 52 L -70 36 L -56 52 L -42 36 L -30 50 L -20 38 Q -18 84 -58 86 Q -98 84 -96 40 Z" fill="#fdf6e6" stroke="#b7a27a" strokeWidth="4" strokeLinejoin="round" /><path d="M 62 78 Q 64 36 96 40 Q 112 46 108 78 L 98 68 L 88 80 L 76 68 Z" fill="#fdf6e6" stroke="#b7a27a" strokeWidth="4" strokeLinejoin="round" /><Drawn x="18" y="22" textAnchor="middle" dominantBaseline="central" fontSize="112">🐥</Drawn></g>,
    melted: <g><ellipse cy="78" rx="92" ry="20" fill="#f9a8c9" stroke="#be5b86" strokeWidth="4" /><path d="M -34 2 H 34 L 4 76 H -4 Z" fill="#e3a857" stroke="#ffc26e" strokeWidth="4" strokeLinejoin="round" /><path d="M -22 14 L 8 66 M 4 6 L 20 34 M 22 14 L -8 66 M -4 6 L -20 34" stroke="#92581c" strokeWidth="2.5" /><path d="M -42 0 Q -40 -28 0 -26 Q 40 -28 42 0 Q 46 22 38 34 Q 30 36 30 18 Q 24 8 18 20 Q 20 58 10 58 Q 2 56 4 24 Q -4 10 -12 22 Q -14 42 -22 42 Q -30 38 -28 18 Q -42 22 -42 0 Z" fill="#f9a8c9" stroke="#be5b86" strokeWidth="4" strokeLinejoin="round" /><ellipse cx="-14" cy="-14" rx="11" ry="5" fill="#fff" opacity="0.6" /><circle cx="60" cy="70" r="13" fill="#dc2626" stroke="#ff6e6e" strokeWidth="3" /><path d="M 60 58 Q 64 42 78 40" fill="none" stroke="#3f6212" strokeWidth="3.5" strokeLinecap="round" /></g>,
    'wet-dog': <g><ellipse cy="80" rx="108" ry="18" fill="#1c485f" stroke="#3b8fbf" strokeWidth="3" /><Drawn y="14" textAnchor="middle" dominantBaseline="central" fontSize="124">🐕</Drawn>{[[-84, -22], [-66, 34], [-14, 66], [24, 62], [82, 26], [88, -26], [10, -62], [-44, -56]].map(([x, y]) => drop(x, y, 1.25))}</g>,
    popped: <g><ellipse cy="72" rx="112" ry="22" fill="#000" opacity="0.1" /><path d="M -6 60 Q 30 30 58 58 T 104 70" fill="none" stroke="#64748b" strokeWidth="4.5" strokeLinecap="round" />{['M -84 44 Q -66 22 -44 36 L -50 56 L -62 46 L -72 62 Z', 'M -34 70 Q -22 44 0 54 L 6 72 L -8 66 L -18 84 Z', 'M 22 2 Q 44 -16 58 4 L 46 12 L 48 26 L 32 16 Z', 'M -58 -22 Q -40 -44 -20 -28 L -30 -18 L -28 -4 L -44 -12 Z', 'M 70 34 Q 88 24 96 40 L 84 44 L 82 56 Z'].map(d => <path key={d} d={d} fill="#ef4444" stroke="#ff6e6e" strokeWidth="3.5" strokeLinejoin="round" />)}{[[-84, -34, -130], [0, -70, 0], [84, -28, 60], [100, 8, 95], [-104, 10, -95]].map(([x, y, a]) => <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d="M 0 10 V -10" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" />)}</g>,
  };
  const frame = (x, bg) => <g><rect x={x - 148} y="26" width="296" height="264" rx="18" fill="#000" opacity="0.25" /><rect x={x - 148} y="20" width="296" height="264" rx="18" fill="#e0ad6c" stroke="#ffbf6e" strokeWidth="4" /><rect x={x - 148} y="20" width="296" height="264" rx="18" fill={Art.fill.wood} opacity="0.55" /><rect x={x - 130} y="38" width="260" height="228" rx="8" fill={bg} stroke={Art.line(bg)} strokeWidth="3" /></g>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="room" ground={316} wall="#4f9f97" window={false}>
        <g style={{ pointerEvents: 'none' }}>
          {frame(172, '#f5ead3')}{frame(508, '#fdfaf0')}
          <path d="M 508 232 m -130 0 h 260 v 26 q 0 8 -8 8 h -244 q -8 0 -8 -8 Z" fill="#d8c39b" /><g transform="translate(508 154)">{SCENE[params.now] || SCENE.chick}</g>
          {pick < 0 && !drag && <rect x="104" y="90" width="136" height="124" rx="16" fill="none" stroke="#b79f70" strokeWidth="5" strokeDasharray="14 12" />}
          <g transform="translate(340 154)"><circle r="27" fill="#fde047" stroke="#ffe86e" strokeWidth="4" /><path d="M -12 0 H 10 M 1 -10 L 12 0 L 1 10" fill="none" stroke="#7c4a03" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></g>
        </g>
        <rect id="before" x="164" y="146" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {cards.map((_, i) => i).filter(i => !drag || drag.i !== i).map(card)}{drag && card(drag.i)}
        <Art.Burst x={landAt.x} y={landAt.y + 40} kind="dust" play={lands.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
