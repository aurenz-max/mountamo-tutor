function Display({ params, lumina }) {
  // Party flags (ready for kindergarten): a pattern whose repeating part is longer than two, with an empty place at the end or
  // in the middle. The child hangs the flag that keeps it going. Every flag colour has its own mark too.
  // params.line: 6-8 of 'r','b','y','g','p', and '_' for an empty place. params.need: the flags for the empty places, in order.
  // params.box: the flags on the table.
  const W = 680, H = 430, KIND = { r: ['red', '#ef4444', '#991b1b'], b: ['blue', '#3b82f6', '#1e3a8a'], y: ['yellow', '#facc15', '#a16207'], g: ['green', '#22c55e', '#14532d'], p: ['purple', '#a855f7', '#581c87'] };
  const line = (Array.isArray(params.line) ? params.line : ['r', 'r', 'b', 'r', 'r', '_']).slice(0, 8), need = Array.isArray(params.need) ? params.need : ['b'], box = (Array.isArray(params.box) ? params.box : ['r', 'b', 'y']).filter(k => KIND[k]).slice(0, 4);
  const svgRef = useRef(null), gaps = line.map((k, i) => (k === '_' ? i : -1)).filter(i => i >= 0);
  const fx = i => 340 + (i - (line.length - 1) / 2) * 82, fy = i => 92 + 26 * Math.sin(((i + 0.5) / line.length) * Math.PI);
  const zones = Object.fromEntries(gaps.map(i => ['gap-' + i, { x: fx(i) - 38, y: fy(i) - 10, w: 76, h: 110 }]));
  const dnd = useDragDrop({ svgRef, zones, reach: 44 }), ids = box.map((_, i) => 'flag-' + i);
  const hung = g => { const l = dnd.inZone('gap-' + g); return l.length ? box[ids.indexOf(l[l.length - 1])] : null; };
  useEffect(() => { lumina.goal(gaps.every((g, k) => hung(g) === need[k])); lumina.scene({ flagsOnTheString: line.map((k, i) => (KIND[k] ? KIND[k][0] : hung(i) ? KIND[hung(i)][0] + ' (hung by the child)' : 'empty place')), flagsOnTheTable: ids.filter(id => !dnd.at[id]).map(id => KIND[box[ids.indexOf(id)]][0]) }); }, [dnd.at]);
  const mark = k => ({ r: <circle cy="36" r="12" fill="#fff" />, b: <path d="M -13 24 H 13 V 48 H -13 Z" fill="#fff" />, y: <path d="M 0 22 L 14 48 H -14 Z" fill="#fff" />, g: <path d="M -14 30 H 14 M -11 44 H 11" stroke="#fff" strokeWidth="7" strokeLinecap="round" />, p: <path d="M 0 20 L 4 31 H 16 L 6 38 L 10 50 L 0 43 L -10 50 L -6 38 L -16 31 H -4 Z" fill="#fff" /> }[k]);
  const flag = k => <g style={{ pointerEvents: 'none' }}><path d="M -34 0 H 34 L 26 62 L 0 90 L -26 62 Z" fill={KIND[k][1]} stroke={KIND[k][2]} strokeWidth="3.5" strokeLinejoin="round" /><path d="M -34 0 H 34 L 33 9 H -33 Z" fill={KIND[k][2]} opacity="0.5" />{mark(k)}</g>;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="pfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><linearGradient id="pfWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="pfView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#pfView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#pfSky)" /><path d="M 0 250 Q 170 210 340 238 T 680 226 V 430 H 0 Z" fill="#153423" /><path d="M 0 312 L 16 288 H 664 L 680 312 V 430 H 0 Z" fill="url(#pfWood)" /><path d="M 0 312 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" />
            <path d={'M 0 78 ' + line.map((_, i) => `L ${fx(i)} ${fy(i)}`).join(' ') + ' L 680 78'} stroke="#64748b" strokeWidth="5" fill="none" /></g>
          {line.map((k, i) => (KIND[k] ? <g key={i} transform={`translate(${fx(i)} ${fy(i)})`} style={{ pointerEvents: 'none' }}>{flag(k)}</g> : <g key={i} {...dnd.zone('gap-' + i)}><path transform={`translate(${fx(i)} ${fy(i)})`} d="M -37 0 H 37 L 37 62 L 0 94 L -37 62 Z" fill="#fff" fillOpacity="0.12" stroke="#cbd5e1" strokeWidth="4" strokeDasharray="9 7" /></g>))}
          {ids.map((id, i) => { const z = dnd.at[id], g = z ? Number(z.slice(4)) : -1, n = z ? dnd.inZone(z).length : 0, top = z && dnd.inZone(z)[n - 1] === id, home = { x: 340 + (i - (ids.length - 1) / 2) * 130, y: 318 }, at = z && top ? { x: fx(g), y: fy(g) } : home, held = dnd.held === id, p = dnd.pos(id, at);
            return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.12 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x="-41" y="-4" width="82" height="100" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <rect x="-41" y="-8" width="82" height="106" rx="12" fill="none" stroke="#22d3ee" strokeWidth="5" strokeDasharray="8 6" />}{flag(box[i])}</g>; })}
        </g>
      </svg>
    </Panel>
  );
}
