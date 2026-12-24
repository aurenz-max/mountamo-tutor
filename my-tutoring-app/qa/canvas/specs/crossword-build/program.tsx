function Display({ params, lumina }) {
  // Picture Crossword: spelling is fixed. Each word has a picture clue; across and down words share the letters where
  // they cross, so a misspelled word leaves its crossing word unable to fit. The child taps a clue (it says the word)
  // or a square to start, then taps letters on the keyboard; each letter fills the lit square and the cursor moves to
  // the next square of the word. The eraser clears the lit square. Nothing marks a word right or wrong.
  // params.words: [{ id, word, row, col, dir ('a' across | 'd' down), pic }]; word is read by the goal and spoken when
  // its clue is tapped, never drawn.
  const words = (Array.isArray(params.words) && params.words.length ? params.words : [
    { id: 'cat', word: 'cat', row: 0, col: 0, dir: 'a', pic: '🐱' }, { id: 'ant', word: 'ant', row: 0, col: 1, dir: 'd', pic: '🐜' },
  ]).slice(0, 5);
  const cellsOf = w => w.word.split('').map((ch, k) => ({ r: w.row + (w.dir === 'd' ? k : 0), c: w.col + (w.dir === 'a' ? k : 0), ch }));
  const key = (r, c) => r + ',' + c;
  const want = {};
  words.forEach(w => cellsOf(w).forEach(p => { want[key(p.r, p.c)] = p.ch; }));
  const R = Math.max(...words.map(w => cellsOf(w).slice(-1)[0].r)) + 1;
  const C = Math.max(...words.map(w => cellsOf(w).slice(-1)[0].c)) + 1;
  const nums = {};
  words.forEach((w, i) => { const k = key(w.row, w.col); if (!(k in nums)) nums[k] = Object.keys(nums).length + 1; });

  const [fill, setFill] = useState({});
  const [cur, setCur] = useState({ w: words[0].id, k: 0 });
  const goalMet = Object.keys(want).every(k => fill[k] === want[k]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      words: words.map(w => `${nums[key(w.row, w.col)]} ${w.dir === 'a' ? 'across' : 'down'} (${w.pic}): ${cellsOf(w).map(p => fill[key(p.r, p.c)] || '_').join('')}`).join('; '),
      cursorOn: (() => { const w = words.find(x => x.id === cur.w); return `${nums[key(w.row, w.col)]} ${w.dir === 'a' ? 'across' : 'down'}, square ${cur.k + 1}`; })(),
    });
  }, [fill, cur, goalMet]);

  const tapClue = w => { setCur({ w: w.id, k: 0 }); lumina.say(w.word); };
  const tapCell = (r, c) => {
    const here = words.filter(w => cellsOf(w).some(p => p.r === r && p.c === c));
    if (!here.length) return;
    const same = here.find(w => w.id === cur.w);
    const w = same && cellsOf(same).findIndex(p => p.r === r && p.c === c) === cur.k ? (here.find(x => x.id !== cur.w) || same) : (same || here[0]);
    setCur({ w: w.id, k: cellsOf(w).findIndex(p => p.r === r && p.c === c) });
  };
  const type = ch => {
    const w = words.find(x => x.id === cur.w), cs = cellsOf(w), p = cs[cur.k];
    setFill(o => ({ ...o, [key(p.r, p.c)]: ch }));
    if (cur.k < cs.length - 1) setCur({ w: w.id, k: cur.k + 1 });
  };
  const erase = () => {
    const w = words.find(x => x.id === cur.w), p = cellsOf(w)[cur.k], k = key(p.r, p.c);
    if (fill[k]) setFill(o => { const n = { ...o }; delete n[k]; return n; });
    else if (cur.k > 0) { const q = cellsOf(w)[cur.k - 1]; setFill(o => { const n = { ...o }; delete n[key(q.r, q.c)]; return n; }); setCur({ w: w.id, k: cur.k - 1 }); }
  };

  const W = 700, S = Math.min(62, 400 / Math.max(R, C)), GX = 24, GY = 20;
  const curW = words.find(x => x.id === cur.w), curCells = cellsOf(curW);
  // The mark for "tap to hear it": a plain speaker, not a picture.
  const speaker = (x, y, s = 1) => <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}><path d="M -10 -3.5 H -5.5 L 0 -8.5 V 8.5 L -5.5 3.5 H -10 Z" fill="#94a3b8" /><path d="M 4.5 -4.5 Q 7.5 0 4.5 4.5 M 8.5 -8 Q 13.5 0 8.5 8" /></g>;
  const KEYS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const KY = GY + Math.max(R * S, words.length * 74) + 24, KW = 58;
  const H = KY + 3 * 64 + 14;
  return (
    <Panel title="Picture Crossword" caption="Tap a picture to hear its word, then tap letters to spell it. Words share the letters where they cross.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs /><rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {Array.from({ length: R }).map((_, r) => Array.from({ length: C }).map((__, c) => {
          const k = key(r, c);
          if (!(k in want)) return null;
          const inCur = curCells.some(p => p.r === r && p.c === c), atCur = curCells[cur.k].r === r && curCells[cur.k].c === c;
          return <g key={k} id={'cell-' + r + '-' + c} onClick={() => tapCell(r, c)} style={{ cursor: 'pointer' }}>
            <rect x={GX + c * S} y={GY + r * S} width={S - 3} height={S - 3} rx="6" fill={atCur ? '#fde047' : inCur ? '#fef9c3' : '#f8fafc'} stroke="#334155" strokeWidth="2" />
            {k in nums ? <text x={GX + c * S + 5} y={GY + r * S + 14} fontSize="12" fontWeight="800" fill="#475569">{nums[k]}</text> : null}
            {fill[k] ? <text x={GX + c * S + (S - 3) / 2} y={GY + r * S + (S - 3) / 2 + 3} textAnchor="middle" dominantBaseline="middle" fontSize={S * 0.55} fontWeight="800" fill="#0f172a">{fill[k]}</text> : null}
          </g>;
        }))}
        {words.map((w, i) => {
          const x = 460, y = GY + i * 74, on = w.id === cur.w;
          return <g key={w.id} id={'clue-' + w.id} onClick={() => tapClue(w)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width="216" height="64" rx="12" fill={on ? '#1d4ed8' : '#1e293b'} stroke={on ? '#93c5fd' : '#475569'} strokeWidth={on ? 3 : 2} />
            <text x={x + 16} y={y + 34} dominantBaseline="middle" fontSize="20" fontWeight="800" fill="#f1f5f9">{nums[key(w.row, w.col)] + (w.dir === 'a' ? ' →' : ' ↓')}</text>
            <Drawn lift x={x + 118} y={y + 31} textAnchor="middle" dominantBaseline="middle" fontSize="44">{w.pic}</Drawn>
            {speaker(x + 184, y + 32, 1.3)}
          </g>;
        })}
        {KEYS.map((row, ri) => row.split('').map((ch, k) => {
          const x = (W - row.length * (KW + 8)) / 2 + k * (KW + 8) - (ri === 2 ? 36 : 0), y = KY + ri * 64;
          return <g key={ch} id={'key-' + ch} onClick={() => type(ch)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width={KW} height="56" rx="10" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
            <text x={x + KW / 2} y={y + 30} textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="700" fill="#0f172a">{ch}</text>
          </g>;
        }))}
        <g id="key-erase" onClick={erase} style={{ cursor: 'pointer' }}>
          <rect x={(W + 7 * (KW + 8)) / 2 - 28} y={KY + 128} width="96" height="56" rx="10" fill="#fecaca" stroke="#991b1b" strokeWidth="1.5" />
          <text x={(W + 7 * (KW + 8)) / 2 + 20} y={KY + 158} textAnchor="middle" dominantBaseline="middle" fontSize="18" fontWeight="800" fill="#7f1d1d">erase</text>
        </g>
      </svg>
    </Panel>
  );
}
