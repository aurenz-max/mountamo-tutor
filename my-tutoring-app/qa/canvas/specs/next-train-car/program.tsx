function Display({ params, lumina }) {
  // Preschool. A steam train with one car missing, and two loose cars on the siding. The child drags a car into the gap.
  // Whichever car goes in, it couples and the cars hop in turn behind the engine, one kind high and the other low, each
  // with a puff of its own colour: the pattern, or the break in it, can be seen. It can be swapped until Check.
  // params.cars: the train from the engine back, with '?' at the gap. params.siding: the two loose cars.
  // Kinds: 'red', 'blue', 'yellow', 'green', 'coal', 'logs'.
  const W = 680, H = 448, RAIL = 238, SIDE = 400, CW = 94, PITCH = 99, EW = 156;
  const COLOUR = { red: '#dc2626', blue: '#2563eb', yellow: '#facc15', green: '#16a34a', coal: '#44403c', logs: '#a9713f' };
  const NAMES = { red: 'red car', blue: 'blue car', yellow: 'yellow car', green: 'green car', coal: 'coal car', logs: 'log car' };
  const cars = (Array.isArray(params.cars) && params.cars.includes('?') ? params.cars : ['red', 'blue', 'red', '?']).slice(0, 5);
  const siding = (Array.isArray(params.siding) ? params.siding : ['red', 'blue']).filter(k => COLOUR[k]).slice(0, 2);
  const gap = cars.indexOf('?'), wanted = cars[gap >= 2 ? gap - 2 : gap + 2], first = cars.find(k => k !== '?');
  const [on, setOn] = useState(null);
  const [drag, setDrag] = useState(null);
  const [go, setGo] = useState(null); // performance time the last car coupled
  const [now, setNow] = useState(0);
  const svgRef = useRef(null), BEAT = 400, RUN = cars.length * BEAT + 1500;

  useEffect(() => {
    lumina.goal(on === wanted);
    lumina.scene({ trainFromTheEngineBack: cars.map(k => (k === '?' ? (on ? NAMES[on] : 'an empty place') : NAMES[k])), carsOnTheSiding: siding.filter(k => k !== on).map(k => NAMES[k]) });
  }, [on]);
  useEffect(() => {
    if (go === null) return;
    let id;
    const tick = () => { const t = performance.now(); setNow(t); if (t - go < RUN) id = requestAnimationFrame(tick); else setGo(null); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [go]);

  const X0 = (W - EW - cars.length * PITCH) / 2 + 2, carX = i => X0 + EW + i * PITCH, t = go === null ? -1 : now - go;
  const home = k => ({ x: W / 2 + (siding.indexOf(k) - 0.5) * 210 - CW / 2, y: SIDE });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (k, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ k, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), k = drag.k;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    if (p.y < 292 && Math.abs(p.x - carX(gap) - CW / 2) < 130) { setOn(k); const n = performance.now(); setNow(n); setGo(n); }
    else if (on === k) { setOn(null); setGo(null); }
  };

  const dark = '#1c1917';
  const slab = (x, y, w, h, fill, rx = 2) => <g><path d={`M ${x + rx} ${y} l 7 -6 h ${w - rx} l -7 6 Z`} fill={fill} /><path d={`M ${x + rx} ${y} l 7 -6 h ${w - rx} l -7 6 Z`} fill="#fff" opacity="0.4" /><path d={`M ${x + w} ${y} l 7 -6 v ${h - rx} l -7 6 Z`} fill={fill} /><path d={`M ${x + w} ${y} l 7 -6 v ${h - rx} l -7 6 Z`} fill="#000" opacity="0.4" /><rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} /><rect x={x} y={y} width={w} height={h} rx={rx} fill="url(#ntShade)" stroke={dark} strokeOpacity="0.55" strokeWidth="1.3" /></g>;
  const wheel = (x, r, rot, c = '#b91c1c') => <g transform={`translate(${x} ${-r})`}><circle r={r} fill="#27272a" stroke="#a1a1aa" strokeWidth="2" /><g transform={`rotate(${rot})`}>{[0, 45, 90, 135].map(a => <rect key={a} x={-r * 0.8} y="-1.6" width={r * 1.6} height="3.2" fill={c} transform={`rotate(${a})`} />)}</g><circle r={r * 0.72} fill="none" stroke={c} strokeWidth="2.5" /><circle r={r * 0.26} fill="#fbbf24" stroke={dark} /></g>;
  const roll = t >= 0 ? t * 0.1 : 0;
  // One car, 94 wide, on the rail at y = 0.
  const car = k => <g>
    <ellipse cx={CW / 2} cy="2" rx="50" ry="6" fill="#000" opacity="0.3" /><rect x="-4" y="-20" width={CW + 8} height="5" rx="2" fill="#3f3f46" />{slab(2, -26, CW - 6, 9, '#3f3f46')}
    {COLOUR[k] && k !== 'coal' && k !== 'logs' && <g>{slab(2, -72, CW - 6, 46, COLOUR[k], 4)}<rect x="8" y="-64" width={CW - 18} height="30" rx="3" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" />{[8, 30, 52, 74].map(x => <circle key={x} cx={x + 4} cy="-30" r="1.8" fill="#000" opacity="0.4" />)}<path d={`M ${CW / 2} -62 l 4 9 l 10 1 l -7.500 6.500 l 2.500 9.500 l -9 -5 l -9 5 l 2.500 -9.500 l -7.500 -6.500 l 10 -1 Z`} fill="#fff" opacity="0.85" /></g>}
    {k === 'coal' && <g><path d="M 6 -62 Q 18 -88 34 -78 Q 50 -96 62 -80 Q 82 -84 88 -62 Z" fill="#1c1917" /><g fill="#44403c">{[[18, -70], [32, -74], [48, -80], [62, -72], [76, -70], [42, -67]].map(([x, y]) => <path key={x} d={`M ${x - 6} ${y + 4} l 3 -8 l 7 -1 l 4 7 l -5 5 Z`} />)}</g>{[[20, -73], [50, -83], [70, -76]].map(([x, y]) => <path key={x} d={`M ${x} ${y} l 5 -2`} stroke="#d6d3d1" strokeWidth="2" />)}{slab(2, -64, CW - 6, 38, '#78716c', 3)}{[14, 34, 54, 74].map(x => <rect key={x} x={x} y="-63" width="4" height="36" fill="#000" opacity="0.2" />)}</g>}
    {k === 'logs' && <g>{[[-38, 0], [-38, 1], [-58, 0.5]].map(([y, u], i) => <g key={i}><rect x="6" y={y - 11 + (i === 1 ? 0 : 0)} width="78" height="20" rx="8" fill="#8a5227" /><rect x="6" y={y - 11} width="78" height="20" rx="8" fill="url(#ntBark)" stroke="#3f2110" strokeWidth="1.5" /><ellipse cx="84" cy={y - 1} rx="7" ry="10" fill="#e6b877" stroke="#5c3417" strokeWidth="2" /><ellipse cx="84" cy={y - 1} rx="3" ry="5" fill="none" stroke="#a9713f" strokeWidth="1.5" /><path d={`M 18 ${y - 4} q 10 -4 20 0 M 46 ${y + 2} q 10 -3 18 0`} stroke="#4a2812" strokeWidth="2" fill="none" /></g>)}{[10, 72].map(x => <rect key={x} x={x} y="-80" width="6" height="58" rx="2" fill="#78716c" stroke={dark} strokeOpacity="0.5" />)}</g>}
    {[22, CW - 24].map(x => <g key={x}>{wheel(x, 13, roll, '#71717a')}</g>)}
  </g>;
  // The engine, 156 wide, facing left: smokebox and lamp in front, boiler, dome, cab and a bear at the window.
  const engine = <g>
    <ellipse cx="78" cy="2" rx="84" ry="8" fill="#000" opacity="0.32" /><path d="M 2 -4 L 20 -30 H 30 V -4 Z" fill="#b91c1c" stroke={dark} strokeWidth="1.5" /><path d="M 8 -6 L 22 -28 M 15 -6 L 25 -28 M 22 -6 L 28 -24" stroke="#fca5a5" strokeWidth="2" />
    {slab(18, -34, 130, 12, '#b91c1c')}
    <rect x="22" y="-82" width="82" height="48" rx="10" fill="#15803d" /><rect x="22" y="-82" width="82" height="48" rx="10" fill="url(#ntBoiler)" stroke={dark} strokeOpacity="0.6" strokeWidth="1.5" />{[50, 76].map(x => <rect key={x} x={x} y="-82" width="5" height="48" fill="#fbbf24" />)}
    <rect x="14" y="-80" width="20" height="44" rx="6" fill="#27272a" /><rect x="14" y="-80" width="20" height="44" rx="6" fill="url(#ntBoiler)" /><circle cx="15" cy="-70" r="18" fill="url(#ntGlow)" /><circle cx="13" cy="-70" r="7" fill="#fef9c3" stroke="#a16207" strokeWidth="2.5" />
    <path d="M 26 -80 L 24 -104 L 18 -114 H 50 L 44 -104 L 42 -80 Z" fill="#27272a" /><path d="M 26 -80 L 24 -104 L 18 -114 H 50 L 44 -104 L 42 -80 Z" fill="url(#ntSide)" stroke={dark} /><rect x="16" y="-118" width="36" height="6" rx="3" fill="#fbbf24" stroke={dark} strokeOpacity="0.6" />
    <path d="M 60 -82 V -90 Q 60 -100 70 -100 Q 80 -100 80 -90 V -82 Z" fill="#fbbf24" stroke="#854d0e" strokeWidth="1.5" /><ellipse cx="66" cy="-93" rx="3" ry="5" fill="#fff" opacity="0.7" />
    <path d="M 88 -84 q 2 -14 8 -14 q 6 0 8 14 Z" fill="#fbbf24" stroke="#854d0e" strokeWidth="1.5" />
    {slab(100, -104, 46, 72, '#15803d', 3)}<rect x="108" y="-96" width="30" height="30" rx="3" fill="#e0f2fe" stroke="#fbbf24" strokeWidth="3" /><text x="123" y="-79" fontSize="26" textAnchor="middle" dominantBaseline="middle">🐻</text><path d="M 92 -104 Q 124 -126 158 -106 L 156 -100 H 94 Z" fill="#b91c1c" stroke={dark} strokeWidth="1.5" /><path d="M 98 -106 Q 124 -121 150 -108" stroke="#fecaca" strokeWidth="2.5" fill="none" opacity="0.7" />
    <rect x="148" y="-20" width="12" height="5" fill="#3f3f46" />
    {wheel(34, 13, roll)}{wheel(74, 21, roll)}{wheel(120, 21, roll)}{(() => { const a = roll * Math.PI / 180, dx = Math.cos(a) * 11, dy = Math.sin(a) * 11; return <g><rect x={70 + dx} y={-25 + dy} width="56" height="7" rx="3" fill="#d4d4d8" stroke={dark} />{[74, 120].map(x => <circle key={x} cx={x + dx} cy={-21.5 + dy} r="4" fill="#71717a" stroke={dark} />)}</g>; })()}
  </g>;
  const track = (x1, x2, y) => <g><path d={`M ${x1} ${y + 18} L ${x1 + 8} ${y + 2} H ${x2 - 8} L ${x2} ${y + 18} Z`} fill="#6b625a" />{Array.from({ length: Math.floor((x2 - x1) / 24) }, (_, i) => <g key={i}><rect x={x1 + 6 + i * 24} y={y + 5} width="13" height="7" rx="1" fill="#5b3a1c" /><rect x={x1 + 6 + i * 24} y={y + 4} width="13" height="2" fill="#9a6a3c" /></g>)}<rect x={x1} y={y} width={x2 - x1} height="5" fill="#52525b" /><rect x={x1} y={y - 1} width={x2 - x1} height="2" fill="#f4f4f5" /></g>;
  const pine = (x, y, s) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-4" y="-10" width="8" height="14" fill="#6b4423" />{[0, 1, 2].map(k => <path key={k} d={`M ${-30 + k * 7} ${-8 - k * 20} L 0 ${-46 - k * 20} L ${30 - k * 7} ${-8 - k * 20} Z`} fill={['#166534', '#15803d', '#22a04f'][k]} />)}</g>;
  const hopY = i => { const u = (t - 200 - i * BEAT) / BEAT; return u > 0 && u < 1 ? -Math.sin(u * Math.PI) * ((cars[i] === '?' ? on : cars[i]) === first ? 30 : 9) : 0; };
  const jolt = t >= 0 && t < 260 ? Math.sin(t / 260 * Math.PI) * 6 : 0;
  const looseEl = k => {
    const held = drag && drag.k === k, placed = on === k && !held, p = held ? { x: drag.x - CW / 2, y: drag.y + 36 } : placed ? { x: carX(gap) - jolt, y: RAIL + hopY(gap) } : home(k);
    return <g key={k} id={'car-' + k} onPointerDown={e => grab(k, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held || (placed && t > 250) ? 'none' : 'transform .25s ease-out' }}>
      <rect x="-12" y="-92" width={CW + 24} height="104" fill="transparent" />{car(k)}
    </g>;
  };
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ntShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.38" /></linearGradient>
          <linearGradient id="ntBoiler" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.2" /><stop offset="0.22" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></linearGradient>
          <linearGradient id="ntBark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.5" /></linearGradient>
          <linearGradient id="ntSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></linearGradient>
          <linearGradient id="ntSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6db8e8" /><stop offset="0.5" stopColor="#fde7c3" /><stop offset="0.7" stopColor="#fbc9a0" /></linearGradient>
          <linearGradient id="ntGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#86b85a" /><stop offset="1" stopColor="#4f8a3c" /></linearGradient>
          <radialGradient id="ntGlow"><stop offset="0" stopColor="#fef9c3" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <style>{`.ntPuff{animation:ntPuff 2.6s ease-out infinite;transform-box:fill-box;transform-origin:center}@keyframes ntPuff{0%{transform:scale(.4);opacity:.85}100%{transform:translate(34px,-54px) scale(2);opacity:0}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#ntSky)" /><circle cx="600" cy="70" r="30" fill="#fff3c4" /><circle cx="600" cy="70" r="52" fill="#fff3c4" opacity="0.3" />
          <path d="M 0 206 L 70 106 L 130 166 L 220 70 L 320 180 L 400 116 L 480 176 L 560 110 L 680 206 Z" fill="#8e9cc0" /><path d="M 220 70 L 320 180 H 236 Z M 70 106 L 130 166 L 88 180 Z M 560 110 L 680 206 H 590 Z" fill="#6f7ea6" /><path d="M 220 70 L 250 103 L 230 98 L 216 110 L 198 94 Z M 70 106 L 92 128 L 74 124 L 54 130 Z M 560 110 L 588 133 L 566 128 L 538 134 Z" fill="#fff" />
          <path d="M 0 214 Q 120 160 270 200 T 520 190 T 680 198 V 270 H 0 Z" fill="#a7cf7c" /><path d={`M 0 ${RAIL - 16} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#ntGrass)" />
          {[[22, 212, 0.8], [66, 206, 0.55], [470, 200, 0.6], [640, 212, 0.9], [596, 206, 0.55]].map(([x, y, s]) => pine(x, y, s))}
          <path d={`M 0 ${RAIL + 46} H ${W}`} stroke="#fdf6e3" strokeWidth="5" opacity="0.85" />{Array.from({ length: 23 }, (_, i) => <rect key={i} x={i * 30 + 6} y={RAIL + 34} width="7" height="30" rx="2" fill="#fdf6e3" stroke="#a8a29e" strokeWidth="0.8" />)}
          {Array.from({ length: 18 }, (_, i) => <g key={i} transform={`translate(${(i * 113 + 20) % W} ${RAIL + 78 + (i * 37) % 34})`}><path d="M 0 0 v 8" stroke="#3f6212" strokeWidth="2" /><circle r="3.5" fill={['#f472b6', '#fde047', '#fff'][i % 3]} /></g>)}
          {track(0, W, RAIL)}{track(110, W - 110, SIDE)}
          {[110, W - 118].map(x => <g key={x}><rect x={x} y={SIDE - 30} width="10" height="36" rx="2" fill="#7c2d12" /><rect x={x - 6} y={SIDE - 30} width="22" height="11" rx="3" fill="#dc2626" stroke="#7f1d1d" /></g>)}
        </g>
        <g style={{ pointerEvents: 'none' }}>
          {[0, 1, 2].map(k => <circle key={k} className="ntPuff" style={{ animationDelay: `${k * -0.87}s` }} cx={X0 + 34} cy={RAIL - 124} r="9" fill="#fff" opacity="0.8" />)}
          <g transform={`translate(${X0 - jolt * 0.4} ${RAIL})`}>{engine}</g>
          {cars.map((k, i) => k === '?' ? null : <g key={i} transform={`translate(${carX(i) - (i > gap && on ? 0 : jolt * 0.6)} ${RAIL + hopY(i)})`}>{car(k)}</g>)}
          {t >= 0 && cars.map((k, i) => { const kind = k === '?' ? on : k, u = (t - 200 - i * BEAT) / BEAT; if (u < 0 || !kind) return null; const s = Math.min(1, u), fade = Math.max(0, Math.min(1, (RUN - t) / 500)); return <g key={'p' + i} opacity={fade} transform={`translate(${carX(i) + CW / 2} ${RAIL - 84 - 46 * s}) scale(${0.3 + 0.7 * s})`}><circle cx="-13" cy="4" r="14" fill={COLOUR[kind]} /><circle cx="13" cy="4" r="14" fill={COLOUR[kind]} /><circle cy="-6" r="18" fill={COLOUR[kind]} /><circle cx="-6" cy="-12" r="6" fill="#fff" opacity="0.5" /></g>; })}
        </g>
        <g id="gap" style={{ pointerEvents: 'none' }}><rect x={carX(gap)} y={RAIL - 78} width={CW} height="76" rx="10" fill={on ? 'transparent' : '#fff'} fillOpacity="0.22" stroke={on ? 'transparent' : '#334155'} strokeWidth="3.5" strokeDasharray="10 8" /></g>
        {siding.filter(k => !(drag && drag.k === k)).map(looseEl)}
        {drag && looseEl(drag.k)}
      </svg>
    </Panel>
  );
}
