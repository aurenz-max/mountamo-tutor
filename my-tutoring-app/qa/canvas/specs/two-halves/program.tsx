function Display({ params, lumina }) {
  // Two halves (preschool, age 3): two parts make a whole. Half of a picture lies on a puzzle board; three other halves
  // wait below. The child drags one to the empty side. Any half settles there, fitting or not, and can be swapped.
  // params.whole: an emoji. params.halves: three emoji, left to right. params.cut: 'down' (left and right halves) or
  // 'across' (top and bottom halves).
  // It stands in the kit's Art.Scene (a lawn seen from above, the halves waiting on a pale mat); any half that is put down settles with a squash and a puff.
  const W = 680, H = 460, F = 190;
  const whole = params.whole || '🐱', halves = (Array.isArray(params.halves) && params.halves.length ? params.halves : ['🐸', '🐱', '🐷']).slice(0, 3);
  const across = params.cut === 'across', B = { x: 340, y: 148 };
  const [put, setPut] = useState(null);
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, i: -1 });
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(put !== null && halves[put] === whole); lumina.scene({ onTheBoard: `one half of ${whole}`, otherSideOfTheBoard: put === null ? 'empty' : `a half of ${halves[put]}`, waiting: halves.filter((h, i) => i !== put) }); }, [put]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setLand(l => ({ n: l.n + 1, i })); setPut(v => (p.y < 284 ? i : v === i ? null : v)); };
  // A half is drawn around its own middle, so it is picked up and put down by its centre. side 1: the left or the top one.
  const R = 100, off = side => (across ? [0, side * -R / 2] : [side * -R / 2, 0]);
  const half = (pic, side) => { const [ox, oy] = off(side); return <g transform={`translate(${-ox} ${-oy})`}><g clipPath={`url(#thCut${side > 0 ? 'A' : 'B'})`}><Drawn textAnchor="middle" dominantBaseline="central" fontSize={F}>{pic}</Drawn></g></g>; };
  const slot = { x: B.x + off(-1)[0], y: B.y + off(-1)[1] }, kept = { x: B.x + off(1)[0], y: B.y + off(1)[1] };
  const piece = i => { const held = drag && drag.i === i, p = held ? drag : put === i ? slot : { x: 340 + (i - 1) * 200, y: 374 }; return <g key={i} id={'half-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${put === i || held ? 1 : 0.78})`, transition: held ? 'none' : 'transform .3s ease-out' }}><rect x={across ? -110 : -72} y={across ? -72 : -110} width={across ? 220 : 144} height={across ? 144 : 220} fill="transparent" /><g style={{ pointerEvents: 'none' }}><Art.Bounce play={land.i === i ? land.n : 0} kind="squash">{half(halves[i], -1)}</Art.Bounce></g></g>; };
  const all = halves.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <clipPath id="thCutA"><rect x={-R - 20} y={-R - 20} width={across ? 2 * R + 40 : R + 20} height={across ? R + 20 : 2 * R + 40} /></clipPath>
          <clipPath id="thCutB"><rect x={across ? -R - 20 : 0} y={across ? 0 : -R - 20} width={across ? 2 * R + 40 : R + 20} height={across ? R + 20 : 2 * R + 40} /></clipPath>
          <linearGradient id="thWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#794923" /><stop offset="1" stopColor="#55371e" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="lawn" decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          <rect x="196" y="18" width="300" height="272" rx="26" fill="#000" opacity="0.2" /><rect x="190" y="10" width="300" height="272" rx="26" fill="url(#thWood)" stroke="#78350f" strokeWidth="4" /><rect x="192" y="12" width="296" height="268" rx="24" fill={Art.fill.shade} /><rect x="214" y="30" width="252" height="234" rx="18" fill="#fff7ed" stroke="#cbd5e1" strokeWidth="3" />
          <path d={across ? 'M 226 148 H 454' : 'M 340 42 V 252'} stroke="#92400e" strokeOpacity="0.5" strokeWidth="3" strokeDasharray="9 8" />
          <g transform={`translate(${kept.x} ${kept.y})`}>{half(whole, 1)}</g>
          <rect x="28" y="308" width="632" height="146" rx="24" fill="#14532d" opacity="0.25" /><rect x="24" y="302" width="632" height="146" rx="24" fill="#fff7ed" stroke="#d6b98c" strokeWidth="3" /><rect x="24" y="302" width="632" height="146" rx="24" fill={Art.fill.shade} opacity="0.5" />
        </g>
        <rect id="slot" x={slot.x - 10} y={slot.y - 10} width="20" height="20" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(piece)}{drag && piece(drag.i)}
        {land.i >= 0 && !drag && <Art.Burst x={put === land.i ? slot.x : 340 + (land.i - 1) * 200} y={put === land.i ? slot.y : 374} kind="pop" color="#fef3c7" play={land.n} size={1.3} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
