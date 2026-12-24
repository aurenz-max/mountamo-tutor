function Display({ params, lumina }) {
  // Fence the lambs (ready for kindergarten): draw one line that goes all the way around some things and leaves others out.
  // Lambs and other animals stand in a field. The child draws the fence with a finger. The newest line is the fence; an older
  // one is gone. The kit's useDraw keeps the line, shapeOf says whether it closes and encloses says who is inside.
  // params.animals: up to 6 of [name, x, y], name 'lamb' | 'cow' | 'pig' | 'goat' | 'duck'. The lambs belong inside.
  const W = 680, H = 450, PIC = { lamb: '🐑', cow: '🐄', pig: '🐖', goat: '🐐', duck: '🦆' };
  const animals = (Array.isArray(params.animals) ? params.animals : [['lamb', 200, 250], ['lamb', 320, 250], ['cow', 540, 250]]).filter(a => Array.isArray(a) && PIC[a[0]]).slice(0, 6);
  const svgRef = useRef(null);
  const draw = useDraw({ svgRef, max: 2 });
  const line = draw.strokes[draw.strokes.length - 1] || null, closed = !!line && !draw.drawing && shapeOf(line).closed;
  const inside = animals.map(([, x, y]) => closed && encloses(line, { x, y }));
  useEffect(() => {
    lumina.goal(closed && animals.every(([k], i) => inside[i] === (k === 'lamb')));
    lumina.scene({ fence: !line ? 'no fence yet' : draw.drawing ? 'being drawn' : closed ? 'goes all the way around' : 'has an open gap', insideTheFence: animals.filter((_, i) => inside[i]).map(a => a[0]), outsideTheFence: animals.filter((_, i) => !inside[i]).map(a => a[0]) });
  }, [draw.strokes, draw.drawing]);
  // A post every so often along the line, as the finger goes.
  const posts = []; if (line) { let run = 30; line.forEach((p, i) => { if (i) run += Math.hypot(p.x - line[i - 1].x, p.y - line[i - 1].y); if (run >= 30) { posts.push(p); run = 0; } }); }
  return (
    <Panel>
      <svg ref={svgRef} id="field" {...draw.svg} viewBox={`0 0 ${W} ${H}`} style={{ ...draw.svg.style, width: '100%', height: 'auto', display: 'block', userSelect: 'none', cursor: 'pointer' }}>
        <defs><linearGradient id="flSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><linearGradient id="flGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#1a412c" /></linearGradient><clipPath id="flView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#flView)" style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#flSky)" /><path d="M 0 96 Q 150 50 320 84 T 680 70 V 450 H 0 Z" fill="#153423" /><path d="M 0 112 Q 340 92 680 112 V 450 H 0 Z" fill="url(#flGrass)" />
          <g transform="translate(590 38)"><path d="M -44 70 V 18 L 0 -14 L 44 18 V 70 Z" fill="#dc2626" stroke="#ff6e6e" strokeWidth="3" strokeLinejoin="round" /><path d="M -52 24 L 0 -16 L 52 24" stroke="#f8fafc" strokeWidth="8" fill="none" strokeLinejoin="round" /><rect x="-18" y="34" width="36" height="36" fill="#7f1d1d" stroke="#f8fafc" strokeWidth="3" /><path d="M -18 34 L 18 70 M 18 34 L -18 70" stroke="#f8fafc" strokeWidth="3" /></g>
          {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M ${20 + ((i * 137) % 640)} ${150 + ((i * 71) % 280)} l -4 -10 m 4 10 l 0 -13 m 0 13 l 5 -9`} stroke="#4d9a3a" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />)}
          {animals.map(([k, x, y], i) => <g key={i}><ellipse cx={x} cy={y + 32} rx="36" ry="7" fill="#000" opacity="0.18" /><Drawn x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="72">{PIC[k]}</Drawn></g>)}
          {line && <g><path d={draw.path(line)} fill="none" stroke="#78350f" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" /><path d={draw.path(line)} fill="none" stroke="#e0a866" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />{posts.map((p, i) => <rect key={i} x={p.x - 5} y={p.y - 20} width="10" height="30" rx="4" fill="#c98a4b" stroke="#ffb76e" strokeWidth="2" />)}</g>}
        </g>
        <rect id="field" x="10" y="10" width="660" height="430" fill="#fff" fillOpacity="0.001" />
      </svg>
    </Panel>
  );
}
