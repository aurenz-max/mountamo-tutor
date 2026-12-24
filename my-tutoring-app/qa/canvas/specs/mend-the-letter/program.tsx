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
  // A painted wooden stick, round and lit from the upper left, with its shadow on the board.
  const stick = (k, c1, c2, w) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={PART[k]} stroke="#020617" strokeOpacity="0.35" strokeWidth={w + 6} transform="translate(5 7)" /><path d={PART[k]} stroke={Art.line(c1)} strokeWidth={w + 8} /><path d={PART[k]} stroke={c2} strokeWidth={w + 4} /><path d={PART[k]} stroke={c1} strokeWidth={w - 3} transform="translate(-1.5 -2)" /><path d={PART[k]} stroke="#fff" strokeOpacity="0.5" strokeWidth={w * 0.18} transform="translate(-5 -6)" /></g>;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><clipPath id="mlView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#mlView)">
          <g style={{ pointerEvents: 'none' }}><Art.Scene w={W} h={H} place="room" ground={296} window={false} />
            <path d="M 0 302 L 16 282 H 664 L 680 302 V 470 H 0 Z" fill={Art.fill.wood} /><path d="M 0 302 L 16 282 H 664 L 680 302 V 470 H 0 Z" fill="#120a06" opacity="0.5" /><path d="M 0 302 L 16 282 H 664 L 680 302 Z" fill="#c98544" opacity="0.55" /><path d="M 0 302 H 680" stroke="#f0b574" strokeWidth="2.5" />
            {params.model && <g transform="translate(170 148)"><rect x="-86" y="-104" width="180" height="216" rx="14" fill="#020617" opacity="0.45" filter={Art.filter.soft} /><rect x="-90" y="-110" width="180" height="216" rx="8" fill="#fffdf5" stroke="#fff" strokeWidth="2" /><circle cy="-101" r="6" fill="#ef4444" /><circle cx="-2" cy="-103" r="2" fill="#fff" opacity="0.7" /><g transform="scale(0.86)">{shape.has.concat([shape.gap]).map(([k, x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><path d={PART[k]} fill="none" stroke="#1e3a8a" strokeWidth="20" strokeLinecap="round" /></g>)}</g></g>}</g>
          <g {...dnd.zone('letter')}><rect x={CX - 104} y="36" width="222" height="236" rx="16" fill="#020617" opacity="0.5" filter={Art.filter.soft} /><rect x={CX - 113} y="27" width="226" height="242" rx="14" fill={Art.fill.wood} stroke="#f0b574" strokeWidth="2" /><rect x={CX - 101} y="39" width="202" height="218" rx="6" fill="#f3dfbd" /><rect x={CX - 101} y="39" width="202" height="218" rx="6" fill={Art.fill.woodLight} opacity="0.25" /><path d={`M ${CX - 101} 257 V 39 H ${CX + 101}`} fill="none" stroke="#5b330f" strokeOpacity="0.55" strokeWidth="4" />{shape.has.map(([k, x, y], i) => <g key={i} transform={`translate(${CX + x} ${CY + y})`} style={{ pointerEvents: 'none' }}>{stick(k, '#2563eb', '#1e3a8a', 22)}</g>)}</g>
          {ids.map((id, i) => { const set = id === top, held = dnd.held === id, dragging = held && dnd.dragging, p = dnd.pos(id, set ? { x: CX + shape.gap[1], y: CY + gapY(parts[i]) } : { x: 340 + (i - (ids.length - 1) / 2) * 152, y: 384 }), s = set || dragging ? 1 : 0.74;
            return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${s})`, transition: dragging ? 'none' : 'transform .25s ease-out' }}><rect x="-58" y={set ? -52 : -88} width="122" height={set ? 104 : 176} fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <rect x="-78" y="-100" width="156" height="200" rx="16" fill="none" stroke="#22d3ee" strokeWidth="6" strokeDasharray="10 8" />}<g style={{ pointerEvents: 'none' }}>{stick(parts[i], '#f97316', '#9a3412', 22)}</g></g>; })}
        </g>
      </svg>
    </Panel>
  );
}
