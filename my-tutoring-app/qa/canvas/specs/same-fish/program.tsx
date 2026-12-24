function Display({ params, lumina }) {
  // Same fish (preschool, age 3): just the same in colour, size and marks. One fish swims at the top; two or three swim
  // below. The child drags the top fish to one of them and the two swim nose to nose, the same for every fish. It can be
  // taken to another. params.fish: { colour, big, marks }. params.others: 2-3 of the same, left to right; one equals it.
  // marks: 'plain' | 'stripes' | 'spots'.
  // It stands in the kit's Art.Scene, with the sea drawn over it (the kit has no place under water); the fish below bob
  // gently, and the swimming fish lands with a wobble and a pop of bubbles wherever it is put.
  const W = 680, H = 460;
  const COL = { orange: ['#fb923c', '#9a3412'], blue: ['#60a5fa', '#1e3a8a'], yellow: ['#fde047', '#a16207'], pink: ['#f9a8d4', '#9d174d'] };
  const fish = params.fish || { colour: 'orange', big: true, marks: 'plain' }, others = (Array.isArray(params.others) && params.others.length ? params.others : [fish]).slice(0, 3);
  const same = f => f.colour === fish.colour && !!f.big === !!fish.big && f.marks === fish.marks;
  const [by, setBy] = useState(-1);
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState(0); // how many times the fish was put down, for the juice
  const svgRef = useRef(null);
  const name = f => `${f.big ? 'big' : 'small'} ${f.colour} fish${f.marks === 'plain' ? '' : ' with ' + f.marks}`;
  const X = i => W / 2 + (i - (others.length - 1) / 2) * 214, OY = 366;

  useEffect(() => { lumina.goal(by >= 0 && same(others[by])); lumina.scene({ swimmingFish: name(fish), fishBelow: others.map(name), itSwamTo: by < 0 ? 'nobody yet' : name(others[by]) }); }, [by]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setBy(p.y < 190 ? -1 : others.map((_, i) => i).reduce((a, i) => (Math.abs(p.x - X(i)) < Math.abs(p.x - X(a)) ? i : a), 0)); setLand(n => n + 1); };

  const BODY = 'M 62 0 Q 34 -44 -14 -38 Q -36 -34 -50 -8 Q -50 0 -50 8 Q -36 34 -14 38 Q 34 44 62 0 Z';
  const draw = (f, k) => { const [c, d] = COL[f.colour] || COL.orange; return <g transform={`scale(${f.big ? 1.12 : 0.66})`}>
    <path d="M -42 0 L -86 -34 Q -74 0 -86 34 Z" fill={c} stroke={Art.line(c)} strokeWidth="4" strokeLinejoin="round" /><path d="M -18 -36 Q 0 -66 26 -34 Z M -12 36 Q 2 58 18 35 Z" fill={c} stroke={Art.line(c)} strokeWidth="4" strokeLinejoin="round" /><path d={BODY} fill={c} />
    <clipPath id={'sfB' + k}><path d={BODY} /></clipPath><g clipPath={`url(#sfB${k})`}>{f.marks === 'stripes' && [-28, -2, 24].map(x => <path key={x} d={`M ${x} -50 Q ${x + 12} 0 ${x} 50`} fill="none" stroke="#fff" strokeWidth="11" />)}{f.marks === 'spots' && [[-30, -8], [-14, 18], [-8, -20], [10, 4], [20, -24], [24, 24]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill="#fff" />)}</g>
    <path d={BODY} fill="url(#sfShade)" stroke={d} strokeWidth="4" strokeLinejoin="round" /><circle cx="38" cy="-10" r="9" fill="#fff" stroke="#cbd5e1" strokeWidth="2" /><circle cx="40" cy="-10" r="4.5" fill="#1c1917" /><path d="M 44 13 Q 36 17 30 12" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" /></g>; };
  const p = drag || (by < 0 ? { x: 340, y: 96 } : { x: X(by), y: OY - 112 });

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="sfSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#256e7f" /><stop offset="1" stopColor="#143145" /></linearGradient><linearGradient id="sfShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.18" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="beach" ground={426} sun={false} clouds={0} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the sea over the kit's beach: water, light from above, sand, weed and bubbles */}
          <rect width={W} height={H} fill="url(#sfSea)" /><Art.Glow x={340} y={-40} r={300} color="#e0f7ff" />{[[80, 170], [300, 380], [520, 600]].map(([a, b]) => <path key={a} d={`M ${a} 0 H ${a + 50} L ${b + 50} 430 H ${b - 30} Z`} fill="#fff" opacity="0.08" />)}<path d="M 0 0 H 680 V 18 Q 637 30 595 18 T 510 18 T 425 18 T 340 18 T 255 18 T 170 18 T 85 18 T 0 18 Z" fill="#dff7fd" opacity="0.8" />
          <path d={`M 0 428 Q 170 412 340 426 T ${W} 422 V ${H} H 0 Z`} fill="#68401e" /><path d={`M 0 428 Q 170 412 340 426 T ${W} 422 V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.5" />{[[26, 430], [232, 430], [448, 430], [650, 428]].map(([x, y], i) => <Art.Sway key={x} deg={6} s={3 + i * 0.5}><path d={`M ${x} ${y} q -22 -46 2 -${86 + (i % 2) * 24} q 24 44 -2 ${86 + (i % 2) * 24}`} fill="#2f9e6e" stroke="#6effc0" strokeWidth="2" opacity="0.85" /></Art.Sway>)}
          {[[84, 190], [70, 160], [96, 138], [604, 170], [590, 142], [470, 60], [210, 74]].map(([x, y], i) => <Art.Float key={x} amp={6} s={2.4 + (i % 3) * 0.5} delay={-i * 0.4}><circle cx={x} cy={y} r={5 + (i % 3) * 3} fill="#fff" fillOpacity="0.15" stroke="#f0fbff" strokeWidth="3" /></Art.Float>)}
          {others.map((f, i) => <Art.Float key={i} amp={4} s={3 + i * 0.4} delay={-i * 0.8}><g transform={`translate(${X(i)} ${OY}) scale(-1 1)`}>{draw(f, i)}</g></Art.Float>)}
        </g>
        {others.map((_, i) => <rect key={i} id={'fish-' + i} x={X(i) - 8} y={OY - 60} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        <g id="swimmer" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: drag ? 'none' : 'transform .4s ease-out' }}><rect x="-90" y="-52" width="172" height="104" fill="transparent" /><Art.Bounce play={land} kind="wobble">{draw(fish, 'me')}</Art.Bounce></g>
        <Art.Burst x={p.x} y={p.y - 30} kind="pop" color="#e0f7ff" play={land || null} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
