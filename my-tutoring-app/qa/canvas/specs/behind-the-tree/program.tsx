function Display({ params, lumina }) {
  // Behind the tree (preschool, age 4): behind, between and in front. A garden with two big things in it. A friend waits on
  // a stump. The child drags the friend into the garden; it settles behind a thing (part of it hidden), in front of it
  // (covering part of it), between the two, or beside them. It can be moved again.
  // params.who: an emoji. params.left, params.right: 'tree' | 'house' | 'bush' | 'tent'. params.place: 'behind-left' |
  // 'front-left' | 'between' | 'behind-right' | 'front-right'.
  // It stands in the kit's Art.Scene (a meadow by day, no loose flowers); the friend hops and puffs dust wherever it lands.
  const W = 680, H = 460, X = { left: 250, right: 522 }, MID = 386;
  const left = params.left || 'tree', right = params.right || 'house';
  // Behind a thing the friend stands on the grass and looks out at its side, as far as that thing is wide.
  const SIDE = { tree: 66, house: 86, bush: 80, tent: 60 };
  const SPOT = { 'behind-left': [X.left + SIDE[left], 246], 'behind-right': [X.right + SIDE[right], 246], 'front-left': [X.left, 342], 'front-right': [X.right, 342], between: [MID, 276] };
  const SAY = { 'behind-left': `behind the ${left}`, 'behind-right': `behind the ${right}`, 'front-left': `in front of the ${left}`, 'front-right': `in front of the ${right}`, between: `between the ${left} and the ${right}` };
  const [at, setAt] = useState(null);
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState(0); // juice: one hop for every drop, wherever it lands
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(at === params.place); lumina.scene({ inTheGarden: [left, right], friendIs: at ? SAY[at] : 'on the stump' }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const down = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), moved = Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0); setDrag(null);
    if (moved < 12) return;
    setLands(k => k + 1);
    setAt(p.x < 150 ? null : Math.abs(p.x - MID) < 50 ? 'between' : `${p.y < 285 ? 'behind' : 'front'}-${p.x < MID ? 'left' : 'right'}`);
  };
  const pos = drag || (at ? { x: SPOT[at][0], y: SPOT[at][1] } : { x: 74, y: 330 });
  const friend = <g id="friend" onPointerDown={down} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${pos.x}px, ${pos.y}px)`, transition: drag ? 'none' : 'transform .3s ease-out' }}><circle r="46" fill="transparent" />{!(at && at.startsWith('behind')) && <Art.Shadow x={0} y={44} w={74} />}<Art.Bounce play={lands || null} kind="hop"><Drawn lift textAnchor="middle" dominantBaseline="central" fontSize="112">{params.who || '🐭'}</Drawn></Art.Bounce></g>;
  const dust = !drag && lands > 0 && <Art.Burst x={pos.x} y={pos.y + 40} kind="dust" play={lands} size={0.8} />;
  const L = { stroke: '#1e293b', strokeOpacity: 0.5, strokeWidth: 2.5, strokeLinejoin: 'round' };
  const big = k => ({
    tree: <Art.Tree x={0} y={2} s={1.02} kind="apple" sway={false} />,
    house: <Drawn textAnchor="middle" y="-43" fontSize="186">🏠</Drawn>,
    bush: <g><path d="M -86 0 Q -104 -50 -66 -74 Q -64 -124 -14 -122 Q 24 -150 56 -108 Q 98 -92 84 -44 Q 100 -14 80 0 Z" fill="#3f8f4a" {...L} /><path d="M -86 0 Q -104 -50 -66 -74 Q -64 -124 -14 -122 Q 24 -150 56 -108 Q 98 -92 84 -44 Q 100 -14 80 0 Z" fill={Art.fill.shade} /><path d="M -60 -62 Q -44 -102 -8 -100 M 24 -110 Q 58 -100 60 -66" fill="none" stroke="#86c98e" strokeWidth="7" strokeLinecap="round" />{[[-52, -36], [-8, -66], [40, -34], [10, -22]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={9 * Math.cos(a / 57.3)} cy={9 * Math.sin(a / 57.3)} r="6" fill="#f9a8d4" />)}<circle r="5" fill="#fde047" /></g>)}</g>,
    tent: <g><path d="M 0 -160 L 94 0 H -94 Z" fill="#f59e0b" {...L} /><path d="M 0 -160 L 94 0 H -94 Z" fill={Art.fill.shade} /><path d="M 0 -160 L 32 0 H -32 Z" fill="#7c2d12" {...L} /><path d="M 0 -160 L -32 0 H -56 Z" fill="#fbbf24" {...L} /><path d="M 0 -160 V -182 L 26 -173 L 0 -164" fill="#ef4444" {...L} /></g>,
  })[k];
  const thing = (k, x) => <g style={{ pointerEvents: 'none' }} transform={`translate(${x} 330)`}><Art.Shadow x={0} y={2} w={200} />{big(k)}</g>;
  const behind = !drag && at && at.startsWith('behind');

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={208} decor={false} sun={{ x: 628, y: 58 }}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={74} y={414} w={130} /><path d="M 26 372 L 22 410 Q 74 428 126 410 L 122 372 Z" fill="#92400e" {...L} /><path d="M 26 372 L 22 410 Q 74 428 126 410 L 122 372 Z" fill={Art.fill.cylinder} /><ellipse cx="74" cy="372" rx="48" ry="13" fill="#e0b07a" {...L} /><ellipse cx="74" cy="372" rx="26" ry="6" fill="none" stroke="#92400e" strokeWidth="2" /><ellipse cx="74" cy="372" rx="12" ry="3" fill="none" stroke="#92400e" strokeWidth="1.5" />
        </g>
        {behind && friend}{behind && dust}
        {thing(left, X.left)}{thing(right, X.right)}
        {!behind && friend}{!behind && dust}
        {Object.keys(SPOT).map(k => <rect key={k} id={'go-' + k} x={(k.endsWith('left') ? X.left : k.endsWith('right') ? X.right : MID) - 8} y={(k.startsWith('behind') ? 210 : SPOT[k][1]) - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
