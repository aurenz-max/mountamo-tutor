// What people build to use the land (K social studies). A picture of the land in two or three parts, side by side, each
// a natural feature. The child puts a built thing in each part. params.go: true draws a road through every part and a
// car that drives when it is tapped: it stops where the road is still blocked.
// params.parts: ['mountain' | 'river' | 'sea' | 'windy-hill' | 'rocks' | 'stream'] left to right.
// params.things: the built things on the shelf: 'tunnel' | 'bridge' | 'ferry' | 'windmill' | 'lighthouse' | 'dam' |
//   'ladder' | 'tent'. Goal: each part holds the thing that lets people use it or pass it. The drive is only a test.
function Display({ params, lumina }) {
  const FITS = { mountain: 'tunnel', river: 'bridge', sea: 'ferry', 'windy-hill': 'windmill', rocks: 'lighthouse', stream: 'dam' };
  const SAYS = { mountain: 'a mountain', river: 'a river', sea: 'a wide sea', 'windy-hill': 'a windy hill', rocks: 'dark rocks where boats crash', stream: 'a fast river in a valley' };
  const parts = (Array.isArray(params.parts) ? params.parts : ['river', 'mountain']).filter(p => FITS[p]).slice(0, 3), things = (Array.isArray(params.things) ? params.things : ['tunnel', 'bridge']).slice(0, 5), go = params.go !== false;
  const n = parts.length, W = 680, H = 420, LEAD = go ? 66 : 0, PW = (W - 24 - 2 * LEAD) / n, ROAD = 226, svgRef = useRef(null), px = k => 12 + LEAD + k * PW;
  const zones = {}; parts.forEach((_, k) => { zones['land-' + (k + 1)] = { x: px(k), y: 12, w: PW, h: 276 }; });
  const [car, setCar] = useState(null), timer = useRef(null);
  const dd = useDragDrop({ svgRef, zones, reach: 16, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); setCar(null); } });
  const inPart = k => { const l = dd.inZone('land-' + (k + 1)); return l.length === 1 ? l[0].slice(6) : null; };
  const met = parts.every((p, k) => inPart(k) === FITS[p]);
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ land: parts.map((p, k) => `${SAYS[p]}: ${dd.inZone('land-' + (k + 1)).map(x => x.slice(6)).join(' and ') || 'nothing built'}`), onTheShelf: things.filter(t => !dd.at['thing-' + t]), ...(car ? { theCar: car.stop < 0 ? 'got all the way' : 'stopped at ' + SAYS[parts[car.stop]] } : {}) });
  }, [dd.at, car, met]);
  const drive = () => { const s = parts.findIndex((p, k) => inPart(k) !== FITS[p]); clearTimeout(timer.current); setCar(null); playSound('whoosh', { loud: 0.3 }); timer.current = setTimeout(() => setCar({ stop: s }), 40); };
  const lit = (id, props) => <Drawn lift textAnchor="middle" dominantBaseline="middle" thing={id} {...props} />;
  const water = (x, w, y, h) => <g><rect x={x} y={y} width={w} height={h} fill="#1d6fb8" /><rect x={x} y={y} width={w} height={h} fill={Art.fill.water} opacity="0.65" />{[0.3, 0.65].map(t => <path key={t} d={`M ${x + 8} ${y + h * t} q ${w / 8} -7 ${w / 4} 0 t ${w / 4} 0 t ${w / 4} 0`} stroke="#bae6fd" strokeWidth="2" fill="none" opacity="0.7" />)}</g>;
  const land = (p, k) => { const x = px(k), m = x + PW / 2; return <g key={p}>
    <rect x={x} y={ROAD - 20} width={PW} height={82} fill="#2f6b3a" /><rect x={x} y={ROAD - 20} width={PW} height={82} fill={Art.fill.shade} />
    {go && <g><rect x={x} y={ROAD} width={PW} height="34" fill="#334155" /><path d={`M ${x} ${ROAD + 17} h ${PW}`} stroke="#fbbf24" strokeWidth="3" strokeDasharray="14 10" /></g>}
    {p === 'river' && <g><path d={`M ${m - PW * 0.12} ${ROAD - 20} H ${m + PW * 0.12} Q ${m + PW * 0.16} ${ROAD + 20} ${m + PW * 0.27} ${ROAD + 62} H ${m - PW * 0.27} Q ${m - PW * 0.16} ${ROAD + 20} ${m - PW * 0.12} ${ROAD - 20} Z`} fill="#1d6fb8" /><path d={`M ${m - PW * 0.12} ${ROAD - 20} H ${m + PW * 0.12} Q ${m + PW * 0.16} ${ROAD + 20} ${m + PW * 0.27} ${ROAD + 62} H ${m - PW * 0.27} Q ${m - PW * 0.16} ${ROAD + 20} ${m - PW * 0.12} ${ROAD - 20} Z`} fill={Art.fill.water} opacity="0.65" stroke="#d9f99d" strokeOpacity="0.6" strokeWidth="2" />{[0, 40].map(q => <path key={q} d={`M ${m - 22} ${ROAD + 2 + q} q 11 -6 22 0 t 22 0`} stroke="#bae6fd" strokeWidth="2" fill="none" opacity="0.8" />)}</g>}
    {p === 'sea' && <g>{water(x + 12, PW - 24, ROAD - 32, 94)}</g>}
    {p === 'windy-hill' && <g><path d={`M ${x} ${ROAD + 40} Q ${m} 60 ${x + PW} ${ROAD + 40} Z`} fill="#3f8f4a" /><path d={`M ${x} ${ROAD + 40} Q ${m} 60 ${x + PW} ${ROAD + 40} Z`} fill={Art.fill.shade} />{[64, 92].map((y, i) => <path key={y} d={`M ${x + 14 + i * 20} ${y} h ${PW * 0.3} q 16 0 16 -12 q 0 -10 -10 -9`} fill="none" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />)}</g>}
    {p === 'rocks' && <g>{water(x, PW, ROAD - 26, 88)}<Art.Rock x={m - 56} y={ROAD + 24} s={1.3} /><Art.Rock x={m + 62} y={ROAD + 34} s={1.5} /></g>}
    {p === 'stream' && <g><path d={`M ${x} ${ROAD + 62} V 116 L ${m - PW * 0.2} ${ROAD + 40} H ${m + PW * 0.2} L ${x + PW} 116 V ${ROAD + 62} Z`} fill="#3f8f4a" /><path d={`M ${x} ${ROAD + 62} V 116 L ${m - PW * 0.2} ${ROAD + 40} H ${m + PW * 0.2} L ${x + PW} 116 V ${ROAD + 62} Z`} fill={Art.fill.shade} />{water(m - PW * 0.2, PW * 0.4, ROAD + 10, 52)}</g>}
  </g>; };
  const tunnel = s => <g><path d={`M ${-30 * s} ${26 * s} V ${-4 * s} A ${30 * s} ${30 * s} 0 0 1 ${30 * s} ${-4 * s} V ${26 * s} Z`} fill="#a8744a" stroke="#ffcf96" strokeWidth="2" /><path d={`M ${-21 * s} ${26 * s} V ${-3 * s} A ${21 * s} ${21 * s} 0 0 1 ${21 * s} ${-3 * s} V ${26 * s} Z`} fill="#0b1220" /></g>;
  const deck = s => <g><path d={`M ${-46 * s} ${10 * s} H ${46 * s} V ${20 * s} H ${-46 * s} Z`} fill="#b45309" stroke="#fcd34d" strokeWidth="1.5" /><path d={`M ${-46 * s} ${10 * s} Q 0 ${-34 * s} ${46 * s} ${10 * s}`} fill="none" stroke="#fbbf24" strokeWidth={5 * s} />{[-28, -14, 0, 14, 28].map(q => <path key={q} d={`M ${q * s} ${10 * s} V ${(-12 + (q * q) / 60) * s}`} stroke="#fbbf24" strokeWidth={2.5 * s} />)}</g>;
  const thing = (t, s) => (t === 'tunnel' ? tunnel(s) : t === 'bridge' ? deck(s) : lit(t, { x: 0, y: 0, fontSize: 70 * s }));
  const end = car ? (car.stop < 0 ? W - 40 : px(car.stop) + ({ river: PW * 0.22 - 26, sea: -14 }[parts[car.stop]] ?? 0)) : 40;
  return (
    <Panel title="Build for the Land" caption={go ? 'Drag a thing onto the land. Tap the car to try the road.' : 'Drag a thing onto the land.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <defs><clipPath id="rs-view"><rect x="12" y="12" width={W - 24} height="276" rx="14" /></clipPath></defs>
        <g clipPath="url(#rs-view)"><Art.Sky w={W} h={300} time="day" />{go && [12, W - 12 - LEAD].map(x => <g key={x}><rect x={x} y={ROAD - 20} width={LEAD} height="82" fill="#2f6b3a" /><rect x={x} y={ROAD - 20} width={LEAD} height="82" fill={Art.fill.shade} /><rect x={x} y={ROAD} width={LEAD} height="34" fill="#334155" /><path d={`M ${x} ${ROAD + 17} h ${LEAD}`} stroke="#fbbf24" strokeWidth="3" strokeDasharray="14 10" /></g>)}{parts.map(land)}</g>
        {go && <g id="car" onClick={drive} style={{ cursor: 'pointer', transform: `translate(${end}px, ${ROAD + 6}px)`, transition: car ? 'transform 1.6s linear' : 'none' }}><circle r="26" fill="transparent" /><g transform="scale(-1, 1)"><Drawn lift textAnchor="middle" dominantBaseline="middle" fontSize="46">🚗</Drawn></g></g>}
        {/* The mountain stands in front of the car, so the car goes in one side and comes out of the other. */}
        <g clipPath="url(#rs-view)" style={{ pointerEvents: 'none' }}>{parts.map((p, k) => (p === 'mountain' ? <Drawn key={p} lift x={px(k) + PW / 2} y={ROAD - 40} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(300, PW * 1.1)}>⛰️</Drawn> : null))}</g>
        {parts.map((p, k) => <rect key={p} {...dd.zone('land-' + (k + 1))} x={px(k) + 3} y="14" width={PW - 6} height="272" rx="12" fill="transparent" stroke={dd.hover === 'land-' + (k + 1) ? '#22d3ee' : '#94a3b8'} strokeOpacity="0.6" strokeWidth="2" strokeDasharray="6 5" />)}
        <rect x="12" y="300" width={W - 24} height="108" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {things.map((t, k) => { const id = 'thing-' + t, z = zones[dd.at[id]], list = z ? dd.inZone(dd.at[id]) : [], home = z ? { x: z.x + z.w / 2 + (list.length > 1 ? (list.indexOf(id) - (list.length - 1) / 2) * 70 : 0), y: t === 'windmill' || t === 'lighthouse' ? ROAD - 46 : t === 'dam' ? ROAD + 8 : t === 'tunnel' ? ROAD + 9 : t === 'bridge' ? ROAD + 4 : ROAD + 2 } : { x: W / 2 + (k - (things.length - 1) / 2) * 124, y: 354 }, p = dd.pos(id, home); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-50" y="-42" width="100" height="84" rx="12" fill={dd.picked === id ? '#475569' : 'transparent'} />{thing(t, z ? 1.35 : 1)}</g>); })}
      </svg>
    </Panel>
  );
}
