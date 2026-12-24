function Display({ params, lumina }) {
  // Water, road or sky? (preschool, age 3): where each thing goes. A picture has sea on the left, a road on the right and
  // sky above, and toys wait on a mat. The child drags each toy into the picture and it stays where it is put, a car on
  // the sea too, and can be moved again.
  // params.toys: 2-3 of { pic: an emoji, name, goes: 'sea' | 'road' | 'sky' }, left to right on the mat.
  // It stands in the kit's Art.Scene meadow (no birds); a toy let go pops in with a splash, a puff or dust by where it
  // lands, and anything on the sea bobs.
  const W = 680, H = 460, SPOT = { sky: { x: 340, y: 92, d: 180 }, sea: { x: 164, y: 254, d: 104 }, road: { x: 520, y: 268, d: 104 } };
  const toys = (Array.isArray(params.toys) && params.toys.length ? params.toys : [{ pic: '⛵', name: 'boat', goes: 'sea' }, { pic: '🚗', name: 'car', goes: 'road' }]).slice(0, 3);
  const [at, setAt] = useState(() => toys.map(() => null));
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState({ n: 0, i: -1 });
  const svgRef = useRef(null);
  const SAY = { sea: 'on the sea', road: 'on the road', sky: 'in the sky' };

  useEffect(() => { lumina.goal(toys.every((t, i) => at[i] === t.goes)); lumina.scene(Object.fromEntries(toys.map((t, i) => [t.name, at[i] ? SAY[at[i]] : 'on the mat']))); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const to = p.y > 346 ? null : p.y < 172 ? 'sky' : p.x < 340 ? 'sea' : 'road'; setAt(a => a.map((v, j) => (j === i ? to : v))); setLands(l => ({ n: l.n + 1, i })); };
  const spot = i => { if (!at[i]) return { x: W / 2 + (i - (toys.length - 1) / 2) * 170, y: 402 }; const s = SPOT[at[i]], same = at.map((v, j) => j).filter(j => at[j] === at[i]); return { x: s.x + (same.indexOf(i) - (same.length - 1) / 2) * s.d, y: s.y }; };
  const toy = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'toy-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><circle r="46" fill="transparent" />{!held && at[i] === 'sea' && <ellipse cy="38" rx="50" ry="8" fill="#e0f4fe" opacity="0.75" />}{!held && at[i] === 'road' && <ellipse cy="38" rx="44" ry="7" fill="#000" opacity="0.3" />}{!held && !at[i] && <Art.Shadow x={0} y={40} w={90} />}<Art.Bounce play={!held && lands.i === i ? lands.n : null} kind="pop-in">{!held && at[i] === 'sea' ? <Art.Float amp={5} s={2.8}><Drawn textAnchor="middle" dominantBaseline="central" fontSize="100">{toys[i].pic}</Drawn></Art.Float> : <Drawn textAnchor="middle" dominantBaseline="central" fontSize="100">{toys[i].pic}</Drawn>}</Art.Bounce></g>; };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="brSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b475d" /><stop offset="1" stopColor="#132c40" /></linearGradient><linearGradient id="brMat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#422571" /><stop offset="1" stopColor="#342450" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={210} decor={false} life={false} sun={{ x: 60, y: 54 }} clouds={3}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the road on the grass */}{[[420, 218, 0.5], [628, 214, 0.55]].map(([x, y, k]) => <Art.Tree key={x} x={x} y={y} s={k} kind="round" />)}<path d="M 352 246 H 680 V 324 H 340 Z" fill="#162032" /><path d="M 352 246 H 680 V 324 H 340 Z" fill={Art.fill.shade} opacity="0.6" /><path d="M 352 246 H 680 M 340 324 H 680" stroke="#e2e8f0" strokeWidth="5" /><path d="M 372 285 h 42 m 26 0 h 42 m 26 0 h 42 m 26 0 h 42 m 26 0 h 34" stroke="#fde047" strokeWidth="6" />
          {/* the sea and the beach */}<path d="M 0 196 H 316 Q 336 240 318 286 Q 306 322 330 350 H 0 Z" fill="url(#brSea)" /><path d="M 0 196 H 316 Q 336 240 318 286 Q 306 322 330 350 H 0 Z" fill={Art.fill.water} opacity="0.55" /><path d="M 310 196 H 336 Q 358 240 342 286 Q 332 322 354 350 H 326 Q 302 322 316 286 Q 334 240 310 196 Z" fill="#f2dda6" />{[[36, 226], [210, 218], [96, 318], [238, 312]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q 10 -8 20 0 t 20 0 t 20 0`} fill="none" stroke="#d6f0fd" strokeWidth="4" strokeLinecap="round" />)}
          <rect y="348" width={W} height={H - 348} fill="url(#brMat)" /><rect y="348" width={W} height={H - 348} fill={Art.fill.shade} opacity="0.5" /><path d={`M 0 348 H ${W}`} stroke="#5b3f94" strokeWidth="5" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={28 + i * 57} cy={i % 2 ? 440 : 366} r="6" fill="#fff" opacity="0.25" />)}
        </g>
        {Object.keys(SPOT).map((k, i) => <rect key={k} id={'place-' + i} x={SPOT[k].x - 8} y={SPOT[k].y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {toys.map((_, i) => i).filter(i => !drag || drag.i !== i).map(toy)}{drag && toy(drag.i)}
        {lands.i >= 0 && !(drag && drag.i === lands.i) && <Art.Burst x={spot(lands.i).x} y={spot(lands.i).y + 30} kind={at[lands.i] === 'sea' ? 'splash' : at[lands.i] === 'sky' ? 'pop' : 'dust'} color={at[lands.i] === 'sky' ? '#ffffff' : undefined} play={lands.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
