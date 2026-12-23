function Display({ params, lumina }) {
  // What to wear (preschool, age 3): clothes for rain, sun and snow. Bear stands outside in the weather; three things hang
  // on pegs. The child drags one to Bear, and Bear puts it on, whatever it is; another one swaps with it.
  // params.weather: 'rain' | 'sun' | 'snow'. params.things: three of THING's names, left to right. params.fits: the one.
  // It stands in the kit's Art.Scene (meadow in rain or sun, or snow); a thing Bear puts on pops in with a puff.
  const W = 680, H = 460, BX = 340;
  const weather = ['rain', 'sun', 'snow'].includes(params.weather) ? params.weather : 'rain';
  const things = (Array.isArray(params.things) && params.things.length ? params.things : ['glasses', 'umbrella', 'scarf']).slice(0, 3);
  const [on, setOn] = useState(null);
  const [drag, setDrag] = useState(null);
  const [dons, setDons] = useState(0);
  const svgRef = useRef(null);
  const NAME = { umbrella: 'an umbrella', glasses: 'sunglasses', scarf: 'a woolly scarf', boots: 'rubber boots', crown: 'a crown', hat: 'a woolly hat', ring: 'a swim ring' };

  useEffect(() => { lumina.goal(on !== null && things[on] === params.fits); lumina.scene({ weather, bearWears: on === null ? 'nothing yet' : NAME[things[on]], onThePegs: things.filter((t, i) => i !== on).map(t => NAME[t]) }); }, [on]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; if (p.y < 316) setDons(n => n + 1); setOn(v => (p.y < 316 ? i : v === i ? null : v)); };

  const L = { stroke: '#1e293b', strokeOpacity: 0.6, strokeWidth: 2.5, strokeLinejoin: 'round' };
  const art = {
    umbrella: <g><path d="M 0 -30 V 34 q 0 13 -13 13 q -9 0 -9 -9" fill="none" stroke="#92400e" strokeWidth="6" strokeLinecap="round" /><path d="M -56 -8 Q -50 -52 0 -54 Q 50 -52 56 -8 Q 46 -18 37 -8 Q 28 -18 18 -8 Q 9 -18 0 -8 Q -9 -18 -18 -8 Q -28 -18 -37 -8 Q -46 -18 -56 -8 Z" fill="#ef4444" {...L} /><path d="M -18 -8 Q -18 -40 0 -54 Q 18 -40 18 -8 Q 9 -18 0 -8 Q -9 -18 -18 -8 Z" fill="#fde047" {...L} /></g>,
    glasses: <g><path d="M -10 -4 Q 0 -12 10 -4" fill="none" stroke="#1e293b" strokeWidth="6" /><rect x="-52" y="-18" width="44" height="34" rx="14" fill="#1e293b" stroke="#f59e0b" strokeWidth="5" /><rect x="8" y="-18" width="44" height="34" rx="14" fill="#1e293b" stroke="#f59e0b" strokeWidth="5" /><path d="M -42 8 L -28 -10 M 18 8 L 32 -10" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" /></g>,
    scarf: <g transform="translate(0 -18)"><path d="M -46 -14 Q 0 16 46 -14 L 48 10 Q 0 40 -48 10 Z" fill="#2563eb" {...L} /><path d="M 12 14 L 40 8 L 44 56 L 18 58 Z" fill="#3b82f6" {...L} /><path d="M -30 0 l -3 20 M -10 8 l -1 20 M 16 34 l 26 -2 M 17 46 l 26 -2" stroke="#fff" strokeWidth="5" /></g>,
    boots: <g>{[-1, 1].map(s => <g key={s} transform={`translate(${s * 27} 0) scale(${s} 1)`}><path d="M -18 -36 H 10 V 8 Q 34 10 32 34 H -18 Z" fill="#facc15" {...L} /><path d="M -18 26 H 32 V 36 H -18 Z" fill="#a16207" /><path d="M -18 -36 H 10 V -26 H -18 Z" fill="#fef08a" /></g>)}</g>,
    crown: <path d="M -40 24 L -46 -22 L -22 0 L 0 -34 L 22 0 L 46 -22 L 40 24 Z" fill="#fbbf24" {...L} />,
    hat: <g><path d="M -46 16 Q -44 -40 0 -42 Q 44 -40 46 16 Z" fill="#16a34a" {...L} /><rect x="-52" y="8" width="104" height="22" rx="10" fill="#86efac" {...L} /><circle cy="-46" r="13" fill="#f8fafc" {...L} /></g>,
    ring: <g><path fillRule="evenodd" d="M 0 -46 A 46 46 0 1 0 0 46 A 46 46 0 1 0 0 -46 Z M 0 -18 A 18 18 0 1 1 0 18 A 18 18 0 1 1 0 -18 Z" fill="#f472b6" {...L} />{[0, 90, 180, 270].map(a => <path key={a} transform={`rotate(${a})`} d="M -8 -45 L -5 -19 H 5 L 8 -45 Z" fill="#fff" />)}</g>,
  };
  const WORN = { umbrella: [430, 112, 1.5], glasses: [BX, 116, 0.95], scarf: [BX, 204, 1], boots: [BX, 286, 1.05], crown: [BX, 54, 0.9], hat: [BX, 62, 1.15], ring: [BX, 238, 1.5] };
  const thing = i => { const held = drag && drag.i === i, w = WORN[things[i]], p = held ? [drag.x, drag.y, 1.1] : on === i ? w : [BX + (i - 1) * 190, 398, 0.92]; return <g key={i} id={'thing-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p[0]}px, ${p[1]}px) scale(${p[2]})`, transition: held ? 'none' : 'transform .3s ease-out' }}><rect x="-56" y="-56" width="112" height="112" fill="transparent" />{on === i && !held ? <Art.Bounce play={dons} kind="pop-in">{art[things[i]]}</Art.Bounce> : art[things[i]]}</g>; };
  const all = things.map((_, i) => i), fur = 'url(#wtFur)', ln = { stroke: '#713f12', strokeWidth: 3 };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="wtFur" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#dca35a" /><stop offset="1" stopColor="#b0712a" /></radialGradient>
        </defs>
        <Art.Scene w={W} h={H} place={weather === 'snow' ? 'snow' : 'meadow'} weather={weather === 'rain' ? 'rain' : undefined} ground={262} sun={weather === 'sun' ? { x: 560, y: 72 } : false} clouds={weather === 'rain' ? 0 : weather === 'sun' ? 1 : 3} decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          {weather === 'rain' && <g><rect width={W} height={262} fill="#334155" opacity="0.4" />{[[110, 46], [560, 40], [300, 22]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><g fill="#475569"><ellipse rx="74" ry="22" cy="8" /><circle cx="-28" cy="-4" r="24" /><circle cx="14" cy="-10" r="30" /><circle cx="44" r="20" /></g><ellipse rx="74" ry="22" cy="8" fill={Art.fill.shade} /></g>)}</g>}
          <Art.Shadow x={590} y={290} w={110} /><Art.Tree x={590} y={290} s={0.8} kind={weather === 'snow' ? 'pine' : 'round'} />
          {weather === 'rain' && <g>{[[180, 300, 64, 11], [500, 306, 48, 9]].map(([x, y, rx, ry]) => <g key={x}><ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#93c5fd" /><ellipse cx={x} cy={y} rx={rx} ry={ry} fill={Art.fill.water} opacity="0.7" /></g>)}</g>}
          {/* Bear */}
          <Art.Shadow x={BX} y={320} w={180} h={12} />
          <g transform={`translate(${BX} 0)`}>
            {[-1, 1].map(s => <g key={s}><ellipse cx={s * 28} cy="302" rx="27" ry="20" fill={fur} {...ln} /><ellipse cx={s * 62} cy="216" rx="16" ry="40" fill={fur} {...ln} transform={`rotate(${s * -24} ${s * 62} 216)`} /><circle cx={s * 44} cy="72" r="23" fill={fur} {...ln} /><circle cx={s * 44} cy="72" r="12" fill="#f3d9b1" /></g>)}
            <ellipse cy="236" rx="60" ry="62" fill={fur} {...ln} /><ellipse cy="240" rx="36" ry="42" fill="#f3d9b1" /><circle cy="122" r="62" fill={fur} {...ln} /><ellipse cy="144" rx="31" ry="23" fill="#f3d9b1" /><ellipse cy="134" rx="11" ry="8" fill="#1c1917" /><path d="M -13 150 Q 0 161 13 150" fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" />{[-25, 25].map(x => <g key={x}><circle cx={x} cy="114" r="8" fill="#1c1917" /><circle cx={x + 2.5} cy="111" r="2.8" fill="#fff" /></g>)}
          </g>
          {/* the pegs */}
          <path d={`M 0 328 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#e9c9a0" /><path d={`M 0 328 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill={Art.fill.woodLight} /><rect y="324" width={W} height="14" fill={Art.fill.wood} />{all.map(i => <g key={i}><rect x={BX + (i - 1) * 190 - 68} y="344" width="136" height="108" rx="16" fill="#fff7ed" stroke="#a16207" strokeWidth="3" /></g>)}
        </g>
        <rect id="bear" x={BX - 10} y="206" width="20" height="20" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        <Art.Burst x={BX} y={170} kind="pop" play={dons || null} color="#fde68a" size={1.4} />
        {all.filter(i => !drag || drag.i !== i).map(thing)}{drag && thing(drag.i)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
