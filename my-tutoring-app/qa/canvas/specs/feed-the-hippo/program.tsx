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
  const food = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'food-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><rect x="-43" y="-43" width="86" height="86" fill="transparent" /><ellipse cy="36" rx="30" ry="6" fill="#000" opacity="0.2" /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="74">{params.food || '🍎'}</Drawn></g>; };
  const all = on.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={186} life={false} sun={{ x: 520, y: 58 }}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Tree x={70} y={232} s={0.62} kind="round" /><Art.Tree x={612} y={224} s={0.62} kind="round" />
          {/* the eater, behind its plate */}
          <Art.Bounce play={drop.fed} kind="squash">
          <Art.Prop kind={eater} x={340} y={eater === 'bunny' ? 262 : 258} w={eater === 'bunny' ? 146 : 180} />
          </Art.Bounce>
          <Art.Burst x={340} y={60} kind="hearts" play={drop.fed} />
        </g>
        <g id="plate" style={{ pointerEvents: 'none' }}><Art.Shadow x={340} y={292} w={350} h={12} /><Art.Prop kind="plate" x={340} y={300} w={360} />{rings && Array.from({ length: want }, (_, k) => <circle key={k} cx={340 + (k - (want - 1) / 2) * 88} cy="252" r="36" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="10 7" />)}</g>
        <g style={{ pointerEvents: 'none' }}><Art.Shadow x={340} y={446} w={640} h={8} /><Art.Prop kind="cloth" x={340} y={452} w={640} /></g>
        {drop.n > 0 && <Art.Burst x={drop.x} y={drop.y} kind="dust" play={drop.n} />}
        {all.filter(i => !drag || drag.i !== i).map(food)}{drag && food(drag.i)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
