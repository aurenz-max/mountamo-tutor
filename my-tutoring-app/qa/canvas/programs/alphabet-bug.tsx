function Display({ params, lumina }) {
  // Alphabet bug (ready for kindergarten): the letters have an order, the one in the song. A caterpillar carries letters in that order and
  // some have fallen off. The child puts them back. params.letters: 5 letters in order. params.gaps: which places are empty.
  // params.choices: the letters on the leaf, 3 or 4.
  const W = 680, H = 440, letters = (Array.isArray(params.letters) ? params.letters : ['A', 'B', 'C', 'D', 'E']).slice(0, 5), gaps = (Array.isArray(params.gaps) ? params.gaps : [3]).filter(g => g >= 0 && g < letters.length), choices = (Array.isArray(params.choices) ? params.choices : ['E', 'D', 'B']).slice(0, 4);
  // params.song: the part of the alphabet to sing, on a branch above (a help), such as 'FGHIJKL'. One gap: the child may also say its letter.
  useEffect(() => { if (gaps.length === 1) lumina.answer({ name: letters[gaps[0]].toLowerCase() }); }, []);
  const sx = i => 176 + i * 104, sy = i => 168 + (i % 2 ? -12 : 10);
  const svgRef = useRef(null), zones = Object.fromEntries(gaps.map(g => ['gap-' + g, { x: sx(g) - 48, y: sy(g) - 48, w: 96, h: 96 }])), dnd = useDragDrop({ svgRef, zones, reach: 26 }), ids = choices.map((_, i) => 'card-' + i);
  const top = g => { const l = dnd.inZone('gap-' + g); return l[l.length - 1] || null; }, at = g => (top(g) ? choices[ids.indexOf(top(g))] : null);
  useEffect(() => { lumina.goal(gaps.every(g => at(g) === letters[g])); lumina.scene({ onTheCaterpillar: letters.map((l, i) => (gaps.includes(i) ? at(i) || 'an empty place' : l)).join(', '), onTheLeaf: choices.filter((_, i) => !gaps.some(g => top(g) === ids[i])) }); }, [gaps.map(at).join()]);
  const glyph = l => <text y="3" textAnchor="middle" dominantBaseline="central" fontSize="62" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#1e3a8a" style={{ pointerEvents: 'none' }}>{l}</text>;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="abSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe3fa" /><stop offset="1" stopColor="#f2faee" /></linearGradient><linearGradient id="abLeaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fb35a" /><stop offset="1" stopColor="#2f7d3b" /></linearGradient><clipPath id="abView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#abView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#abSky)" />{[[120, 50], [430, 36], [600, 70]].map(([x, y]) => <g key={x} fill="#fff" opacity="0.9"><ellipse cx={x} cy={y} rx="40" ry="14" /><ellipse cx={x + 12} cy={y - 11} rx="21" ry="13" /></g>)}
            <path d="M -10 232 Q 200 248 400 236 T 700 226" stroke="#8a5a2b" strokeWidth="24" fill="none" strokeLinecap="round" /><path d="M -10 226 Q 200 242 400 230 T 700 220" stroke="#b98a50" strokeWidth="6" fill="none" />
            <path d="M 16 356 Q 130 274 350 284 Q 580 276 668 340 Q 590 440 340 432 Q 110 440 16 356 Z" fill="url(#abLeaf)" stroke="#1c5226" strokeWidth="5" /><path d="M 30 356 Q 340 346 652 344" stroke="#86d17f" strokeWidth="5" fill="none" opacity="0.7" />
            {letters.map((_, i) => <path key={i} d={`M ${sx(i) - 18} ${sy(i) + 40} v 22 M ${sx(i) + 18} ${sy(i) + 40} v 22`} stroke="#365314" strokeWidth="7" strokeLinecap="round" />)}
            <path d="M 48 112 q -10 -26 -28 -28 M 78 108 q 4 -26 22 -32" stroke="#365314" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="19" cy="83" r="7" fill="#ef4444" /><circle cx="101" cy="75" r="7" fill="#ef4444" /><circle cx="66" cy="160" r="54" fill="#f87171" stroke="#7f1d1d" strokeWidth="4" />{[48, 84].map(x => <g key={x}><circle cx={x} cy="148" r="11" fill="#fff" stroke="#3b2410" strokeWidth="2.5" /><circle cx={x} cy="150" r="5" fill="#111827" /></g>)}<path d="M 48 178 q 18 16 36 0" stroke="#3b2410" strokeWidth="4" fill="none" strokeLinecap="round" /></g>
          {params.song && <g style={{ pointerEvents: 'none' }}><rect x="108" y="6" width="564" height="64" rx="14" fill="#fffdf5" stroke="#7a4a1f" strokeWidth="3" />{String(params.song).split('').map((l, i, run) => <text key={l} x={390 + (i - (run.length - 1) / 2) * 58} y="40" textAnchor="middle" dominantBaseline="central" fontSize="40" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#1e3a8a">{letters[0] === letters[0].toUpperCase() ? l : l.toLowerCase()}</text>)}</g>}
          {letters.map((l, i) => (gaps.includes(i) ? <g key={i} {...dnd.zone('gap-' + i)}><circle cx={sx(i)} cy={sy(i)} r="49" fill="#fff" fillOpacity="0.75" stroke="#365314" strokeWidth="5" strokeDasharray="10 8" /></g> : <g key={i} transform={`translate(${sx(i)} ${sy(i)})`} style={{ pointerEvents: 'none' }}><circle r="50" fill={i % 2 ? '#bef264' : '#a3e635'} stroke="#365314" strokeWidth="4" /><circle r="36" fill="#fffdf5" opacity="0.85" />{glyph(l)}</g>))}
          {ids.map((id, i) => { const g = gaps.find(k => top(k) === id), held = dnd.held === id, p = dnd.pos(id, g !== undefined ? { x: sx(g), y: sy(g) } : { x: 340 + (i - (ids.length - 1) / 2) * 136, y: 358 }); return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><circle r="46" fill="#000" opacity="0.2" cy="5" /><circle r="46" fill="#fffdf5" stroke="#7a4a1f" strokeWidth="5" />{held && !dnd.dragging && <circle r="54" fill="none" stroke="#0891b2" strokeWidth="5" strokeDasharray="8 6" />}{glyph(choices[i])}</g>; })}
        </g>
      </svg>
    </Panel>
  );
}
