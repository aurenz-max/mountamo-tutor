function Display({ params, lumina }) {
  // Longer snake (ready for kindergarten): longer and shorter, with the ends lined up. Two or three snakes lie about in the
  // grass, none starting at the same place. Above is a rack of poles against a wall. The child drags a snake onto a pole;
  // its tail goes to the wall, so the heads show which is longer. Snakes can be moved and swapped.
  // params.snakes: lengths in units of 60, in the order they lie in the grass, all different. params.shift: how far right
  // each starts, 0-3. params.top: 'longest' | 'shortest', which one belongs on the top pole.
  const W = 680, H = 470, U = 60, WALL = 84;
  const snakes = (Array.isArray(params.snakes) && params.snakes.length > 1 ? params.snakes : [4, 6]).slice(0, 3).map(v => Math.max(2, Math.min(8, Number(v) || 3)));
  const shift = params.shift || [0, 1, 2], n = snakes.length;
  const order = snakes.map((_, i) => i).sort((a, b) => (params.top === 'shortest' ? snakes[a] - snakes[b] : snakes[b] - snakes[a]));
  const ROW = r => 62 + r * 62 + (n === 2 ? 20 : 0), GRASS = i => 290 + i * 62 + (n === 2 ? 24 : 0);
  const [on, setOn] = useState(() => snakes.map(() => -1)); // which pole each snake lies on
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(order.every((i, r) => on[i] === r)); lumina.scene({ polesFromTheTop: snakes.map((_, r) => { const i = on.indexOf(r); return i < 0 ? 'empty' : COL[i].name + ' snake'; }), inTheGrass: snakes.map((_, i) => i).filter(i => on[i] < 0).map(i => COL[i].name + ' snake') }); }, [on]);

  const COL = [{ name: 'green', a: '#34c46a', b: '#0f6b32', l: '#a7f3c0' }, { name: 'orange', a: '#f79a45', b: '#b23c0a', l: '#ffd7ac' }, { name: 'purple', a: '#b57bf0', b: '#6420ad', l: '#e9d5ff' }];
  const point = e => svgPoint(svgRef.current, e);
  const seat = i => (on[i] >= 0 ? { x: WALL + 8, y: ROW(on[i]) } : { x: 44 + (shift[i] || 0) * 44, y: GRASS(i) });
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e), s = seat(i); setDrag({ i, id: e.pointerId, dx: s.x - p.x, dy: s.y - p.y, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const r = p.y > ROW(n - 1) + 42 ? -1 : snakes.map((_, k) => k).reduce((a, k) => (Math.abs(p.y - ROW(k)) < Math.abs(p.y - ROW(a)) ? k : a), 0); setOn(o => o.map((v, j) => (j === i ? r : v === r && r >= 0 ? on[i] : v))); };

  const snake = i => {
    const held = drag && drag.i === i, s = held ? { x: drag.x + drag.dx, y: drag.y + drag.dy } : seat(i), len = snakes[i] * U, c = COL[i];
    const shape = `M -11 1 Q 12 -14 44 -15 L ${len - 24} -14 V 13 L 44 12 Q 12 12 -11 1 Z`;
    return <g key={i} id={'snake-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${s.x}px, ${s.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}>
      <rect x="-4" y="-33" width={len + 12} height="67" fill="transparent" /><Art.Shadow x={len / 2} y={14} w={len} h={7} />
      <path d={shape} fill={c.a} />{Array.from({ length: snakes[i] * 2 - 2 }, (_, k) => <g key={k} transform={`translate(${21 + k * 30} -1)`}><path d="M -11 0 L 0 -9.5 L 11 0 L 0 9.5 Z" fill={c.b} /><path d="M -5 0 L 0 -4.5 L 5 0 L 0 4.500 Z" fill={c.l} opacity="0.85" /></g>)}<path d={shape} fill={Art.fill.shade} stroke={c.l} strokeWidth="1.8" strokeLinejoin="round" />
      <path d={`M ${len - 6} 4 h 16 l 7 -5 m -7 5 l 7 5`} stroke="#f43f5e" strokeWidth="3" fill="none" strokeLinecap="round" /><ellipse cx={len - 18} cy="-2" rx="24" ry="19" fill={c.a} /><path d={`M ${len - 36} -8 q 8 6 0 13`} fill="none" stroke={c.b} strokeWidth="4" strokeLinecap="round" /><ellipse cx={len - 18} cy="-2" rx="24" ry="19" fill={Art.fill.sheen} stroke={c.l} strokeWidth="1.8" />{[-9, 6].map(d => <g key={d}><circle cx={len - 12} cy={d - 1} r="5.2" fill="#fef9c3" /><ellipse cx={len - 11} cy={d - 1} rx="3.4" ry="2.2" fill="#1c1917" /><circle cx={len - 13} cy={d - 2.4} r="1.1" fill="#fff" /></g>)}
    </g>;
  };
  const all = snakes.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="lnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><linearGradient id="lnGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#1a412c" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={250} sun={false} clouds={0} decor={false} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the wall of stones and the poles */}
          {Array.from({ length: 5 }, (_, i) => <g key={i}><rect x={i % 2 ? 14 : 22} y={18 + i * 46} width="62" height="44" rx="9" fill={i % 2 ? '#7d7b86' : '#8b8994'} /><rect x={i % 2 ? 14 : 22} y={18 + i * 46} width="62" height="44" rx="9" fill={Art.fill.sheen} opacity="0.8" stroke="#d6d3df" strokeWidth="1.8" />{[[12, 14], [40, 30], [24, 34], [48, 12]].map(([x, y]) => <ellipse key={x} cx={(i % 2 ? 14 : 22) + x} cy={18 + i * 46 + y} rx="4" ry="2.4" fill="#3f3d4a" opacity="0.45" />)}</g>)}
          {all.map(r => <g key={r}><rect x={WALL} y={ROW(r) + 17} width="560" height="13" rx="6" fill="#a86a30" /><rect x={WALL} y={ROW(r) + 17} width="560" height="13" rx="6" fill={Art.fill.shade} stroke="#ffc58a" strokeWidth="1.6" /><rect x={WALL + 8} y={ROW(r) - 26} width="544" height="42" rx="12" fill="#60a5fa" fillOpacity="0.12" stroke="#8fb4e8" strokeOpacity="0.5" strokeWidth="1.4" /></g>)}<rect x="632" y={ROW(0) - 34} width="14" height={ROW(n - 1) - ROW(0) + 100} rx="5" fill="#8a4a1c" /><rect x="632" y={ROW(0) - 34} width="14" height={ROW(n - 1) - ROW(0) + 100} rx="5" fill={Art.fill.cylinder} stroke="#ffc58a" strokeWidth="1.6" />
          {[[50, 452], [320, 458], [604, 300], [620, 446], [180, 462]].map(([x, y], i) => <Art.Grass key={x} x={x} y={y} w={46} seed={i + 3} />)}
        </g>
        {all.map(r => <rect key={r} id={'pole-' + r} x="340" y={ROW(r) - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(snake)}{drag && snake(drag.i)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
