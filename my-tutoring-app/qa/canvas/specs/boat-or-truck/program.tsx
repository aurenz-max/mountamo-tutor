function Display({ params, lumina }) {
  // Water, road or sky? (preschool, age 3): where each thing goes. A picture has sea on the left, a road on the right and
  // sky above, and toys wait on a mat. The child drags each toy into the picture and it stays where it is put, a car on
  // the sea too, and can be moved again.
  // params.toys: 2-3 of { pic: an emoji, name, goes: 'sea' | 'road' | 'sky' }, left to right on the mat.
  const W = 680, H = 460, SPOT = { sky: { x: 340, y: 92, d: 180 }, sea: { x: 164, y: 254, d: 104 }, road: { x: 520, y: 268, d: 104 } };
  const toys = (Array.isArray(params.toys) && params.toys.length ? params.toys : [{ pic: '⛵', name: 'boat', goes: 'sea' }, { pic: '🚗', name: 'car', goes: 'road' }]).slice(0, 3);
  const [at, setAt] = useState(() => toys.map(() => null));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const SAY = { sea: 'on the sea', road: 'on the road', sky: 'in the sky' };

  useEffect(() => { lumina.goal(toys.every((t, i) => at[i] === t.goes)); lumina.scene(Object.fromEntries(toys.map((t, i) => [t.name, at[i] ? SAY[at[i]] : 'on the mat']))); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const to = p.y > 346 ? null : p.y < 172 ? 'sky' : p.x < 340 ? 'sea' : 'road'; setAt(a => a.map((v, j) => (j === i ? to : v))); };
  const spot = i => { if (!at[i]) return { x: W / 2 + (i - (toys.length - 1) / 2) * 170, y: 402 }; const s = SPOT[at[i]], same = at.map((v, j) => j).filter(j => at[j] === at[i]); return { x: s.x + (same.indexOf(i) - (same.length - 1) / 2) * s.d, y: s.y }; };
  const toy = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'toy-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><circle r="46" fill="transparent" />{!held && at[i] === 'sea' && <ellipse cy="38" rx="50" ry="8" fill="#e0f4fe" opacity="0.75" />}{!held && at[i] === 'road' && <ellipse cy="38" rx="44" ry="7" fill="#000" opacity="0.3" />}<text textAnchor="middle" dominantBaseline="central" fontSize="84">{toys[i].pic}</text></g>; };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="brSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7cc6f5" /><stop offset="1" stopColor="#e3f5fe" /></linearGradient><linearGradient id="brSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3fa7dc" /><stop offset="1" stopColor="#1a6aa8" /></linearGradient><linearGradient id="brMat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a788d8" /><stop offset="1" stopColor="#7c5cb5" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#brSky)" /><circle cx="56" cy="50" r="27" fill="#fde047" />{[[200, 44], [486, 36], [620, 92]].map(([x, y]) => <path key={x} d={`M ${x - 44} ${y + 12} q -4 -22 19 -20 q 8 -23 31 -13 q 24 -6 27 17 q 18 2 12 16 Z`} fill="#fff" />)}
          {/* hills, then the road */}<path d="M 330 206 Q 420 150 520 186 T 680 168 V 350 H 330 Z" fill="#7fc163" />{[[398, 176], [640, 162]].map(([x, y]) => <g key={x}><rect x={x - 5} y={y} width="10" height="24" fill="#7a4a1e" /><circle cx={x} cy={y - 8} r="19" fill="#4d9a3a" stroke="#2c6b2e" strokeWidth="2.5" /></g>)}<path d="M 352 246 H 680 V 324 H 340 Z" fill="#59657a" /><path d="M 352 246 H 680 M 340 324 H 680" stroke="#e2e8f0" strokeWidth="5" /><path d="M 372 285 h 42 m 26 0 h 42 m 26 0 h 42 m 26 0 h 42 m 26 0 h 34" stroke="#fde047" strokeWidth="6" />
          {/* the sea and the beach */}<path d="M 0 196 H 316 Q 336 240 318 286 Q 306 322 330 350 H 0 Z" fill="url(#brSea)" /><path d="M 310 196 H 336 Q 358 240 342 286 Q 332 322 354 350 H 326 Q 302 322 316 286 Q 334 240 310 196 Z" fill="#f2dda6" />{[[36, 226], [210, 218], [96, 318], [238, 312]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q 10 -8 20 0 t 20 0 t 20 0`} fill="none" stroke="#d6f0fd" strokeWidth="4" strokeLinecap="round" />)}
          <path d={`M 0 348 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#brMat)" /><path d={`M 0 348 H ${W}`} stroke="#5b3f94" strokeWidth="5" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={28 + i * 57} cy={i % 2 ? 440 : 366} r="6" fill="#fff" opacity="0.25" />)}
        </g>
        {Object.keys(SPOT).map((k, i) => <rect key={k} id={'place-' + i} x={SPOT[k].x - 8} y={SPOT[k].y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {toys.map((_, i) => i).filter(i => !drag || drag.i !== i).map(toy)}{drag && toy(drag.i)}
      </svg>
    </Panel>
  );
}
