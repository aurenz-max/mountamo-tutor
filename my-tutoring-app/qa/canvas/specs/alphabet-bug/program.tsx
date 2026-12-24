function Display({ params, lumina }) {
  // Alphabet bug (ready for kindergarten): the letters have an order, the one in the song. A caterpillar carries letters in that order and
  // some have fallen off. The child puts them back. params.letters: 5 letters in order. params.gaps: which places are empty.
  // params.choices: the letters on the leaf, 3 or 4.
  const W = 680, H = 440, letters = (Array.isArray(params.letters) ? params.letters : ['A', 'B', 'C', 'D', 'E']).slice(0, 5), gaps = (Array.isArray(params.gaps) ? params.gaps : [3]).filter(g => g >= 0 && g < letters.length), choices = (Array.isArray(params.choices) ? params.choices : ['E', 'D', 'B']).slice(0, 4);
  const sx = i => 176 + i * 104, sy = i => 168 + (i % 2 ? -12 : 10);
  const svgRef = useRef(null), zones = Object.fromEntries(gaps.map(g => ['gap-' + g, { x: sx(g) - 48, y: sy(g) - 48, w: 96, h: 96 }])), dnd = useDragDrop({ svgRef, zones, reach: 26 }), ids = choices.map((_, i) => 'card-' + i);
  const top = g => { const l = dnd.inZone('gap-' + g); return l[l.length - 1] || null; }, at = g => (top(g) ? choices[ids.indexOf(top(g))] : null);
  useEffect(() => { lumina.goal(gaps.every(g => at(g) === letters[g])); lumina.scene({ onTheCaterpillar: letters.map((l, i) => (gaps.includes(i) ? at(i) || 'an empty place' : l)).join(', '), onTheLeaf: choices.filter((_, i) => !gaps.some(g => top(g) === ids[i])) }); }, [gaps.map(at).join()]);
  const glyph = l => <text y="3" textAnchor="middle" dominantBaseline="central" fontSize="62" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#1e3a8a" style={{ pointerEvents: 'none' }}>{l}</text>;
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="abLeaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4f9a48" /><stop offset="0.45" stopColor="#2f7436" /><stop offset="1" stopColor="#153f22" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={300} sun={false} clouds={1} life={false} decor={false}>
          <g style={{ pointerEvents: 'none' }}>
            {/* the branch: bark lit from above, with its cracks and two twigs */}
            <g fill="none" strokeLinecap="round"><path d="M 470 236 q 40 26 84 26 M 214 240 q -26 24 -64 26" stroke="#4a2d16" strokeWidth="9" /><path d="M -10 232 Q 200 248 400 236 T 700 226" stroke="#4a2d16" strokeWidth="28" /><path d="M -10 229 Q 200 245 400 233 T 700 223" stroke="#80542c" strokeWidth="20" /><path d="M -10 223 Q 200 239 400 227 T 700 217" stroke="#c08d52" strokeWidth="5" /><path d="M 40 236 q 40 5 74 5 M 250 243 q 50 1 86 -4 M 420 238 q 34 -4 60 -5 M 560 230 q 40 -3 70 -3" stroke="#4a2d16" strokeWidth="2.5" opacity="0.75" /></g>
            {[[556, 262, 24], [148, 266, 152]].map(([x, y, r]) => <Drawn key={x} thing="leaf" x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="34" transform={`rotate(${r} ${x} ${y})`} />)}
            {/* the big leaf the letters lie on */}
            <ellipse cx="344" cy="420" rx="300" ry="16" fill="#020617" opacity="0.45" />
            <path d="M 16 356 Q 130 274 350 284 Q 580 276 668 340 Q 590 440 340 432 Q 110 440 16 356 Z" fill="url(#abLeaf)" stroke="#6fbf62" strokeWidth="3" />
            <g fill="none" stroke="#8fd484" strokeLinecap="round"><path d="M 20 356 Q 340 350 664 341" strokeWidth="5" opacity="0.8" />{[90, 170, 250, 330, 410, 490, 570].map(x => <path key={x} d={`M ${x} ${355 - x * 0.02} q 34 -20 ${x > 500 ? 46 : 58} ${x > 500 ? -40 : -56} M ${x} ${355 - x * 0.02} q 34 20 ${x > 500 ? 40 : 54} ${x > 500 ? 44 : 60}`} strokeWidth="2.5" opacity="0.4" />)}</g>
            {/* legs, feelers and head */}
            {letters.map((_, i) => [-18, 18].map(d => <g key={i + '-' + d} strokeLinecap="round"><path d={`M ${sx(i) + d} ${sy(i) + 40} v 20`} stroke="#3f5f1c" strokeWidth="11" /><path d={`M ${sx(i) + d - 2} ${sy(i) + 40} v 18`} stroke="#8fb84a" strokeWidth="4" /></g>))}
            <path d="M 48 112 q -10 -26 -28 -28 M 78 108 q 4 -26 22 -32" stroke="#93c04c" strokeWidth="5" fill="none" strokeLinecap="round" />{[[19, 83], [101, 75]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="8" fill="#d9483b" /><circle cx={x} cy={y} r="8" fill={Art.fill.sheen} /></g>)}
            <circle cx="66" cy="160" r="54" fill="#d4574a" stroke="#ff9b85" strokeWidth="2.5" /><circle cx="66" cy="160" r="54" fill={Art.fill.sheen} />{[30, 102].map(x => <circle key={x} cx={x} cy="171" r="9" fill="#ff9c8a" opacity="0.45" />)}
            {[48, 84].map(x => <g key={x}><circle cx={x} cy="148" r="12" fill="#f8fafc" /><circle cx={x + 1} cy="150" r="7" fill="#1b1410" /><circle cx={x + 3.5} cy="146.5" r="2.5" fill="#fff" /></g>)}<path d="M 48 178 q 18 16 36 0" stroke="#4a1512" strokeWidth="4" fill="none" strokeLinecap="round" /></g>
          {letters.map((l, i) => (gaps.includes(i) ? <g key={i} {...dnd.zone('gap-' + i)}><circle cx={sx(i)} cy={sy(i)} r="49" fill="#fff" fillOpacity="0.12" stroke="#cbd5e1" strokeWidth="5" strokeDasharray="10 8" /></g> : <g key={i} transform={`translate(${sx(i)} ${sy(i)})`} style={{ pointerEvents: 'none' }}>{[-60, -36, -12, 12, 36, 60].map(a => <path key={a} d="M 0 -48 v -9" stroke="#a9cf5c" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${a})`} />)}<circle r="50" fill={i % 2 ? '#8dbb3f' : '#74a532'} stroke="#cdea86" strokeWidth="2.5" /><circle r="50" fill={Art.fill.sheen} /><circle r="37" fill="#fffdf5" opacity="0.92" />{glyph(l)}</g>))}
          {ids.map((id, i) => { const g = gaps.find(k => top(k) === id), held = dnd.held === id, p = dnd.pos(id, g !== undefined ? { x: sx(g), y: sy(g) } : { x: 340 + (i - (ids.length - 1) / 2) * 136, y: 358 }); return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><circle r="46" fill="#000" opacity="0.2" cy="5" /><circle r="46" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="5" /><circle r="44" fill={Art.fill.sheen} opacity="0.55" />{held && !dnd.dragging && <circle r="54" fill="none" stroke="#0891b2" strokeWidth="5" strokeDasharray="8 6" />}{glyph(choices[i])}</g>; })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
