function Display({ params, lumina }) {
  // Lunch line (ready for kindergarten): first, second, third and last in a line. Animals wait at a lunch stand, each one
  // looking at the stand. The child drags the food on the table to the animal the tutor names by its place in the line.
  // The stand can be on either side, so "first" is the one next to the stand, never just the one on the left.
  // params.line: 3-5 animals from the stand backwards (dog, cat, rabbit, pig, cow). params.give: whose turn, 0 = first.
  // params.side: 'left' | 'right', where the stand is. params.food: 'apple' | 'carrot' | 'sandwich' | 'banana' | 'cupcake'.
  const W = 680, H = 450;
  const ANIMAL = { dog: '🐕', cat: '🐈', rabbit: '🐇', pig: '🐖', cow: '🐄' };
  const FOOD = { apple: '🍎', carrot: '🥕', sandwich: '🥪', banana: '🍌', cupcake: '🧁' };
  const line = (Array.isArray(params.line) && params.line.length >= 3 ? params.line : ['dog', 'cat', 'pig']).filter(a => ANIMAL[a]).slice(0, 5);
  const give = Math.max(0, Math.min(line.length - 1, Number(params.give) || 0)), right = params.side === 'right', food = FOOD[params.food] ? params.food : 'apple';
  const [has, setHas] = useState(null); // the animal holding the food
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(has === give); lumina.scene({ lunchStandIsOnThe: right ? 'right' : 'left', lineFromTheStandBackwards: line, whoHasTheFood: has === null ? 'nobody yet' : line[has], food }); }, [has]);

  const flip = x => (right ? W - x : x);
  const step = line.length === 5 ? 94 : line.length === 4 ? 114 : 136, X = i => flip(194 + step / 2 + i * step);
  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e); setDrag(null);
    let best = null; line.forEach((_, i) => { const d = Math.abs(p.x - X(i)); if (d < step / 2 + 6 && p.y > 110 && p.y < 350 && (best === null || d < Math.abs(p.x - X(best)))) best = i; });
    setHas(best);
  };
  const at = drag ? { x: drag.x, y: drag.y, s: 1 } : has === null ? { x: 340, y: 378, s: 1 } : { x: X(has), y: 176, s: 0.8 };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="llSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="llWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401f" /><stop offset="1" stopColor="#4c3119" /></linearGradient>
          <clipPath id="llView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#llView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#llSky)" />
            {[[flip(290), 52], [flip(520), 78]].map(([x, y]) => <g key={x} fill="#fff" opacity="0.9"><ellipse cx={x} cy={y} rx="42" ry="16" /><circle cx={x - 12} cy={y - 12} r="17" /><circle cx={x + 14} cy={y - 8} r="14" /></g>)}
            <path d="M 0 214 Q 150 176 340 204 T 680 198 V 320 H 0 Z" fill="#153423" /><path d="M 0 256 H 680 V 450 H 0 Z" fill="#153423" /><path d="M 0 272 H 680 V 322 H 0 Z" fill="#653e1f" /><path d="M 0 272 H 680 M 0 322 H 680" stroke="#bfa36a" strokeWidth="3" />
            {/* the lunch stand: posts, striped awning, a bear behind the counter */}
            <g transform={`translate(${flip(98)} 0)`}>
              <ellipse cy="306" rx="90" ry="9" fill="#000" opacity="0.22" /><rect x="-72" y="84" width="144" height="134" fill="#fdf0d8" stroke="#ffcc6e" strokeWidth="3" />
              <text y="162" textAnchor="middle" dominantBaseline="central" fontSize="84">🐻</text>
              <rect x="-82" y="206" width="164" height="98" rx="6" fill="url(#llWood)" stroke="#6b3f1a" strokeWidth="3" />{[-48, -14, 20, 54].map(x => <path key={x} d={`M ${x} 214 V 300`} stroke="#6b3f1a" strokeOpacity="0.45" strokeWidth="3" />)}<rect x="-90" y="196" width="180" height="16" rx="5" fill="#efc48a" stroke="#ffc16e" strokeWidth="2.5" />
              <path d="M -76 34 H 76 L 92 88 H -92 Z" fill="#fff" stroke="#cbd5e1" strokeWidth="3" strokeLinejoin="round" />{[0, 2, 4].map(k => <path key={k} d={`M ${-76 + k * 30.4} 34 h 30.4 L ${-92 + (k + 1) * 36.8} 88 h -36.8 Z`} fill="#e4574f" />)}{[0, 1, 2, 3, 4].map(k => <path key={k} d={`M ${-92 + k * 36.8} 88 a 18.4 14 0 0 0 36.8 0 Z`} fill={k % 2 ? '#fff' : '#e4574f'} stroke="#7f1d1d" strokeWidth="2" />)}
            </g>
            <ellipse cx="340" cy="424" rx="112" ry="13" fill="#000" opacity="0.2" /><rect x="324" y="398" width="32" height="30" fill="#8a5526" /><ellipse cx="340" cy="406" rx="106" ry="22" fill="#2e1d0d" stroke="#8a5526" strokeWidth="2.5" /><ellipse cx="340" cy="399" rx="106" ry="22" fill="url(#llWood)" stroke="#6b3f1a" strokeWidth="2.5" /><ellipse cx="340" cy="400" rx="48" ry="11" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          </g>
          {line.map((a, i) => <g key={i} id={'animal-' + i} style={{ pointerEvents: 'none' }} transform={`translate(${X(i)} 250)`}><ellipse cy="45" rx="40" ry="7" fill="#000" opacity="0.2" /><g transform={right ? 'scale(-1 1)' : undefined}><text y="2" textAnchor="middle" dominantBaseline="central" fontSize={step < 100 ? 80 : 92}>{ANIMAL[a]}</text></g></g>)}
          <g id="food" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${at.x}px, ${at.y}px) scale(${at.s})`, transition: drag ? 'none' : 'transform .3s ease-out' }}><circle r="46" fill="#fff" fillOpacity="0.001" /><text y="2" textAnchor="middle" dominantBaseline="central" fontSize="66" style={{ pointerEvents: 'none' }}>{FOOD[food]}</text></g>
        </g>
      </svg>
    </Panel>
  );
}
