function Display({ params, lumina }) {
  // Fire truck to the rescue (preschool, age 3): one truck for each fire. One to three campfires burn in a row and the
  // trucks stand at the station below, one more than there are fires. A truck dragged to a fire parks there and sprays. A
  // fire takes a second truck without a word; any truck can be moved again.
  // params.fires: 1-3. params.has: the fires that already have a truck, by place from the left (from 0).
  // It stands in the kit's Art.Scene (a meadow at dusk); a truck that lands squashes, with a splash at a fire or dust at the station.
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  const PIC = { 'fire-truck': [0.987, 1.226], 'fire': [1.176, 1.029], 'pine-tree': [0.819, 1.300] };
  const pic = (thing, emoji, cx, foot, w, flip) => { const F = w / PIC[thing][0], h = PIC[thing][1] * F; return <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`} style={{ pointerEvents: 'none' }}><Drawn thing={thing} y={foot - h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="central">{emoji}</Drawn></g>; };
  const W = 680, H = 460;
  const n = Math.max(1, Math.min(3, Number(params.fires) || 2)), has = (Array.isArray(params.has) ? params.has : []).filter(i => i < n);
  const fx = i => W / 2 + (i - (n - 1) / 2) * 212, trucks = Array.from({ length: n + 1 }, (_, i) => i);
  const [at, setAt] = useState(() => trucks.map(t => (t < has.length ? has[t] : -1)));
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState(null); // { n, t, f }: the last truck put down and where, for the juice
  const svgRef = useRef(null);
  const each = Array.from({ length: n }, (_, f) => at.filter(x => x === f).length);

  useEffect(() => { lumina.goal(each.every(c => c === 1)); lumina.scene({ fires: n, trucksAtEachFire: each, trucksAtTheStation: at.filter(x => x < 0).length }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (t, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ t, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), t = drag.t; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const f = p.y > 316 ? -1 : each.map((_, i) => i).reduce((a, i) => (Math.abs(p.x - fx(i)) < Math.abs(p.x - fx(a)) ? i : a), 0); setAt(a => a.map((x, i) => (i === t ? f : x))); setLand(l => ({ n: (l ? l.n : 0) + 1, t, f })); };
  const spot = t => { if (at[t] < 0) return { x: W / 2 + (t - n / 2) * 146, y: 396 }; const same = trucks.filter(x => at[x] === at[t]), k = same.indexOf(t); return { x: fx(at[t]) + k * 16, y: 232 + k * 34 }; };

  const truck = t => {
    const held = drag && drag.t === t, p = held ? drag : spot(t);
    return <g key={t} id={'truck-' + t} onPointerDown={e => grab(t, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><rect x="-62" y="-46" width="124" height="90" fill="transparent" />
      <Art.Shadow x={0} y={37} w={124} /><Art.Bounce play={land && land.t === t ? land.n : 0} kind="squash">{pic('fire-truck', '🚒', 0, 44, 114)}</Art.Bounce></g>;
  };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <style>{'@keyframes ftLick { 0%,100% { transform: scale(1,1); } 50% { transform: scale(1,1.045); } } .ftFire { animation: ftLick .7s ease-in-out infinite; } @media (prefers-reduced-motion: reduce) { .ftFire { animation: none; } }'}</style>
        
        <Art.Scene w={W} h={H} place="meadow" time="dusk" ground={180} sun={false} decor={false} clouds={0}>
        <g style={{ pointerEvents: 'none' }}>
          {[[30, 0.55], [650, 0.6]].map(([x, k]) => <g key={x}><Art.Shadow x={x} y={198} w={70} />{pic('pine-tree', '🌲', x, 200, 118 * k)}</g>)}
          <path d={`M 0 318 H ${W} V ${H} H 0 Z`} fill="#213048" /><path d={`M 0 318 H ${W} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.6" /><path d={`M 0 318 H ${W}`} stroke="#dbe3ee" strokeWidth="8" />{trucks.slice(0, -1).map(t => <path key={t} d={`M ${W / 2 + (t + 0.5 - n / 2) * 146} 338 V 446`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />)}
          {each.map((c, i) => <g key={i} transform={`translate(${fx(i)} 0)`}>
            <Art.Glow x={0} y={120} r={110} color="#fb923c" /><ellipse cy="176" rx="76" ry="15" fill="#5b4a2e" opacity="0.55" /><g className="ftFire" style={{ transformOrigin: '0px 172px' }}>{pic('fire', '🔥', 0, 174, 142)}</g>
            {c > 0 && Array.from({ length: 11 }, (_, k) => { const t = k / 10; return <circle key={k} cx={-44 + 42 * t} cy={138 - 120 * t + 84 * t * t} r={7 - 2.4 * Math.abs(t - 0.5)} fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2" />; })}
          </g>)}
        </g>
        {each.map((_, i) => <rect key={i} id={'fire-' + i} x={fx(i) - 8} y="212" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {trucks.filter(t => !drag || drag.t !== t).map(truck)}{drag && truck(drag.t)}
        {land && (() => { const p = spot(land.t); return <Art.Burst x={land.f < 0 ? p.x : fx(land.f)} y={land.f < 0 ? p.y + 30 : 130} kind={land.f < 0 ? 'dust' : 'splash'} play={land.n} />; })()}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
