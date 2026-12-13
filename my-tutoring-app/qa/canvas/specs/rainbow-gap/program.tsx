function Display({ params, lumina }) {
  // Rainbow gap (ready for kindergarten): one colour can be light, dark and everything between, in an order. Five stripes go from light to
  // dark and some are not painted yet. The child brings the pot that fits. params.hue: the colour, 0-360, and params.color its name.
  // params.gaps: which stripes are empty, 0-4. params.pots: the shades in the pots, 0 the lightest, 4 the darkest. params.darkFirst:
  // true when the stripes go from dark to light.
  const W = 680, H = 450, NAME = ['lightest', 'light', 'middle', 'dark', 'darkest'], hue = Number(params.hue) || 0, color = params.color || 'red', gaps = (Array.isArray(params.gaps) ? params.gaps : [4]).filter(g => g >= 0 && g < 5), pots = (Array.isArray(params.pots) ? params.pots : [2, 4, 0]).slice(0, 4), dark = !!params.darkFirst;
  const fill = v => `hsl(${hue} 78% ${[88, 73, 57, 41, 25][v]}%)`, shade = i => (dark ? 4 - i : i), sx = i => 72 + i * 108;
  const svgRef = useRef(null), dnd = useDragDrop({ svgRef, zones: Object.fromEntries(gaps.map(g => ['gap-' + g, { x: sx(g), y: 46, w: 104, h: 190 }])), reach: 22 }), ids = pots.map((_, i) => 'pot-' + i);
  const top = g => { const l = dnd.inZone('gap-' + g); return l[l.length - 1] || null; }, at = g => (top(g) ? pots[ids.indexOf(top(g))] : null);
  useEffect(() => { lumina.goal(gaps.every(g => at(g) === shade(g))); lumina.scene({ color, stripesFromTheLeft: [0, 1, 2, 3, 4].map(i => (gaps.includes(i) ? (at(i) === null ? 'not painted' : NAME[at(i)]) : NAME[shade(i)])), potsOnTheTable: pots.filter((_, i) => !gaps.some(g => top(g) === ids[i])).map(v => NAME[v]) }); }, [gaps.map(at).join()]);
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="rgWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d6a168" /><stop offset="1" stopColor="#ad743c" /></linearGradient><clipPath id="rgView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#rgView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#e7eef5" /><path d="M 0 300 L 16 280 H 664 L 680 300 V 450 H 0 Z" fill="url(#rgWood)" /><path d="M 0 300 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" /><rect x="50" y="28" width="588" height="232" rx="8" fill="#000" opacity="0.16" /><rect x="44" y="20" width="588" height="232" rx="8" fill="#fff" stroke="#cbd5e1" strokeWidth="3" />{[[70, 34], [606, 34]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />)}
            {[0, 1, 2, 3, 4].filter(i => !gaps.includes(i)).map(i => <path key={i} d={`M ${sx(i) + 4} 52 q 24 -7 48 0 t 48 0 V 228 q -24 8 -48 0 t -48 0 Z`} fill={fill(shade(i))} />)}</g>
          {gaps.map(g => <g key={g} {...dnd.zone('gap-' + g)}><rect x={sx(g) + 6} y="52" width="92" height="176" rx="10" fill="#f8fafc" stroke="#64748b" strokeWidth="4" strokeDasharray="10 8" />{at(g) !== null && <path d={`M ${sx(g) + 4} 52 q 24 -7 48 0 t 48 0 V 228 q -24 8 -48 0 t -48 0 Z`} fill={fill(at(g))} />}</g>)}
          {ids.map((id, i) => { const g = gaps.find(k => top(k) === id), held = dnd.held === id, p = dnd.pos(id, g !== undefined ? { x: sx(g) + 52, y: 196 } : { x: 340 + (i - (ids.length - 1) / 2) * 142, y: 368 }); return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x="-50" y="-54" width="100" height="108" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <rect x="-56" y="-58" width="112" height="116" rx="18" fill="none" stroke="#0891b2" strokeWidth="5" strokeDasharray="8 6" />}<g style={{ pointerEvents: 'none' }}><path d="M -44 -28 V 36 Q -44 50 0 50 Q 44 50 44 36 V -28 Z" fill="#f1f5f9" stroke="#475569" strokeWidth="4" /><path d="M -44 -6 V 30 Q -20 40 0 40 Q 24 40 44 30 V -6 Z" fill={fill(pots[i])} /><ellipse cy="-28" rx="44" ry="17" fill={fill(pots[i])} stroke="#475569" strokeWidth="4" /><ellipse cx="-12" cy="-32" rx="14" ry="4" fill="#fff" opacity="0.5" /></g></g>; })}
        </g>
      </svg>
    </Panel>
  );
}
