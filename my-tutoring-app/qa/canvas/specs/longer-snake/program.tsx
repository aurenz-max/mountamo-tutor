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

  const COL = [{ name: 'green', a: '#4ade80', b: '#15803d' }, { name: 'orange', a: '#fdba74', b: '#c2410c' }, { name: 'purple', a: '#d8b4fe', b: '#7e22ce' }];
  const point = e => svgPoint(svgRef.current, e);
  const seat = i => (on[i] >= 0 ? { x: WALL + 8, y: ROW(on[i]) } : { x: 44 + (shift[i] || 0) * 44, y: GRASS(i) });
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e), s = seat(i); setDrag({ i, id: e.pointerId, dx: s.x - p.x, dy: s.y - p.y, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const r = p.y > ROW(n - 1) + 42 ? -1 : snakes.map((_, k) => k).reduce((a, k) => (Math.abs(p.y - ROW(k)) < Math.abs(p.y - ROW(a)) ? k : a), 0); setOn(o => o.map((v, j) => (j === i ? r : v === r && r >= 0 ? on[i] : v))); };

  const snake = i => {
    const held = drag && drag.i === i, s = held ? { x: drag.x + drag.dx, y: drag.y + drag.dy } : seat(i), len = snakes[i] * U, c = COL[i];
    const body = `M 10 0 ${Array.from({ length: snakes[i] }, (_, k) => `q ${U / 4 - 3} ${k % 2 ? 12 : -12} ${U / 2 - 5} 0 t ${U / 2 - 5} 0`).join(' ')}`;
    return <g key={i} id={'snake-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${s.x}px, ${s.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}>
      <rect x="-4" y="-33" width={len + 12} height="67" fill="transparent" /><path d={`M 4 14 H ${len - 8}`} stroke="#000" strokeOpacity="0.18" strokeWidth="12" strokeLinecap="round" />
      <path d={`M 2 0 Q ${len / 2} -5 ${len - 24} 0`} fill="none" stroke={c.b} strokeWidth="27" strokeLinecap="round" /><path d={`M 2 -1 Q ${len / 2} -6 ${len - 24} -1`} fill="none" stroke={c.a} strokeWidth="21" strokeLinecap="round" />
      {Array.from({ length: snakes[i] * 2 - 2 }, (_, k) => <path key={k} d={`M ${18 + k * 30} -10 l 9 8 l -9 8`} fill="none" stroke={c.b} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />)}
      <path d={`M ${len - 6} 4 h 16 l 7 -5 m -7 5 l 7 5`} stroke="#dc2626" strokeWidth="3" fill="none" strokeLinecap="round" /><ellipse cx={len - 18} cy="-2" rx="24" ry="19" fill={c.a} stroke={c.b} strokeWidth="3" />{[-9, 6].map(d => <g key={d}><circle cx={len - 12} cy={d - 1} r="5" fill="#fff" stroke="#1c1917" strokeWidth="1.5" /><circle cx={len - 10} cy={d - 1} r="2.4" fill="#1c1917" /></g>)}
    </g>;
  };
  const all = snakes.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="lnSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe3f7" /><stop offset="1" stopColor="#eaf7fd" /></linearGradient><linearGradient id="lnGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a9d489" /><stop offset="1" stopColor="#7ab158" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#lnSky)" /><path d={`M 0 250 Q 170 232 340 248 T ${W} 244 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#lnGrass)" />
          {/* the wall of stones and the poles */}
          {Array.from({ length: 5 }, (_, i) => <g key={i}><rect x={i % 2 ? 14 : 22} y={18 + i * 46} width="62" height="44" rx="9" fill={i % 2 ? '#a8a29e' : '#b8b2ac'} stroke="#57534e" strokeWidth="3" /></g>)}
          {all.map(r => <g key={r}><rect x={WALL} y={ROW(r) + 17} width="560" height="13" rx="6" fill="#c08a4e" stroke="#78350f" strokeWidth="2.5" /><rect x={WALL + 8} y={ROW(r) - 26} width="544" height="42" rx="12" fill="#fff" opacity="0.4" /></g>)}<rect x="632" y={ROW(0) - 34} width="14" height={ROW(n - 1) - ROW(0) + 100} rx="5" fill="#92400e" />
          {[[60, 452], [330, 456], [620, 300], [640, 446]].map(([x, y]) => <path key={x} d={`M ${x} ${y} l -5 -13 M ${x} ${y} v -16 M ${x} ${y} l 5 -13`} stroke="#4d7c35" strokeWidth="3" strokeLinecap="round" />)}
        </g>
        {all.map(r => <rect key={r} id={'pole-' + r} x="340" y={ROW(r) - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(snake)}{drag && snake(drag.i)}
      </svg>
    </Panel>
  );
}
