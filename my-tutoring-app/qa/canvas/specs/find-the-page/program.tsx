function Display({ params, lumina }) {
  // A closed book, its contents page, a reader who shows a picture of what they want to read about, and the book's
  // page tabs. The child taps the tab of the page that part starts on; a bookmark goes there. The book never opens,
  // so paging until the picture appears is not possible.
  // params.book: the book's title and cover emoji { title, pic }. params.lines: [{ pic (optional), word, page }].
  // params.wants: { pic, word } what the reader shows. params.pages: how many page tabs (up to 12).
  const book = params.book && typeof params.book === 'object' ? params.book : { title: 'Animals', pic: '🐾' };
  const lines = (Array.isArray(params.lines) ? params.lines : [{ pic: '🐶', word: 'dogs', page: 2 }, { pic: '🐸', word: 'frogs', page: 5 }]).slice(0, 5);
  const wants = params.wants && typeof params.wants === 'object' ? params.wants : { pic: '🐸', word: 'frogs' };
  const pages = Math.max(6, Math.min(12, Number(params.pages) || 12));

  const [mark, setMark] = useState(null);

  const keyLine = lines.find(l => l.word === wants.word) || lines[0];
  const key = keyLine.page;
  // The child who counts down the list opens the page with the line's number.
  const byPosition = lines.indexOf(keyLine) + 1;

  useEffect(() => {
    lumina.answer(key, byPosition !== key ? [{ says: byPosition, because: 'counted down the list to the line and used that count as the page' }] : []);
  }, []);
  useEffect(() => {
    lumina.goal(mark === key);
    lumina.scene({
      book: book.title,
      contentsPage: lines.map(l => l.word + (l.pic ? ' (with a picture)' : ' (word only)') + ': page ' + l.page),
      readerWantsToReadAbout: wants.word,
      pageTabs: '1 to ' + pages,
      bookmarkOnPage: mark === null ? 'none yet' : mark,
    });
  }, [mark]);

  const W = 680, H = 392, LX = 16, LW = 330, LH = 296, TY = 326, TW = 50;
  const lineY = k => 86 + k * (lines.length > 4 ? 46 : 54);
  const tabX = n => (W - pages * (TW + 4)) / 2 + (n - 1) * (TW + 4);

  // A paw print: one pad and four toes.
  const pawArt = (x, y, s, color) => <g fill={color} style={{ pointerEvents: 'none' }}><path d={`M ${x} ${y - s * 0.06} C ${x + s * 0.2} ${y - s * 0.06} ${x + s * 0.34} ${y + s * 0.2} ${x + s * 0.27} ${y + s * 0.34} C ${x + s * 0.2} ${y + s * 0.44} ${x + s * 0.1} ${y + s * 0.34} ${x} ${y + s * 0.34} C ${x - s * 0.1} ${y + s * 0.34} ${x - s * 0.2} ${y + s * 0.44} ${x - s * 0.27} ${y + s * 0.34} C ${x - s * 0.34} ${y + s * 0.2} ${x - s * 0.2} ${y - s * 0.06} ${x} ${y - s * 0.06} Z`} />{[[-0.36, -0.03, -24], [-0.14, -0.27, -8], [0.14, -0.27, 8], [0.36, -0.03, 24]].map(([a, b, r]) => <ellipse key={a} cx={x + s * a} cy={y + s * b} rx={s * 0.1} ry={s * 0.145} transform={`rotate(${r} ${x + s * a} ${y + s * b})`} />)}</g>;

  return (
    <Panel title="Find the Page" caption="Tap a page tab to put the bookmark on that page.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        {/* contents page */}
        <rect x={LX} y="14" width={LW} height={LH} rx="10" fill="#1a2744" stroke="#e8c48a" strokeWidth="2" /><path d={`M ${LX + 14} 60 H ${LX + LW - 14}`} stroke="#e8c48a" strokeOpacity="0.5" strokeWidth="1.5" />
        <text x={LX + LW / 2} y="48" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fcd9a0">Contents</text>
        {lines.map((l, k) => <g key={k} id={'line-' + (k + 1)}>
          {l.pic && <Drawn x={LX + 38} y={lineY(k) + 2} textAnchor="middle" dominantBaseline="middle" lift fontSize="40">{l.pic === '🐴' ? '🐎' : l.pic}</Drawn>}
          <text x={LX + (l.pic ? 70 : 28)} y={lineY(k) + 8} fontSize="24" fill="#f1f5f9">{l.word}</text>
          <line x1={LX + (l.pic ? 70 : 28) + String(l.word).length * 14 + 10} y1={lineY(k) + 8} x2={LX + LW - 62} y2={lineY(k) + 8} stroke="#94a3b8" strokeWidth="2" strokeDasharray="2 7" />
          <text x={LX + LW - 34} y={lineY(k) + 9} textAnchor="middle" fontSize="26" fontWeight="700" fill="#f1f5f9">{l.page}</text>
        </g>)}
        {/* the closed book */}
        <Art.Shadow x={444} y={304} w={150} h={7} />
        <path d="M 384 134 H 510 V 302 H 384 Z" fill="#d9d2c0" />{[0, 1, 2].map(k => <path key={k} d={`M 384 ${297 + k * 2} H 510 M ${506 + k * 1.5} 136 V 300`} stroke="#8d8672" strokeWidth="0.6" />)}
        <rect x="376" y="130" width="130" height="164" rx="6" fill="#2456c9" /><rect x="376" y="130" width="130" height="164" rx="6" fill={Art.fill.shade} stroke="#8fb4ff" strokeWidth="2" />
        <rect x="376" y="130" width="15" height="164" rx="4" fill="#173a8f" /><path d="M 392 131 V 293" stroke="#8fb4ff" strokeOpacity="0.5" strokeWidth="1.5" />
        <rect x="400" y="140" width="98" height="144" rx="4" fill="none" stroke="#ffd98a" strokeOpacity="0.7" strokeWidth="1.5" />
        {book.pic === '🐾' ? pawArt(449, 200, 56, '#ffe2ae') : <Drawn x="448" y="200" textAnchor="middle" dominantBaseline="middle" lift fontSize="58">{book.pic}</Drawn>}
        <text x="449" y="262" textAnchor="middle" fontSize={Math.min(18, 160 / String(book.title).length)} fontWeight="700" fill="#f8fafc">{book.title}</text>
        {/* the reader and what they want */}
        <Drawn x="600" y="250" textAnchor="middle" dominantBaseline="middle" fontSize="84">🧒</Drawn>
        <rect x="548" y="20" width="104" height="104" rx="22" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <circle cx="596" cy="140" r="8" fill="#1e293b" stroke="#475569" strokeWidth="2" /><circle cx="600" cy="162" r="5" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <Drawn id="wants" x="600" y="74" textAnchor="middle" dominantBaseline="middle" lift fontSize="72">{wants.pic}</Drawn>
        {/* page tabs */}
        {Array.from({ length: pages }, (_, i) => i + 1).map(n => (
          <g key={n} id={'tab-' + n} style={{ cursor: 'pointer' }} onClick={() => setMark(n)}>
            <rect x={tabX(n)} y={TY} width={TW} height="56" rx="10" fill={mark === n ? '#334155' : '#1e293b'} stroke={mark === n ? '#22d3ee' : '#64748b'} strokeWidth={mark === n ? 3.5 : 2} />
            <text x={tabX(n) + TW / 2} y={TY + 30} textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="700" fill="#e2e8f0">{n}</text>
            {mark === n && <g style={{ pointerEvents: 'none' }}><path d={`M ${tabX(n) + TW / 2 - 9} ${TY - 27} h 18 v 32 l -9 -8 l -9 8 z`} fill="#c98a1e" /><path d={`M ${tabX(n) + TW / 2 - 9} ${TY - 27} h 18 v 32 l -9 -8 l -9 8 z`} fill={Art.fill.shade} stroke="#ffe59a" strokeWidth="1.8" strokeLinejoin="round" /></g>}
          </g>))}
      </svg>
    </Panel>
  );
}
