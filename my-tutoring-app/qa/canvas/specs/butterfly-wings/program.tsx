function Display({ params, lumina }) {
  // Butterfly wings (ready for kindergarten): two sides that match. One wing has its spots painted. The child drags drops of
  // paint onto the other wing so it is the same, the way a folded picture is: near the body stays near the body.
  // params.spots: the colours of the four places, [near top, far top, near bottom, far bottom]; null is a place with no spot.
  // params.paint: the colours in the pots. params.blank: 'right' or 'left', the wing the child paints.
  const W = 680, H = 470, COL = { red: '#ef4444', blue: '#2563eb', yellow: '#facc15', green: '#16a34a', purple: '#9333ea' };
  const AT = [[76, -62], [182, -94], [70, 62], [156, 84]], CX = 340, CY = 176;
  const spots = (Array.isArray(params.spots) ? params.spots : ['red', 'blue', null, null]).slice(0, 4).map(c => (COL[c] ? c : null));
  const paint = (Array.isArray(params.paint) ? params.paint : ['red', 'blue', 'yellow']).filter(c => COL[c]).slice(0, 4);
  const side = params.blank === 'left' ? -1 : 1;
  const [on, setOn] = useState([null, null, null, null]);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(spots.every((c, i) => on[i] === c));
    const NAME = ['near the body, top', 'far from the body, top', 'near the body, bottom', 'far from the body, bottom'], tell = a => NAME.map((n, i) => (spots[i] ? n + ': ' + (a[i] || 'no paint') : null)).filter(Boolean);
    lumina.scene({ paintedWing: tell(spots), wingTheChildPaints: tell(on), wingToPaint: side > 0 ? 'right' : 'left' });
  }, [on]);

  const sx = i => CX + side * AT[i][0], sy = i => CY + AT[i][1], px = i => 340 + (i - (paint.length - 1) / 2) * 132, PY = 400;
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), c = paint[drag.i]; setDrag(null);
    let k = -1, best = 62; AT.forEach((_, i) => { const d = Math.hypot(p.x - sx(i), p.y - sy(i)); if (spots[i] && d < best) { best = d; k = i; } });
    if (k >= 0) setOn(a => a.map((v, i) => (i === k ? c : v)));
  };
  const wing = s => <g key={s} transform={`translate(${CX} ${CY}) scale(${s} 1)`}>
    <path d="M 8 4 C 60 14 196 6 206 64 C 214 128 138 158 92 140 C 46 122 18 60 8 4 Z" fill="#fdba74" stroke="#7c2d12" strokeWidth="5" strokeLinejoin="round" />
    <path d="M 8 -4 C 20 -80 110 -160 206 -156 C 262 -152 262 -66 220 -24 C 180 12 70 14 8 4 Z" fill="#fed7aa" stroke="#7c2d12" strokeWidth="5" strokeLinejoin="round" />
    <path d="M 22 -20 Q 80 -110 190 -138 M 22 14 Q 70 90 120 130" stroke="#7c2d12" strokeOpacity="0.25" strokeWidth="4" fill="none" strokeLinecap="round" /></g>;
  const blob = (c, r) => <g style={{ pointerEvents: 'none' }}><circle r={r} fill={COL[c]} stroke="#1e293b" strokeWidth="3" /><ellipse cx={-r * 0.3} cy={-r * 0.38} rx={r * 0.3} ry={r * 0.18} fill="#fff" opacity="0.55" transform="rotate(-24)" /></g>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="bwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe6fb" /><stop offset="1" stopColor="#f2fbe9" /></linearGradient>
          <linearGradient id="bwWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d7a46c" /><stop offset="1" stopColor="#ae7640" /></linearGradient>
          <clipPath id="bwView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#bwView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#bwSky)" /><path d="M 0 292 Q 170 262 340 286 T 680 276 V 470 H 0 Z" fill="#a5d488" />
            {[[40, 300], [640, 296], [96, 322], [586, 320]].map(([x, y], i) => <g key={x} transform={`translate(${x} ${y})`}><path d="M 0 0 V 30" stroke="#4d7c0f" strokeWidth="4" />{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={Math.cos(a * 0.01745) * 9} cy={Math.sin(a * 0.01745) * 9} r="7" fill={i % 2 ? '#f9a8d4' : '#fff'} stroke="#94a3b8" strokeWidth="1" />)}<circle r="5.5" fill="#f59e0b" /></g>)}
            {wing(-1)}{wing(1)}
            <path d={`M ${CX - 5} ${CY - 72} Q ${CX - 18} ${CY - 128} ${CX - 44} ${CY - 138} M ${CX + 5} ${CY - 72} Q ${CX + 18} ${CY - 128} ${CX + 44} ${CY - 138}`} stroke="#44210d" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx={CX - 44} cy={CY - 138} r="7" fill="#44210d" /><circle cx={CX + 44} cy={CY - 138} r="7" fill="#44210d" />
            <rect x={CX - 15} y={CY - 56} width="30" height="160" rx="15" fill="#6b3a1a" stroke="#44210d" strokeWidth="3" />{[0, 1, 2, 3].map(q => <path key={q} d={`M ${CX - 13} ${CY - 10 + q * 26} H ${CX + 13}`} stroke="#44210d" strokeWidth="3" opacity="0.6" />)}
            <circle cx={CX} cy={CY - 66} r="23" fill="#7c4620" stroke="#44210d" strokeWidth="3" /><circle cx={CX - 8} cy={CY - 69} r="4" fill="#fff" /><circle cx={CX + 8} cy={CY - 69} r="4" fill="#fff" /><path d={`M ${CX - 8} ${CY - 57} Q ${CX} ${CY - 50} ${CX + 8} ${CY - 57}`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
            {spots.map((c, i) => c && <g key={i} transform={`translate(${CX - side * AT[i][0]} ${sy(i)})`}>{blob(c, 32)}</g>)}
            <path d="M 0 426 L 20 396 H 660 L 680 426 V 470 H 0 Z" fill="url(#bwWood)" /><path d="M 0 426 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" />
          </g>
          {spots.map((c, i) => c && <g key={i} id={'spot-' + i} transform={`translate(${sx(i)} ${sy(i)})`} style={{ pointerEvents: 'none' }}>{on[i] ? blob(on[i], 32) : <circle r="32" fill="#fff" fillOpacity="0.65" stroke="#7c2d12" strokeWidth="3" strokeDasharray="8 7" />}</g>)}
          {paint.map((c, i) => <g key={c} id={'paint-' + c} onPointerDown={e => grab(i, e)} transform={`translate(${px(i)} ${PY})`} style={{ cursor: 'grab', touchAction: 'none' }}>
            <circle r="48" fill="#fff" fillOpacity="0.001" /><ellipse cy="44" rx="46" ry="8" fill="#000" opacity="0.25" /><path d="M -42 -20 L -34 34 Q 0 48 34 34 L 42 -20 Z" fill="#f8fafc" stroke="#475569" strokeWidth="3" strokeLinejoin="round" /><path d="M -39 -2 L -36 20 Q 0 32 36 20 L 39 -2 Q 0 12 -39 -2 Z" fill={COL[c]} />
            <ellipse cy="-20" rx="42" ry="14" fill="#e2e8f0" stroke="#475569" strokeWidth="3" /><ellipse cy="-19" rx="35" ry="10" fill={COL[c]} /></g>)}
          {drag && <g transform={`translate(${drag.x} ${drag.y})`}>{blob(paint[drag.i], 32)}</g>}
        </g>
      </svg>
    </Panel>
  );
}
