function Display({ params, lumina }) {
  // Up and down (preschool, age 3): the words up, down, top, middle and bottom, done with one drag. A tall house is cut
  // open so its three floors show, with a lift beside them. A friend stands in the lift. The child drags the lift up or
  // down; it stops at the nearest floor, whichever it is.
  // params.rider: the Buddy in the lift. params.start: the floor it starts at, 0 the bottom, 2 the top. params.stop: the
  // floor that was asked for. params.paint: the house's colour.
  const W = 680, H = 470, FY = [412, 286, 160], LX = 500, start = Math.max(0, Math.min(2, Number(params.start) || 0));
  const [floor, setFloor] = useState(start);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null), NAME = ['the bottom floor', 'the middle floor', 'the top floor'];

  useEffect(() => { lumina.goal(floor === Number(params.stop)); lumina.scene({ rider: params.rider, liftStartedAt: NAME[start], liftIsNowAt: NAME[floor] }); }, [floor]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, off: FY[floor] - p.y, y: FY[floor] }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, y: Math.max(FY[2], Math.min(FY[0], p.y + d.off)) } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const y = Math.max(FY[2], Math.min(FY[0], point(e).y + drag.off)), to = FY.reduce((a, f, i) => (Math.abs(f - y) < Math.abs(FY[a] - y) ? i : a), 0); setDrag(null); if (to !== floor) playNote(['C4', 'E4', 'G4'][to], { voice: 'bell' }); setFloor(to); };
  const y = drag ? drag.y : FY[floor], wall = params.paint || '#f2a65a';

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="udSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7cc0ee" /><stop offset="1" stopColor="#e6f6ff" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#udSky)" /><path d="M 18 92 q -4 -20 17 -18 q 7 -20 27 -12 q 22 -5 24 15 q 17 2 12 15 Z" fill="#fff" /><path d="M 590 62 q -4 -18 15 -16 q 6 -18 24 -11 q 20 -4 22 14 q 15 2 10 13 Z" fill="#fff" />
          <path d={`M 0 414 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#8ecb6c" />
          {/* the house, cut open */}<path d="M 84 42 L 252 4 L 418 42 Z" fill="#c2483f" stroke="#6d1f1a" strokeWidth="5" strokeLinejoin="round" /><rect x="96" y="40" width="312" height="378" fill={wall} stroke="#6b3d1a" strokeWidth="6" />
          {[['#fde9c8', 0], ['#d5ecd9', 1], ['#dbe1fb', 2]].map(([c, i]) => <g key={i}><rect x="108" y={FY[i] - 112} width="288" height="112" fill={c} /><rect x="100" y={FY[i]} width="304" height="12" fill="#8a5426" /></g>)}
          {/* bottom: a kitchen table */}<rect x="132" y="352" width="104" height="11" rx="4" fill="#a8682f" /><path d="M 146 362 V 412 M 222 362 V 412" stroke="#a8682f" strokeWidth="9" /><circle cx="166" cy="338" r="13" fill="#ef4444" /><path d="M 190 352 v -22 h 26 v 22 Z" fill="#60a5fa" /><rect x="300" y="322" width="62" height="90" rx="4" fill="#c2483f" stroke="#6d1f1a" strokeWidth="4" /><circle cx="350" cy="370" r="5" fill="#fde047" />
          {/* middle: a bath */}<path d="M 140 240 H 258 Q 256 278 232 280 H 166 Q 142 278 140 240 Z" fill="#fff" stroke="#7c93ad" strokeWidth="4" />{[156, 178, 204, 232].map((x, i) => <circle key={x} cx={x} cy={236 - (i % 2) * 5} r="12" fill="#eff9ff" stroke="#93c5e8" strokeWidth="2.5" />)}<rect x="306" y="196" width="52" height="46" rx="5" fill="#9bd7f7" stroke="#fff" strokeWidth="7" />
          {/* top: a bed */}<rect x="132" y="96" width="14" height="62" rx="5" fill="#8a5426" /><rect x="142" y="126" width="126" height="26" rx="6" fill="#8b6fe0" stroke="#3b2a8c" strokeWidth="3" /><ellipse cx="168" cy="120" rx="24" ry="11" fill="#fff" stroke="#cbd5e1" strokeWidth="2.5" /><rect x="260" y="112" width="12" height="46" rx="5" fill="#8a5426" /><path d="M 336 72 a 19 19 0 1 0 13 32 a 15 15 0 0 1 -13 -32 Z" fill="#fde68a" stroke="#c99a2e" strokeWidth="2" />
          {/* the lift's frame */}<rect x={LX - 76} y="26" width="152" height="390" rx="8" fill="#dfe7f2" opacity="0.75" /><path d={`M ${LX - 76} 416 V 30 H ${LX + 76} V 416`} fill="none" stroke="#64748b" strokeWidth="9" strokeLinejoin="round" /><circle cx={LX} cy="30" r="13" fill="#94a3b8" stroke="#475569" strokeWidth="4" /><path d={`M ${LX} 40 V ${y - 116}`} stroke="#475569" strokeWidth="5" />{FY.map(f => <path key={f} d={`M 408 ${f + 5} H ${LX - 76} `} stroke="#8a5426" strokeWidth="11" />)}
        </g>
        {FY.map((f, i) => <rect key={i} id={'floor-' + i} x={LX - 8} y={f - 62} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="lift" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${LX}px, ${y}px)`, transition: drag ? 'none' : 'transform .25s ease-out' }}>
          <rect x="-66" y="-118" width="132" height="126" rx="9" fill="#fef3c7" stroke="#b45309" strokeWidth="7" /><g style={{ pointerEvents: 'none' }}><Buddy kind={params.rider} x={0} y={2} size={params.rider === 'bunny' ? 0.5 : 0.64} /><rect x="-66" y="-30" width="132" height="38" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="5" />{[-38, 0, 38].map(x => <circle key={x} cx={x} cy="-11" r="6" fill="#fef3c7" />)}</g>
        </g>
      </svg>
    </Panel>
  );
}
