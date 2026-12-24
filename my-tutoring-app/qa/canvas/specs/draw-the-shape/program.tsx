function Display({ params, lumina }) {
  // Draw the shape (ready for kindergarten): copy a cross, a square, a triangle and a house with a crayon. The shape hangs on
  // a card; the paper beside it has nine dots. The child draws from dot to dot: the line runs straight however the finger
  // wobbles, and one long drag can go round every corner. A tap on a line rubs it out. The same shape anywhere on the dots
  // is right, drawn in any order and either way round.
  // params.lines: the shape as pairs of dots [[column, row], [column, row]], 0-2 each. params.crayon: a colour.
  const W = 680, H = 440, GAP = 118, OX = 360, OY = 102, NEAR = 40;
  const lines = (Array.isArray(params.lines) && params.lines.length ? params.lines : [[[1, 0], [1, 2]], [[0, 1], [2, 1]]]);
  const crayon = params.crayon || '#2563eb';
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  // A line through several dots is cut at each one, so two short strokes and one long one are the same drawing.
  const pieces = (a, b) => { const n = gcd(b[0] - a[0], b[1] - a[1]); return Array.from({ length: n }, (_, i) => { const at = k => [a[0] + ((b[0] - a[0]) / n) * k, a[1] + ((b[1] - a[1]) / n) * k]; return [at(i), at(i + 1)].map(p => p.join(',')).sort().join(' '); }); };
  const ends = s => s.split(' ').map(p => p.split(',').map(Number));
  const model = Array.from(new Set(lines.flatMap(([a, b]) => pieces(a, b))));
  // The drawing moved to the top left corner, so where on the paper it sits does not matter.
  const settle = set => { const ps = set.flatMap(ends), mx = Math.min(...ps.map(p => p[0])), my = Math.min(...ps.map(p => p[1])); return set.map(s => ends(s).map(p => `${p[0] - mx},${p[1] - my}`).sort().join(' ')).sort().join('|'); };
  const [drawn, setDrawn] = useState([]);
  const [pen, setPen] = useState(null); // { id, from: [c, r], x, y }
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(drawn.length > 0 && settle(drawn) === settle(model));
    const say = p => `${['top', 'middle', 'bottom'][p[1]]} ${['left', 'middle', 'right'][p[0]]}`;
    lumina.scene({ shortLinesOnTheCard: model.length, shortLinesDrawn: drawn.length, drawnFromDotToDot: drawn.map(s => ends(s).map(say).join(' to ')) });
  }, [drawn]);

  const X = c => OX + c * GAP, Y = r => OY + r * GAP;
  const DOTS = Array.from({ length: 9 }, (_, i) => [i % 3, Math.floor(i / 3)]);
  const nearest = (p, reach) => { let best = null, d0 = reach; for (const d of DOTS) { const d1 = Math.hypot(p.x - X(d[0]), p.y - Y(d[1])); if (d1 < d0) { d0 = d1; best = d; } } return best; };
  const add = (a, b) => { const ps = pieces(a, b); setDrawn(s => [...s, ...ps.filter(p => !s.includes(p))]); };
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const start = (d, e) => { if (pen) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); setPen({ id: e.pointerId, from: d, x: p.x, y: p.y }); };
  const reach = (e, r) => { const p = svgPoint(svgRef.current, e), d = nearest(p, r); if (d && !same(d, pen.from)) { add(pen.from, d); return { from: d, ...{ x: p.x, y: p.y } }; } return { from: pen.from, x: p.x, y: p.y }; };
  const move = e => { if (!pen || e.pointerId !== pen.id) return; const n = reach(e, NEAR); setPen(q => (q ? { ...q, ...n } : null)); };
  const up = e => { if (!pen || e.pointerId !== pen.id) return; reach(e, 58); setPen(null); };
  const wax = (x1, y1, x2, y2, key) => <g key={key}><path d={`M ${x1} ${y1} L ${x2} ${y2}`} stroke={crayon} strokeWidth="15" strokeLinecap="round" /><path d={`M ${x1} ${y1} L ${x2} ${y2}`} stroke="#fff" strokeOpacity="0.3" strokeWidth="5" strokeLinecap="round" strokeDasharray="3 11" /></g>;
  const spread = model.flatMap(ends), mid = k => (Math.min(...spread.map(p => p[k])) + Math.max(...spread.map(p => p[k]))) / 2;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setPen(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="dsDesk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#603e23" /><stop offset="1" stopColor="#47311d" /></linearGradient>
          <clipPath id="dsView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#dsView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#dsDesk)" />{[70, 168, 262, 356].map(y => <path key={y} d={`M 0 ${y} Q 200 ${y - 12} 380 ${y} T 680 ${y - 4}`} stroke="#7c4f27" strokeOpacity="0.35" strokeWidth="3" fill="none" />)}
            {/* the card with the shape on it */}
            <rect x="38" y="66" width="232" height="232" rx="12" fill="#000" opacity="0.22" /><rect x="30" y="56" width="232" height="232" rx="12" fill="#fdf2c9" stroke="#ffe06e" strokeWidth="4" /><rect x="112" y="44" width="68" height="24" fill="#93c5fd" opacity="0.85" transform="rotate(-3 146 56)" />
            <g transform="translate(146 176)">{model.map(s => { const [a, b] = ends(s); return <path key={s} d={`M ${(a[0] - mid(0)) * 74} ${(a[1] - mid(1)) * 74} L ${(b[0] - mid(0)) * 74} ${(b[1] - mid(1)) * 74}`} stroke="#334155" strokeWidth="11" strokeLinecap="round" />; })}</g>
            {/* crayons on the desk */}
            {[['#f59e0b', 336, -4], ['#16a34a', 364, 3], [crayon, 396, -2]].map(([c, y, r], i) => <g key={i} transform={`translate(146 ${y}) rotate(${r})`}><rect x="-80" y="-5" width="150" height="22" rx="5" fill="#000" opacity="0.2" /><rect x="-84" y="-11" width="140" height="22" rx="4" fill={c} /><path d="M 56 -11 L 78 -4 V 4 L 56 11 Z" fill={c} /><rect x="-64" y="-11" width="96" height="22" fill="#000" opacity="0.16" /><path d="M -84 -5 H 56" stroke="#fff" strokeOpacity="0.4" strokeWidth="4" /></g>)}
            <rect x="308" y="34" width="356" height="388" rx="6" fill="#000" opacity="0.22" /><rect x="300" y="24" width="356" height="390" rx="6" fill="#fffdf8" stroke="#cbd5e1" strokeWidth="2.5" />
          </g>
          {drawn.map(s => { const [a, b] = ends(s); return <g key={s} onClick={() => setDrawn(d => d.filter(x => x !== s))} style={{ cursor: 'pointer' }}><path d={`M ${X(a[0])} ${Y(a[1])} L ${X(b[0])} ${Y(b[1])}`} stroke="#fff" strokeOpacity="0.001" strokeWidth="46" />{wax(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), 'w')}</g>; })}
          {pen && <g style={{ pointerEvents: 'none' }} opacity="0.75">{wax(X(pen.from[0]), Y(pen.from[1]), pen.x, pen.y, 'pen')}</g>}
          {DOTS.map((d, i) => <g key={i} id={'dot-' + i} onPointerDown={e => start(d, e)} style={{ cursor: 'grab', touchAction: 'none' }} transform={`translate(${X(d[0])} ${Y(d[1])})`}><circle r="37" fill="#fff" fillOpacity="0.001" /><circle r="11" fill="#64748b" stroke="#fff" strokeWidth="3" style={{ pointerEvents: 'none' }} /></g>)}
        </g>
      </svg>
    </Panel>
  );
}
