function Display({ params, lumina }) {
  // Puddle jump (preschool, age 3): drag and let go, with a splash. A piglet in red boots stands on a rainy path with two
  // or three puddles. The child drags Piglet to a puddle and the water splashes up; let go on the grass and Piglet just
  // stands there. Any puddle splashes, as often as the child likes.
  // It stands in the kit's Art.Scene park in the rain (weather 'rain'); every landing squashes Piglet, with a splash in a
  // puddle and a puff of dust on the grass. params.puddles: 2-3 of { x, y, size: 'big' | 'middle' | 'small' }. params.into: the place of the one puddle Piglet
  // should be in, from 0; leave it out when every puddle is to be jumped in.
  const W = 680, H = 450, R = { big: 112, middle: 80, small: 52 };
  const puddles = (Array.isArray(params.puddles) && params.puddles.length ? params.puddles : [{ x: 200, y: 330, size: 'middle' }, { x: 480, y: 330, size: 'middle' }]).slice(0, 3);
  const every = params.into === undefined || params.into === null, HOME = { x: 340, y: 168 };
  const [pig, setPig] = useState({ ...HOME, p: -1, n: 0 });
  const [wet, setWet] = useState([]);
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0, wet: false });
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(every ? puddles.every((_, i) => wet.includes(i)) : pig.p === Number(params.into)); lumina.scene({ puddlesFromTheLeft: puddles.map(p => p.size), piglet: pig.p < 0 ? 'on the grass' : `in puddle ${pig.p + 1}, the ${puddles[pig.p].size} one`, puddlesJumpedIn: wet.length }); }, [pig, wet]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y, ox: pig.x - p.x, oy: pig.y - p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), moved = Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0); setDrag(null); if (moved < 12) return;
    const i = puddles.findIndex(q => Math.hypot((p.x - q.x) / (R[q.size] + 24), (p.y - q.y) / (R[q.size] * 0.42 + 46)) < 1);
    if (i < 0) setLand(l => ({ n: l.n + 1, x: Math.max(50, Math.min(W - 50, p.x + drag.ox)), y: Math.max(120, Math.min(H - 50, p.y + drag.oy)) + 40, wet: false }));
    else setLand(l => ({ n: l.n + 1, x: puddles[i].x, y: puddles[i].y, wet: true }));
    if (i < 0) { setPig(g => ({ x: Math.max(50, Math.min(W - 50, p.x)), y: Math.max(120, Math.min(H - 50, p.y)), p: -1, n: g.n })); return; }
    setPig(g => ({ x: puddles[i].x, y: puddles[i].y - 34, p: i, n: g.n + 1 })); setWet(w => (w.includes(i) ? w : [...w, i]));
  };
  const at = drag ? { x: drag.x + drag.ox, y: drag.y + drag.oy } : pig;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="pjWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a6dcf5" /><stop offset="1" stopColor="#4c9ccb" /></linearGradient><linearGradient id="pjCoat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde047" /><stop offset="1" stopColor="#f0b414" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="park" ground={176} weather="rain" clouds={2} life={false}>
        <g style={{ pointerEvents: 'none' }}>
                    <path d={`M 0 240 Q 200 214 400 238 T ${W} 232 V ${H} H 0 Z`} fill="#d0a878" /><path d={`M 0 240 Q 200 214 400 238 T ${W} 232 V ${H} H 0 Z`} fill={Art.fill.soil} opacity="0.25" /><path d={`M 0 240 Q 200 214 400 238 T ${W} 232`} fill="none" stroke="#a3e635" strokeWidth="5" opacity="0.6" />{[[60, 270], [300, 258], [624, 264], [330, 430], [92, 424], [612, 430]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="11" ry="6" fill="#b68b5a" />)}
          {puddles.map((q, i) => { const r = R[q.size], here = !drag && pig.p === i; return <g key={i} transform={`translate(${q.x} ${q.y})`}><ellipse cy="4" rx={r + 9} ry={r * 0.42 + 8} fill="#9b7346" /><ellipse rx={r} ry={r * 0.42} fill="url(#pjWater)" /><ellipse rx={r} ry={r * 0.42} fill={Art.fill.glass} opacity="0.5" /><ellipse cx={-r * 0.35} cy={-r * 0.16} rx={r * 0.3} ry={r * 0.07} fill="#fff" opacity="0.7" />{wet.includes(i) && [[-1, 0.2], [1, 0.35], [0.5, -0.5], [-0.6, -0.4]].map(([a, b], k) => <ellipse key={k} cx={a * (r + 22)} cy={b * r * 0.6 + 6} rx="7" ry="4.5" fill="#6db6de" />)}{here && <ellipse rx={r * 0.72} ry={r * 0.29} fill="none" stroke="#e0f4fe" strokeWidth="4" />}</g>; })}
        </g>
        <g id="piglet" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${at.x}px, ${at.y}px)`, transition: drag ? 'none' : 'transform .18s ease-in' }}>
          <ellipse cy="-26" rx="50" ry="74" fill="transparent" />{!drag && pig.p < 0 && <ellipse cy="42" rx="36" ry="8" fill="#000" opacity="0.2" />}
          <Art.Bounce play={land.n} kind="squash"><g strokeLinejoin="round">{[-1, 1].map(s => <path key={s} d={`M ${s * 15 - 9} 12 V 30 Q ${s * 15 - 9} 42 ${s * 15 + (s < 0 ? -18 : -2)} 42 H ${s * 15 + (s < 0 ? 9 : 19)} V 12 Z`} fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" />)}<path d="M -22 -36 L -36 18 Q 0 28 36 18 L 22 -36 Z" fill="url(#pjCoat)" stroke="#a16207" strokeWidth="3.5" /><path d="M 0 -30 V 22" stroke="#a16207" strokeWidth="3" />{[-12, 4].map(y => <circle key={y} cx="8" cy={y} r="3.5" fill="#a16207" />)}<path d="M -24 -24 Q -50 -10 -46 2 M 24 -24 Q 50 -38 48 -50" fill="none" stroke="#f0b414" strokeWidth="13" strokeLinecap="round" /><path d="M -40 -62 Q -38 -104 0 -104 Q 38 -104 40 -62 Q 30 -28 0 -28 Q -30 -28 -40 -62 Z" fill="url(#pjCoat)" stroke="#a16207" strokeWidth="3.5" /><ellipse cy="-62" rx="29" ry="27" fill="#f9b4c6" stroke="#be5b7c" strokeWidth="3" />{[-11, 11].map(x => <circle key={x} cx={x} cy="-70" r="4.2" fill="#1c1917" />)}<ellipse cy="-58" rx="11" ry="8" fill="#f48faa" stroke="#be5b7c" strokeWidth="2.5" />{[-4, 4].map(x => <ellipse key={x} cx={x} cy="-58" rx="1.8" ry="3" fill="#9d3b5c" />)}<path d="M -8 -46 Q 0 -39 8 -46" fill="none" stroke="#1c1917" strokeWidth="2.8" strokeLinecap="round" /></g></Art.Bounce>
          {!drag && pig.p >= 0 && <g key={pig.n} fill="#8fd0f0" stroke="#2f84b5" strokeWidth="2.5">{[[-62, -6, -30], [-46, -42, -14], [60, -10, 30], [46, -44, 14], [-78, 22, -56], [78, 20, 56]].map(([x, y, a]) => <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d="M 0 -13 Q 10 3 0 10 Q -10 3 0 -13 Z" />)}<path d="M -44 40 Q -56 18 -40 22 Q -32 10 -24 28 Q -12 18 0 30 Q 12 18 24 28 Q 32 10 40 22 Q 56 18 44 40 Q 0 54 -44 40 Z" opacity="0.92" /></g>}
        </g>
        {land.n > 0 && <Art.Burst x={land.x} y={land.y} kind={land.wet ? 'splash' : 'dust'} play={land.n} size={land.wet ? 1.4 : 1} />}
        {puddles.map((q, i) => <rect key={i} id={'puddle-' + i} x={q.x - 8} y={q.y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
