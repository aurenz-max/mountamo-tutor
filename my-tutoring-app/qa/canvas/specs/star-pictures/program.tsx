function Display({ params, lumina }) {
  // Star pictures (preschool, age 4): draw lines from point to point to copy a picture. A card shows stars joined into a
  // picture, and the same stars shine in the sky with no lines. The child draws from one star to the next; the line holds
  // when the finger reaches a star, and the finger can go on to another. A tap on a line takes it away again.
  // params.stars: 3-5 of [x, y], 0-100. params.lines: pairs of places in stars, from 0, joined on the card.
  const W = 680, H = 460, BX = 244, BY = 26, BS = 408, CX = 26, CY = 128, CS = 172;
  const stars = (Array.isArray(params.stars) && params.stars.length ? params.stars : [[20, 80], [50, 20], [80, 80]]).slice(0, 5), want = (params.lines || [[0, 1], [1, 2]]).map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`);
  const [lines, setLines] = useState([]);
  const [pen, setPen] = useState(null);
  const from = useRef(null), svgRef = useRef(null);
  const P = i => ({ x: BX + stars[i][0] * BS / 100, y: BY + stars[i][1] * BS / 100 }), M = i => ({ x: CX + stars[i][0] * CS / 100, y: CY + stars[i][1] * CS / 100 });

  useEffect(() => { lumina.goal(lines.length === want.length && want.every(l => lines.includes(l))); lumina.scene({ starsInTheSky: stars.length, linesOnTheCard: want.length, linesDrawn: lines.length }); }, [lines]);

  const grab = (i, e) => { if (from.current) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); from.current = { i, id: e.pointerId }; setPen({ i, ...P(i) }); };
  const move = e => {
    const f = from.current; if (!f || f.id !== e.pointerId) return;
    const p = svgPoint(svgRef.current, e), j = stars.findIndex((_, k) => k !== f.i && Math.hypot(p.x - P(k).x, p.y - P(k).y) < 36);
    if (j >= 0) { const key = `${Math.min(f.i, j)}-${Math.max(f.i, j)}`; setLines(l => (l.includes(key) ? l : [...l, key])); f.i = j; }
    setPen({ i: f.i, x: p.x, y: p.y });
  };
  const up = e => { if (from.current && from.current.id === e.pointerId) { from.current = null; setPen(null); } };
  const star = (x, y, r, c, d) => <path d={Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * 0.5 : r; return `${k ? 'L' : 'M'} ${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' ') + ' Z'} fill={c} stroke={d} strokeWidth={r / 8} strokeLinejoin="round" />;
  const ends = l => l.split('-').map(Number);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="spSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#151a4a" /><stop offset="0.7" stopColor="#3b3580" /><stop offset="1" stopColor="#6d4f97" /></linearGradient><radialGradient id="spGlow"><stop offset="0" stopColor="#fef3c7" stopOpacity="0.55" /><stop offset="1" stopColor="#fef3c7" stopOpacity="0" /></radialGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#spSky)" />{Array.from({ length: 46 }, (_, i) => <circle key={i} cx={(i * 149 + 31) % 670 + 5} cy={(i * 83 + 17) % 400 + 6} r={i % 5 ? 1.5 : 2.6} fill="#fff" opacity="0.55" />)}<path d={`M 0 430 Q 120 398 260 424 T 500 418 T ${W} 426 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#1d2150" />
          <circle cx="66" cy="62" r="32" fill="#fef3c7" /><circle cx="80" cy="54" r="28" fill="#191e50" />
          {/* the card to copy */}<g transform={`rotate(-2 ${CX + CS / 2} ${CY + CS / 2})`}><rect x={CX - 8} y={CY - 6} width={CS + 16} height={CS + 24} rx="12" fill="#000" opacity="0.35" /><rect x={CX - 10} y={CY - 12} width={CS + 20} height={CS + 24} rx="12" fill="#fff8e1" stroke="#d6a94a" strokeWidth="4" />{want.map(l => { const [a, b] = ends(l).map(M); return <path key={l} d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} stroke="#2563eb" strokeWidth="7" strokeLinecap="round" />; })}{stars.map((_, i) => <g key={i}>{star(M(i).x, M(i).y, 15, '#fbbf24', '#92580c')}</g>)}</g>
          {stars.map((_, i) => <circle key={i} cx={P(i).x} cy={P(i).y} r="54" fill="url(#spGlow)" />)}
        </g>
        {lines.map(l => { const [a, b] = ends(l).map(P), d = `M ${a.x} ${a.y} L ${b.x} ${b.y}`; return <g key={l} id={'line-' + l} onClick={() => setLines(v => v.filter(q => q !== l))} style={{ cursor: 'pointer' }}><path d={d} stroke="transparent" strokeWidth="46" /><path d={d} stroke="#60a5fa" strokeWidth="20" strokeLinecap="round" opacity="0.35" /><path d={d} stroke="#dbeafe" strokeWidth="8" strokeLinecap="round" /></g>; })}
        {pen && <path d={`M ${P(pen.i).x} ${P(pen.i).y} L ${pen.x} ${pen.y}`} stroke="#dbeafe" strokeWidth="8" strokeLinecap="round" strokeDasharray="2 14" style={{ pointerEvents: 'none' }} />}
        {stars.map((_, i) => <g key={i} id={'star-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none' }}><circle cx={P(i).x} cy={P(i).y} r="40" fill="transparent" />{star(P(i).x, P(i).y, 29, '#fde047', '#a16207')}</g>)}
      </svg>
    </Panel>
  );
}
