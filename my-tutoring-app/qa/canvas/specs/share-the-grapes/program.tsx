function Display({ params, lumina }) {
  // Share the grapes (preschool, age 4): the same for each friend. Two or three friends sit at a table, each with a plate.
  // Grapes lie in a bowl, or some lie on the plates already. The child drags them from anywhere to anywhere.
  // params.friends: 2-3 of 'bear' | 'bunny' | 'cat'. params.start: how many grapes lie on each plate, same order.
  // params.bowl: how many lie in the bowl. It stands in the kit's Art.Scene (a kitchen); every grape put down squashes
  // and puffs a little dust, wherever it lands.
  const W = 680, H = 460;
  const friends = (Array.isArray(params.friends) && params.friends.length > 1 ? params.friends : ['bear', 'bunny']).slice(0, 3);
  const N = friends.length, X = i => 340 + (i - (N - 1) / 2) * (N === 2 ? 290 : 216);
  const [at, setAt] = useState(() => [...friends.flatMap((_, i) => Array(Number((params.start || [])[i]) || 0).fill(i)), ...Array(Number(params.bowl) || 0).fill(-1)]);
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0, i: -1 });
  const svgRef = useRef(null);
  const on = k => at.filter(v => v === k).length;

  useEffect(() => { lumina.goal(on(-1) === 0 && friends.every((_, i) => on(i) === on(0))); lumina.scene({ plates: friends.map((f, i) => `${f} has ${on(i)}`), grapesInTheBowl: on(-1) }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const k = p.y > 340 ? -1 : friends.map((_, j) => j).reduce((a, j) => (Math.abs(p.x - X(j)) < Math.abs(p.x - X(a)) ? j : a), 0); setLand(l => ({ n: l.n + 1, x: p.x, y: p.y, i })); setAt(a => a.map((v, j) => (j === i ? k : v))); };
  const spot = i => { const k = at[i], j = at.slice(0, i).filter(v => v === k).length, n = on(k); return k < 0 ? { x: 340 + (j - (n - 1) / 2) * 70, y: 398 } : { x: X(k) + ((j % 3) - (Math.min(3, n - Math.floor(j / 3) * 3) - 1) / 2) * 60, y: 254 + (n > 3 ? Math.floor(j / 3) * 46 - 22 : 0) }; };
  const COL = { bear: ['#b7791f', '#e7c78f', '#713f12'], bunny: ['#e7e5e4', '#fbcfe8', '#78716c'], cat: ['#64748b', '#e2e8f0', '#1e293b'] };

  const friend = (f, x) => { const [c, inner, line] = COL[f]; return <g key={f} transform={`translate(${x} 110)`} stroke={line} strokeWidth="2.5">
    {f === 'bunny' ? [-1, 1].map(s => <g key={s} transform={`rotate(${s * 10} ${s * 18} -30)`}><ellipse cx={s * 20} cy="-62" rx="13" ry="36" fill={c} /><ellipse cx={s * 20} cy="-60" rx="6" ry="24" fill={inner} stroke="none" /></g>) : f === 'cat' ? [-1, 1].map(s => <path key={s} d={`M ${s * 12} -42 L ${s * 46} -62 L ${s * 46} -14 Z`} fill={c} strokeLinejoin="round" />) : [-1, 1].map(s => <g key={s}><circle cx={s * 38} cy="-38" r="18" fill={c} /><circle cx={s * 38} cy="-38" r="9" fill={inner} stroke="none" /></g>)}
    <path d="M -58 104 Q -62 38 0 34 Q 62 38 58 104 Z" fill={c} /><circle r="50" fill={c} /><circle r="50" fill="url(#sgBall)" stroke="none" /><ellipse cy="18" rx="25" ry="17" fill={inner} stroke="none" />{[-18, 18].map(e => <g key={e} stroke="none"><circle cx={e} cy="-8" r="7" fill="#1c1917" /><circle cx={e + 2.4} cy="-11" r="2.5" fill="#fff" /></g>)}<ellipse cy="10" rx="8" ry="5.5" fill="#1c1917" stroke="none" /><path d="M -10 21 Q 0 29 10 21" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" />
  </g>; };
  const grape = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'grape-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><circle r="34" fill="transparent" /><Art.Bounce play={land.i === i ? land.n : 0} kind="squash"><circle r="23" fill="#7e22ce" stroke="#bc6eff" strokeWidth="2.5" /><circle r="23" fill={Art.fill.sheen} /><path d="M 0 -22 q 2 -8 9 -9" stroke="#4d7c35" strokeWidth="4" fill="none" strokeLinecap="round" /><ellipse cx="-8" cy="-9" rx="5" ry="3.5" fill="#fff" opacity="0.7" /></Art.Bounce></g>; };
  const all = at.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><radialGradient id="sgBall" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.42" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.25" /></radialGradient><linearGradient id="sgWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#734621" /><stop offset="1" stopColor="#4d311a" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="kitchen" ground={196} window={N === 2 ? 340 : false}>
        <g style={{ pointerEvents: 'none' }}>
          {friends.map((f, i) => friend(f, X(i)))}
          <path d={`M 14 190 H ${W - 14} Q ${W} 190 ${W} 204 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} V 204 Q 0 190 14 190 Z`} fill={Art.fill.woodLight} stroke="#78350f" strokeWidth="3" />
          {friends.map((f, i) => <g key={f}><ellipse cx={X(i)} cy="264" rx="104" ry="58" fill="#000" opacity="0.2" /><ellipse cx={X(i)} cy="256" rx="104" ry="58" fill="#fff" stroke="#94a3b8" strokeWidth="3" /><ellipse cx={X(i)} cy="256" rx="104" ry="58" fill={Art.fill.sheen} opacity="0.5" /><ellipse cx={X(i)} cy="254" rx="84" ry="44" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="2.5" /></g>)}
          <rect x="106" y="354" width="468" height="90" rx="45" fill="#000" opacity="0.2" /><rect x="106" y="348" width="468" height="90" rx="45" fill="#0ea5e9" stroke="#6ed2ff" strokeWidth="4" /><rect x="106" y="348" width="468" height="90" rx="45" fill={Art.fill.shade} /><rect x="122" y="360" width="436" height="66" rx="33" fill="#bae6fd" />
        </g>
        {friends.map((f, i) => <rect key={f} id={'plate-' + f} x={X(i) - 8} y="290" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(grape)}{drag && grape(drag.i)}
        <Art.Burst x={land.x} y={land.y} kind="dust" size={0.6} play={land.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
