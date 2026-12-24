function Display({ params, lumina }) {
  // Ladder up (preschool, age 4): long and short, matched to a height. A cat sits in a window, low, middle or high. Two or
  // three ladders stand in the grass, or lie in it. The child drags one to the house and it stands under the window, its
  // real length: too short stops under the cat, too long sticks out above. Any ladder goes up, and they swap.
  // params.window: 'low' | 'middle' | 'high'. params.ladders: 2-3 of 'short' | 'middle' | 'long', left to right (or top
  // to bottom). params.lying: true when they lie in the grass.
  // It stands in the kit's Art.Scene (a meadow by day, no loose flowers); every ladder let go lands in a puff of dust.
  const W = 680, H = 470, FOOT = 424, HX = 548, LEN = { short: 134, middle: 206, long: 282 };
  const ladders = (Array.isArray(params.ladders) && params.ladders.length ? params.ladders : ['short', 'long']).slice(0, 3);
  const want = { low: 'short', middle: 'middle', high: 'long' }[params.window] || 'long', SILL = FOOT - LEN[want];
  const [up_, setUp] = useState(-1);
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0 });
  const svgRef = useRef(null);
  const n = ladders.length, lying = !!params.lying;

  useEffect(() => { lumina.goal(up_ >= 0 && ladders[up_] === want); const top = up_ < 0 ? 0 : LEN[ladders[up_]] - LEN[want]; lumina.scene({ catsWindow: params.window, ladderAtTheHouse: up_ < 0 ? 'none yet' : `the ${ladders[up_]} one, its top is ${top < 0 ? 'under the window' : top > 0 ? 'above the window sill' : 'at the window sill'}`, laddersInTheGrass: ladders.filter((_, i) => i !== up_) }); }, [up_]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const drop = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setUp(u => (p.x > 390 ? i : u === i ? -1 : u)); const len = LEN[ladders[i]]; setLand(q => ({ n: q.n + 1, ...(p.x > 390 ? { x: HX, y: FOOT } : lying ? { x: 40 + len / 2 + (i % 2) * 44, y: 268 + i * 72 + 20 } : { x: (n === 2 ? 120 : 70) + i * (n === 2 ? 140 : 118), y: 436 }) })); };
  const ladder = i => {
    const len = LEN[ladders[i]], held = drag && drag.i === i, put = !held && up_ === i, flat = lying && !held && !put;
    const p = held ? drag : put ? { x: HX, y: FOOT - len / 2 } : lying ? { x: 40 + len / 2 + (i % 2) * 44, y: 268 + i * 72 } : { x: (n === 2 ? 120 : 70) + i * (n === 2 ? 140 : 118), y: 436 - len / 2 };
    return <g key={i} id={'ladder-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) rotate(${flat ? 90 : 0}deg)`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <rect x="-34" y={-len / 2 - 2} width="68" height={len + 4} fill="transparent" />
      {Array.from({ length: Math.round(len / 25) - 1 }, (_, k) => <path key={k} d={`M -20 ${len / 2 - 22 - k * 25} H 20`} stroke="#8a5a1e" strokeWidth="9" strokeLinecap="round" />)}{Array.from({ length: Math.round(len / 25) - 1 }, (_, k) => <path key={k} d={`M -18 ${len / 2 - 24 - k * 25} H 18`} stroke="#f2c46b" strokeWidth="4" strokeLinecap="round" />)}
      {[-24, 24].map(x => <g key={x}><rect x={x - 6} y={-len / 2} width="12" height={len} rx="5" fill="#e0a040" stroke="#ffc56e" strokeWidth="2.5" /><path d={`M ${x - 2} ${-len / 2 + 6} V ${len / 2 - 6}`} stroke="#fde6b0" strokeWidth="2.5" strokeLinecap="round" /></g>)}</g>;
  };
  const all = ladders.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="luWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#865227" /><stop offset="1" stopColor="#7d4c24" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={240} decor={false} sun={{ x: 330, y: 58 }} clouds={1}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={548} y={428} w={300} /><rect x="424" y="52" width="244" height="374" fill="url(#luWall)" stroke="#92602c" strokeWidth="4" /><rect x="424" y="52" width="244" height="374" fill={Art.fill.shade} opacity="0.6" />{Array.from({ length: 8 }, (_, k) => <path key={k} d={`M 426 ${94 + k * 42} H 666`} stroke="#c89a55" strokeWidth="2.5" opacity="0.6" />)}
          <path d="M 400 58 L 450 -14 H 680 V 58 Z" fill="#c2453a" stroke="#ff7a6e" strokeWidth="4" strokeLinejoin="round" /><path d="M 400 58 L 450 -14 H 680 V 58 Z" fill={Art.fill.shade} /><rect x="424" y="58" width="244" height="12" fill="#000" opacity="0.18" /><path d="M 432 426 V 344 Q 432 326 450 326 H 476 Q 492 326 492 344 V 426 Z" fill="#2f6f8f" stroke="#6ecfff" strokeWidth="3.5" /><circle cx="482" cy="380" r="4.5" fill="#fbbf24" />
          <rect x={HX - 46} y={SILL - 86} width="92" height="86" fill="#31415c" stroke="#fff" strokeWidth="7" /><path d={`M ${HX - 42} ${SILL - 82} Q ${HX - 20} ${SILL - 50} ${HX - 42} ${SILL - 20} Z M ${HX + 42} ${SILL - 82} Q ${HX + 20} ${SILL - 50} ${HX + 42} ${SILL - 20} Z`} fill="#f9a8d4" /><Drawn lift x={HX} y={SILL - 34} textAnchor="middle" dominantBaseline="central" fontSize="74">🐱</Drawn><rect x={HX - 56} y={SILL - 4} width="112" height="13" rx="4" fill="#fff" stroke="#a8a29e" strokeWidth="2.5" />
        </g>
        {all.filter(i => !drag || drag.i !== i).map(ladder)}<rect id="house" x={HX - 8} y="300" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />{drag && ladder(drag.i)}
        <Art.Burst x={land.x} y={land.y} kind="dust" play={land.n || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
