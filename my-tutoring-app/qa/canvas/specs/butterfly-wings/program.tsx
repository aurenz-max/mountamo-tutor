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
  const LOW = 'M 8 4 C 60 14 196 6 206 64 C 214 128 138 158 92 140 C 46 122 18 60 8 4 Z', TOP = 'M 8 -4 C 20 -80 110 -160 206 -156 C 262 -152 262 -66 220 -24 C 180 12 70 14 8 4 Z';
  const wing = s => <g key={s} transform={`translate(${CX} ${CY}) scale(${s} 1)`} strokeLinejoin="round">
    <path d={LOW} fill="#8a3d10" stroke="#ffb86e" strokeWidth="3" /><path d={LOW} fill="url(#bwLow)" transform="translate(9 5) scale(.925)" /><path d={LOW} fill={Art.fill.sheen} opacity="0.7" />
    <path d={TOP} fill="#8a3d10" stroke="#ffc98a" strokeWidth="3" /><path d={TOP} fill="url(#bwTop)" transform="translate(9 -5) scale(.93)" /><path d={TOP} fill={Art.fill.sheen} opacity="0.6" />
    <path d="M 20 -14 Q 90 -96 196 -138 M 26 -8 Q 120 -56 226 -66 M 22 12 Q 100 40 190 62 M 18 18 Q 62 84 112 130" stroke="#7c2d12" strokeOpacity="0.4" strokeWidth="3" fill="none" strokeLinecap="round" /></g>;
  const blob = (c, r) => <g style={{ pointerEvents: 'none' }}><circle cy="2" r={r + 1.5} fill="#431407" opacity="0.45" /><circle r={r} fill={COL[c]} /><circle r={r} fill={Art.fill.sheen} opacity="0.75" stroke={Art.line(COL[c])} strokeWidth="2.5" /></g>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="bwTop" cx="0.15" cy="0.85" r="1"><stop offset="0" stopColor="#ffd9a3" /><stop offset="0.6" stopColor="#f7b566" /><stop offset="1" stopColor="#e08a35" /></radialGradient><radialGradient id="bwLow" cx="0.1" cy="0.1" r="1"><stop offset="0" stopColor="#ffcb8a" /><stop offset="0.6" stopColor="#ee9a45" /><stop offset="1" stopColor="#cf7426" /></radialGradient>
          <linearGradient id="bwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="bwWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a411f" /><stop offset="1" stopColor="#4a301b" /></linearGradient>
          <clipPath id="bwView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={296} sun={false} clouds={0} decor={false} life={false}>
          <g style={{ pointerEvents: 'none' }}>
            
            {[[34, 352], [646, 350], [84, 380], [598, 380]].map(([x, y], i) => <Art.Flower key={x} x={x} y={y} s={1} color={i % 2 ? '#f472b6' : '#ffffff'} />)}
            {wing(-1)}{wing(1)}
            <path d={`M ${CX - 5} ${CY - 72} Q ${CX - 18} ${CY - 128} ${CX - 44} ${CY - 138} M ${CX + 5} ${CY - 72} Q ${CX + 18} ${CY - 128} ${CX + 44} ${CY - 138}`} stroke="#c98a5a" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx={CX - 44} cy={CY - 138} r="7" fill="#7c4620" stroke="#ffaa6e" strokeWidth="1.8" /><circle cx={CX + 44} cy={CY - 138} r="7" fill="#7c4620" stroke="#ffaa6e" strokeWidth="1.8" />
            <rect x={CX - 15} y={CY - 56} width="30" height="160" rx="15" fill="#7c4620" /><rect x={CX - 15} y={CY - 56} width="30" height="160" rx="15" fill={Art.fill.cylinder} stroke="#ffa76e" strokeWidth="2.4" />{[0, 1, 2, 3].map(q => <path key={q} d={`M ${CX - 13} ${CY - 10 + q * 26} H ${CX + 13}`} stroke="#44210d" strokeWidth="3" opacity="0.6" />)}
            <circle cx={CX} cy={CY - 66} r="23" fill="#8a5026" /><circle cx={CX} cy={CY - 66} r="23" fill={Art.fill.sheen} stroke="#ffaa6e" strokeWidth="2.4" /><circle cx={CX - 8} cy={CY - 69} r="4" fill="#fff" /><circle cx={CX + 8} cy={CY - 69} r="4" fill="#fff" /><path d={`M ${CX - 8} ${CY - 57} Q ${CX} ${CY - 50} ${CX + 8} ${CY - 57}`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
            {spots.map((c, i) => c && <g key={i} transform={`translate(${CX - side * AT[i][0]} ${sy(i)})`}>{blob(c, 32)}</g>)}
            <path d="M 0 426 L 20 396 H 660 L 680 426 V 470 H 0 Z" fill={Art.fill.wood} /><path d="M 0 426 L 20 396 H 660 L 680 426" fill="#fff" fillOpacity="0.07" stroke="#e0a26a" strokeWidth="1.8" /><path d="M 0 426 H 680" stroke="#e0a26a" strokeWidth="2" opacity="0.7" /><path d="M 60 410 H 230 M 300 416 H 470 M 520 406 H 640 M 40 446 H 200 M 380 450 H 620" stroke="#e0a26a" strokeOpacity="0.25" strokeWidth="1.6" />
          </g>
          {spots.map((c, i) => c && <g key={i} id={'spot-' + i} transform={`translate(${sx(i)} ${sy(i)})`} style={{ pointerEvents: 'none' }}>{on[i] ? blob(on[i], 32) : <circle r="32" fill="#fff" fillOpacity="0.5" stroke="#fff7ed" strokeWidth="3" strokeDasharray="8 7" />}</g>)}
          {paint.map((c, i) => <g key={c} id={'paint-' + c} onPointerDown={e => grab(i, e)} transform={`translate(${px(i)} ${PY})`} style={{ cursor: 'grab', touchAction: 'none' }}>
            <circle r="48" fill="#fff" fillOpacity="0.001" /><Art.Shadow x={0} y={42} w={84} h={9} /><path d="M -42 -20 L -34 34 Q 0 48 34 34 L 42 -20 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" strokeLinejoin="round" /><path d="M -39 -2 L -36 20 Q 0 32 36 20 L 39 -2 Q 0 12 -39 -2 Z" fill={COL[c]} /><path d="M -42 -20 L -34 34 Q 0 48 34 34 L 42 -20 Z" fill={Art.fill.cylinder} />
            <ellipse cy="-20" rx="42" ry="14" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="3" /><ellipse cy="-19" rx="35" ry="10" fill={COL[c]} /></g>)}
          {drag && <g transform={`translate(${drag.x} ${drag.y})`}>{blob(paint[drag.i], 32)}</g>}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
