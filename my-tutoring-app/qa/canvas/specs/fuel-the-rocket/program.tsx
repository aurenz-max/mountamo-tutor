function Display({ params, lumina }) {
  // Fuel the rocket (preschool, age 4): count out up to five, one at a time, and stop. Six glowing fuel balls lie on a
  // cart. The child drags them into the rocket's glass tank, as many as asked. The tank takes every ball, a puff of steam
  // rises for each one that is in, and a ball can be taken out again.
  // params.want: 1-5. params.in: how many are in the tank at the start. params.balls: how many there are in all, 4-6.
  // It stands in the kit's Art.Scene (space); every ball put down pops where it lands and squashes, in the tank or out.
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  const tyre = (cx, cy, r, key) => (
    <g key={key} transform={`translate(${cx} ${cy})`} style={{ pointerEvents: 'none' }}>
      <circle r={r} fill="#141b2b" stroke="#8ea3c7" strokeWidth={Math.max(1.2, r * 0.07)} />
      <circle r={r * 0.86} fill="none" stroke="#33415c" strokeWidth={r * 0.16} strokeDasharray={`${r * 0.2} ${r * 0.14}`} />
      <circle r={r * 0.6} fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1" />
      <circle r={r * 0.42} fill="#475569" />
      {r > 8 ? [0, 72, 144, 216, 288].map(a => <circle key={a} cy={-r * 0.3} r={r * 0.07} fill="#e2e8f0" transform={`rotate(${a})`} />) : null}
      <circle r={r * 0.15} fill="#e2e8f0" />
    </g>
  );

  const PIC = { 'full-moon': [1.100, 1.100] };
  const pic = (thing, emoji, cx, foot, w, flip) => { const F = w / PIC[thing][0], h = PIC[thing][1] * F; return <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`} style={{ pointerEvents: 'none' }}><Drawn thing={thing} y={foot - h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="central">{emoji}</Drawn></g>; };
  const W = 680, H = 470;
  const n = Math.max(2, Math.min(6, Number(params.balls) || 6)), start = Math.max(0, Math.min(n, Number(params.in) || 0)), want = Number(params.want) || 1;
  const all = Array.from({ length: n }, (_, i) => i);
  const [tank, setTank] = useState(() => all.slice(0, start)); // the balls in the tank, in the order they went in
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0, i: -1 });
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(tank.length === want); lumina.scene({ ballsInTheTank: tank.length, ballsOnTheCart: n - tank.length }); }, [tank]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const inn = p.y < 344; setLand(l => ({ n: l.n + 1, x: p.x, y: p.y, i })); setTank(t => (inn ? (t.includes(i) ? t : [...t, i]) : t.filter(b => b !== i))); };
  const spot = i => { const k = tank.indexOf(i); return k >= 0 ? { x: 340 + (k % 2 ? 37 : -37), y: 274 - Math.floor(k / 2) * 68 } : { x: 340 + (i - (n - 1) / 2) * 94, y: 396 }; };
  const ball = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'ball-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><circle r="35" fill="#fb923c" opacity="0.3" /><Art.Bounce play={land.i === i ? land.n : 0} kind="squash"><circle r="29" fill="url(#frBall)" stroke="#ffd9a0" strokeWidth="2" /><path d="M -21 13 A 25 25 0 0 0 21 13" fill="none" stroke="#7c2d12" strokeOpacity="0.45" strokeWidth="6" strokeLinecap="round" /><path d="M -5 -15 L 8 -15 L 1 -3 H 11 L -7 18 L -2 3 H -11 Z" fill="#fffbeb" /><ellipse cx="-11" cy="-17" rx="8" ry="4.5" fill="#fff" opacity="0.65" transform="rotate(-38 -11 -17)" /></Art.Bounce></g>; };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="frBall" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#fef08a" /><stop offset="1" stopColor="#f97316" /></radialGradient><linearGradient id="frHull" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8c9bb3" /><stop offset="0.18" stopColor="#e6ecf5" /><stop offset="0.36" stopColor="#ffffff" /><stop offset="0.7" stopColor="#bac6d8" /><stop offset="1" stopColor="#5b6b86" /></linearGradient><linearGradient id="frNose" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a11717" /><stop offset="0.35" stopColor="#f87171" /><stop offset="0.6" stopColor="#d42a2a" /><stop offset="1" stopColor="#7a0f14" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="space" ground={318}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Glow x={590} y={72} r={70} color="#dbe4ff" />{pic('full-moon', '🌕', 590, 106, 68)}
          <path d={`M 0 336 H ${W} V ${H} H 0 Z`} fill="#1f2a45" /><path d={`M 0 336 H ${W} V ${H} H 0 Z`} fill={Art.fill.metal} opacity="0.5" /><path d={`M 0 337 H ${W}`} stroke="#c9d3e6" strokeWidth="6" />
          <Art.Shadow x={340} y={330} w={300} />
          {/* the tower beside the rocket, then the rocket with its glass tank */}
          {Array.from({ length: 6 }, (_, k) => <g key={k} strokeLinecap="round"><path d={`M 124 ${70 + k * 44} L 156 ${110 + k * 44} M 156 ${70 + k * 44} L 124 ${110 + k * 44}`} stroke="#7f1d1d" strokeWidth="5" /><path d={`M 124 ${70 + k * 44} L 156 ${110 + k * 44} M 156 ${70 + k * 44} L 124 ${110 + k * 44}`} stroke="#ef6a5a" strokeWidth="1.8" /><path d={`M 120 ${68 + k * 44} H 160`} stroke="#c2412f" strokeWidth="5" /></g>)}
          {[116, 154].map(x => paint('#b3261e', <rect x={x} y="60" width="9" height="276" rx="2" />, { key: x }))}{[154, 234].map(y => <g key={y}>{paint('#64748b', <rect x="160" y={y} width="86" height="12" rx="3" />)}<path d={`M 168 ${y + 6} H 238`} stroke="#1e293b" strokeWidth="2" strokeDasharray="7 6" /></g>)}<Art.Glow x={140} y={56} r={22} color="#f87171" /><circle cx="140" cy="56" r="6" fill="#fca5a5" />
          {paint('#cf2a2a', <path d="M 246 240 Q 188 262 180 334 L 250 314 Z" />)}{paint('#cf2a2a', <path d="M 434 240 Q 492 262 500 334 L 430 314 Z" />)}<path d="M 240 256 Q 206 278 196 318 M 440 256 Q 474 278 484 318" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.28" />
          {[312, 368].map(x => <g key={x}><path d={`M ${x - 13} 316 H ${x + 13} L ${x + 21} 338 H ${x - 21} Z`} fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1.6" /><path d={`M ${x - 17} 328 H ${x + 17}`} stroke="#334155" strokeWidth="2" /></g>)}
          <path d="M 340 -8 Q 244 46 240 160 Q 238 260 256 320 H 424 Q 442 260 440 160 Q 436 46 340 -8 Z" fill="url(#frHull)" stroke="#f8fafc" strokeWidth="2.5" /><path d="M 244 118 H 436 M 243 226 H 437 M 251 300 H 429" stroke="#64748b" strokeWidth="1.6" opacity="0.8" />{[128, 158, 188, 218, 246, 274].map(y => <g key={y} fill="#64748b"><circle cx="251" cy={y} r="2" /><circle cx="429" cy={y} r="2" /></g>)}
          <path d="M 256 82 Q 340 98 424 82 L 429 98 Q 340 114 251 98 Z" fill="#2563eb" /><path d="M 340 -8 Q 290 18 265 62 Q 340 76 415 62 Q 390 18 340 -8 Z" fill="url(#frNose)" stroke="#fca5a5" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="258" y="92" width="164" height="224" rx="34" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.5" /><rect x="265" y="99" width="150" height="210" rx="27" fill="#101a38" stroke="#334155" strokeWidth="3" /><rect x="265" y="99" width="150" height="210" rx="27" fill={Art.fill.glass} opacity="0.12" />
          {tank.map((b, k) => <g key={b} opacity="0.92" transform={`translate(${462 + k * 36} ${214 - k * 20})`}><circle r="15" fill="#fff" /><circle cx="-11" cy="6" r="10" fill="#fff" /><circle cx="11" cy="6" r="10" fill="#fff" /></g>)}
          <Art.Shadow x={340} y={456} w={n * 94 + 40} /><rect x={340 - n * 47 - 14} y="376" width={n * 94 + 28} height="62" rx="16" fill="#2b3852" stroke="#a9b8d0" strokeWidth="3" /><rect x={340 - n * 47 - 14} y="376" width={n * 94 + 28} height="62" rx="16" fill={Art.fill.shade} />{[-1, 1].map(s => tyre(340 + s * (n * 47 - 26), 442, 16, s))}
        </g>
        <rect id="tank" x="332" y="196" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(ball)}<path d="M 278 130 V 270" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.4" style={{ pointerEvents: 'none' }} />{drag && ball(drag.i)}
        <Art.Burst x={land.x} y={land.y} kind="pop" color="#fb923c" size={0.7} play={land.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
