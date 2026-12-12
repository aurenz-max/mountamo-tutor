function Display({ params, lumina }) {
  // Bunny's day (preschool, age 3): what somebody in a story needs next. A room has a table with dinner, a bath and a bed.
  // The story says how a friend is, and the child drags the friend to a place. The friend does what that place is for:
  // eats, splashes or sleeps, whichever place it is, and can be taken to another.
  // params.friend: a Buddy kind. params.mood: the friend's face at the start. params.mud: true for a muddy friend.
  // params.night: true for a dark window. params.places: 'table' | 'bath' | 'bed' in order, left to right.
  // params.go: the place the story asks for.
  const W = 680, H = 460, places = (Array.isArray(params.places) && params.places.length === 3 ? params.places : ['table', 'bed', 'bath']), X = [122, 340, 558];
  const ACT = { table: 'eat', bath: 'dance', bed: 'sleep' }, SAY = { table: 'eating at the table', bath: 'splashing in the bath', bed: 'asleep in the bed' };
  const [at, setAt] = useState(-1);
  const [n, setN] = useState(0);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const here = at < 0 ? null : places[at];

  useEffect(() => { lumina.goal(here === params.go); lumina.scene({ friend: params.friend, friendLooks: params.mud ? 'muddy' : params.mood || 'calm', outside: params.night ? 'dark, with a moon' : 'sunny', friendIs: here ? SAY[here] : 'standing on the rug' }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; if (p.y > 318) { setAt(-1); return; } const i = X.reduce((a, x, k) => (Math.abs(p.x - x) < Math.abs(p.x - X[a]) ? k : a), 0); setAt(i); setN(v => v + 1); playSound({ table: 'munch', bath: 'splash', bed: 'snore' }[places[i]]); };
  const pos = drag ? { x: drag.x, y: drag.y + 50 } : at < 0 ? { x: 340, y: 446 } : { x: X[at], y: here === 'bed' ? 286 : 278 };
  const clean = here === 'bath' && !drag;
  const friend = <g id="friend" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${pos.x}px, ${pos.y}px)`, transition: drag ? 'none' : 'transform .3s ease-out' }}><rect x="-52" y="-124" width="104" height="128" fill="transparent" /><Buddy kind={params.friend} x={0} y={0} size={0.72} mood={here && !drag ? 'happy' : params.mood} act={here && !drag ? ACT[here] : null} actKey={n} />{params.mud && !clean && <g fill="#6b4423" style={{ pointerEvents: 'none' }}>{[[-18, -98, 7], [20, -70, 5], [-14, -42, 10], [13, -28, 8], [20, -50, 5], [-26, -20, 6], [2, -62, 5]].map(([x, y, r]) => <ellipse key={x + ',' + y} cx={x} cy={y} rx={r * 1.25} ry={r} />)}</g>}</g>;
  const back = k => ({
    table: <g><rect x="-34" y="-90" width="68" height="100" rx="12" fill="#d08a4a" stroke="#6b3d1a" strokeWidth="4" /></g>,
    bath: <g><path d="M 78 -14 V -96 Q 78 -116 58 -116 Q 44 -116 42 -100" fill="none" stroke="#94a3b8" strokeWidth="9" strokeLinecap="round" /><ellipse cy="-14" rx="96" ry="16" fill="#8fd3f4" stroke="#7c93ad" strokeWidth="4" /></g>,
    bed: <g><rect x="-98" y="-96" width="196" height="112" rx="20" fill="#a8682f" stroke="#5b3413" strokeWidth="4" /><rect x="-84" y="-30" width="168" height="36" fill="#f8fafc" /><ellipse cy="-36" rx="62" ry="24" fill="#fff" stroke="#cbd5e1" strokeWidth="3" /></g>,
  }[k]);
  const front = k => ({
    table: <g><ellipse cy="64" rx="90" ry="9" fill="#000" opacity="0.2" /><path d="M -70 0 L -76 62 M 70 0 L 76 62" stroke="#8a5426" strokeWidth="13" strokeLinecap="round" /><path d="M -98 -12 H 98 L 88 22 H -88 Z" fill="#e2534a" stroke="#8f1f1a" strokeWidth="4" strokeLinejoin="round" />{[-62, -20, 22, 64].map(x => <path key={x} d={`M ${x} -10 l ${x / 12} 30`} stroke="#fff" strokeWidth="11" opacity="0.4" />)}<ellipse cy="-12" rx="40" ry="11" fill="#fff" stroke="#94a3b8" strokeWidth="3" /><path d="M -24 -16 Q -20 -36 0 -34 Q 20 -36 24 -16 Z" fill="#f2b84b" stroke="#92600f" strokeWidth="3" /><circle cx="58" cy="-22" r="12" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" /><path d="M 58 -34 q 3 -8 9 -8" fill="none" stroke="#3f6212" strokeWidth="3.5" strokeLinecap="round" /></g>,
    bath: <g><ellipse cy="64" rx="88" ry="9" fill="#000" opacity="0.2" /><path d="M -60 46 l -8 16 M 60 46 l 8 16" stroke="#b08930" strokeWidth="13" strokeLinecap="round" /><path d="M -100 -14 H 100 Q 100 52 56 54 H -56 Q -100 52 -100 -14 Z" fill="#f8fafc" stroke="#7c93ad" strokeWidth="4" /><path d="M -84 0 Q -82 34 -54 40" fill="none" stroke="#cbd8e6" strokeWidth="7" strokeLinecap="round" /><rect x="-106" y="-20" width="212" height="14" rx="7" fill="#e6eef7" stroke="#7c93ad" strokeWidth="4" />{[[-70, -26, 13], [-48, -32, 16], [-24, -26, 11], [44, -28, 14], [66, -32, 17], [86, -24, 10]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#f0f9ff" stroke="#93c5e8" strokeWidth="2.5" /><circle cx={x - r / 3} cy={y - r / 3} r={r / 4} fill="#fff" /></g>)}</g>,
    bed: <g><ellipse cy="64" rx="98" ry="9" fill="#000" opacity="0.2" /><path d="M -90 30 V 60 M 90 30 V 60" stroke="#5b3413" strokeWidth="14" strokeLinecap="round" /><path d="M -98 -10 Q -50 -26 0 -14 Q 50 -2 98 -14 V 42 H -98 Z" fill="#6f86e0" stroke="#33419a" strokeWidth="4" strokeLinejoin="round" />{[[-66, 12], [-22, 14], [24, 22], [68, 12]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M 0 -10 L 3 -3 L 10 0 L 3 3 L 0 10 L -3 3 L -10 0 L -3 -3 Z" fill="#fef3c7" />)}</g>,
  }[k]);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="bdWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={params.night ? '#8d7fb8' : '#f9dcae'} /><stop offset="1" stopColor={params.night ? '#b9abd6' : '#fdf0d8'} /></linearGradient><linearGradient id="bdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={params.night ? '#151a4a' : '#7cc6f5'} /><stop offset="1" stopColor={params.night ? '#3d3a85' : '#def3fe'} /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#bdWall)" />{Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 58 + 6} width="18" height="262" fill="#fff" opacity="0.16" />)}
          <rect x="268" y="18" width="144" height="94" rx="8" fill="url(#bdSky)" stroke="#fff" strokeWidth="9" />{params.night ? <g><path d="M 360 42 a 22 22 0 1 0 14 38 a 18 18 0 0 1 -14 -38 Z" fill="#fef3c7" />{[[294, 44], [312, 78], [336, 36], [396, 96]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#fff" />)}</g> : <g><circle cx="376" cy="50" r="17" fill="#fde047" /><path d="M 284 88 q -2 -14 12 -13 q 6 -14 20 -8 q 16 -3 17 11 q 11 2 7 10 Z" fill="#fff" /></g>}<path d="M 340 20 V 110" stroke="#fff" strokeWidth="6" />
          <path d={`M 0 262 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#bf8a5a" /><path d="M 0 262 H 680" stroke="#fff" strokeWidth="9" /><ellipse cx="340" cy="416" rx="170" ry="38" fill="#7cc2ae" /><ellipse cx="340" cy="416" rx="152" ry="29" fill="none" stroke="#e1f5ef" strokeWidth="4" strokeDasharray="14 10" />
          {places.map((k, i) => <g key={k} transform={`translate(${X[i]} 254)`}>{back(k)}</g>)}
        </g>
        {at >= 0 && !drag && friend}
        <g style={{ pointerEvents: 'none' }}>{places.map((k, i) => <g key={k} transform={`translate(${X[i]} 254)`}>{front(k)}</g>)}</g>
        {X.map((x, i) => <rect key={i} id={'place-' + i} x={x - 8} y="216" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {(at < 0 || drag) && friend}
      </svg>
    </Panel>
  );
}
