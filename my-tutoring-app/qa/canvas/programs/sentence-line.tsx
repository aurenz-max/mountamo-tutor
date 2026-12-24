function Display({ params, lumina }) {
  // Sentence Line: words hang on a washing line in the order we say and read them. The child pegs the word cards in order,
  // so the line says what the picture shows, or reads the finished sentence out loud.
  // params.words: the sentence in order, 3-4 words, the first with a capital and the last with its full stop.
  // params.cards: the order the cards lie in (indexes). params.art: ['🐱', '🎩'] and params.how, the picture.
  // params.wrong: [{ says, because }] other orders children say. params.start: a help. The first word is pegged already.
  // params.hear: a help. A tap on a card says its word.
  const W = 680, H = 450, words = (Array.isArray(params.words) && params.words.length ? params.words : ['I', 'see', 'a', 'cat.']).slice(0, 4), n = words.length;
  const order = Array.isArray(params.cards) && params.cards.length === n ? params.cards : words.map((_, i) => i), art = params.art || ['🐱'], start = params.start === true;
  const svgRef = useRef(null), slotX = i => 340 + (i - (n - 1) / 2) * 156, cw = 142;
  const zones = Object.fromEntries(words.map((_, i) => ['peg-' + i, { x: slotX(i) - 70, y: 172, w: 140, h: 96 }]));
  const firstCard = order.indexOf(0);
  const dnd = useDragDrop({ svgRef, zones, reach: 40, start: start ? { ['card-' + firstCard]: 'peg-0' } : {} });
  // The kit lists what is in a zone from the moves made; a card pegged at the start is read from where it is.
  const inPeg = i => { const l = dnd.inZone('peg-' + i); return l[l.length - 1] || Object.keys(dnd.at).find(c => dnd.at[c] === 'peg-' + i) || null; };
  const wordAt = i => { const c = inPeg(i); return c ? words[order[Number(c.slice(5))]] : null; }, line = words.map((_, i) => wordAt(i));
  const plain = words.join(' ').toLowerCase().replace(/[^a-z ]/g, '');
  useEffect(() => { lumina.answer(plain, params.wrong || []); }, []);
  useEffect(() => { lumina.goal(line.every((w, i) => w === words[i])); lumina.scene({ onTheLine: line.map(w => w || 'an empty peg').join(', '), cardsInTheBasket: order.map((_, i) => 'card-' + i).filter(c => !words.some((_, k) => inPeg(k) === c)).map(c => words[order[Number(c.slice(5))]]) }); }, [line.join('|')]);
  const fs = Math.min(46, 200 / Math.max(...words.map(w => w.length)));
  return (
    <Panel>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={Art.places.includes(params.place) ? params.place : 'garden'} ground={296} decor={false} life={false} sun={{ x: 636, y: 44 }}>
          <g style={{ pointerEvents: 'none' }}>
            <rect x="244" y="10" width="192" height="138" rx="24" fill="#fff7e0" stroke="#8a5a2b" strokeWidth="5" />
            {art.length === 1 ? <Drawn x="340" y="78" textAnchor="middle" dominantBaseline="central" fontSize="114">{art[0]}</Drawn>
              : params.how === 'on' ? <><Drawn x="340" y="108" textAnchor="middle" dominantBaseline="central" fontSize="72">{art[1]}</Drawn><Drawn x="340" y="48" textAnchor="middle" dominantBaseline="central" fontSize="62">{art[0]}</Drawn></>
              : art.map((a, i) => <Drawn key={i} x={340 + (i - (art.length - 1) / 2) * (art.length > 2 ? 60 : 86)} y="80" textAnchor="middle" dominantBaseline="central" fontSize={art.length > 2 ? 52 : 76}>{a}</Drawn>)}
            <path d={`M 14 160 Q 340 186 666 160`} stroke="#e2e8f0" strokeWidth="6" fill="none" />{[14, 666].map(x => <rect key={x} x={x - 7} y="140" width="14" height="230" rx="5" fill="#8a5a2b" />)}
          </g>
          {words.map((_, i) => <g key={i}><rect {...dnd.zone('peg-' + i)} x={slotX(i) - cw / 2} y="178" width={cw} height="84" rx="12" fill="#ffffff" fillOpacity="0.28" stroke="#475569" strokeWidth="3" strokeDasharray="8 7" />
            {[-40, 40].map(d => <rect key={d} x={slotX(i) + d - 5} y="160" width="10" height="26" rx="4" fill="#fbbf24" stroke="#92400e" strokeWidth="2" style={{ pointerEvents: 'none' }} />)}</g>)}
          {order.map((w, i) => { const id = 'card-' + i, peg = words.findIndex((_, k) => inPeg(k) === id), held = dnd.held === id, stay = start && i === firstCard, p = dnd.pos(id, peg >= 0 ? { x: slotX(peg), y: 222 } : { x: slotX(i), y: 366 });
            const own = dnd.item(id);
            return <g key={id} {...(stay ? { id } : own)} onClick={() => { if (params.hear) lumina.say(words[w].replace(/[^A-Za-z]/g, '')); }} style={{ ...(stay ? {} : own.style), transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.08 : 1})`, transition: held && dnd.dragging ? 'none' : 'transform .25s ease-out' }}>
              <rect x={-cw / 2} y="-42" width={cw} height="84" rx="12" fill="#fffef8" stroke={held ? '#0891b2' : '#64748b'} strokeWidth={held ? 6 : 4} />
              <text y="2" textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight="700" fontFamily="Andika, 'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b" style={{ pointerEvents: 'none' }}>{words[w]}</text>
              {params.hear && <circle cx={cw / 2 - 14} cy="-28" r="9" fill="#6366f1" style={{ pointerEvents: 'none' }} />}
            </g>; })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
