function Display({ params, lumina }) {
  // Bunny maze (preschool, age 4): look ahead and find a way. A garden of hedges has one way to the carrot and ways that
  // end. The child drags the bunny along the path; it hops from square to square behind the finger and never goes through
  // a hedge. A way that ends just ends, and the bunny comes back the same way. A sleeping fox sends it back to the start.
  // params.map: four rows of six letters: '#' hedge, '.' path, 'B' bunny, 'C' carrot, 'F' fox.
  // It lies on the kit's Art.Scene lawn (seen from above, no loose flowers); the bunny hops and puffs dust on every square.
  const W = 680, H = 464, C = 108, OX = 16, OY = 16;
  const map = (Array.isArray(params.map) && params.map.length === 4 ? params.map : ['B...##', '#.#.##', '#.#..C', '#..###']);
  const find = ch => { for (let r = 0; r < 4; r++) { const c = map[r].indexOf(ch); if (c >= 0) return { r, c }; } return null; };
  const start = find('B') || { r: 0, c: 0 }, carrot = find('C') || { r: 2, c: 5 }, fox = find('F');
  const open = (r, c) => r >= 0 && r < 4 && c >= 0 && c < 6 && map[r][c] !== '#';
  const [at, setAt] = useState(start);
  const [trail, setTrail] = useState([start]);
  const [back, setBack] = useState(0);
  const [hops, setHops] = useState(0); // juice: every square the bunny lands on, on any way
  const pos = useRef(start), holding = useRef(null);
  const svgRef = useRef(null);
  const mid = p => ({ x: OX + p.c * C + C / 2, y: OY + p.r * C + C / 2 });

  useEffect(() => { lumina.goal(at.r === carrot.r && at.c === carrot.c); const ways = [[-1, 0, 'up'], [1, 0, 'down'], [0, -1, 'left'], [0, 1, 'right']].filter(([r, c]) => open(at.r + r, at.c + c)).map(w => w[2]); lumina.scene({ bunny: `row ${at.r + 1}, square ${at.c + 1} of 6`, carrot: `row ${carrot.r + 1}, square ${carrot.c + 1}`, waysOnFromHere: ways, ...(fox ? { timesTheFoxSentBunnyBack: back } : {}) }); }, [at, back]);

  const go = p => { pos.current = p; setAt(p); setHops(h => h + 1); setTrail(t => [...t.slice(-40), p]); };
  const grab = e => { if (holding.current !== null) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); holding.current = e.pointerId; };
  const move = e => {
    if (holding.current !== e.pointerId) return;
    const q = svgPoint(svgRef.current, e);
    for (let k = 0; k < 8; k++) {
      const p = pos.current, m = mid(p), dx = q.x - m.x, dy = q.y - m.y, sx = { r: p.r, c: p.c + Math.sign(dx) }, sy = { r: p.r + Math.sign(dy), c: p.c };
      const tries = (Math.abs(dx) > Math.abs(dy) ? [[Math.abs(dx), sx], [Math.abs(dy), sy]] : [[Math.abs(dy), sy], [Math.abs(dx), sx]]).filter(([d, s]) => d > C * 0.56 && open(s.r, s.c));
      if (!tries.length) return;
      const s = tries[0][1];
      if (fox && s.r === fox.r && s.c === fox.c) { holding.current = null; lumina.event('wrong-try', 'the bunny hopped into the fox'); setBack(b => b + 1); setHops(h => h + 1); pos.current = start; setAt(start); setTrail([start]); return; }
      go(s);
    }
  };
  const up = e => { if (holding.current === e.pointerId) holding.current = null; };
  const b = mid(at), k = mid(carrot), cells = [0, 1, 2, 3].flatMap(r => [0, 1, 2, 3, 4, 5].map(c => ({ r, c })));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="bmPath" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a5230" /><stop offset="1" stopColor="#5a3b22" /></linearGradient><radialGradient id="bmBush" cx="0.38" cy="0.3" r="0.8"><stop offset="0" stopColor="#7ccb5e" /><stop offset="1" stopColor="#2f7d35" /></radialGradient></defs>
        <Art.Scene w={W} h={H} place="lawn" decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          <g fill="url(#bmPath)">{cells.filter(p => open(p.r, p.c)).map(p => <rect key={p.r + '-' + p.c} x={OX + p.c * C - 1} y={OY + p.r * C - 1} width={C + 2} height={C + 2} rx="3" />)}</g>
          <g>{cells.filter(p => open(p.r, p.c)).map(p => <g key={p.r + '-' + p.c} transform={`translate(${OX + p.c * C} ${OY + p.r * C})`}><ellipse cx={34 + (p.c * 31 + p.r * 17) % 40} cy={30 + (p.c * 13 + p.r * 29) % 44} rx="26" ry="12" fill="#b98a5a" opacity="0.16" />{[[18, 22], [80, 40], [40, 88], [92, 84]].map(([x, y], i) => <ellipse key={i} cx={(x + p.c * 23 + p.r * 11) % 96 + 6} cy={(y + p.r * 19) % 92 + 8} rx={3 + i % 2 * 1.6} ry="2.2" fill="#c9a27a" opacity="0.4" />)}</g>)}</g>
          {trail.slice(0, -1).map((p, i) => { const m = mid(p); return <g key={i} opacity="0.45" fill="#a5763a"><ellipse cx={m.x - 8} cy={m.y + 20} rx="5" ry="9" /><ellipse cx={m.x + 8} cy={m.y + 20} rx="5" ry="9" /></g>; })}
          {cells.filter(p => !open(p.r, p.c)).map(p => <g key={p.r + '-' + p.c} transform={`translate(${OX + p.c * C} ${OY + p.r * C})`}><rect x="0" y="4" width={C} height={C + 2} rx="16" fill="#0c2f22" opacity="0.8" /><Art.Bush x={36} y={58} s={0.72} /><Art.Bush x={78} y={62} s={0.68} /><Art.Bush x={54} y={104} s={1.06} /></g>)}
          <Art.Shadow x={k.x} y={k.y + 34} w={70} /><Drawn x={k.x} y={k.y} textAnchor="middle" dominantBaseline="central" fontSize="76">🥕</Drawn>
          {fox && <g transform={`translate(${mid(fox).x} ${mid(fox).y})`}><Art.Shadow x={0} y={32} w={90} /><path d="M 10 30 Q 56 34 44 -8 Q 34 8 14 4 Z" fill="#fff7ed" stroke="#cbd5e1" strokeWidth="3" /><ellipse cx="6" cy="14" rx="36" ry="21" fill="#e06a1a" /><ellipse cx="6" cy="14" rx="36" ry="21" fill={Art.fill.sheen} stroke="#ffa96e" strokeWidth="2" /><path d="M -46 -18 L -42 -44 L -24 -28 H -8 L 8 -44 L 10 -16 Q 4 12 -18 20 Q -42 12 -46 -18 Z" fill="#ee7a24" /><path d="M -46 -18 L -42 -44 L -24 -28 H -8 L 8 -44 L 10 -16 Q 4 12 -18 20 Q -42 12 -46 -18 Z" fill={Art.fill.sheen} stroke="#ffa96e" strokeWidth="2" strokeLinejoin="round" /><path d="M -39 -26 L -38 -36 L -30 -28 Z M 3 -26 L 4 -36 L -4 -28 Z" fill="#7c2d12" /><path d="M -40 -2 Q -18 6 4 -2 Q -2 14 -18 20 Q -34 14 -40 -2 Z" fill="#fff7ed" /><path d="M -36 -10 q 6 6 12 0 M -12 -10 q 6 6 12 0" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" /><circle cx="-18" cy="10" r="4.5" fill="#1c1917" /><path d="M 18 -34 h 11 l -11 11 h 11" fill="none" stroke="#c7d2fe" strokeWidth="4" strokeLinecap="round" /></g>}
        </g>
        {cells.filter(p => open(p.r, p.c)).map(p => <rect key={p.r + '-' + p.c} id={`sq-${p.r}-${p.c}`} x={mid(p).x - 8} y={mid(p).y - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="bunny" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${b.x}px, ${b.y}px)`, transition: 'transform .16s ease-out' }}><circle r="50" fill="transparent" /><Art.Shadow x={0} y={40} w={62} /><Art.Bounce play={hops || null} kind="hop"><Drawn x={0} y={2} textAnchor="middle" dominantBaseline="middle" fontSize="88" lift>🐇</Drawn></Art.Bounce></g>
        {hops > 0 && <Art.Burst x={b.x} y={b.y + 36} kind="dust" play={hops} size={0.6} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
