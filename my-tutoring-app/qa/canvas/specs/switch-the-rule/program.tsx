function Display({ params, lumina }) {
  // Switch the rule (ready for kindergarten): sort one way, then another. Two boxes each show a picture; cards wait below.
  // Every card matches one box by its colour and the other box by its shape, so only the rule of the game tells where it
  // goes. A sign on the wall shows the game: blots of paint for colour, plain outlines for shape. A box takes any card.
  // params.rule: 'colour' | 'shape'. params.boxes: two of { shape, colour }. params.cards: 2-4 of the same.
  const W = 680, H = 460;
  const COL = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e' };
  const SHAPE = {
    star: 'M 0 -40 L 11 -14 L 40 -12 L 18 6 L 25 34 L 0 19 L -25 34 L -18 6 L -40 -12 L -11 -14 Z', heart: 'M 0 36 C -18 20 -42 4 -40 -16 C -38 -38 -10 -42 0 -20 C 10 -42 38 -38 40 -16 C 42 4 18 20 0 36 Z',
    fish: 'M -38 0 Q -14 -32 18 -8 L 40 -26 V 26 L 18 8 Q -14 32 -38 0 Z', boat: 'M -40 12 H 40 L 26 34 H -26 Z M -4 6 V -38 L 30 6 Z M -10 6 V -24 L -32 6 Z',
  };
  const shape = params.rule === 'shape';
  const boxes = (Array.isArray(params.boxes) && params.boxes.length === 2 ? params.boxes : [{ shape: 'star', colour: 'red' }, { shape: 'fish', colour: 'blue' }]);
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : [{ shape: 'fish', colour: 'red' }, { shape: 'star', colour: 'blue' }]).slice(0, 4);
  const [at, setAt] = useState(() => cards.map(() => -1));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const name = c => `${c.colour} ${c.shape}`;

  useEffect(() => { lumina.goal(cards.every((c, i) => at[i] >= 0 && (shape ? boxes[at[i]].shape === c.shape : boxes[at[i]].colour === c.colour))); lumina.scene({ game: shape ? 'the shape game' : 'the colour game', boxes: boxes.map((b, k) => ({ picture: name(b), cardsInIt: cards.filter((c, i) => at[i] === k).map(name) })), cardsWaiting: cards.filter((c, i) => at[i] < 0).map(name) }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setAt(a => a.map((v, j) => (j === i ? (p.y > 322 ? -1 : p.x < 340 ? 0 : 1) : v))); };
  const BX = [158, 522];
  const spot = i => { if (at[i] < 0) return { x: 340 + (i - (cards.length - 1) / 2) * 138, y: 390, s: 1 }; const same = at.map((v, j) => (v === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i), n = same.length; return { x: BX[at[i]] + (k - (n - 1) / 2) * 70, y: 128, s: 0.66 }; };
  // A shiny sticker: its own colour, light from above, a white edge and a small shadow on the card.
  const pic = c => <g strokeLinejoin="round"><path d={SHAPE[c.shape]} transform="translate(2.5 4)" fill="#000" stroke="#000" strokeWidth="5" opacity="0.22" /><path d={SHAPE[c.shape]} fill="#fff" stroke="#fff" strokeWidth="7" /><path d={SHAPE[c.shape]} fill={COL[c.colour]} /><path d={SHAPE[c.shape]} fill={Art.fill.sheen} opacity="0.6" /></g>;
  const paper = <g><rect x="-47" y="-45" width="104" height="104" rx="12" fill="#000" opacity="0.35" /><rect x="-52" y="-50" width="104" height="104" rx="11" fill="#b9ad90" /><rect x="-52" y="-52" width="104" height="103" rx="11" fill="#f3ead6" /><rect x="-52" y="-52" width="104" height="103" rx="11" fill={Art.fill.shade} opacity="0.22" /><rect x="-50.5" y="-50.5" width="101" height="100" rx="10" fill="none" stroke="#fff" strokeWidth="2" /></g>;
  const card = i => { const held = drag && drag.i === i, p = held ? { ...drag, s: 1 } : spot(i), c = cards[i]; return <g key={i} id={'card-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${p.s})`, transition: held ? 'none' : 'transform .3s ease-out' }}>{paper}{pic(c)}</g>; };
  const all = cards.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Scene w={W} h={H} place="room" ground={272} window={false} rug={false} life={false} />
          <ellipse cx="340" cy="390" rx="326" ry="66" fill="#000" opacity="0.3" /><ellipse cx="340" cy="386" rx="326" ry="66" fill="#2f3f74" /><ellipse cx="340" cy="386" rx="326" ry="66" fill={Art.fill.shade} opacity="0.6" /><ellipse cx="340" cy="386" rx="312" ry="58" fill="none" stroke="#a9bdf0" strokeOpacity="0.55" strokeWidth="3" strokeDasharray="10 7" />
          {/* the sign that says which game it is */}
          <path d="M 300 30 L 340 8 L 380 30" fill="none" stroke="#d8c096" strokeWidth="4" /><circle cx="340" cy="9" r="5" fill={Art.fill.metal} /><rect x="290" y="36" width="112" height="112" rx="8" fill="#000" opacity="0.35" /><rect x="282" y="26" width="116" height="116" rx="8" fill={Art.fill.woodLight} /><rect x="290" y="34" width="100" height="100" rx="3" fill="#fbf8ef" />
          {shape ? <g fill="none" stroke="#1e293b" strokeWidth="6" strokeLinejoin="round"><circle cx="316" cy="62" r="16" /><rect x="346" y="46" width="32" height="32" /><path d="M 340 94 L 362 126 H 318 Z" /></g> : <g stroke="#1e293b" strokeOpacity="0.35" strokeWidth="2">{[['#ef4444', 316, 62], ['#3b82f6', 364, 60], ['#facc15', 318, 108], ['#22c55e', 364, 108]].map(([c, x, y]) => <path key={c} transform={`translate(${x} ${y})`} d="M -18 2 Q -20 -14 -6 -15 Q 6 -22 14 -10 Q 24 -2 15 9 Q 10 22 -4 16 Q -18 18 -18 2 Z" fill={c} />)}</g>}
          {boxes.map((b, i) => <g key={i} transform={`translate(${BX[i]} 0)`}><Art.Shadow x={6} y={296} w={310} /><path d="M -112 120 H 112 L 124 168 H -124 Z" fill="#3d2510" /><path d="M -112 120 H 112 L 116 136 H -116 Z" fill="#85572c" /><path d="M -112 120 H 112" stroke="#e9bb85" strokeWidth="2.5" /></g>)}
        </g>
        {all.filter(i => at[i] >= 0 && !(drag && drag.i === i)).map(card)}
        {boxes.map((b, i) => <g key={i} style={{ pointerEvents: 'none' }} transform={`translate(${BX[i]} 0)`}><rect x="-124" y="158" width="248" height="138" rx="3" fill="#b98549" /><rect x="-124" y="158" width="248" height="138" rx="3" fill={Art.fill.shade} opacity="0.75" /><path d="M -124 158 H 124 L 130 178 H -130 Z" fill="#cf9c60" /><path d="M -130 178 H 130" stroke="#5b3a18" strokeOpacity="0.6" strokeWidth="2.5" /><path d="M -124 158.5 H 124" stroke="#f6d3a4" strokeWidth="2.5" /><path d="M -104 262 v 20 M -112 270 l 8 -8 l 8 8 M -86 262 v 20 M -94 270 l 8 -8 l 8 8" fill="none" stroke="#5b3a18" strokeOpacity="0.7" strokeWidth="3" /><g transform="translate(0 228)">{paper}{pic(b)}</g></g>)}
        {boxes.map((b, i) => <rect key={i} id={'box-' + i} x={BX[i] - 8} y="206" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => at[i] < 0 && !(drag && drag.i === i)).map(card)}{drag && card(drag.i)}
      </svg>
    </Panel>
  );
}
