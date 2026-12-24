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
        <defs><linearGradient id="abLeaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3f9a4c" /><stop offset="1" stopColor="#14532d" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="forest" ground={300} decor={false} life={false} sun={false}>
          <g style={{ pointerEvents: 'none' }}>{/* the branch, with bark, and the big leaf the letters lie on */}
            <path d="M -10 232 Q 200 248 400 236 T 700 226" stroke="#d6a56a" strokeWidth="27" fill="none" /><path d="M -10 232 Q 200 248 400 236 T 700 226" stroke="#6b4423" strokeWidth="23" fill="none" /><path d="M -10 225 Q 200 241 400 229 T 700 219" stroke="#a9753f" strokeWidth="6" fill="none" />
            <path d="M 30 240 q 40 4 80 4 M 150 246 q 50 0 90 -3 M 300 244 q 40 -2 70 -6 M 430 238 q 50 -5 100 -6 M 570 232 q 40 -1 80 -4" stroke="#3f2612" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 16 356 Q 130 274 350 284 Q 580 276 668 340 Q 590 440 340 432 Q 110 440 16 356 Z" fill="url(#abLeaf)" stroke="#86efac" strokeWidth="3" /><path d="M 18 356 Q 340 346 662 341" stroke="#86efac" strokeWidth="4" fill="none" opacity="0.6" />
            <path d="M 100 354 Q 130 318 176 306 M 200 352 Q 240 312 290 298 M 400 348 Q 430 312 470 298 M 510 345 Q 540 318 576 306 M 120 355 Q 160 390 210 404 M 240 352 Q 280 396 330 418 M 400 349 Q 450 390 500 402 M 520 346 Q 560 368 596 374" stroke="#86efac" strokeWidth="2.5" fill="none" opacity="0.35" strokeLinecap="round" />
            {letters.map((_, i) => <path key={i} d={`M ${sx(i) - 18} ${sy(i) + 40} v 22 M ${sx(i) + 18} ${sy(i) + 40} v 22`} stroke="#d9f99d" strokeWidth="8" strokeLinecap="round" />)}
            <path d="M 48 112 q -10 -26 -28 -28 M 78 108 q 4 -26 22 -32" stroke="#fca5a5" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="19" cy="83" r="7" fill="#fca5a5" /><circle cx="101" cy="75" r="7" fill="#fca5a5" />{['#c2410c', Art.fill.sheen, Art.fill.shade].map(f => <circle key={f} cx="66" cy="160" r="54" fill={f} />)}<circle cx="66" cy="160" r="54" fill="none" stroke="#fdba74" strokeWidth="3" />{[48, 84].map(x => <g key={x}><circle cx={x} cy="148" r="11" fill="#fff" stroke="#7c2d12" strokeWidth="2" /><circle cx={x} cy="150" r="6" fill="#111827" /><circle cx={x + 2} cy="147" r="2" fill="#fff" /></g>)}<path d="M 48 178 q 18 16 36 0" stroke="#431407" strokeWidth="4.5" fill="none" strokeLinecap="round" /></g>
          {params.song && <g style={{ pointerEvents: 'none' }}><rect x="108" y="6" width="564" height="64" rx="14" fill="#fffdf5" stroke="#7a4a1f" strokeWidth="3" />{String(params.song).split('').map((l, i, run) => <text key={l} x={390 + (i - (run.length - 1) / 2) * 58} y="40" textAnchor="middle" dominantBaseline="central" fontSize="40" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#1e3a8a">{letters[0] === letters[0].toUpperCase() ? l : l.toLowerCase()}</text>)}</g>}
          {letters.map((l, i) => (gaps.includes(i) ? <g key={i} {...dnd.zone('gap-' + i)}><circle cx={sx(i)} cy={sy(i)} r="49" fill="#0f172a" fillOpacity="0.6" stroke="#d9f99d" strokeWidth="5" strokeDasharray="10 8" /></g> : <g key={i} transform={`translate(${sx(i)} ${sy(i)})`} style={{ pointerEvents: 'none' }}>{[i % 2 ? '#84cc16' : '#65a30d', Art.fill.sheen, Art.fill.shade].map(f => <circle key={f} r="50" fill={f} />)}<circle r="50" fill="none" stroke="#d9f99d" strokeWidth="3" /><circle r="37" fill="#fffdf5" />{glyph(l)}</g>))}
          {ids.map((id, i) => { const g = gaps.find(k => top(k) === id), held = dnd.held === id, p = dnd.pos(id, g !== undefined ? { x: sx(g), y: sy(g) } : { x: 340 + (i - (ids.length - 1) / 2) * 136, y: 358 }); return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><circle r="46" fill="#000" opacity="0.2" cy="5" /><circle r="46" fill="#fffdf5" stroke="#7a4a1f" strokeWidth="5" />{held && !dnd.dragging && <circle r="54" fill="none" stroke="#22d3ee" strokeWidth="5" strokeDasharray="8 6" />}{glyph(choices[i])}</g>; })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
