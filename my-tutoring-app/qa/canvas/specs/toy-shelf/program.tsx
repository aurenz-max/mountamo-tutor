function Display({ params, lumina }) {
  // Toy shelf (ready for kindergarten): top, bottom, next to, between, above and below. Some toys are on three shelves and one is still
  // on the rug. The child puts it where the words say. params.there: what stands where, as { 'row-column': toy }, row 0 is the top.
  // params.toy: the toy on the rug. params.want: every place that fits the words.
  const W = 680, H = 560, PIC = { ball: '⚽', bear: '🧸', car: '🚗', drum: '🥁', book: '📕', kite: '🪁', duck: '🦆', robot: '🤖', train: '🚂', hat: '🎩' }, there = params.there || { '1-1': 'bear' }, toy = PIC[params.toy] ? params.toy : 'ball', want = Array.isArray(params.want) ? params.want : ['0-0'];
  const ROWS = ['top', 'middle', 'bottom'], COLS = ['left', 'middle', 'right'], spots = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => r + '-' + c)), free = spots.filter(s => !there[s]), X = s => 190 + Number(s[2]) * 150, Y = s => 84 + Number(s[0]) * 124;
  const svgRef = useRef(null), dnd = useDragDrop({ svgRef, zones: Object.fromEntries(free.map(s => ['spot-' + s, { x: X(s) - 68, y: Y(s) - 56, w: 136, h: 112 }])), reach: 16 }), on = dnd.at.toy ? String(dnd.at.toy).slice(5) : null;
  const name = s => `${ROWS[s[0]]} shelf, ${COLS[s[2]]}`;
  useEffect(() => { lumina.goal(want.includes(on)); lumina.scene({ alreadyOnTheShelves: Object.entries(there).map(([s, t]) => `${t}: ${name(s)}`), [toy]: on ? name(on) : 'on the rug' }); }, [on]);
  const held = dnd.held === 'toy', p = dnd.pos('toy', on ? { x: X(on), y: Y(on) + 8 } : { x: 340, y: 486 });
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="tsWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6e4320" /><stop offset="1" stopColor="#4e331c" /></linearGradient><clipPath id="tsView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#tsView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#17324f" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 80 + 20} width="36" height="420" fill="#c3d9ec" opacity="0.07" />)}<rect y="414" width="680" height="146" fill="#4c311b" /><path d="M 0 414 H 680" stroke="#fff" strokeWidth="10" /><ellipse cx="340" cy="492" rx="250" ry="56" fill="#5e1b3e" stroke="#ff6eba" strokeWidth="4" /><ellipse cx="340" cy="492" rx="196" ry="40" fill="none" stroke="#fbcfe8" strokeWidth="7" strokeDasharray="16 12" />
            <rect x="92" y="12" width="496" height="402" rx="12" fill="#8a5a2b" stroke="#ffb66e" strokeWidth="5" /><rect x="112" y="28" width="456" height="372" fill="#6b4423" /></g>
          {free.map(s => <g key={s} {...dnd.zone('spot-' + s)}><rect x={X(s) - 68} y={Y(s) - 56} width="136" height="108" fill="#fff" fillOpacity="0.001" /></g>)}
          <g style={{ pointerEvents: 'none' }}>{[0, 1, 2].map(r => <g key={r}><rect x="112" y={Y(r + '-0') + 48} width="456" height="18" fill="url(#tsWood)" stroke="#5f3a17" strokeWidth="3" /><rect x="112" y={Y(r + '-0') + 66} width="456" height="6" fill="#000" opacity="0.25" /></g>)}{Object.entries(there).filter(([, t]) => PIC[t]).map(([s, t]) => <Drawn key={s} x={X(s)} y={Y(s) + 8} textAnchor="middle" dominantBaseline="central" fontSize="80">{PIC[t]}</Drawn>)}</g>
          <g {...dnd.item('toy')} style={{ ...dnd.item('toy').style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x="-48" y="-48" width="96" height="96" fill="#fff" fillOpacity="0.001" />{held && !dnd.dragging && <circle r="54" fill="none" stroke="#0891b2" strokeWidth="5" strokeDasharray="8 6" />}<Drawn textAnchor="middle" dominantBaseline="central" fontSize="80" style={{ pointerEvents: 'none' }}>{PIC[toy]}</Drawn></g>
        </g>
      </svg>
    </Panel>
  );
}
