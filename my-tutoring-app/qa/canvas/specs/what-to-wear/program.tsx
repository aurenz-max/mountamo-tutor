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

  // Drawn things from the library where it has them; the crown, the woolly hat and the swim ring are painted here.
  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  const lit = (d, c, more) => <g><path d={d} fill={c} stroke={Art.line(c)} strokeWidth="2" strokeLinejoin="round" {...more} /><path d={d} fill={Art.fill.shade} {...more} /></g>;
  const HAT = 'M -46 14 Q -46 -44 0 -46 Q 46 -44 46 14 Z', RING = 'M 0 -46 A 46 46 0 1 0 0 46 A 46 46 0 1 0 0 -46 Z M 0 -20 A 20 20 0 1 1 0 20 A 20 20 0 1 1 0 -20 Z';
  const art = {
    umbrella: pic('umbrella', 0, 0, 100),
    glasses: <g transform="rotate(5)">{pic('sunglasses', 0, -14, 98)}</g>,
    scarf: pic('scarf', 6, 4, 78),
    boots: <g>{pic('boot', -29, 0, 60)}{pic('boot', 29, 0, 60, { transform: 'translate(58 0) scale(-1 1)' })}</g>,
    crown: <g><path d="M -40 14 L -47 -24 L -23 -2 L 0 -38 L 23 -2 L 47 -24 L 40 14 Z" fill={Art.fill.gold} stroke="#fff0b3" strokeWidth="2.5" strokeLinejoin="round" /><path d="M -41 10 Q 0 22 41 10 L 40 27 Q 0 39 -40 27 Z" fill={Art.fill.gold} stroke="#fff0b3" strokeWidth="2" />{[[-47, -26], [0, -40], [47, -26]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="6" fill="#fcd34d" /><circle cx={x} cy={y} r="6" fill={Art.fill.sheen} /></g>)}{[[-24, 22, '#3b82f6'], [0, 25, '#e11d48'], [24, 22, '#3b82f6']].map(([x, y, c]) => <g key={x}><circle cx={x} cy={y} r="5.5" fill={c} /><circle cx={x} cy={y} r="5.5" fill={Art.fill.sheen} /></g>)}</g>,
    hat: <g>{lit(HAT, '#17914a')}{[-30, -15, 0, 15, 30].map(x => <path key={x} d={`M ${x} 12 Q ${x * 0.95} -22 ${x * 0.3} -42`} fill="none" stroke="#06341a" strokeOpacity="0.45" strokeWidth="3" />)}<path d="M -39 -12 Q 0 -4 39 -12" fill="none" stroke="#f1f5f9" strokeWidth="7" strokeDasharray="7 5" />{lit('M -44 6 H 44 Q 53 6 53 17 Q 53 29 44 29 H -44 Q -53 29 -53 17 Q -53 6 -44 6 Z', '#7fd9a0')}{[-40, -28, -16, -4, 8, 20, 32, 43].map(x => <path key={x} d={`M ${x} 9 V 26`} stroke="#176b3a" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />)}{Array.from({ length: 10 }, (_, i) => <circle key={i} cx={Math.cos(i * 0.628) * 9} cy={-47 + Math.sin(i * 0.628) * 9} r="6" fill="#e8edf5" />)}<circle cy="-47" r="14" fill={Art.fill.sheen} /></g>,
    ring: <g><path fillRule="evenodd" d={RING} fill="#f472b6" stroke="#ffc1df" strokeWidth="2" />{[0, 90, 180, 270].map(a => <path key={a} transform={`rotate(${a})`} d="M -9 -45 L -6 -20 H 6 L 9 -45 Z" fill="#fff" />)}<path fillRule="evenodd" d={RING} fill={Art.fill.shade} /><circle r="33" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="7" /><path d="M -31 -20 A 37 37 0 0 1 -4 -37" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="5" strokeLinecap="round" /></g>,
  };
  const WORN = { umbrella: [430, 112, 1.5], glasses: [BX, 119, 0.95], scarf: [BX, 216, 1.15], boots: [BX, 286, 1.05], crown: [BX, 48, 0.9], hat: [BX, 62, 1.15], ring: [BX, 238, 1.5] };
  const thing = i => { const held = drag && drag.i === i, w = WORN[things[i]], p = held ? [drag.x, drag.y, 1.1] : on === i ? w : [BX + (i - 1) * 190, 398, 0.92]; return <g key={i} id={'thing-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p[0]}px, ${p[1]}px) scale(${p[2]})`, transition: held ? 'none' : 'transform .3s ease-out' }}><rect x="-56" y="-56" width="112" height="112" fill="transparent" />{on === i && !held ? <Art.Bounce play={dons} kind="pop-in">{art[things[i]]}</Art.Bounce> : art[things[i]]}</g>; };
  const all = things.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={weather === 'snow' ? 'snow' : 'meadow'} weather={weather === 'rain' ? 'rain' : undefined} ground={262} sun={weather === 'sun' ? { x: 560, y: 72 } : false} clouds={weather === 'rain' ? 0 : weather === 'sun' ? 1 : 3} decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          {weather === 'rain' && <g><rect width={W} height={262} fill="#334155" opacity="0.4" />{[[110, 46], [560, 40], [300, 22]].map(([x, y]) => <g key={x} style={{ filter: 'brightness(0.62)' }}><Art.Cloud x={x} y={y} s={1.5} drift={false} /></g>)}</g>}
          <Art.Shadow x={590} y={290} w={110} /><Art.Tree x={590} y={290} s={0.8} kind={weather === 'snow' ? 'pine' : 'round'} />
          {weather === 'rain' && <g>{[[180, 300, 64, 11], [500, 306, 48, 9]].map(([x, y, rx, ry]) => <g key={x}><ellipse cx={x} cy={y + 1} rx={rx + 5} ry={ry + 3} fill="#0b2418" opacity="0.7" /><ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#1e5f8c" /><path d={`M ${x - rx * 0.7} ${y - 2} Q ${x - rx * 0.2} ${y - ry * 0.9} ${x + rx * 0.4} ${y - ry * 0.62}`} fill="none" stroke="#dff3ff" strokeOpacity="0.75" strokeWidth="2.5" strokeLinecap="round" /><ellipse cx={x + rx * 0.2} cy={y + 3} rx={rx * 0.3} ry={ry * 0.3} fill="none" stroke="#a9dcff" strokeOpacity="0.8" strokeWidth="1.8" /></g>)}</g>}
          {/* Bear */}
          <Art.Shadow x={BX} y={320} w={180} h={12} />
          <Buddy kind="bear" x={BX} y={318} size={1.68} mood="calm" />
          {/* the pegs */}
          <path d={`M 0 328 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#683f1e" /><path d={`M 0 328 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill={Art.fill.woodLight} /><rect y="324" width={W} height="14" fill={Art.fill.wood} />{all.map(i => <g key={i}><rect x={BX + (i - 1) * 190 - 68} y="344" width="136" height="108" rx="16" fill="#1b2747" stroke="#93a8d8" strokeWidth="3" /></g>)}
        </g>
        <rect id="bear" x={BX - 10} y="206" width="20" height="20" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        <Art.Burst x={BX} y={170} kind="pop" play={dons || null} color="#fde68a" size={1.4} />
        {all.filter(i => !drag || drag.i !== i).map(thing)}{drag && thing(drag.i)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
