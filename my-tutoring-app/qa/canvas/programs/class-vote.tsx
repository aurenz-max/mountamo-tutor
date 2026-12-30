function Display({ params, lumina }) {
  // Two class tasks on one page.
  // mode 'vote': the class's votes lie on the carpet (a child holding a picture of their choice). Drag each vote into
  //   the column under its choice to make a picture graph, then tap the star under the choice that won, or the
  //   handshake when two choices have the same. Cards on the carpet can be drawn at different sizes (params.bigFor);
  //   in a column every card is the same size, so only the count matters.
  // mode 'turns': children wait by one swing. Drag a child into each turn box, in order, to plan the turns.
  //   A vote can also be: read from a graph already made (params.sorted), recorded as tally marks (params.record
  //   'tally'), guessed before the cards turn over (params.guessFirst; the guess is never judged), joined by the child's
  //   own card (params.yourVote; it counts like any vote). The question can be the most (default), the fewest
  //   (params.find 'fewest'), or how many chose one thing (params.find 'count', params.countOf: tap the numeral).
  // params: mode, choices [{id, pic, name}], votes [choiceId...], bigFor, kids [{id, pic, name}], turnsEach, story,
  //   sorted, record, guessFirst, yourVote, find, countOf.
  const mode = params.mode === 'turns' ? 'turns' : 'vote';
  const story = params.story || 'a class vote';
  const W = 680, H = 560;
  const svgRef = useRef(null);
  const pointOf = e => svgPoint(svgRef.current, e);
  const [drag, setDrag] = useState(null);
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };

  // ---------- vote ----------
  const choices = (Array.isArray(params.choices) ? params.choices : [
    { id: 'apple', pic: '🍎', name: 'apples' }, { id: 'grape', pic: '🍇', name: 'grapes' },
  ]).slice(0, 4);
  const votes = (Array.isArray(params.votes) ? params.votes : ['apple', 'grape', 'apple']).slice(0, 14);
  const faces = ['🧒', '👧', '👦', '🧒🏽', '👧🏾', '👦🏻', '🧒🏿', '👧🏼', '👦🏽', '🧒🏻', '👧🏽', '👦🏾', '🧒🏼', '👧🏿'];
  const bigFor = params.bigFor || null;
  const tally = params.record === 'tally';
  const find = params.find === 'fewest' || params.find === 'count' ? params.find : 'most';
  const countOf = choices.some(c => c.id === params.countOf) ? params.countOf : choices[0].id;
  const guessFirst = params.guessFirst === true;
  const yourVote = params.yourVote === true;
  const YOU = votes.length; // the child's own card, when params.yourVote
  const [col, setCol] = useState(() => (params.sorted === true ? Object.fromEntries(votes.map((v, i) => [i, v])) : {}));
  const [pick, setPick] = useState(null);
  const [guess, setGuess] = useState(null);
  const hidden = guessFirst && guess === null;
  const all = yourVote ? [...votes, col[YOU]] : votes; // what the graph will hold
  const counts = choices.map(c => all.filter(v => v === c.id).length);
  const tallest = Math.max(5, ...choices.map(c => votes.filter(v => v === c.id).length + (yourVote ? 1 : 0)));
  // A graph already made has no carpet above it, so its columns use the whole height.
  const TOP = params.sorted === true ? 24 : 230;
  const colW = W / choices.length, BASE = 450, CELL = Math.min(TOP > 100 ? 40 : 52, Math.floor((BASE - TOP - 20) / tallest));
  const best = find === 'fewest' ? Math.min(...counts) : Math.max(...counts), leaders = choices.filter((c, i) => counts[i] === best);
  const allSorted = votes.every((v, i) => col[i] === v) && (!yourVote || col[YOU] !== undefined);
  const howMany = counts[choices.findIndex(c => c.id === countOf)];
  const pickRight = find === 'count' ? pick === 'n' + howMany : leaders.length > 1 ? pick === 'tie' : pick === leaders[0].id;

  // ---------- turns ----------
  const kids = (Array.isArray(params.kids) ? params.kids : [
    { id: 'ana', pic: '👧', name: 'Ana' }, { id: 'ben', pic: '👦', name: 'Ben' },
  ]).slice(0, 4);
  const each = Math.max(1, Math.min(3, Number(params.turnsEach) || 2));
  const nSlots = Math.min(8, kids.length * each);
  const [slots, setSlots] = useState(() => Array(nSlots).fill(null));
  const fairTurns = slots.every(s => s) && Array.from({ length: Math.ceil(nSlots / kids.length) }, (_, r) => slots.slice(r * kids.length, r * kids.length + kids.length))
    .every(round => kids.every(k => round.filter(s => s === k.id).length === 1));

  const goalMet = mode === 'vote' ? allSorted && pickRight : fairTurns;

  useEffect(() => {
    lumina.goal(goalMet);
    if (mode === 'vote') {
      const named = id => (id === 'tie' ? 'same (a tie)' : id && id[0] === 'n' && !choices.some(c => c.id === id) ? id.slice(1) : id ? choices.find(c => c.id === id).name : null);
      lumina.scene({
        story,
        choices: choices.map(c => c.name),
        votesOnCarpet: all.filter((v, i) => col[i] === undefined).length,
        columns: choices.map(c => ({ choice: c.name, [tally ? 'tallyMarks' : 'cardsInColumn']: all.filter((v, i) => col[i] === c.id).length })),
        ...(find === 'count' ? { numeralTapped: named(pick) } : { starTapped: named(pick) }),
        ...(guessFirst ? { guess: named(guess), cardsTurnedOver: !hidden } : {}),
        ...(yourVote ? { childsOwnCard: col[YOU] ? choices.find(c => c.id === col[YOU]).name : 'not placed yet' } : {}),
      });
    } else {
      lumina.scene({
        story,
        children: kids.map(k => k.name),
        turnsEach: each,
        turnBoxes: slots.map((s, i) => (i + 1) + ': ' + (s ? kids.find(k => k.id === s).name : 'empty')),
      });
    }
  }, [col, pick, guess, slots, goalMet]);
  useEffect(() => {
    if (mode !== 'vote' || find !== 'count') return;
    const rules = [];
    const add = (says, because) => { if (says !== howMany && says >= 0 && !rules.some(r => r.says === says)) rules.push({ says, because }); };
    add(all.length, 'counted every vote, not only one kind');
    counts.forEach((n, i) => { if (choices[i].id !== countOf) add(n, 'counted the wrong column'); });
    add(howMany + 1, 'counted one card twice');
    add(howMany - 1, 'skipped one card');
    lumina.answer(howMany, rules.slice(0, 3));
  }, []);

  if (mode === 'vote') {
    const carpetAt = i => {
      const perRow = Math.min(7, Math.ceil(all.length / 2));
      const r = Math.floor(i / perRow), k = i % perRow;
      const jx = ((i * 37) % 23) - 11, jy = ((i * 53) % 19) - 9;
      return { x: 60 + k * ((W - 120) / Math.max(1, perRow - 1)) + jx, y: 70 + r * 100 + jy };
    };
    const inCol = (i) => {
      const c = col[i];
      const ci = choices.findIndex(x => x.id === c);
      const k = all.filter((v, j) => j < i && col[j] === c).length;
      if (tally) { const g = Math.floor(k / 5), j = k % 5; return { x: ci * colW + colW / 2 - 24 + Math.min(j, 3) * 16, y: BASE - 34 - g * 62, k: j }; }
      return { x: ci * colW + colW / 2, y: BASE - CELL / 2 - k * CELL };
    };
    const grab = (i, e) => { if (hidden) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ i }); };
    const onUp = e => {
      if (!drag || !svgRef.current) return;
      const p = pointOf(e), i = drag.i;
      setDrag(null);
      if (p.y > TOP - 10 && p.y < BASE + 10) {
        const ci = Math.max(0, Math.min(choices.length - 1, Math.floor(p.x / colW)));
        setCol(m => ({ ...m, [i]: choices[ci].id }));
      } else if (p.y <= TOP - 10) setCol(m => { const n = { ...m }; delete n[i]; return n; });
    };
    const card = (v, i) => {
      const held = drag && drag.i === i && drag.x !== undefined;
      const sorted = col[i] !== undefined;
      const p = held ? { x: drag.x, y: drag.y } : sorted ? inCol(i) : carpetAt(i);
      const mine = yourVote && i === YOU;
      const pic = mine ? (col[i] ? choices.find(c => c.id === col[i]).pic : null) : hidden ? null : choices.find(c => c.id === v).pic;
      const handlers = { onPointerDown: e => grab(i, e), onPointerUp: onUp, onPointerCancel: () => setDrag(null) };
      if (tally && sorted && !held) {
        // One tally mark per vote; every fifth crosses the four before it.
        return <g key={i} id={'vote-' + i} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }} {...handlers}>
          <rect x={p.k === 4 ? -36 : -8} y="-28" width={p.k === 4 ? 72 : 16} height="56" fill="transparent" />
          {p.k === 4 ? <line x1="-36" y1="16" x2="28" y2="-16" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />
            : <line x1="0" y1="-24" x2="0" y2="24" stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />}
        </g>;
      }
      const s = held ? 1 : sorted ? 0.62 * CELL / 40 : (bigFor === v ? 1.35 : 0.9);
      return <g key={i} id={'vote-' + i} transform={`translate(${p.x}, ${p.y}) scale(${s})`}
        style={{ cursor: hidden ? 'default' : 'grab', touchAction: 'none' }} {...handlers}>
        <rect x="-36" y="-30" width="72" height="60" rx="10" fill={mine ? '#3b2a12' : '#1e293b'} stroke={mine ? '#fbbf24' : '#64748b'} strokeWidth={mine ? 3 : 2} />
        <Drawn x="-16" y="0" textAnchor="middle" dominantBaseline="middle" fontSize="36">{mine ? '🙋' : faces[i % faces.length]}</Drawn>
        {pic ? <Drawn lift x="17" y="3" textAnchor="middle" dominantBaseline="middle" fontSize="32">{pic}</Drawn>
          : <text x="17" y="4" textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="700" fill="#94a3b8">?</text>}
      </g>;
    };
    const star = (id, x, label) => (
      <g key={id} id={'pick-' + id} transform={`translate(${x}, 516)`} style={{ cursor: 'pointer' }}
        onClick={() => (hidden ? setGuess(id) : setPick(p => (p === id ? null : id)))}>
        <circle r="24" fill={pick === id ? '#334155' : '#1e293b'} stroke={pick === id ? '#e2e8f0' : '#475569'} strokeWidth={pick === id ? 4 : 2} />
        {id[0] === 'n' && !choices.some(c => c.id === id)
          ? <text y="1" textAnchor="middle" dominantBaseline="middle" fontSize="26" fontWeight="700" fill="#e2e8f0">{label}</text>
          : <Drawn y="1" textAnchor="middle" dominantBaseline="middle" fontSize="30">{label}</Drawn>}
        {guess === id && <circle id={'guess-' + id} r="31" fill="none" stroke="#fbbf24" strokeWidth="3" strokeDasharray="5 5" />}
      </g>);
    return (
      <Panel>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
          style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
          <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
          {TOP > 100 && <><rect x="10" y="10" width={W - 20} height="205" rx="18" fill="#2b1650" /><rect x="10" y="10" width={W - 20} height="205" rx="18" fill={Art.fill.shade} stroke="#b79be8" strokeWidth="2" />
          <rect x="19" y="19" width={W - 38} height="187" rx="12" fill="none" stroke="#8a63cf" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" /><rect x="26" y="26" width={W - 52} height="173" rx="8" fill="none" stroke="#6b46b8" strokeWidth="1.5" /></>}
          {choices.map((c, ci) => <g key={c.id} id={'col-' + c.id}>
            <rect x={ci * colW + 14} y={TOP} width={colW - 28} height={BASE - TOP} rx="8" fill="#1e293b" stroke="#334155" strokeWidth="2" />
            {!tally && Array.from({ length: Math.floor((BASE - TOP - 6) / CELL) }, (_, k) => <line key={k} x1={ci * colW + 18} x2={(ci + 1) * colW - 18} y1={BASE - k * CELL} y2={BASE - k * CELL} stroke="#334155" />)}
            <Drawn x={ci * colW + colW / 2} y={BASE + 22} textAnchor="middle" dominantBaseline="middle" lift fontSize="38">{c.pic}</Drawn>
          </g>)}
          {find === 'count'
            ? Array.from({ length: 11 }, (_, n) => star('n' + n, 40 + n * 60, String(n)))
            : <>{choices.map((c, ci) => star(c.id, ci * colW + colW / 2, '⭐'))}{star('tie', W - 34, '🤝')}</>}
          {all.map((v, i) => (drag && drag.i === i ? null : card(v, i)))}
          {all.map((v, i) => (drag && drag.i === i ? card(v, i) : null))}
        </svg>
      </Panel>
    );
  }

  // ---------- turns view ----------
  const SLOT_Y = 330, slotW = Math.min(80, (W - 40) / nSlots), sx = i => (W - nSlots * slotW) / 2 + i * slotW + slotW / 2;
  const kidX = i => W / 2 + (i - (kids.length - 1) / 2) * 120;
  const grabKid = (id, e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ kid: id }); };
  const onUpKid = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.kid;
    setDrag(null);
    if (Math.abs(p.y - SLOT_Y) < 50) {
      const i = Math.floor((p.x - (W - nSlots * slotW) / 2) / slotW);
      if (i >= 0 && i < nSlots) setSlots(s => s.map((v, j) => (j === i ? id : v)));
    }
  };
  const kidFace = (k, i) => {
    const held = drag && drag.kid === k.id && drag.x !== undefined;
    return <g key={k.id}>
      <g transform={`translate(${kidX(i)}, 120)`}>
        <circle r="34" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
        <Drawn y="1" textAnchor="middle" dominantBaseline="middle" fontSize="54">{k.pic}</Drawn>
        <text y="56" textAnchor="middle" fontSize="18" fill="#cbd5e1">{k.name}</text>
      </g>
      <g id={'kid-' + k.id} transform={`translate(${held ? drag.x : kidX(i)}, ${held ? drag.y : 120})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => grabKid(k.id, e)} onPointerUp={onUpKid} onPointerCancel={() => setDrag(null)} opacity={held ? 1 : 0.001}>
        <circle r="34" fill="#1e293b" />
        <Drawn y="1" textAnchor="middle" dominantBaseline="middle" fontSize="54">{k.pic}</Drawn>
      </g>
    </g>;
  };
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} 460`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height="460" fill="#0f172a" /><Art.Defs />
        {/* the swing */}
        <g transform="translate(60, 250)">
          <Art.Shadow x={0} y={20} w={110} h={5} />
          {[-1, 1].map(s => <g key={s} strokeLinecap="round"><path d={`M ${s * 32} -82 L ${s * 44} 18 M ${s * 32} -82 L ${s * 24} 12`} stroke="#8a5a30" strokeWidth="7" /><path d={`M ${s * 32 - 1.5} -82 L ${s * 44 - 1.5} 18`} stroke="#e8b27a" strokeWidth="1.5" /></g>)}
          <rect x="-40" y="-88" width="80" height="9" rx="4" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1.5" />
          {[-17, 17].map(x => <line key={x} x1={x} y1="-79" x2={x} y2="-12" stroke="#c9d6ea" strokeWidth="2.5" strokeDasharray="4 2" />)}
          <rect x="-25" y="-14" width="50" height="9" rx="3" fill="#ef9b3c" /><rect x="-25" y="-14" width="50" height="9" rx="3" fill={Art.fill.shade} stroke="#ffd79a" strokeWidth="1.5" />
        </g>
        <line x1={sx(0) - slotW / 2} y1={SLOT_Y + 52} x2={sx(nSlots - 1) + slotW / 2 - 10} y2={SLOT_Y + 52} stroke="#64748b" strokeWidth="3" markerEnd="url(#arr)" />
        <defs><marker id="arr" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#64748b" /></marker></defs>
        {slots.map((s, i) => <g key={i} id={'slot-' + i} onClick={() => setSlots(v => v.map((x, j) => (j === i ? null : x)))} style={{ cursor: 'pointer' }}>
          <rect x={sx(i) - slotW / 2 + 4} y={SLOT_Y - 36} width={slotW - 8} height="72" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray={s ? '0' : '6 4'} />
          <text x={sx(i)} y={SLOT_Y - 48} textAnchor="middle" fontSize="16" fill="#94a3b8">{i + 1}</text>
          {s && <Drawn x={sx(i)} y={SLOT_Y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="50">{kids.find(k => k.id === s).pic}</Drawn>}
        </g>)}
        {kids.map(kidFace)}
      </svg>
    </Panel>
  );
}
