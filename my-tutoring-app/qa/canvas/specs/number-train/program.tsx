function Display({ params, lumina }) {
  // Number train (ready for kindergarten): the numerals one to five in order. A steam engine stands on the track with five
  // places for cars behind it. Some cars are coupled already; the rest wait in the yard below. The child drags a car into
  // an empty place. A car fits any place and can be taken out again.
  // params.order: the five numbers from the engine backwards. params.gaps: which places are empty, 0 = next to the engine.
  // params.yard: the numbers on the waiting cars, left to right (may hold ones that do not belong).
  const W = 680, H = 450, RAIL = 250, PITCH = 106;
  const order = (Array.isArray(params.order) && params.order.length === 5 ? params.order : [1, 2, 3, 4, 5]).map(Number);
  const gaps = (Array.isArray(params.gaps) && params.gaps.length ? params.gaps : [2]).map(Number).filter(g => g >= 0 && g < 5);
  const yard = (Array.isArray(params.yard) && params.yard.length ? params.yard : [5, 3, 1]).slice(0, 5).map(Number);
  const [at, setAt] = useState(() => yard.map(() => -1)); // the place each yard car is in
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const inPlace = k => { if (!gaps.includes(k)) return order[k]; const c = at.indexOf(k); return c < 0 ? null : yard[c]; };

  useEffect(() => {
    lumina.goal(order.every((n, k) => inPlace(k) === n));
    lumina.scene({ carsFromTheEngineBack: order.map((_, k) => inPlace(k) ?? 'empty place'), carsInTheYard: yard.filter((n, i) => at[i] < 0) });
  }, [at]);

  const px = k => 176 + k * PITCH, PY = RAIL - 64;
  const home = i => ({ x: 340 + (i - (yard.length - 1) / 2) * 124, y: 366 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    let k = -1; if (p.y > 80 && p.y < 296) gaps.forEach(g => { const d = Math.abs(p.x - px(g)); if (d < 72 && (k < 0 || d < Math.abs(p.x - px(k)))) k = g; });
    setAt(a => a.map((v, j) => (j === i ? k : k >= 0 && v === k ? -1 : v)));
  };

  const PAINT = { 1: '#e4574f', 2: '#3f8fd0', 3: '#e0a21c', 4: '#8b6cc9', 5: '#2a9d8f' };
  const wheel = (x, y, r) => <g key={x} transform={`translate(${x} ${y})`}><circle r={r} fill="#334155" stroke="#0f172a" strokeWidth="2.5" /><circle r={r * 0.62} fill="#94a3b8" />{[0, 45, 90, 135].map(a => <path key={a} d={`M ${-r * 0.6} 0 H ${r * 0.6}`} stroke="#334155" strokeWidth="2.5" transform={`rotate(${a})`} />)}<circle r={r * 0.22} fill="#e2e8f0" /></g>;
  // Every car is the same box car; only the paint and the number differ, so the colour never tells the place.
  const car = n => <g>
    <path d="M -44 -40 L -34 -52 H 52 L 44 -40 Z" fill="#f8fafc" /><path d="M -44 -40 L -34 -52 H 52 L 44 -40 Z" fill={PAINT[n]} opacity="0.55" stroke="#334155" strokeWidth="2" strokeLinejoin="round" />
    <rect x="-44" y="-40" width="88" height="80" rx="6" fill={PAINT[n]} stroke="#334155" strokeWidth="2.5" /><rect x="-44" y="-40" width="88" height="80" rx="6" fill="url(#nuShade)" />
    <rect x="-31" y="-33" width="62" height="64" rx="9" fill="#fffdf5" stroke="#334155" strokeWidth="2" />
    <text y="1" textAnchor="middle" dominantBaseline="central" fontSize="54" fontWeight="700" fontFamily="'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b">{n}</text>
    <rect x="-48" y="38" width="96" height="9" rx="3" fill="#475569" stroke="#1e293b" strokeWidth="1.5" /><rect x="-54" y="40" width="10" height="6" rx="2" fill="#1e293b" />{[-25, 25].map(x => wheel(x, 50, 13))}
  </g>;
  const yardCar = i => { const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? { x: px(at[i]), y: PY } : home(i); return <g key={i} id={'car-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}><rect x="-50" y="-52" width="100" height="116" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}>{car(yard[i])}</g></g>; };
  const track = (y, x0, x1) => <g><path d={`M ${x0} ${y + 8} H ${x1}`} stroke="#a8a29e" strokeWidth="16" />{Array.from({ length: Math.ceil((x1 - x0) / 24) }, (_, i) => <rect key={i} x={x0 + i * 24 + 4} y={y + 2} width="11" height="13" rx="2" fill="#7c4a1a" />)}<path d={`M ${x0} ${y + 2} H ${x1}`} stroke="#475569" strokeWidth="5" /><path d={`M ${x0} ${y} H ${x1}`} stroke="#e2e8f0" strokeWidth="2" /></g>;
  const all = yard.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="nuSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#90cdf4" /><stop offset="1" stopColor="#eaf6fb" /></linearGradient>
          <linearGradient id="nuShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <clipPath id="nuView"><rect width={W} height={H} rx="14" /></clipPath>
          <style>{`.nuPuff{animation:nuPuff 3s ease-out infinite}@keyframes nuPuff{0%{transform:translate(0,0);opacity:.9}100%{transform:translate(26px,-34px);opacity:0}}`}</style>
        </defs>
        <g clipPath="url(#nuView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#nuSky)" />
            <path d="M 0 150 Q 110 92 230 132 T 460 118 T 680 136 V 300 H 0 Z" fill="#b5d9a6" /><path d="M 0 196 Q 190 164 380 188 T 680 180 V 450 H 0 Z" fill="#8cc46f" /><path d="M 0 284 H 680 V 450 H 0 Z" fill="#c9b48c" /><path d="M 0 284 H 680" stroke="#a58d5f" strokeWidth="4" />
            {[[640, 150, 1], [430, 138, 0.8], [262, 146, 0.7]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-5" y="0" width="10" height="34" fill="#7c4a1a" /><path d="M 0 -56 L 28 6 H -28 Z" fill="#4c9a57" /><path d="M 0 -34 L 33 22 H -33 Z" fill="#418a4c" /></g>)}
            {track(RAIL, 0, 680)}{track(430, 0, 680)}
            {/* the engine, at the left, pulling to the left */}
            <g transform={`translate(70 ${RAIL}) scale(.92)`}>
              {[0, 1, 2].map(i => <circle key={i} className="nuPuff" cx="-32" cy="-128" r={11 + i * 3} fill="#fff" style={{ animationDelay: `${-i}s` }} />)}
              <ellipse cy="6" rx="60" ry="6" fill="#000" opacity="0.2" /><path d="M -41 -78 L -46 -112 H -18 L -23 -78 Z" fill="#334155" stroke="#0f172a" strokeWidth="2.5" /><rect x="-50" y="-119" width="36" height="9" rx="3" fill="#e0a21c" stroke="#7c4a1a" strokeWidth="2" />
              <rect x="-52" y="-80" width="66" height="48" rx="20" fill="#2f7d57" stroke="#14532d" strokeWidth="2.5" /><rect x="-52" y="-80" width="66" height="48" rx="20" fill="url(#nuShade)" />{[-30, -8].map(x => <path key={x} d={`M ${x} -79 V -33`} stroke="#e0a21c" strokeWidth="4" />)}<path d="M -14 -80 a 9 11 0 0 1 18 0 Z" fill="#e0a21c" stroke="#7c4a1a" strokeWidth="2" />
              <rect x="6" y="-108" width="44" height="78" rx="4" fill="#2f7d57" stroke="#14532d" strokeWidth="2.5" /><rect x="14" y="-98" width="28" height="30" rx="4" fill="#d7f0fb" stroke="#14532d" strokeWidth="2" /><path d="M 0 -108 L 10 -120 H 58 L 54 -108 Z" fill="#c0413a" stroke="#7f1d1d" strokeWidth="2.5" strokeLinejoin="round" />
              <rect x="-56" y="-34" width="110" height="13" rx="3" fill="#c0413a" stroke="#7f1d1d" strokeWidth="2" /><path d="M -56 -28 L -70 -4 H -50 Z" fill="#c0413a" stroke="#7f1d1d" strokeWidth="2" strokeLinejoin="round" />{[-36, -8].map(x => wheel(x, -14, 13))}{wheel(30, -18, 18)}<path d="M -36 -13 H 30" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" /><circle cx="-54" cy="-58" r="7" fill="#fef08a" stroke="#7c4a1a" strokeWidth="2" />
            </g>
            {order.map((n, k) => (gaps.includes(k) ? <rect key={k} x={px(k) - 46} y={PY - 44} width="92" height="92" rx="10" fill="#fff" fillOpacity="0.4" stroke="#475569" strokeWidth="3" strokeDasharray="8 7" /> : <g key={k} transform={`translate(${px(k)} ${PY})`}>{car(n)}</g>))}
          </g>
          {gaps.map(g => <rect key={g} id={'place-' + g} x={px(g) - 8} y={PY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
          {all.filter(i => !(drag && drag.i === i)).map(yardCar)}{drag && yardCar(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
