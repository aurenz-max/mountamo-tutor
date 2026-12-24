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
  const flag = k => <g style={{ pointerEvents: 'none' }}><path d="M -30 6 H 38 L 30 66 L 4 95 L -22 66 Z" fill="#000" opacity="0.28" /><path d="M -34 0 H 34 L 26 62 L 0 90 L -26 62 Z" fill={KIND[k][1]} /><path d="M -34 0 H 34 L 26 62 L 0 90 L -26 62 Z" fill={Art.fill.shade} opacity="0.45" />
    {/* cloth: soft folds, a stitched hem and a lit edge */}<path d="M -20 9 L -13 74 L -22 64 L -28 9 Z M 9 9 L 6 84 L 12 77 L 19 9 Z" fill="#000" opacity="0.1" /><path d="M -34 0 H 34 L 33 10 H -33 Z" fill={KIND[k][2]} opacity="0.7" /><path d="M -32 5 H 32" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.6" strokeDasharray="5 4" /><path d="M -34 0 H 34 L 26 62 L 0 90 L -26 62 Z" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinejoin="round" />{mark(k)}</g>;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><clipPath id="pfView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#pfView)">
          <g style={{ pointerEvents: 'none' }}><Art.Scene w={W} h={H} place="garden" ground={252} sun={false} moon={false} clouds={0} life={false} decor={false} />
            <path d="M 0 312 L 16 286 H 664 L 680 312 V 430 H 0 Z" fill={Art.fill.wood} /><path d="M 0 312 L 16 286 H 664 L 680 312" fill="none" stroke="#e0ab70" strokeOpacity="0.8" strokeWidth="2.5" />{[336, 372, 408].map((y, k) => <path key={y} d={`M 0 ${y} Q ${180 + k * 60} ${y - 9} 360 ${y} T 680 ${y - 3}`} stroke="#2a180b" strokeOpacity="0.4" strokeWidth="2.5" fill="none" />)}
            <path d={'M 0 78 ' + line.map((_, i) => `L ${fx(i)} ${fy(i)}`).join(' ') + ' L 680 78'} stroke="#d8c096" strokeWidth="5.5" fill="none" strokeLinejoin="round" /><path d={'M 0 78 ' + line.map((_, i) => `L ${fx(i)} ${fy(i)}`).join(' ') + ' L 680 78'} stroke="#7d6236" strokeWidth="5.5" strokeDasharray="2 7" fill="none" /></g>
          {line.map((k, i) => (KIND[k] ? <g key={i} transform={`translate(${fx(i)} ${fy(i)})`} style={{ pointerEvents: 'none' }}>{flag(k)}</g> : <g key={i} {...dnd.zone('gap-' + i)}><path transform={`translate(${fx(i)} ${fy(i)})`} d="M -37 0 H 37 L 37 62 L 0 94 L -37 62 Z" fill="#0b1220" fillOpacity="0.55" stroke="#e2e8f0" strokeWidth="4" strokeDasharray="9 7" /></g>))}
          {ids.map((id, i) => { const z = dnd.at[id], g = z ? Number(z.slice(4)) : -1, n = z ? dnd.inZone(z).length : 0, top = z && dnd.inZone(z)[n - 1] === id, home = { x: 340 + (i - (ids.length - 1) / 2) * 130, y: 318 }, at = z && top ? { x: fx(g), y: fy(g) } : home, held = dnd.held === id, p = dnd.pos(id, at);
            return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.12 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x="-41" y="-4" width="82" height="100" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <rect x="-41" y="-8" width="82" height="106" rx="12" fill="none" stroke="#22d3ee" strokeWidth="5" strokeDasharray="8 6" />}{flag(box[i])}</g>; })}
        </g>
      </svg>
    </Panel>
  );
}
