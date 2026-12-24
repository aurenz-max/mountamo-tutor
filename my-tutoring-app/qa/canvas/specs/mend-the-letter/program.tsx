function Display({ params, lumina }) {
  // Mend the letter (ready for kindergarten): a letter is made of parts: long lines, short lines, big curves and little curves.
  // One part has come off a wooden letter. The child puts a part on it. Whatever goes on sits in the gap as it is, so a child
  // can look at it, take it off and try another. params.letter: L, T, D, P or H. params.model: true shows the whole letter on a card.
  // params.parts: the four parts on the bench, in order.
  const W = 680, H = 470;
  const PART = { 'long line': 'M 0 -84 V 84', 'short line': 'M -42 0 H 42', 'wide line': 'M -72 0 H 72', 'big curve': 'M -42 -84 Q 62 -78 62 0 Q 62 78 -42 84', 'little curve': 'M -42 -44 Q 50 -44 50 0 Q 50 44 -42 44' };
  const SHAPE = { L: { has: [['long line', -42, 0]], gap: ['short line', 0, 84] }, T: { has: [['wide line', 0, -84]], gap: ['long line', 0, 0] }, D: { has: [['long line', -42, 0]], gap: ['big curve', 0, 0] }, P: { has: [['long line', -42, 0]], gap: ['little curve', 0, -40] }, H: { has: [['long line', -48, 0], ['long line', 48, 0]], gap: ['short line', 0, 0] } };
  const letter = SHAPE[params.letter] ? params.letter : 'L', shape = SHAPE[letter], parts = (Array.isArray(params.parts) ? params.parts : ['long line', 'big curve', 'short line', 'little curve']).filter(p => PART[p]).slice(0, 4);
  const svgRef = useRef(null), CX = params.model ? 440 : 340, CY = 148;
  const dnd = useDragDrop({ svgRef, zones: { letter: { x: CX - 110, y: 30, w: 220, h: 236 } }, reach: 36 }), ids = parts.map((_, i) => 'part-' + i);
  const list = dnd.inZone('letter'), top = list[list.length - 1] || null, on = top ? parts[ids.indexOf(top)] : null;
  useEffect(() => { lumina.goal(on === shape.gap[0]); lumina.scene({ letterToMend: letter, partPutOnTheLetter: on || 'none yet', partsOnTheBench: parts.filter((_, i) => ids[i] !== top), ...(params.model ? { cardShowsTheWholeLetter: true } : {}) }); }, [on]);
  // Tall parts always reach from top to bottom and a little curve sits at the top, so a wrong part can make another letter.
  const gapY = k => (k === 'long line' || k === 'big curve' ? 0 : k === 'little curve' ? -40 : shape.gap[2]);
  const stick = (k, c1, c2, w) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={PART[k]} stroke={c2} strokeWidth={w + 8} /><path d={PART[k]} stroke={c1} strokeWidth={w} /></g>;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="mlWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="mlView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#mlView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#153423" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 80 + 20} width="36" height="300" fill="#c2ddd3" opacity="0.07" />)}
            <path d="M 0 302 L 16 282 H 664 L 680 302 V 470 H 0 Z" fill="url(#mlWood)" /><path d="M 0 302 H 680" stroke="#7a4a1f" strokeWidth="3" opacity="0.5" />
            {params.model && <g transform="translate(170 148)"><rect x="-86" y="-104" width="180" height="216" rx="14" fill="#000" opacity="0.15" /><rect x="-90" y="-110" width="180" height="216" rx="14" fill="#fffdf5" stroke="#78716c" strokeWidth="4" /><g transform="scale(0.86)">{shape.has.concat([shape.gap]).map(([k, x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><path d={PART[k]} fill="none" stroke="#1e3a8a" strokeWidth="20" strokeLinecap="round" /></g>)}</g></g>}</g>
          <g {...dnd.zone('letter')}><rect x={CX - 104} y="36" width="222" height="236" rx="16" fill="#000" opacity="0.15" /><rect x={CX - 110} y="30" width="220" height="236" rx="16" fill="#f7e3c3" stroke="#ffc76e" strokeWidth="6" />{shape.has.map(([k, x, y], i) => <g key={i} transform={`translate(${CX + x} ${CY + y})`} style={{ pointerEvents: 'none' }}>{stick(k, '#2563eb', '#1e3a8a', 22)}</g>)}</g>
          {ids.map((id, i) => { const set = id === top, held = dnd.held === id, dragging = held && dnd.dragging, p = dnd.pos(id, set ? { x: CX + shape.gap[1], y: CY + gapY(parts[i]) } : { x: 340 + (i - (ids.length - 1) / 2) * 152, y: 384 }), s = set || dragging ? 1 : 0.74;
            return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${s})`, transition: dragging ? 'none' : 'transform .25s ease-out' }}><rect x="-58" y={set ? -52 : -88} width="122" height={set ? 104 : 176} fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <rect x="-78" y="-100" width="156" height="200" rx="16" fill="none" stroke="#22d3ee" strokeWidth="6" strokeDasharray="10 8" />}<g style={{ pointerEvents: 'none' }}>{stick(parts[i], '#f97316', '#9a3412', 22)}</g></g>; })}
        </g>
      </svg>
    </Panel>
  );
}
