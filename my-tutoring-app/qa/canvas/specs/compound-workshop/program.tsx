function Display({ params, lumina }) {
  // Word Workshop: a compound word is made of two words, and the parts carry meaning (a sunflower is a flower, a snowman is a snowman made of snow). Two word cards are joined on the mat to make the thing in the picture.
  // The child drags letters onto the mat to make a word. Most problems have many right words, so this is an open build
  // on the kit's useBuild (one row, no gravity): the goal reads the word on the mat, never one layout.
  // params.want: what makes the word right.
  //   { pictures: ['cat', 'hat'] }   the name of any picture shown (the pictures are drawn; a tap says the name)
  //   { rhymes: 'cat' }              any real word that ends like cat (same vowel and last sound), not cat itself
  //   { starts: 'sun' }              any real word that starts with the first sound of sun, not sun itself
  //   { real: true }                 any real word
  // params.letters: the bin, one tile per letter written (a letter written twice gives two tiles).
  // params.frame: the mat, one character per place: '_' is an open place, a letter is fixed there and cannot move
  //   ('_at': only the first letter is the child's; '_': one place, the first letter of a picture). Default '___'.
  //   With fewer than three places, a picture's name is matched from its start (one place: its first letter).
  // params.start: a word already on the mat (the child changes it).
  // params.vowels: false draws every tile the same colour (by default the vowels are red, the class's own support).
  // Nothing on screen shows whether the word is right: no picture appears for a real word. The lesson's Check judges.
  const PIC = {
    mug: '☕', pen: '🖊️', ten: '🔟', mop: '🧹', log: '🪵', jet: '✈️', bed: '🛏️', hen: '🐔', cup: '🥤', pig: '🐷',
    cat: '🐱', hat: '🎩', bat: '🦇', rat: '🐀', cap: '🧢', can: '🥫', pan: '🍳', fan: '🪭', van: '🚐',
    sun: '☀️', bun: '🍞', bus: '🚌', bug: '🐛', dog: '🐶', fox: '🦊', box: '📦',
    stop: '🛑', ship: '🚢', lamp: '🪔', frog: '🐸', chick: '🐥', crab: '🦀', drum: '🥁', flag: '🚩',
    rainbow: '🌈', butterfly: '🦋', popcorn: '🍿', penguin: '🐧', banana: '🍌', kangaroo: '🦘', dinosaur: '🦕', whale: '🐋',
    watermelon: '🍉', caterpillar: '🐛', cupcake: '🧁',
    sunflower: '🌻', snowman: '☃️', starfish: '⭐', football: '🏈', goldfish: '🐠', ladybug: '🐞', toothbrush: '🪥',
    net: '🥅', web: '🕸️', pot: '🍲', jam: '🍓', map: '🗺️', pin: '📌', six: '6️⃣',
  };
  // Real three-letter words a K to 1 child might make from a small bin. Used only to judge { rhymes, starts, real }.
  // A word whose emoji shows something else takes its drawing by name: an empty pan, a bug that is no caterpillar.
  const THING = { pan: 'pan', mop: 'mop', zip: 'zip', bun: 'bun', bug: 'bug', cup: 'cup', mug: 'mug', jam: 'jam', lamp: 'lamp', dinosaur: 'dinosaur', starfish: 'starfish' };
  const picture = (p, x, y) => p === 'red' ? <g style={{ pointerEvents: 'none' }}>{['#dc2626', Art.fill.sheen].map(f => <circle key={f} cx={x} cy={y} r="38" fill={f} />)}<circle cx={x} cy={y} r="38" fill="none" stroke="#fca5a5" strokeWidth="2.5" /></g>
    : <Drawn lift thing={THING[p]} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={ref ? 70 : 78} style={{ pointerEvents: 'none' }}>{PIC[p] || ''}</Drawn>;
  // The mark for "tap to hear it": a plain speaker, not a picture.
  const speaker = (x, y, s = 1) => <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}><path d="M -10 -3.5 H -5.5 L 0 -8.5 V 8.5 L -5.5 3.5 H -10 Z" fill="#94a3b8" /><path d="M 4.5 -4.5 Q 7.5 0 4.5 4.5 M 8.5 -8 Q 13.5 0 8.5 8" /></g>;
  const WORDS = new Set((
    'bad bag ban bat bed beg bet bib bid big bin bit bob bog bop bud bug bum bun bus but cab can cap cat cob cod cog ' +
    'cop cot cub cud cup cut dab dad dam den dig dim din dip dog dot dub dug fad fan fat fed fib fig fin fit fix fog fox ' +
    'fun fur gab gap gas get gig gob god got gum gun gut had ham has hat hen hid him hip his hit hog hop hot hub hug hum hut jab jam ' +
    'jet jig jog jot jug jut kid kin kit lab lad lag lap led leg let lid lip lit log lot mad man map mat men met mix mob ' +
    'mom mop mud mug mum nab nag nap net nib nip nod not nub nut pad pal pan pat peg pen pet pig pin pit pod pop pot pub ' +
    'pug pun pup put rag ram ran rap rat red rib rid rig rim rip rob rod rot rub rug run rut sad sap sat set sin sip sit six ' +
    'sob sod son sub sum sun tab tag tan tap ten tin tip top tot tub tug van vat vet wag web wed wet wig win wit yak yam ' +
    'yap yes yet zap zip'
  ).split(' '));
  const want = params.want && typeof params.want === 'object' ? params.want : { pictures: ['cat', 'hat', 'bat'] };
  const pictures = (Array.isArray(want.pictures) ? want.pictures : []).filter((p) => PIC[p]).slice(0, 3);
  const ref = want.rhymes || want.starts || null;
  const vowels = params.vowels !== false;
  // params.tiles: the bin, one tile per entry; a tile can be several letters ('st', 'but'). Without tiles, params.letters gives one tile per letter.
  const letters = Array.isArray(params.tiles) && params.tiles.length
    ? params.tiles.map((t) => String(t).toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean).slice(0, 10)
    : String(params.letters || 'chbat').toLowerCase().replace(/[^a-z]/g, '').slice(0, 10).split('');
  const chunky = letters.some((l) => l.length > 1);
  const start = String(params.start || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 3);
  const frame = String(params.frame || '___').toLowerCase().replace(/[^a-z_]/g, '').slice(0, 4) || '___';

  const SLOTS = frame.length, CELL = chunky ? 128 : 104, W = 680;
  const fixed = frame.split('').map((ch) => (ch === '_' ? '' : ch));
  const BX = (W - SLOTS * CELL) / 2, BY = 196;
  const parts = {};
  for (const l of letters) parts[l] = { w: 1, h: 1, count: (parts[l] ? parts[l].count : 0) + 1 };
  for (const l of start) if (!parts[l]) parts[l] = { w: 1, h: 1, count: 1 };
  const svgRef = useRef(null);
  const b = useBuild({
    svgRef, board: { x: BX, y: BY, cols: SLOTS, rows: 1, cell: CELL }, parts, ground: fixed.map((f) => (f ? 1 : 0)),
    max: fixed.filter((f) => !f).length, reach: 0.6,
    start: start.split('').map((l, i) => ({ kind: l, col: i, row: 0 })).filter((p) => !fixed[p.col]),
  });
  const at = (c) => { if (fixed[c]) return fixed[c]; const p = b.pieces.find((q) => q.col === c); return p ? p.kind : ''; };
  const slots = Array.from({ length: SLOTS }, (_, c) => at(c));
  const word = slots.every(Boolean) ? slots.join('') : '';
  const VOWEL = /[aeiou]/;

  let met = false;
  if (word) {
    if (pictures.length) met = chunky ? pictures.some((p) => p === word) : pictures.some((p) => p.slice(0, SLOTS) === word);
    else if (want.rhymes) met = WORDS.has(word) && word !== ref && word.slice(1) === String(ref).slice(1);
    else if (want.starts) met = WORDS.has(word) && word !== ref && word[0] === String(ref)[0];
    else met = WORDS.has(word);
  }

  // A said answer, where the ask has a rule any word can meet: the tutor judges a said word on the rule.
  useEffect(() => {
    if (want.rhymes) lumina.answer({ any: 'rhymes', with: want.rhymes }, Array.isArray(params.misrules) ? params.misrules : []);
    else if (want.starts) lumina.answer({ any: 'same-sound', at: 'first', as: want.starts }, Array.isArray(params.misrules) ? params.misrules : []);
  }, []);
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      onTheMat: slots.map((l) => l || '_').join(' '),
      emptyPlaces: slots.filter((l) => !l).length,
      ...(fixed.some(Boolean) ? { fixedOnTheMat: frame.split('').join(' ') } : {}),
      ...(pictures.length ? { pictures: pictures.join(', ') } : {}),
      ...(ref ? { wordShown: ref } : {}),
      ...(start ? { startedAs: start } : {}),
      lettersInTheBin: Object.keys(parts).filter((k) => b.left(k) > 0).map((k) => (b.left(k) > 1 ? `${k} x${b.left(k)}` : k)).join(' ') || 'none',
    });
  }, [b.pieces]);

  // One print size for every card in a problem: the longest card sets it.
  const tileLen = Math.max(1, ...(Array.isArray(params.tiles) ? params.tiles : []).map(t => String(t).length));
  const tile = (l, x, y, s) => {
    const v = vowels && VOWEL.test(l);
    return <g>
      <rect x={x + 3} y={y + 5} width={s - 6} height={s - 6} rx={s * 0.16} fill="#0b1220" opacity="0.6" />
      <rect x={x + 3} y={y + 2} width={s - 6} height={s - 6} rx={s * 0.16} fill="#fef3c7" stroke={v ? '#dc2626' : '#92400e'} strokeWidth="3" />
      <rect x={x + 5} y={y + 4} width={s - 10} height={s - 10} rx={s * 0.13} fill={Art.fill.shade} opacity="0.5" />
      <text x={x + s / 2} y={y + s / 2 + 2} textAnchor="middle" dominantBaseline="central" fontSize={s * Math.min(tileLen > 2 ? 0.34 : tileLen > 1 ? 0.46 : 0.6, 1.3 / tileLen)} fontWeight="700"
        fill={v ? '#dc2626' : '#1e293b'} style={{ fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' }}>{l}</text>
    </g>;
  };

  // The top: the pictures to name (tap one to hear it), or the word the rule is about.
  const top = pictures.length ? pictures : ref ? [ref] : [];
  const picW = 140, picX = (i) => W / 2 + (i - (top.length - 1) / 2) * (picW + 24) - picW / 2;
  const kinds = Object.keys(parts);
  const T = chunky ? 72 : 58, gapT = 12, rowH = T + 34;
  const perRow = Math.min(kinds.length, Math.floor((W - 40 + gapT) / (T + gapT))), rows = Math.ceil(kinds.length / perRow);
  const binW = perRow * (T + gapT) - gapT, binX0 = (W - binW) / 2;
  const binY = BY + CELL + 54, H = binY + rows * rowH + 16;
  const binAt = (i) => { const r = Math.floor(i / perRow), inRow = Math.min(perRow, kinds.length - r * perRow);
    return { x: (W - (inRow * (T + gapT) - gapT)) / 2 + (i % perRow) * (T + gapT), y: binY + r * rowH }; };

  return (
    <Panel title="Word Workshop" caption="Drag cards onto the mat. Drag a card off the mat to put it back. Tap a picture to hear its name.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...b.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        {top.map((p, i) => (
          <g key={p} id={'pic-' + p} onClick={() => lumina.say(p)} style={{ cursor: 'pointer' }}>
            <rect x={picX(i)} y={16} width={picW} height={150} rx="16" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
            {picture(p, picX(i) + picW / 2, ref ? 70 : 77)}
            {ref && <text x={picX(i) + picW / 2} y={146} textAnchor="middle" fontSize="26" fontWeight="600" fill="#f8fafc" style={{ pointerEvents: 'none' }}>{p}</text>}
            {!ref && speaker(picX(i) + picW / 2, 146, 1.1)}
          </g>
        ))}
        {!top.length && <Drawn lift x={W / 2} y={92} textAnchor="middle" dominantBaseline="central" fontSize="92" style={{ pointerEvents: 'none' }}>✏️</Drawn>}
        {/* the word mat */}
        <rect x={BX - 18} y={BY - 16} width={SLOTS * CELL + 36} height={CELL + 32} rx="18" fill="#1e3a5f" stroke="#38bdf8" strokeWidth="2" />
        <rect {...b.board()} x={BX} y={BY} width={SLOTS * CELL} height={CELL} fill="transparent" />
        {fixed.map((f, c) => f && <g key={'f' + c} style={{ pointerEvents: 'none' }}>{tile(f, BX + c * CELL + 6, BY + 6, CELL - 12)}</g>)}
        {slots.map((l, c) => (
          <rect key={c} id={`c${c}-0`} x={BX + c * CELL + 6} y={BY + 6} width={CELL - 12} height={CELL - 12} rx="14" fill="none"
            stroke="#7dd3fc" strokeWidth="3" strokeDasharray="8 6" opacity={l ? 0 : 0.8} style={{ pointerEvents: 'none' }} />
        ))}
        {b.ghost && <rect x={BX + b.ghost.col * CELL + 4} y={BY + 4} width={CELL - 8} height={CELL - 8} rx="14" fill="none" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="6 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map((p) => {
          if (b.held && b.held.id === p.id) return null;
          const r = b.rect(p);
          return <g key={p.id} {...b.piece(p.id)}>{tile(p.kind, r.x + 6, r.y + 6, CELL - 12)}</g>;
        })}
        {/* the letter bin */}
        <rect x={binX0 - 20} y={binY - 16} width={binW + 40} height={rows * rowH + 10} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {kinds.map((k, i) => {
          const { x, y: by } = binAt(i), n = b.left(k);
          return <g key={k} {...b.bin(k)} opacity={n > 0 ? 1 : 0.25}>
            <rect x={x - 4} y={by - 6} width={T + 8} height={T + 26} fill="transparent" />
            {b.picked === k && <rect x={x - 3} y={by - 3} width={T + 6} height={T + 6} rx="12" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="6 5" />}
            {tile(k, x, by, T)}
            {parts[k].count > 1 && <text x={x + T / 2} y={by + T + 20} textAnchor="middle" fontSize="14" fill="#cbd5e1">{n} left</text>}
          </g>;
        })}
        {b.held && <g style={{ pointerEvents: 'none' }} opacity="0.92">{tile(b.held.kind, b.held.x - (CELL - 12) / 2, b.held.y - (CELL - 12) / 2, CELL - 12)}</g>}
      </svg>
    </Panel>
  );
}
