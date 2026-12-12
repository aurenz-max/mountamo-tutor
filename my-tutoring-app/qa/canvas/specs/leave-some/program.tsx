function Display({ params, lumina }) {
  // Leave some for Bear (ready for kindergarten): taking away until a set is left. Food lies on Bear's blanket. The child drags
  // pieces over to Goat's bowl, one at a time, and stops when the right number is still there. A piece can come back.
  // params.n: how many pieces, 2-5. params.leave: how many should be left on the blanket. params.food: 'apple', 'carrot',
  // 'cookie' or 'banana'.
  const W = 680, H = 460, FOOD = { apple: '🍎', carrot: '🥕', cookie: '🍪', banana: '🍌' };
  const n = Math.max(2, Math.min(5, Number(params.n) || 3)), leave = Math.max(0, Math.min(n, Number(params.leave ?? 2))), food = FOOD[params.food] ? params.food : 'apple';
  const [given, setGiven] = useState([]);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(n - given.length === leave); lumina.scene({ food, onBearsBlanket: n - given.length, inGoatsBowl: given.length }); }, [given]);

  const HOME = { 2: [[-60, 0], [60, 0]], 3: [[-96, 0], [0, 0], [96, 0]], 4: [[-70, -44], [70, -44], [-70, 48], [70, 48]], 5: [[-104, -44], [0, -44], [104, -44], [-54, 48], [54, 48]] }[n];
  const BX = 210, BY = 328, GX = 548, GY = 372, BOWL = [[-46, -8], [2, -10], [48, -8], [-24, -36], [24, -36]];
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i, there = p.x > 410; setDrag(null);
    setGiven(g => (there ? (g.includes(i) ? g : [...g, i]) : g.filter(x => x !== i)));
  };
  const piece = i => {
    const held = drag && drag.i === i, k = given.indexOf(i), p = held ? drag : k >= 0 ? { x: GX + BOWL[k][0], y: GY + BOWL[k][1] } : { x: BX + HOME[i][0], y: BY + HOME[i][1] };
    return <g key={i} id={'food-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}>
      <circle r="42" fill="#fff" fillOpacity="0.001" />{!held && k < 0 && <ellipse cy="34" rx="28" ry="6" fill="#000" opacity="0.22" />}<text y="2" textAnchor="middle" dominantBaseline="central" fontSize="68" style={{ pointerEvents: 'none' }}>{FOOD[food]}</text></g>;
  };
  const all = Array.from({ length: n }, (_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="lsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a3daf8" /><stop offset="1" stopColor="#f1faee" /></linearGradient>
          <linearGradient id="lsBowl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#2563eb" /></linearGradient>
          <clipPath id="lsView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#lsView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#lsSky)" /><path d="M 0 160 Q 170 118 340 150 T 680 138 V 460 H 0 Z" fill="#b7dfa0" /><path d="M 0 214 Q 200 198 400 212 T 680 206 V 460 H 0 Z" fill="#8cca70" />
            <g transform="translate(384 96)"><ellipse cy="108" rx="40" ry="7" fill="#000" opacity="0.15" /><rect x="-9" y="38" width="18" height="70" fill="#8a5a2b" /><circle r="46" fill="#5aa845" /><circle cx="-30" cy="18" r="28" fill="#66b64f" /><circle cx="30" cy="16" r="30" fill="#4f9a3c" /></g>
            <ellipse cx={BX} cy="238" rx="70" ry="10" fill="#000" opacity="0.18" /><text x={BX} y="162" textAnchor="middle" dominantBaseline="central" fontSize="138">🐻</text>
            <path d="M 52 250 H 368 L 396 428 H 24 Z" fill="#000" opacity="0.16" transform="translate(5 7)" /><path d="M 52 250 H 368 L 396 428 H 24 Z" fill="#fdf2e0" stroke="#dc6b6b" strokeWidth="7" strokeLinejoin="round" />{[0.33, 0.67].map(t => <path key={t} d={`M ${52 - 28 * t} ${250 + 178 * t} H ${368 + 28 * t}`} stroke="#f0a5a5" strokeWidth="5" opacity="0.6" />)}{[0.25, 0.5, 0.75].map(t => <path key={t} d={`M ${52 + 316 * t} 250 L ${24 + 372 * t} 428`} stroke="#f0a5a5" strokeWidth="5" opacity="0.6" />)}
            <ellipse cx="560" cy="290" rx="84" ry="11" fill="#000" opacity="0.18" /><text x="562" y="204" textAnchor="middle" dominantBaseline="central" fontSize="166">🐐</text>
            <ellipse cx={GX} cy="432" rx="96" ry="10" fill="#000" opacity="0.22" /><ellipse cx={GX} cy={GY} rx="98" ry="24" fill="#1e3a8a" stroke="#1e3a8a" strokeWidth="3" />
          </g>
          {given.filter(i => !(drag && drag.i === i)).sort((a, b) => given.indexOf(b) - given.indexOf(a)).map(piece)}
          <path d={`M ${GX - 98} ${GY} Q ${GX} ${GY + 46} ${GX + 98} ${GY} L ${GX + 74} 426 Q ${GX} 444 ${GX - 74} 426 Z`} fill="url(#lsBowl)" stroke="#1e3a8a" strokeWidth="3" strokeLinejoin="round" style={{ pointerEvents: 'none' }} />
          <rect id="bowl" x={GX - 8} y={GY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
          {all.filter(i => !given.includes(i) && !(drag && drag.i === i)).map(piece)}{drag && piece(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
