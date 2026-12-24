function Display({ params, lumina }) {
  // Give the same (preschool, age 4): the same number as that one. Bear has some treats on a plate and Bunny has none, or
  // a different number. The child drags treats from the tray to Bunny's plate, or back, until there are as many on both.
  // Bear's treats lie in another arrangement, so the plates do not have to look alike. Bear's plate stays as it is.
  // params.bear: 1-5. params.bunny: how many Bunny starts with, 0-5. params.treat: an emoji. params.lay: how Bear's
  // treats lie, 'row' | 'ring' | 'heap'. There are six treats besides Bear's.
  // It stands in the kit's Art.Scene (a room); every treat put down squashes and puffs a little dust, wherever it goes.
  const W = 680, H = 460, N = 6, bear = Math.max(1, Math.min(5, Number(params.bear) || 2)), treat = params.treat || '🍪';
  const [on, setOn] = useState(() => Array.from({ length: N }, (_, i) => i < Math.max(0, Math.min(5, Number(params.bunny) || 0))));
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0, i: -1 });
  const svgRef = useRef(null), count = on.filter(Boolean).length;
  const BX = 174, UX = 506, PY = 258;

  useEffect(() => { lumina.goal(count === bear); lumina.scene({ bearHas: bear, bunnyHas: count, onTheTray: N - count }); }, [on]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const to = p.y < 346 && p.x > 340; setLand(l => ({ n: l.n + 1, x: p.x, y: p.y + 20, i })); setOn(a => a.map((v, j) => (j === i ? to : v))); };
  const LAY = { row: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]].slice(0, bear).map(([k]) => [(k - (bear - 1) / 2) * 50, 0]), ring: Array.from({ length: bear }, (_, k) => [Math.cos(k / bear * 6.283 - 1.57) * 62, Math.sin(k / bear * 6.283 - 1.57) * 26]), heap: [[-30, 10], [30, 10], [0, -20], [-62, -14], [62, -14]].slice(0, bear) };
  const seat = k => ({ x: UX + (k % 3 - 1) * 62, y: PY + (k < 3 ? -17 : 23) });
  const spot = i => (on[i] ? seat(on.slice(0, i).filter(Boolean).length) : { x: 115 + i * 90, y: 404 });
  const one = i => { const held = drag && drag.i === i, p = held ? drag : spot(i); return <g key={i} id={'treat-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><circle r="34" fill="transparent" /><Art.Bounce play={land.i === i ? land.n : 0} kind="squash"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="46">{treat}</Drawn></Art.Bounce></g>; };
  const face = kind => <g strokeWidth="3.5" stroke={kind === 'bear' ? '#ffc58a' : '#a9c4ff'}>{[-1, 1].map(s => (kind === 'bear' ? <g key={s}><circle cx={s * 48} cy="-44" r="21" fill="#c98a4b" /><circle cx={s * 48} cy="-44" r="10" fill="#f3d9b1" stroke="none" /></g> : <g key={s} transform={`translate(${s * 25} -46) rotate(${s * 9})`}><ellipse cy="-20" rx="14" ry="36" fill="#eef1f6" /><ellipse cy="-18" rx="6" ry="24" fill="#f9c6d8" stroke="none" /></g>))}<path d="M -74 96 Q -70 42 0 42 Q 70 42 74 96 Z" fill={kind === 'bear' ? '#4f86c6' : '#e0719c'} stroke={kind === 'bear' ? '#1e3a8a' : '#9d174d'} /><ellipse rx="66" ry="56" fill={kind === 'bear' ? '#c98a4b' : '#eef1f6'} /><ellipse cy="20" rx="30" ry="22" fill={kind === 'bear' ? '#f3d9b1' : '#fff'} stroke="none" />{[-25, 25].map(x => <g key={x} stroke="none"><circle cx={x} cy="-6" r="7.5" fill="#1c1917" /><circle cx={x + 2.5} cy="-9" r="2.6" fill="#fff" /></g>)}<ellipse cy="11" rx="8.5" ry="6" fill={kind === 'bear' ? '#1c1917' : '#e87ba4'} stroke="none" /><path d="M -12 24 Q 0 34 12 24" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" /></g>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
                <Art.Scene w={W} h={H} place="room" ground={210} window={{ x: 280, y: 70, w: 120, h: 92 }} wall="#fbe3b5">
        <g style={{ pointerEvents: 'none' }}><path d="M 0 22 Q 85 62 170 22 T 340 22 T 510 22 T 680 22" fill="none" stroke="#94a3b8" strokeWidth="3" />{[42, 85, 128, 212, 255, 298, 382, 425, 468, 552, 595, 638].map((x, i) => <path key={x} d={`M ${x - 12} 36 H ${x + 12} L ${x} 60 Z`} fill={['#f87171', '#60a5fa', '#4ade80', '#fbbf24'][i % 4]} />)}
          <g transform={`translate(${BX} 126)`}>{face('bear')}</g><g transform={`translate(${UX} 126)`}>{face('bunny')}</g>
          <path d={`M 0 204 H ${W} V ${H} H 0 Z`} fill={Art.fill.woodLight} /><path d={`M 0 204 H ${W}`} stroke="#6b3d1a" strokeWidth="5" /><path d="M 30 342 H 650" stroke="#6b3d1a" strokeWidth="3" opacity="0.35" />
          {[[BX, '#bcd6f5', '#3b6ea8'], [UX, '#f9cbdc', '#b0446f']].map(([x, c, d]) => <g key={x}><ellipse cx={x} cy={PY + 18} rx="138" ry="56" fill="#000" opacity="0.2" /><ellipse cx={x} cy={PY + 6} rx="136" ry="58" fill={c} stroke={Art.line(c)} strokeWidth="4" /><ellipse cx={x} cy={PY + 6} rx="136" ry="58" fill={Art.fill.sheen} opacity="0.5" /><ellipse cx={x} cy={PY + 3} rx="110" ry="44" fill="#fff" /></g>)}
          <rect x="60" y="362" width="560" height="84" rx="22" fill="#000" opacity="0.2" /><rect x="60" y="356" width="560" height="84" rx="22" fill="#8fd0b8" stroke="#6effc9" strokeWidth="4" /><rect x="74" y="368" width="532" height="60" rx="16" fill="#c9eedf" />
          {LAY[params.lay in LAY ? params.lay : 'row'].map(([x, y], i) => <Drawn key={i} x={BX + x} y={PY + 3 + y} textAnchor="middle" dominantBaseline="central" fontSize="46">{treat}</Drawn>)}
        </g>
        <rect id="plate" x={UX - 8} y={PY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} /><rect id="tray" x="332" y="396" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {on.map((_, i) => i).filter(i => !drag || drag.i !== i).map(one)}{drag && one(drag.i)}
        <Art.Burst x={land.x} y={land.y} kind="dust" size={0.6} play={land.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
