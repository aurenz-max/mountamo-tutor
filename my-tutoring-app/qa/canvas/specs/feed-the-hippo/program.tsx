function Display({ params, lumina }) {
  // Feed the hippo (preschool, age 3): give one, give two. Food lies on a picnic cloth; a hungry animal sits at its plate.
  // The child drags food onto the plate. The plate takes whatever it is given, and food can be taken back again.
  // It stands in the kit's Art.Scene meadow (no apple trees or butterflies to mix up with the food); food put on the
  // plate makes the eater bob with hearts and food put back lands in dust, however many there are.
  // params.eater: 'hippo' | 'bunny' | 'bear'. params.food: one emoji. params.out: how many lie on the cloth. params.want.
  const W = 680, H = 460;
  const eater = ['hippo', 'bunny', 'bear'].includes(params.eater) ? params.eater : 'hippo';
  const out = Math.max(2, Math.min(4, Number(params.out) || 3)), want = Number(params.want) || 1;
  // params.rings: a dashed ring on the plate for each one wanted (the easy run), so the child fills rings until none is
  // empty. params.has: how many are on the plate already (the stretch run starts with too many, to take one back).
  const rings = !!params.rings, has = Math.max(0, Math.min(out, Number(params.has) || 0));
  const [on, setOn] = useState(() => Array.from({ length: out }, (_, i) => i < has));
  const [drag, setDrag] = useState(null);
  const [drop, setDrop] = useState({ n: 0, fed: 0, x: 0, y: 0 });
  const svgRef = useRef(null);
  const n = on.filter(Boolean).length;

  useEffect(() => { lumina.goal(n === want); lumina.scene({ eater, foodOnThePlate: n, foodOnTheCloth: out - n, ...(rings ? { ringsOnThePlate: want } : {}) }); }, [on]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    setOn(o => o.map((v, j) => (j === i ? p.y < 318 : v)));
    setDrop(d => ({ n: d.n + 1, fed: d.fed + (p.y < 318 ? 1 : 0), x: p.y < 318 ? 340 : Math.max(60, Math.min(620, p.x)), y: p.y < 318 ? 270 : 420 }));
  };
  const spot = i => { if (!on[i]) return { x: 340 + (i - (out - 1) / 2) * 132, y: 388 }; const k = on.slice(0, i).filter(Boolean).length, m = rings && n <= want ? want : n; return { x: 340 + (k - (m - 1) / 2) * 88, y: 246 }; };
  const C = { hippo: ['#94a3b8', '#e2b6c6', '#475569'], bunny: ['#e7e5e4', '#fbcfe8', '#78716c'], bear: ['#b7791f', '#e7c78f', '#713f12'] }[eater];
  const food = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'food-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><rect x="-43" y="-43" width="86" height="86" fill="transparent" /><ellipse cy="36" rx="30" ry="6" fill="#000" opacity="0.2" /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="74">{params.food || '🍎'}</Drawn></g>; };
  const all = on.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="fhBall" cx="0.38" cy="0.26" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.42" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={186} life={false} sun={{ x: 520, y: 58 }}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Tree x={70} y={232} s={0.62} kind="round" /><Art.Tree x={612} y={224} s={0.62} kind="round" />
          {/* the eater, behind its plate */}
          <Art.Bounce play={drop.fed} kind="squash">
          <g transform="translate(340 116)" stroke={C[2]} strokeWidth="3">
            <path d="M -96 118 Q -110 18 0 14 Q 110 18 96 118 Z" fill={C[0]} />
            {eater === 'bunny' ? [-1, 1].map(s => <g key={s} transform={`rotate(${s * 12} ${s * 24} -40)`}><ellipse cx={s * 26} cy="-66" rx="17" ry="42" fill={C[0]} /><ellipse cx={s * 26} cy="-62" rx="8" ry="28" fill={C[1]} stroke="none" /></g>) : [-1, 1].map(s => <g key={s}><circle cx={s * (eater === 'hippo' ? 46 : 54)} cy={eater === 'hippo' ? -62 : -54} r={eater === 'hippo' ? 15 : 22} fill={C[0]} /><circle cx={s * (eater === 'hippo' ? 46 : 54)} cy={eater === 'hippo' ? -62 : -54} r={eater === 'hippo' ? 7 : 11} fill={C[1]} stroke="none" /></g>)}
            <ellipse cy="-12" rx={eater === 'hippo' ? 66 : 70} ry={eater === 'hippo' ? 56 : 60} fill={C[0]} /><ellipse cy="-12" rx="66" ry="56" fill="url(#fhBall)" stroke="none" />
            {eater === 'hippo' ? <g><ellipse cy="28" rx="86" ry="44" fill="#a3b1c4" /><ellipse cy="28" rx="86" ry="44" fill="url(#fhBall)" stroke="none" /><ellipse cx="-28" cy="8" rx="9" ry="6" fill="#475569" stroke="none" /><ellipse cx="28" cy="8" rx="9" ry="6" fill="#475569" stroke="none" /><path d="M -56 30 Q 0 74 56 30 Z" fill="#9f1239" /><path d="M -30 34 h 16 v 13 h -16 Z M 14 34 h 16 v 13 h -16 Z" fill="#fff" strokeWidth="1.5" /></g> : <g><ellipse cy="14" rx="34" ry="25" fill={C[1]} stroke="none" /><ellipse cy="2" rx="10" ry="7" fill="#1c1917" stroke="none" /><path d="M -20 14 Q 0 42 20 14 Z" fill="#9f1239" /></g>}
            {[-26, 26].map(x => <g key={x} stroke="none"><circle cx={x} cy="-30" r="9" fill="#1c1917" /><circle cx={x + 3} cy="-34" r="3" fill="#fff" /></g>)}
          </g>
          </Art.Bounce>
          <Art.Burst x={340} y={60} kind="hearts" play={drop.fed} />
        </g>
        <g id="plate" style={{ pointerEvents: 'none' }}><Art.Shadow x={340} y={272} w={420} h={14} /><ellipse cx="340" cy="260" rx="206" ry="46" fill="#fff" stroke="#94a3b8" strokeWidth="3" /><ellipse cx="340" cy="256" rx="156" ry="31" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="3" />{rings && Array.from({ length: want }, (_, k) => <circle key={k} cx={340 + (k - (want - 1) / 2) * 88} cy="252" r="36" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="10 7" />)}</g>
        <g style={{ pointerEvents: 'none' }}><Art.Shadow x={340} y={446} w={640} h={8} /><path d="M 60 338 H 620 L 654 442 H 26 Z" fill="#fef3c7" stroke="#ea580c" strokeWidth="4" strokeLinejoin="round" /><path d="M 60 338 H 620 L 654 442 H 26 Z" fill={Art.fill.shade} opacity="0.5" /><path d="M 78 352 H 602 L 628 428 H 52 Z" fill="none" stroke="#fb923c" strokeWidth="3" strokeDasharray="12 8" /></g>
        {drop.n > 0 && <Art.Burst x={drop.x} y={drop.y} kind="dust" play={drop.n} />}
        {all.filter(i => !drag || drag.i !== i).map(food)}{drag && food(drag.i)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
