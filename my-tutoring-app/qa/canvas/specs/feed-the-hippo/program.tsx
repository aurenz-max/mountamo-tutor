function Display({ params, lumina }) {
  // Feed the hippo (preschool, age 3): give one, give two. Food lies on a picnic cloth; a hungry animal sits at its plate.
  // The child drags food onto the plate. The plate takes whatever it is given, and food can be taken back again.
  // params.eater: 'hippo' | 'bunny' | 'bear'. params.food: one emoji. params.out: how many lie on the cloth. params.want.
  const W = 680, H = 460;
  const eater = ['hippo', 'bunny', 'bear'].includes(params.eater) ? params.eater : 'hippo';
  const out = Math.max(2, Math.min(4, Number(params.out) || 3)), want = Number(params.want) || 1;
  // params.rings: a dashed ring on the plate for each one wanted (the easy run), so the child fills rings until none is
  // empty. params.has: how many are on the plate already (the stretch run starts with too many, to take one back).
  const rings = !!params.rings, has = Math.max(0, Math.min(out, Number(params.has) || 0));
  const [on, setOn] = useState(() => Array.from({ length: out }, (_, i) => i < has));
  const [drag, setDrag] = useState(null);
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
  };
  const spot = i => { if (!on[i]) return { x: 340 + (i - (out - 1) / 2) * 132, y: 388 }; const k = on.slice(0, i).filter(Boolean).length, m = rings && n <= want ? want : n; return { x: 340 + (k - (m - 1) / 2) * 88, y: 246 }; };
  const C = { hippo: ['#94a3b8', '#e2b6c6', '#475569'], bunny: ['#e7e5e4', '#fbcfe8', '#78716c'], bear: ['#b7791f', '#e7c78f', '#713f12'] }[eater];
  const food = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'food-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><rect x="-43" y="-43" width="86" height="86" fill="transparent" /><ellipse cy="36" rx="30" ry="6" fill="#000" opacity="0.2" /><text textAnchor="middle" dominantBaseline="central" fontSize="74">{params.food || '🍎'}</text></g>; };
  const all = on.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="fhSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bae6fd" /><stop offset="1" stopColor="#f0f9ff" /></linearGradient>
          <radialGradient id="fhBall" cx="0.38" cy="0.26" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.42" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#fhSky)" />
          <path d={`M 0 190 Q 170 150 340 184 T ${W} 176 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#a7d08c" />
          {[[70, 160], [612, 152]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><rect x="-8" y="16" width="16" height="56" fill="#92400e" /><circle r="40" fill="#5fa052" /><circle cx="-14" cy="-10" r="22" fill="#79bb69" /></g>)}
          {/* the eater, behind its plate */}
          <g transform="translate(340 116)" stroke={C[2]} strokeWidth="3">
            <path d="M -96 118 Q -110 18 0 14 Q 110 18 96 118 Z" fill={C[0]} />
            {eater === 'bunny' ? [-1, 1].map(s => <g key={s} transform={`rotate(${s * 12} ${s * 24} -40)`}><ellipse cx={s * 26} cy="-66" rx="17" ry="42" fill={C[0]} /><ellipse cx={s * 26} cy="-62" rx="8" ry="28" fill={C[1]} stroke="none" /></g>) : [-1, 1].map(s => <g key={s}><circle cx={s * (eater === 'hippo' ? 46 : 54)} cy={eater === 'hippo' ? -62 : -54} r={eater === 'hippo' ? 15 : 22} fill={C[0]} /><circle cx={s * (eater === 'hippo' ? 46 : 54)} cy={eater === 'hippo' ? -62 : -54} r={eater === 'hippo' ? 7 : 11} fill={C[1]} stroke="none" /></g>)}
            <ellipse cy="-12" rx={eater === 'hippo' ? 66 : 70} ry={eater === 'hippo' ? 56 : 60} fill={C[0]} /><ellipse cy="-12" rx="66" ry="56" fill="url(#fhBall)" stroke="none" />
            {eater === 'hippo' ? <g><ellipse cy="28" rx="86" ry="44" fill="#a3b1c4" /><ellipse cy="28" rx="86" ry="44" fill="url(#fhBall)" stroke="none" /><ellipse cx="-28" cy="8" rx="9" ry="6" fill="#475569" stroke="none" /><ellipse cx="28" cy="8" rx="9" ry="6" fill="#475569" stroke="none" /><path d="M -56 30 Q 0 74 56 30 Z" fill="#9f1239" /><path d="M -30 34 h 16 v 13 h -16 Z M 14 34 h 16 v 13 h -16 Z" fill="#fff" strokeWidth="1.5" /></g> : <g><ellipse cy="14" rx="34" ry="25" fill={C[1]} stroke="none" /><ellipse cy="2" rx="10" ry="7" fill="#1c1917" stroke="none" /><path d="M -20 14 Q 0 42 20 14 Z" fill="#9f1239" /></g>}
            {[-26, 26].map(x => <g key={x} stroke="none"><circle cx={x} cy="-30" r="9" fill="#1c1917" /><circle cx={x + 3} cy="-34" r="3" fill="#fff" /></g>)}
          </g>
        </g>
        <g id="plate" style={{ pointerEvents: 'none' }}><ellipse cx="340" cy="268" rx="206" ry="46" fill="#000" opacity="0.2" /><ellipse cx="340" cy="260" rx="206" ry="46" fill="#fff" stroke="#94a3b8" strokeWidth="3" /><ellipse cx="340" cy="256" rx="156" ry="31" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="3" />{rings && Array.from({ length: want }, (_, k) => <circle key={k} cx={340 + (k - (want - 1) / 2) * 88} cy="252" r="36" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="10 7" />)}</g>
        <g style={{ pointerEvents: 'none' }}><path d="M 60 338 H 620 L 654 442 H 26 Z" fill="#fef3c7" stroke="#ea580c" strokeWidth="4" strokeLinejoin="round" /><path d="M 78 352 H 602 L 628 428 H 52 Z" fill="none" stroke="#fb923c" strokeWidth="3" strokeDasharray="12 8" /></g>
        {all.filter(i => !drag || drag.i !== i).map(food)}{drag && food(drag.i)}
      </svg>
    </Panel>
  );
}
