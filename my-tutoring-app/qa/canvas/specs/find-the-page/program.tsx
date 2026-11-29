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

  return (
    <Panel title="Find the Page" caption="Tap a page tab to put the bookmark on that page.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {/* contents page */}
        <rect x={LX} y="14" width={LW} height={LH} rx="12" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
        <text x={LX + LW / 2} y="48" textAnchor="middle" fontSize="20" fontWeight="700" fill="#0f172a">Contents</text>
        {lines.map((l, k) => <g key={k} id={'line-' + (k + 1)}>
          {l.pic && <text x={LX + 38} y={lineY(k) + 2} textAnchor="middle" dominantBaseline="middle" fontSize="34">{l.pic}</text>}
          <text x={LX + (l.pic ? 70 : 28)} y={lineY(k) + 8} fontSize="24" fill="#0f172a">{l.word}</text>
          <line x1={LX + (l.pic ? 70 : 28) + String(l.word).length * 14 + 10} y1={lineY(k) + 8} x2={LX + LW - 62} y2={lineY(k) + 8} stroke="#94a3b8" strokeWidth="2" strokeDasharray="2 7" />
          <text x={LX + LW - 34} y={lineY(k) + 9} textAnchor="middle" fontSize="26" fontWeight="700" fill="#0f172a">{l.page}</text>
        </g>)}
        {/* the closed book */}
        <rect x="376" y="130" width="130" height="170" rx="8" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="3" />
        <rect x="376" y="130" width="14" height="170" fill="#1e3a8a" />
        <text x="448" y="200" textAnchor="middle" dominantBaseline="middle" fontSize="50">{book.pic}</text>
        <text x="448" y="262" textAnchor="middle" fontSize="18" fontWeight="700" fill="#f8fafc">{book.title}</text>
        {/* the reader and what they want */}
        <text x="600" y="250" textAnchor="middle" dominantBaseline="middle" fontSize="64">🧒</text>
        <rect x="548" y="20" width="104" height="104" rx="22" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <circle cx="596" cy="140" r="8" fill="#1e293b" stroke="#475569" strokeWidth="2" /><circle cx="600" cy="162" r="5" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text id="wants" x="600" y="74" textAnchor="middle" dominantBaseline="middle" fontSize="60">{wants.pic}</text>
        {/* page tabs */}
        {Array.from({ length: pages }, (_, i) => i + 1).map(n => (
          <g key={n} id={'tab-' + n} style={{ cursor: 'pointer' }} onClick={() => setMark(n)}>
            <rect x={tabX(n)} y={TY} width={TW} height="56" rx="10" fill={mark === n ? '#334155' : '#1e293b'} stroke={mark === n ? '#22d3ee' : '#64748b'} strokeWidth={mark === n ? 3.5 : 2} />
            <text x={tabX(n) + TW / 2} y={TY + 30} textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="700" fill="#e2e8f0">{n}</text>
            {mark === n && <text x={tabX(n) + TW / 2} y={TY - 12} textAnchor="middle" dominantBaseline="middle" fontSize="26">🔖</text>}
          </g>))}
      </svg>
    </Panel>
  );
}
