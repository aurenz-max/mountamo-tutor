function Display({ params, lumina }) {
  // How it grows (ready for kindergarten): a living thing changes as it gets older, always in the same order. Pictures of one
  // living thing lie on the grass. The child drags them onto the path, the youngest at the little gate on the left.
  // params.order: 3 or 4 stage names, youngest first. params.cards: the pictures on the grass, in the order they lie (may hold
  // one that does not belong).
  const W = 680, H = 460;
  const EMOJI = { egg: '🥚', hatching: '🐣', chick: '🐥', hen: '🐔', baby: '👶', child: '👦', 'grown-up': '🧔', grandparent: '👴', caterpillar: '🐛', butterfly: '🦋' };
  const DRAWN = ['seed', 'sprout', 'tall plant', 'sunflower', 'tiny egg on a leaf', 'cocoon'];
  const known = s => EMOJI[s] || DRAWN.includes(s);
  const order = (Array.isArray(params.order) ? params.order : ['egg', 'chick', 'hen']).filter(known).slice(0, 4), cards = (Array.isArray(params.cards) ? params.cards : ['hen', 'egg', 'chick']).filter(known).slice(0, 5);
  const [at, setAt] = useState(() => cards.map(() => -1)); // the place each card is in
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const inPlace = k => { const c = at.indexOf(k); return c < 0 ? 'empty' : cards[c]; };
    lumina.goal(order.every((s, k) => inPlace(k) === s));
    lumina.scene({ pathFromLeftToRight: order.map((_, k) => inPlace(k)), onTheGrass: cards.filter((c, i) => at[i] < 0) });
  }, [at]);

  const PITCH = order.length > 3 ? 158 : 186, gx = k => 340 + (k - (order.length - 1) / 2) * PITCH, GY = 170, CW = 118, CH = 122;
  const home = i => ({ x: 340 + (i - (cards.length - 1) / 2) * (cards.length > 4 ? 130 : 144), y: 372 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    let k = -1; if (p.y < 280) order.forEach((_, j) => { const d = Math.abs(p.x - gx(j)); if (d < PITCH / 2 && (k < 0 || d < Math.abs(p.x - gx(k)))) k = j; });
    setAt(a => a.map((v, j) => (j === i ? k : k >= 0 && v === k ? -1 : v)));
  };
  const soil = <g><path d="M -34 22 L -26 52 H 26 L 34 22 Z" fill="#c2693a" stroke="#7c3a17" strokeWidth="2.5" strokeLinejoin="round" /><rect x="-38" y="12" width="76" height="13" rx="4" fill="#d97f4d" stroke="#7c3a17" strokeWidth="2.5" /></g>;
  const leaf = (x, y, s, f) => <path d="M 0 0 Q 8 -20 30 -18 Q 24 2 0 0 Z" transform={`translate(${x} ${y}) scale(${s * f} ${s})`} fill="#4caf50" stroke="#256029" strokeWidth="2" strokeLinejoin="round" />;
  const picture = s => {
    if (EMOJI[s]) return <text y="2" textAnchor="middle" dominantBaseline="central" fontSize={{ baby: 62, child: 72 }[s] || 84}>{EMOJI[s]}</text>;
    if (s === 'seed') return <g><path d="M -50 -6 H 50 V 40 Q 50 52 38 52 H -38 Q -50 52 -50 40 Z" fill="#7a4a26" /><path d="M -50 -6 Q -30 -14 -10 -7 T 30 -8 T 50 -6" stroke="#5a3417" strokeWidth="4" fill="none" />{[[-34, 34], [30, 40], [36, 8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" fill="#a06a3d" />)}<path d="M 0 2 Q 18 20 0 38 Q -18 20 0 2 Z" fill="#f1e3c0" stroke="#3f2410" strokeWidth="3" /><path d="M 0 10 V 30 M 7 15 V 26 M -7 15 V 26" stroke="#3f2410" strokeWidth="2.5" strokeLinecap="round" /></g>;
    if (s === 'sprout') return <g>{soil}<path d="M 0 14 V -8" stroke="#4caf50" strokeWidth="6" strokeLinecap="round" />{leaf(0, -6, 0.9, 1)}{leaf(0, -6, 0.9, -1)}</g>;
    if (s === 'tall plant') return <g>{soil}<path d="M 0 14 V -38" stroke="#4caf50" strokeWidth="6" strokeLinecap="round" />{leaf(0, 4, 1, 1)}{leaf(0, -8, 1, -1)}{leaf(0, -20, 0.9, 1)}<path d="M -11 -32 Q -13 -52 0 -56 Q 13 -52 11 -32 Z" fill="#7cb342" stroke="#256029" strokeWidth="2.5" /></g>;
    if (s === 'sunflower') return <g>{soil}<path d="M 0 14 V -24" stroke="#4caf50" strokeWidth="6" strokeLinecap="round" />{leaf(0, 8, 1, 1)}{leaf(0, 2, 1, -1)}<g transform="translate(0 -24)">{Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx="0" cy="-22" rx="7" ry="13" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" transform={`rotate(${i * 30})`} />)}<circle r="15" fill="#6b3f1a" stroke="#3f2410" strokeWidth="2" /></g></g>;
    if (s === 'cocoon') return <g><path d="M -50 -40 Q 0 -54 50 -38" stroke="#7a4a1f" strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M 0 -46 V -32" stroke="#a3a380" strokeWidth="4" /><path d="M 0 -34 Q 26 -18 20 14 Q 14 44 0 50 Q -14 44 -20 14 Q -26 -18 0 -34 Z" fill="#b5c27a" stroke="#5f6b2a" strokeWidth="3" /><path d="M -19 -6 Q 0 4 19 -6 M -20 12 Q 0 22 20 12 M -14 30 Q 0 38 14 30" stroke="#5f6b2a" strokeWidth="2.5" fill="none" /></g>;
    return <g><path d="M -50 18 Q -20 -46 50 -30 Q 42 40 -50 18 Z" fill="#5cb85c" stroke="#256029" strokeWidth="3" strokeLinejoin="round" /><path d="M -50 18 Q 0 4 46 -28" stroke="#256029" strokeWidth="2.5" fill="none" opacity="0.6" /><ellipse cx="6" cy="-10" rx="9" ry="12" fill="#fffdf0" stroke="#8a8a60" strokeWidth="2.5" /></g>;
  };
  const card = i => {
    const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? { x: gx(at[i]), y: GY } : home(i);
    return <g key={i} id={'card-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}>
      <rect x={-CW / 2 + 4} y={-CH / 2 + 6} width={CW} height={CH} rx="14" fill="#000" opacity="0.2" /><rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx="14" fill="#fffdf5" stroke="#64748b" strokeWidth="3" /><g style={{ pointerEvents: 'none' }}>{picture(cards[i])}</g></g>;
  };
  const all = cards.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="hgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a5dbf8" /><stop offset="1" stopColor="#f3fbec" /></linearGradient>
          <linearGradient id="hgPath" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0d9ac" /><stop offset="1" stopColor="#dcbc84" /></linearGradient>
          <clipPath id="hgView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#hgView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#hgSky)" /><circle cx="628" cy="40" r="24" fill="#fde047" stroke="#f59e0b" strokeWidth="3" />
            <path d="M 0 84 Q 170 48 340 74 T 680 70 V 460 H 0 Z" fill="#b7dfa0" /><path d="M 0 98 H 680 V 250 H 0 Z" fill="url(#hgPath)" stroke="#b8935a" strokeWidth="3" /><path d="M 0 256 H 680 V 460 H 0 Z" fill="#86c46a" />
            {order.map((_, k) => <rect key={k} x={gx(k) - 63} y={GY - 65} width="126" height="130" rx="16" fill="#fff" fillOpacity="0.45" stroke="#8a6236" strokeWidth="3" strokeDasharray="9 8" />)}
            {order.slice(1).map((_, k) => <path key={k} d={`M ${(gx(k) + gx(k + 1)) / 2 - 8} ${GY - 12} l 14 12 l -14 12`} stroke="#8a6236" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
          </g>
          {order.map((_, k) => <rect key={k} id={'place-' + k} x={gx(k) - 8} y={GY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
          {all.filter(i => !(drag && drag.i === i)).map(card)}{drag && card(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
