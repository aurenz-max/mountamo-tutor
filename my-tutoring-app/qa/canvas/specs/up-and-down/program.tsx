function Display({ params, lumina }) {
  // Up and down (preschool, age 3): the words up, down, top, middle and bottom, done with one drag. A tall house is cut
  // open so its three floors show, with a lift beside them. A friend stands in the lift. The child drags the lift up or
  // down; it stops at the nearest floor, whichever it is.
  // params.rider: the Buddy in the lift. params.start: the floor it starts at, 0 the bottom, 2 the top. params.stop: the
  // floor that was asked for. params.paint: the house's colour.
  // It stands in the kit's Art.Scene (a meadow); the lift settles with a squash and a puff of dust at any floor.
  const W = 680, H = 470, FY = [412, 286, 160], LX = 500, start = Math.max(0, Math.min(2, Number(params.start) || 0));
  const [floor, setFloor] = useState(start);
  const [drag, setDrag] = useState(null);
  const [stops, setStops] = useState(0);
  const svgRef = useRef(null), NAME = ['the bottom floor', 'the middle floor', 'the top floor'];

  useEffect(() => { lumina.goal(floor === Number(params.stop)); lumina.scene({ rider: params.rider, liftStartedAt: NAME[start], liftIsNowAt: NAME[floor] }); }, [floor]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, off: FY[floor] - p.y, y: FY[floor] }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, y: Math.max(FY[2], Math.min(FY[0], p.y + d.off)) } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const y = Math.max(FY[2], Math.min(FY[0], point(e).y + drag.off)), to = FY.reduce((a, f, i) => (Math.abs(f - y) < Math.abs(FY[a] - y) ? i : a), 0); setDrag(null); setStops(n => n + 1); if (to !== floor) playNote(['C4', 'E4', 'G4'][to], { voice: 'bell' }); setFloor(to); };
  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  const y = drag ? drag.y : FY[floor], wall = params.paint || '#f2a65a';

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={414} decor={false} sun={{ x: 628, y: 64 }} clouds={1} front>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Tree x={44} y={432} s={0.55} kind="round" /><Art.Bush x={636} y={440} s={0.7} />
          <Art.Shadow x={252} y={420} w={340} h={10} /><Art.Shadow x={LX} y={420} w={170} h={8} />
          {/* the house, cut open */}<path d="M 84 42 L 252 4 L 418 42 Z" fill="#a83a32" stroke="#ff8a80" strokeWidth="3" strokeLinejoin="round" />{[[18, 188], [27, 148], [36, 108]].map(([dy, x]) => <path key={dy} d={`M ${x} ${dy + 2} H ${504 - x}`} stroke="#5f1a16" strokeWidth="2.5" strokeDasharray="20 4" />)}<path d="M 84 42 L 252 4 L 418 42 Z" fill={Art.fill.shade} /><rect x="96" y="40" width="312" height="378" fill={wall} stroke={Art.line(wall)} strokeWidth="3" /><rect x="96" y="40" width="312" height="378" fill={Art.fill.cylinder} />
          {[['#4a2f1e', 0], ['#184341', 1], ['#262b5e', 2]].map(([c, i]) => <g key={i}><rect x="108" y={FY[i] - 112} width="288" height="112" fill={c} />{Array.from({ length: 9 }, (_, k) => <rect key={k} x={108 + k * 32} y={FY[i] - 112} width="16" height="112" fill="#fff" opacity="0.035" />)}<path d={`M 108 ${FY[i] - 16} H 396 V ${FY[i]} H 108 Z`} fill="#020617" opacity="0.28" /><rect x="108" y={FY[i] - 112} width="288" height="12" fill="#020617" opacity="0.3" /><rect x="100" y={FY[i]} width="304" height="12" fill="#a0622c" /><rect x="100" y={FY[i]} width="304" height="12" fill={Art.fill.shade} /></g>)}
          {/* bottom: a kitchen table */}<Art.Shadow x={184} y={412} w={120} h={5} />{[146, 222].map(x => <g key={x}><rect x={x - 5} y="360" width="10" height="52" fill="#a8682f" /><rect x={x - 5} y="360" width="10" height="52" fill={Art.fill.cylinder} /></g>)}<rect x="130" y="352" width="108" height="12" rx="4" fill="#bd7a3c" /><rect x="130" y="352" width="108" height="12" rx="4" fill={Art.fill.shade} />{pic('one-orange', 162, 336, 30)}{pic('teapot', 204, 333, 42)}{pic('door', 330, 364, 84)}
          {/* middle: a bath */}<Art.Shadow x={196} y={286} w={120} h={5} />{pic('tub', 196, 238, 100)}<Art.Window x={312} y={198} w={46} h={38} curtains={false} />
          {/* top: a bed */}<Art.Shadow x={200} y={160} w={150} h={5} />{pic('bed', 200, 114, 106)}<Art.Window x={312} y={70} w={46} h={38} time="night" curtains={false} />
          {/* the lift's frame */}<rect x={LX - 76} y="26" width="152" height="390" rx="8" fill="#14203a" opacity="0.92" /><rect x={LX - 70} y="34" width="140" height="380" fill={Art.fill.cylinder} opacity="0.35" /><path d={`M ${LX - 76} 416 V 30 H ${LX + 76} V 416`} fill="none" stroke="#5b6b85" strokeWidth="10" strokeLinejoin="round" /><path d={`M ${LX - 78} 416 V 28 H ${LX + 74}`} fill="none" stroke="#b6c5dd" strokeOpacity="0.6" strokeWidth="2.5" /><circle cx={LX} cy="30" r="14" fill="#94a3b8" stroke="#cbd8ee" strokeWidth="2" /><circle cx={LX} cy="30" r="14" fill={Art.fill.sheen} /><circle cx={LX} cy="30" r="4" fill="#334155" /><path d={`M ${LX} 40 V ${y - 116}`} stroke="#8494ad" strokeWidth="5" strokeDasharray="7 3" />{FY.map(f => <path key={f} d={`M 408 ${f + 5} H ${LX - 76} `} stroke="#8a5426" strokeWidth="11" />)}
        </g>
        {FY.map((f, i) => <rect key={i} id={'floor-' + i} x={LX - 8} y={f - 62} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="lift" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${LX}px, ${y}px)`, transition: drag ? 'none' : 'transform .25s ease-out' }}>
          <rect x="-66" y="-118" width="132" height="126" rx="9" fill="#5a3b1c" stroke="#e0a53c" strokeWidth="7" /><g style={{ pointerEvents: 'none' }}><Art.Glow x={0} y={-66} r={74} color="#fde68a" pulse={false} /><rect x="-69" y="-121" width="138" height="132" rx="11" fill="none" stroke="#fff3c4" strokeOpacity="0.7" strokeWidth="1.8" /><Art.Bounce play={stops} kind="squash"><Buddy kind={params.rider} x={0} y={2} size={params.rider === 'bunny' ? 0.5 : 0.64} /><rect x="-66" y="-30" width="132" height="38" rx="6" fill="#d98a14" stroke="#ffd27a" strokeWidth="2.5" /><rect x="-66" y="-30" width="132" height="38" rx="6" fill={Art.fill.shade} />{[-38, 0, 38].map(x => <g key={x}><circle cx={x} cy="-11" r="6" fill="#fde9b8" /><circle cx={x} cy="-11" r="6" fill={Art.fill.sheen} /></g>)}</Art.Bounce></g>
        </g>
        {!drag && <Art.Burst x={LX} y={FY[floor] + 4} kind="dust" play={stops || null} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
