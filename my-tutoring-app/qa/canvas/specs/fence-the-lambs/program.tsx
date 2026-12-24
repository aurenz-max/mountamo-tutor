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
        <Art.Scene w={W} h={H} place="meadow" ground={112} sun={false} clouds={1} decor={false} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Tree x={60} y={116} s={0.42} /><Art.Tree x={128} y={112} s={0.34} kind="pine" /><Art.Tree x={496} y={113} s={0.36} />
          <g transform="translate(590 38)" strokeLinejoin="round"><Art.Shadow x={0} y={74} w={104} /><path d="M -44 74 V 18 L 0 -14 L 44 18 V 74 Z" fill="#a51d1d" />{[-33, -22, -11, 0, 11, 22, 33].map(x => <path key={x} d={`M ${x} 74 V ${-10 + Math.abs(x) * 0.72}`} stroke="#6d1212" strokeWidth="1.4" />)}<path d="M -44 74 V 18 L 0 -14 L 44 18 V 74 Z" fill={Art.fill.shade} stroke="#ff8f8f" strokeWidth="1.8" /><path d="M -54 26 L 0 -16 L 54 26 L 48 32 L 0 -5 L -48 32 Z" fill="#e2e8f0" /><path d="M -54 26 L 0 -16 L 54 26 L 48 32 L 0 -5 L -48 32 Z" fill={Art.fill.shade} /><rect x="-18" y="38" width="36" height="36" fill="#4c0f0f" stroke="#e2e8f0" strokeWidth="2.4" /><path d="M -18 38 L 18 74 M 18 38 L -18 74" stroke="#e2e8f0" strokeWidth="2.4" /><circle cy="16" r="6.5" fill="#fde68a" stroke="#e2e8f0" strokeWidth="2" /></g>
          {[[30, 180], [220, 160], [400, 152], [560, 190], [40, 300], [190, 330], [420, 250], [610, 320], [90, 428], [270, 440], [470, 436]].map(([x, y], i) => <Art.Grass key={i} x={x} y={y} w={52} seed={i + 2} />)}
          {animals.map(([k, x, y], i) => <g key={i}><Art.Shadow x={x} y={y + 32} w={72} /><Drawn x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="72">{PIC[k]}</Drawn></g>)}
          {line && <g><path d={draw.path(line)} fill="none" stroke="#78350f" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" /><path d={draw.path(line)} fill="none" stroke="#e0a866" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />{posts.map((p, i) => <rect key={i} x={p.x - 5} y={p.y - 20} width="10" height="30" rx="4" fill="#b0703a" /> )}{posts.map((p, i) => <rect key={'s' + i} x={p.x - 5} y={p.y - 20} width="10" height="30" rx="4" fill={Art.fill.cylinder} stroke="#ffc58a" strokeWidth="1.4" />)}</g>}
        </g>
        <rect id="field" x="10" y="10" width="660" height="430" fill="#fff" fillOpacity="0.001" />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
