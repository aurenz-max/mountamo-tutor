function Display({ params, lumina }) {
  // Find my mama (preschool, age 3): baby animals belong with their own kind. Three mothers stand in a farmyard, each on her
  // own straw. The child drags a baby to one of them. A baby stays beside any mother it is left with, and can be moved.
  // params.mothers: three of 'pig' | 'cow' | 'sheep' | 'dog' | 'hen' | 'horse' | 'cat', left to right. params.babies: 1-2 of the same.
  const W = 680, H = 450, GROUND = 250;
  const PIC = { pig: '🐖', cow: '🐄', sheep: '🐑', dog: '🐕', horse: '🐎', cat: '🐈' };
  const BABY = { pig: 'piglet', cow: 'calf', sheep: 'lamb', dog: 'puppy', hen: 'chick', horse: 'foal', cat: 'kitten' };
  const mothers = (Array.isArray(params.mothers) && params.mothers.length === 3 ? params.mothers : ['cow', 'pig', 'sheep']);
  const babies = (Array.isArray(params.babies) && params.babies.length ? params.babies : ['pig']).slice(0, 2);
  const X = i => 112 + i * 222;
  const home = i => ({ x: W / 2 + (i - (babies.length - 1) / 2) * 180, y: 376 });
  const [at, setAt] = useState(() => babies.map(() => -1));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(babies.every((b, i) => at[i] >= 0 && mothers[at[i]] === b));
    lumina.scene({ mothers, babies: babies.map((b, i) => `the ${BABY[b]} is ${at[i] < 0 ? 'alone in the yard' : `beside the ${mothers[at[i]]}`}`) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const m = p.y > 322 ? -1 : [0, 1, 2].reduce((a, k) => (Math.abs(p.x - X(k)) < Math.abs(p.x - X(a)) ? k : a), 0);
    setAt(a => a.map((x, j) => (j === i ? m : x)));
  };
  const spot = i => { const same = at.map((x, j) => (x === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i); return { x: X(at[i]) + (same.length > 1 ? (k ? 44 : -44) : 38), y: 262 }; };

  const hen = <g>
    <path d="M 40 -30 Q 78 -66 74 -14 Q 70 22 40 22 Z" fill="#92400e" stroke="#451a03" strokeWidth="2.5" /><path d="M -34 -38 Q -8 -22 18 -30 Q 52 -34 52 0 Q 50 40 4 42 Q -42 40 -44 -2 Z" fill="#b45309" stroke="#451a03" strokeWidth="2.5" /><path d="M -2 -8 Q 32 -18 38 4 Q 24 26 2 16 Q -8 6 -2 -8 Z" fill="#92400e" />
    <circle cx="-34" cy="-42" r="22" fill="#b45309" stroke="#451a03" strokeWidth="2.5" /><path d="M -50 -58 Q -52 -74 -42 -68 Q -36 -80 -30 -68 Q -20 -76 -18 -58 Q -34 -68 -50 -58 Z" fill="#dc2626" /><path d="M -54 -46 L -70 -38 L -53 -34 Z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.5" /><ellipse cx="-48" cy="-24" rx="6" ry="9" fill="#dc2626" /><circle cx="-40" cy="-46" r="4.5" fill="#1c1917" /><circle cx="-41" cy="-48" r="1.6" fill="#fff" />
    <path d="M -8 42 V 60 M -18 62 H 2 M 16 42 V 60 M 6 62 H 26" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
  </g>;
  const baby = i => {
    const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? spot(i) : home(i);
    return <g key={i} id={'baby-' + babies[i]} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <circle r="48" fill="transparent" /><ellipse cy="34" rx="32" ry="6" fill="#000" opacity={held ? 0 : 0.25} />
      <text textAnchor="middle" dominantBaseline="central" fontSize="70" style={{ pointerEvents: 'none' }}>{babies[i] === 'hen' ? '🐤' : PIC[babies[i]]}</text>
    </g>;
  };
  const order = babies.map((_, i) => i).sort((a, b) => (drag && drag.i === a ? 1 : 0) - (drag && drag.i === b ? 1 : 0));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="fmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7cc5f2" /><stop offset="1" stopColor="#e0f4ff" /></linearGradient>
          <linearGradient id="fmGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#93c76c" /><stop offset="1" stopColor="#4f8d37" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#fmSky)" />
          <circle cx="616" cy="46" r="26" fill="#fde047" /><g fill="#fff" opacity="0.9"><ellipse cx="300" cy="44" rx="42" ry="13" /><circle cx="290" cy="34" r="16" /><circle cx="314" cy="36" r="12" /></g>
          <path d="M 0 150 Q 120 108 260 140 T 520 132 T 680 140 V 200 H 0 Z" fill="#a9d48a" />
          <g transform="translate(40 40)"><path d="M 0 110 V 46 L 22 16 L 58 2 L 94 16 L 116 46 V 110 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="3" /><path d="M -8 50 L 18 12 L 58 -6 L 98 12 L 124 50" fill="none" stroke="#f8fafc" strokeWidth="8" strokeLinejoin="round" /><rect x="34" y="58" width="48" height="52" fill="#7f1d1d" stroke="#f8fafc" strokeWidth="4" /><path d="M 34 58 L 82 110 M 82 58 L 34 110" stroke="#f8fafc" strokeWidth="4" /></g>
          <g stroke="#f8fafc" strokeWidth="9" strokeLinecap="round"><path d="M 10 148 H 670 M 10 172 H 670" />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${20 + i * 80} 132 V 192`} />)}</g>
          <path d={`M 0 182 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#fmGrass)" />
          {[[34, 340], [120, 410], [200, 350], [500, 412], [560, 344], [646, 400]].map(([x, y]) => <path key={x} d={`M ${x - 8} ${y} l 3 -13 l 5 10 l 4 -14 l 3 17 Z`} fill="#3f7a2a" />)}
          <ellipse cx="340" cy="402" rx="170" ry="30" fill="#e2c48d" />
        </g>
        {mothers.map((m, i) => <g key={i} id={'mother-' + m} style={{ pointerEvents: 'none' }} transform={`translate(${X(i)} 0)`}>
          <ellipse cy="274" rx="104" ry="34" fill="#f2d98b" /><ellipse cy="274" rx="104" ry="34" fill="none" stroke="#c99a3c" strokeWidth="3" strokeDasharray="7 9" /><ellipse cy={GROUND} rx="62" ry="9" fill="#000" opacity="0.25" />
          {m === 'hen' ? <g transform="translate(-4 186)">{hen}</g> : <text y="192" textAnchor="middle" dominantBaseline="central" fontSize="132">{PIC[m]}</text>}
        </g>)}
        {order.map(baby)}
      </svg>
    </Panel>
  );
}
