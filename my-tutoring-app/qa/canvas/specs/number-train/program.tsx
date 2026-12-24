function Display({ params, lumina }) {
  // Number train (ready for kindergarten): the numerals one to five in order. A steam engine stands on the track with five
  // places for cars behind it. Some cars are coupled already; the rest wait in the yard below. The child drags a car into
  // an empty place. A car fits any place and can be taken out again.
  // params.order: the five numbers from the engine backwards. params.gaps: which places are empty, 0 = next to the engine.
  // params.yard: the numbers on the waiting cars, left to right (may hold ones that do not belong).
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // Ground cut open: dark earth with stones in it, and grass along the top.
  const earth = (x, y, w, h, o = {}) => (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} fill={o.color || '#3c281b'} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: Math.floor((w * h) / 2600) }, (_, i) => { const hash = k => { const v = Math.sin((i + 1) * k + x) * 43758.5; return v - Math.floor(v); }, px = x + 9 + hash(12.98) * (w - 20), py = y + 15 + hash(78.23) * Math.max(1, h - 22), r = 2 + hash(37.7) * 3; return <path key={i} d={`M ${px - r} ${py} l ${r * 0.7} ${-r * 0.8} h ${r * 0.8} l ${r * 0.8} ${r * 0.8} l ${-r * 0.6} ${r * 0.7} h ${-r} Z`} fill={o.stone || '#6b5a4c'} stroke={Art.line(o.stone || '#6b5a4c')} strokeOpacity="0.45" strokeWidth="0.8" />; })}
      {o.grass === false ? null : <g><path d={`M ${x} ${y} H ${x + w} V ${y + 6} ${Array.from({ length: Math.floor(w / 9) }, (_, i) => `L ${x + w - i * 9 - 4.5} ${y + (i % 3 ? 9 : 12)} L ${x + w - i * 9 - 9} ${y + 6}`).join(' ')} L ${x} ${y + 6} Z`} fill="#22733f" /><path d={`M ${x} ${y} H ${x + w}`} stroke="#7be38f" strokeWidth="2" /></g>}
    </g>
  );
  // A steam engine seen from the side, facing left, its wheels on y = 0: about 150 wide and 112 high.
  const drive = (x, r) => <g key={x} transform={`translate(${x} ${-r})`}><circle r={r} fill="#7f1d1d" stroke="#fca5a5" strokeWidth="2" /><circle r={r * 0.74} fill="#1a2236" />{[0, 36, 72, 108, 144].map(a => <path key={a} d={`M ${-r * 0.76} 0 H ${r * 0.76}`} stroke="#dc2626" strokeWidth={r * 0.15} transform={`rotate(${a})`} />)}<circle r={r * 0.28} fill="#e2e8f0" /></g>;
  const engine = () => (
    <g>
      {paint('#1f2937', <path d="M -44 -92 L -49 -108 H -25 L -30 -92 V -66 H -44 Z" />)}<rect x="-51" y="-113" width="28" height="7" rx="3" fill={Art.fill.gold} stroke="#fde68a" strokeWidth="1.4" />
      {paint('#2c3a55', <rect x="-62" y="-70" width="24" height="44" rx="5" />)}<ellipse cx="-62" cy="-48" rx="5" ry="20" fill="#475a7d" stroke="#b8c6e0" strokeWidth="1.4" /><circle cx="-65" cy="-48" r="3" fill="#fde68a" />
      <rect x="-39" y="-70" width="60" height="44" fill="#1f8a55" stroke="#7df0b2" strokeWidth="1.8" /><rect x="-39" y="-70" width="60" height="44" fill="url(#enBarrel)" />
      {[-34, -13, 8].map(x => <rect key={x} x={x} y="-71" width="4" height="46" fill={Art.fill.gold} />)}
      <path d="M -26 -70 V -78 Q -20 -90 -14 -78 V -70 Z" fill={Art.fill.gold} stroke="#fde68a" strokeWidth="1.4" /><path d="M -4 -70 V -75 Q 1 -84 6 -75 V -70 Z" fill={Art.fill.gold} stroke="#fde68a" strokeWidth="1.2" />
      {paint('#1f8a55', <rect x="18" y="-98" width="42" height="74" rx="3" />)}<rect x="25" y="-88" width="28" height="26" rx="3" fill="#17466b" stroke="#fde68a" strokeWidth="1.8" /><path d="M 28 -65 L 38 -85 H 45 L 35 -65 Z" fill="#e0f2fe" opacity="0.45" /><path d="M 24 -55 H 54 V -32 H 24 Z" fill="none" stroke="#fde68a" strokeWidth="1.4" opacity="0.8" />
      {paint('#b91c1c', <path d="M 10 -98 Q 12 -110 26 -110 H 54 Q 66 -110 68 -98 Z" />)}
      <rect x="-60" y="-28" width="122" height="9" rx="2" fill="#b91c1c" stroke="#fca5a5" strokeWidth="1.5" /><path d="M -56 -24 L -78 -3 H -54 Z" fill="#991b1b" stroke="#fca5a5" strokeWidth="1.6" strokeLinejoin="round" /><path d="M -58 -20 L -70 -4 M -57 -18 L -62 -4" stroke="#fca5a5" strokeWidth="1.4" />
      {drive(-44, 9)}{drive(-16, 14)}{drive(15, 14)}{drive(46, 14)}
      <rect x="-54" y="-24" width="20" height="11" rx="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" /><path d="M -36 -18 L -16 -11 H 46" fill="none" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />{[-16, 15, 46].map(x => <circle key={x} cx={x} cy="-11" r="2.6" fill="#475569" />)}
      <rect x="-60" y="-82" width="12" height="13" rx="3" fill="#1f2937" stroke="#fde68a" strokeWidth="1.4" /><circle cx="-59" cy="-76" r="5" fill="#fff7c2" />
      <defs><linearGradient id="enBarrel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.1" /><stop offset="0.25" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></linearGradient></defs>
    </g>
  );

  const PIC = { 'pine-tree': [0.819, 1.300] };
  const pic = (thing, emoji, cx, foot, w, flip) => { const F = w / PIC[thing][0], h = PIC[thing][1] * F; return <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`} style={{ pointerEvents: 'none' }}><Drawn thing={thing} y={foot - h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="central">{emoji}</Drawn></g>; };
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
  const wheel = (x, y, r) => <g key={x} transform={`translate(${x} ${y})`}><circle r={r} fill="#1a2236" stroke="#b8c6e0" strokeWidth="2" /><circle r={r * 0.62} fill="#94a3b8" />{[0, 45, 90, 135].map(a => <path key={a} d={`M ${-r * 0.6} 0 H ${r * 0.6}`} stroke="#334155" strokeWidth="2.5" transform={`rotate(${a})`} />)}<circle r={r * 0.22} fill="#e2e8f0" /></g>;
  // Every car is the same box car; only the paint and the number differ, so the colour never tells the place.
  const car = n => <g>
    <path d="M -44 -40 L -34 -52 H 52 L 44 -40 Z" fill="#f8fafc" /><path d="M -44 -40 L -34 -52 H 52 L 44 -40 Z" fill={PAINT[n]} opacity="0.55" stroke={Art.line(PAINT[n])} strokeWidth="1.8" strokeLinejoin="round" />
    <Art.Lit color={PAINT[n]} width={2}><rect x="-44" y="-40" width="88" height="80" rx="4" /></Art.Lit><rect x="-44" y="-40" width="88" height="80" rx="4" fill="url(#nuShade)" style={{ pointerEvents: 'none' }} />{[-28, -14, 0, 14, 28].map(y => <path key={y} d={`M -43 ${y} H 43`} stroke="#0b1224" strokeOpacity="0.4" strokeWidth="1.4" />)}{[-38, 38].map(x => <g key={x}><rect x={x - 3} y="-40" width="6" height="80" fill="#fff" opacity="0.2" />{[-32, 0, 32].map(y => <circle key={y} cx={x} cy={y} r="1.6" fill="#fff" opacity="0.8" />)}</g>)}
    <rect x="-31" y="-33" width="62" height="64" rx="9" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="2" />
    <text y="1" textAnchor="middle" dominantBaseline="central" fontSize="54" fontWeight="700" fontFamily="'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b">{n}</text>
    <rect x="-48" y="38" width="96" height="9" rx="3" fill="#3b4a66" stroke="#b8c6e0" strokeWidth="1.4" /><rect x="-54" y="40" width="10" height="6" rx="2" fill="#1e293b" />{[-25, 25].map(x => wheel(x, 50, 13))}
  </g>;
  const yardCar = i => { const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? { x: px(at[i]), y: PY } : home(i); return <g key={i} id={'car-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}><rect x="-50" y="-52" width="100" height="116" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}>{car(yard[i])}</g></g>; };
  const track = (y, x0, x1) => <g><path d={`M ${x0} ${y + 8} H ${x1}`} stroke="#a8a29e" strokeWidth="16" />{Array.from({ length: Math.ceil((x1 - x0) / 24) }, (_, i) => <rect key={i} x={x0 + i * 24 + 4} y={y + 2} width="11" height="13" rx="2" fill="#7c4a1a" />)}<path d={`M ${x0} ${y + 2} H ${x1}`} stroke="#475569" strokeWidth="5" /><path d={`M ${x0} ${y} H ${x1}`} stroke="#e2e8f0" strokeWidth="2" /></g>;
  const all = yard.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <defs>
          <linearGradient id="nuShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <clipPath id="nuView"><rect width={W} height={H} rx="14" /></clipPath>
          <style>{`.nuPuff{animation:nuPuff 3s ease-out infinite}@keyframes nuPuff{0%{transform:translate(0,0);opacity:.9}100%{transform:translate(26px,-34px);opacity:0}}`}</style>
        </defs>
        <g clipPath="url(#nuView)">
          <g style={{ pointerEvents: 'none' }}>
            {night(W, H, 234, 26)}{[[262, 60], [430, 72], [640, 88]].map(([x, w]) => <g key={x}>{pic('pine-tree', '🌲', x, 236, w)}</g>)}
            {earth(0, 286, 680, 164, { color: '#33291f' })}
            {track(RAIL, 0, 680)}{track(430, 0, 680)}
            {/* the engine, at the left, pulling to the left */}
            <g transform={`translate(72 ${RAIL - 1}) scale(.86)`}>
              {[0, 1, 2].map(i => <circle key={i} className="nuPuff" cx="-36" cy="-124" r={11 + i * 3} fill="#e8eefb" filter={Art.filter.soft} style={{ animationDelay: `${-i}s` }} />)}
              <Art.Shadow x={-4} y={2} w={150} />{engine()}
            </g>
            {order.map((n, k) => (gaps.includes(k) ? <rect key={k} x={px(k) - 46} y={PY - 44} width="92" height="92" rx="10" fill="#fff" fillOpacity="0.1" stroke="#cbd5e1" strokeWidth="3" strokeDasharray="8 7" /> : <g key={k} transform={`translate(${px(k)} ${PY})`}>{car(n)}</g>))}
          </g>
          {gaps.map(g => <rect key={g} id={'place-' + g} x={px(g) - 8} y={PY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
          {all.filter(i => !(drag && drag.i === i)).map(yardCar)}{drag && yardCar(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
