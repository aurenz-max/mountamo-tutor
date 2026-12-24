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
          <clipPath id="dsView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#dsView)">
          <g style={{ pointerEvents: 'none' }}>
            <Art.Scene w={W} h={H} place="table" life={false} decor={false} />
            {/* the card with the shape on it */}
            <path d="M 42 72 H 272 V 296 Q 200 306 44 300 Z" fill="#000" opacity="0.4" /><path d="M 30 56 H 262 V 280 Q 262 288 254 288 H 38 Q 30 288 30 280 Z" fill="#f3e6bd" /><path d="M 30 56 H 262 V 280 Q 262 288 254 288 H 38 Q 30 288 30 280 Z" fill={Art.fill.shade} opacity="0.22" /><path d="M 31 57 H 261" stroke="#fffbe6" strokeWidth="2.5" /><path d="M 112 46 l 68 -4 v 24 l -68 4 Z" fill="#a9cbee" opacity="0.8" /><path d="M 124 45.4 v 24 M 168 42.6 v 24" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" />
            <g transform="translate(146 176)">{model.map(s => { const [a, b] = ends(s); return <path key={s} d={`M ${(a[0] - mid(0)) * 74} ${(a[1] - mid(1)) * 74} L ${(b[0] - mid(0)) * 74} ${(b[1] - mid(1)) * 74}`} stroke="#334155" strokeWidth="11" strokeLinecap="round" />; })}</g>
            {/* crayons on the desk */}
            {[['#f59e0b', 336, -4], ['#16a34a', 364, 3], [crayon, 396, -2]].map(([c, y, r], i) => <g key={i} transform={`translate(146 ${y}) rotate(${r})`}><rect x="-82" y="-3" width="158" height="19" rx="8" fill="#000" opacity="0.38" />
              <rect x="-84" y="-12" width="140" height="24" rx="3" fill={c} /><path d="M 56 -9 L 74 -4 Q 80 0 74 4 L 56 9 Z" fill={c} /><rect x="-66" y="-12" width="104" height="24" fill="#1b1206" opacity="0.28" /><path d="M -60 -12 V 12 M 32 -12 V 12" stroke="#1b1206" strokeOpacity="0.6" strokeWidth="3" /><path d="M -84 -12 H 56 V -9 L 74 -4 Q 80 0 74 4 L 56 9 V 12 H -84 Z" fill={Art.fill.shade} /><path d="M -82 -6.5 H 55 L 70 -2" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" /></g>)}
            <path d="M 312 40 H 670 V 424 Q 500 434 312 424 Z" fill="#000" opacity="0.4" /><rect x="300" y="24" width="356" height="390" rx="4" fill="#fbf8ef" /><path d="M 656 372 V 410 Q 656 414 652 414 H 610 Q 640 404 656 372 Z" fill="#d9d2bf" /><path d="M 610 414 Q 640 404 656 372" fill="none" stroke="#fff" strokeWidth="2.5" />
          </g>
          {drawn.map(s => { const [a, b] = ends(s); return <g key={s} onClick={() => setDrawn(d => d.filter(x => x !== s))} style={{ cursor: 'pointer' }}><path d={`M ${X(a[0])} ${Y(a[1])} L ${X(b[0])} ${Y(b[1])}`} stroke="#fff" strokeOpacity="0.001" strokeWidth="46" />{wax(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), 'w')}</g>; })}
          {pen && <g style={{ pointerEvents: 'none' }} opacity="0.75">{wax(X(pen.from[0]), Y(pen.from[1]), pen.x, pen.y, 'pen')}</g>}
          {DOTS.map((d, i) => <g key={i} id={'dot-' + i} onPointerDown={e => start(d, e)} style={{ cursor: 'grab', touchAction: 'none' }} transform={`translate(${X(d[0])} ${Y(d[1])})`}><circle r="37" fill="#fff" fillOpacity="0.001" /><circle r="11" fill="#64748b" stroke="#fff" strokeWidth="3" style={{ pointerEvents: 'none' }} /></g>)}
        </g>
      </svg>
    </Panel>
  );
}
