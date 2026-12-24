function Display({ params, lumina }) {
  // Opposites (ready for kindergarten): words that are as different as can be, such as big and small. Pictures hang on a line.
  // Under each one is an empty place. The child drags the opposite picture into it. A tap says what a picture shows.
  // params.top: 2-4 words on the line. params.cards: the words on the table (may hold one that does not belong).
  const W = 680, H = 470;
  const OTHER = { big: 'small', happy: 'sad', hot: 'cold', full: 'empty', open: 'closed', long: 'short', day: 'night', fast: 'slow' };
  Object.entries(OTHER).forEach(([a, b]) => { OTHER[b] = a; });
  const EMOJI = { happy: '😀', sad: '😢', hot: '🔥', cold: '❄️', day: '☀️', night: '🌙', fast: '🚀', slow: '🐌' };
  const top = (Array.isArray(params.top) ? params.top : ['big', 'happy']).filter(w => OTHER[w]).slice(0, 4), cards = (Array.isArray(params.cards) ? params.cards : ['sad', 'small', 'hot']).filter(w => OTHER[w]).slice(0, 4);
  const [at, setAt] = useState(() => cards.map(() => -1));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  useEffect(() => { const inPlace = k => { const c = at.indexOf(k); return c < 0 ? 'empty' : cards[c]; }; lumina.goal(top.every((w, k) => inPlace(k) === OTHER[w])); lumina.scene({ pairs: top.map((w, k) => ({ onTheLine: w, under: inPlace(k) === 'empty' && !at.includes(k) ? 'no picture yet' : inPlace(k) })), onTheTable: cards.filter((_, i) => at[i] < 0) }); }, [at]);
  const gx = k => 340 + (k - (top.length - 1) / 2) * (top.length > 3 ? 156 : 190), SY = 242, home = i => ({ x: 340 + (i - (cards.length - 1) / 2) * 150, y: 398 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { lumina.say(cards[i]); return; }
    let k = -1; if (p.y < 322) top.forEach((_, j) => { const d = Math.abs(p.x - gx(j)); if (d < 92 && (k < 0 || d < Math.abs(p.x - gx(k)))) k = j; });
    setAt(a => a.map((v, j) => (j === i ? k : k >= 0 && v === k ? -1 : v)));
  };
  const picture = w => {
    if (EMOJI[w]) return <Drawn y="3" textAnchor="middle" dominantBaseline="central" fontSize="78">{EMOJI[w]}</Drawn>;
    if (w === 'big' || w === 'small') return <Drawn y="3" textAnchor="middle" dominantBaseline="central" fontSize={w === 'big' ? 88 : 34}>🐘</Drawn>;
    if (w === 'full' || w === 'empty') return <g><path d="M -30 -42 L -23 42 H 23 L 30 -42 Z" fill="#eff6ff" stroke="#cbd5e1" strokeWidth="4" strokeLinejoin="round" />{w === 'full' && <g><path d="M -27 -30 L -21.5 39 H 21.5 L 27 -30 Z" fill="#fb923c" /><ellipse cy="-30" rx="27" ry="6" fill="#fdba74" /></g>}<path d="M -17 -24 L -13 28" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.7" /></g>;
    if (w === 'open' || w === 'closed') return <g>{w === 'open' ? <g><path d="M -38 -8 L -54 -34 L -14 -30 L 0 -10 Z M 38 -8 L 54 -34 L 14 -30 L 0 -10 Z" fill="#e8b878" stroke="#ffc16e" strokeWidth="3" strokeLinejoin="round" /><path d="M -38 -8 H 38 L 30 8 H -30 Z" fill="#5f3a17" /></g> : <path d="M -38 -8 L -28 -24 H 28 L 38 -8 Z" fill="#e8b878" stroke="#ffc16e" strokeWidth="3" strokeLinejoin="round" />}<rect x="-38" y={w === 'open' ? 4 : -8} width="76" height={w === 'open' ? 40 : 52} rx="3" fill="#d19a55" stroke="#ffbf6e" strokeWidth="3" />{w === 'closed' && <rect x="-8" y="-24" width="16" height="34" fill="#f3d9a8" stroke="#b98a50" strokeWidth="2" />}</g>;
    const L = w === 'long' ? 46 : 15; return <g><path d={w === 'long' ? 'M -46 10 Q -34 -18 -20 4 T 6 4 T 32 2' : 'M -14 8 Q -4 -8 8 4'} stroke="#15803d" strokeWidth="19" fill="none" strokeLinecap="round" /><path d={w === 'long' ? 'M -46 10 Q -34 -18 -20 4 T 6 4 T 32 2' : 'M -14 8 Q -4 -8 8 4'} stroke="#4ade80" strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray="11 13" /><circle cx={w === 'long' ? 38 : 13} cy={w === 'long' ? 0 : 3} r="12" fill="#22c55e" stroke="#6effa3" strokeWidth="3" /><circle cx={w === 'long' ? 41 : 16} cy={w === 'long' ? -4 : -1} r="3" fill="#0f172a" /></g>;
  };
  const plate = w => <g><rect x="-52" y="-50" width="114" height="112" rx="14" fill="#000" opacity="0.18" /><rect x="-58" y="-57" width="116" height="114" rx="14" fill="#fffdf5" stroke="#78716c" strokeWidth="3" /><g style={{ pointerEvents: 'none' }}>{picture(w)}</g></g>;
  const card = i => { const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? { x: gx(at[i]), y: SY } : home(i); return <g key={i} id={'card-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}>{plate(cards[i])}</g>; };
  const all = cards.map((_, i) => i);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="opSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><linearGradient id="opWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="opView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#opView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#opSky)" /><path d="M 0 250 Q 170 214 340 240 T 680 230 V 470 H 0 Z" fill="#153423" />
            <path d="M 0 26 Q 340 44 680 26" stroke="#64748b" strokeWidth="5" fill="none" />
            {top.map((w, k) => <g key={k}><path d={`M ${gx(k)} 166 V 178`} stroke="#6d4aa3" strokeWidth="5" /><rect x={gx(k) - 64} y={SY - 63} width="128" height="126" rx="18" fill="#fff" fillOpacity="0.1" stroke="#cbd5e1" strokeWidth="3.5" strokeDasharray="10 8" /></g>)}
            <path d="M 0 356 L 18 330 H 662 L 680 356 V 470 H 0 Z" fill="url(#opWood)" /><path d="M 0 356 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" />
          </g>
          {top.map((w, k) => <g key={k} id={'line-' + k} onClick={() => lumina.say(w)} transform={`translate(${gx(k)} 106)`} style={{ cursor: 'pointer' }}>{plate(w)}{[-30, 30].map(x => <rect key={x} x={x - 6} y="-78" width="12" height="32" rx="3" fill="#f59e0b" stroke="#ffc96e" strokeWidth="2" style={{ pointerEvents: 'none' }} />)}</g>)}
          {top.map((_, k) => <rect key={k} id={'place-' + k} x={gx(k) - 8} y={SY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
          {all.filter(i => !(drag && drag.i === i)).map(card)}{drag && card(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
