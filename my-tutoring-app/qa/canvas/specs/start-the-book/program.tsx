function Display({ params, lumina }) {
  // Start the book (ready for kindergarten): how a book works before a child can read one. First three books lie on a rug
  // and one is ready to open: the front is up and it is the right way round. Then the book is open, with a picture and two
  // lines of words, and the child puts Bear's paw on a word: where reading starts, which word is next, what comes after the
  // end of a line. The paw goes wherever the child taps.
  // params.show: 'covers' | 'page'. params.books: three of 'front', 'upside' (upside down), 'back'.
  // params.read: the word Bear has just read, 0-5 (-1 = none yet). params.want: the word or book that is asked for.
  // The letters are print to look at. Nothing here asks the child to read a word.
  const W = 680, H = 460;
  const covers = params.show !== 'page', want = Number(params.want) || 0, read = Number.isFinite(Number(params.read)) && params.read !== undefined ? Number(params.read) : -1;
  const books = (Array.isArray(params.books) && params.books.length === 3 ? params.books : ['upside', 'front', 'back']);
  const WORDS = ['The', 'duck', 'ran', 'to', 'the', 'pond'];
  const [tap, setTap] = useState(null); // a book or word index, or 'picture'
  const BOOK = { front: 'front cover up', upside: 'upside down', back: 'back cover up' };
  const place = i => (i === 'picture' ? 'on the picture' : `word ${(i % 3) + 1} of the ${i < 3 ? 'top' : 'bottom'} line`);

  useEffect(() => {
    lumina.goal(tap === want);
    lumina.scene(covers ? { booksLeftToRight: books.map(b => BOOK[b]), bookPicked: tap === null ? 'none yet' : BOOK[books[tap]] } : { openBook: 'a picture on top and two lines of three words', bearHasJustRead: read < 0 ? 'nothing yet' : place(read), pawIs: tap === null ? 'not on the book' : place(tap) });
  }, [tap]);

  const duck = s => <g transform={`scale(${s})`} stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round"><path d="M -44 8 Q -58 -12 -40 -10 Q -10 -14 4 -6 Q 2 -44 26 -44 Q 48 -42 44 -20 Q 40 -4 34 4 Q 36 36 0 36 Q -34 36 -44 8 Z" fill="#facc15" /><path d="M 44 -26 L 64 -20 L 44 -13 Z" fill="#f97316" /><circle cx="31" cy="-28" r="4" fill="#1c1917" stroke="none" /><path d="M -22 6 Q -4 -2 10 8 Q 0 24 -22 6 Z" fill="#eab308" /></g>;
  const paw = <g style={{ pointerEvents: 'none' }}><path d="M -20 42 V 18 Q -22 -6 0 -6 Q 22 -6 20 18 V 42 Q 0 50 -20 42 Z" fill="#b5763a" stroke="#ffb56e" strokeWidth="3" /><ellipse cy="14" rx="11" ry="9" fill="#f0cfa4" />{[-12, 0, 12].map(x => <circle key={x} cx={x} cy={x ? -1 : -4} r="4.5" fill="#f0cfa4" />)}</g>;
  const shut = kind => <g>
    <path d="M -76 -98 L -66 -108 H 92 L 82 -98 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" /><path d="M 82 -98 L 92 -108 V 92 L 82 102 Z" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="2" /><path d="M 87 -100 V 94" stroke="#94a3b8" strokeWidth="1.5" />
    <rect x="-82" y="-98" width="164" height="200" rx="6" fill="#3f7fbf" stroke="#6eb7ff" strokeWidth="3" />
    {kind === 'back' ? <g><rect x="66" y="-98" width="16" height="200" fill="#1e3a5f" opacity="0.55" /><rect x="-60" y="62" width="44" height="26" fill="#fff" />{[0, 5, 9, 16, 20, 27, 31].map(x => <path key={x} d={`M ${-56 + x} 66 V 84`} stroke="#1e293b" strokeWidth={x % 2 ? 3 : 1.5} />)}</g>
      : <g transform={kind === 'upside' ? 'rotate(180 0 2)' : undefined}><rect x="-82" y="-98" width="16" height="200" fill="#1e3a5f" opacity="0.55" /><rect x="-54" y="-38" width="124" height="122" rx="8" fill="#d7f0fb" stroke="#6ed3ff" strokeWidth="2" /><path d="M -53 46 Q 8 32 69 46 V 76 Q 69 83 62 83 H -46 Q -53 83 -53 76 Z" fill="#5cb8dc" /><g transform="translate(4 18)">{duck(0.92)}</g>{'DUCK'.split('').map((l, i) => <text key={i} x={-35 + i * 29} y="-66" textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#fde68a">{l}</text>)}</g>}
  </g>;
  const bx = i => 340 + (i - 1) * 214, wx = i => 168 + (i % 3) * 172, wy = i => (i < 3 ? 276 : 368);

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="sbRug" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#704828" /><stop offset="1" stopColor="#513924" /></linearGradient>
          <linearGradient id="sbPage" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d9cfb8" /><stop offset="0.08" stopColor="#fffdf5" /><stop offset="1" stopColor="#fffaf0" /></linearGradient>
          <clipPath id="sbView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#sbView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#sbRug)" />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M 0 ${i * 62 + 22} H 680`} stroke="#8a6238" strokeOpacity="0.3" strokeWidth="3" />)}
            {covers && <g><ellipse cx="340" cy="238" rx="330" ry="196" fill="#3f2a72" /><ellipse cx="340" cy="238" rx="306" ry="176" fill="none" stroke="#ddd0f5" strokeWidth="6" strokeDasharray="16 12" /></g>}
          </g>
          {covers ? books.map((b, i) => <g key={i} id={'book-' + i} onClick={() => setTap(i)} style={{ cursor: 'pointer', transform: `translate(${bx(i)}px, ${tap === i ? 206 : 228}px)`, transition: 'transform .2s' }}><rect x="-74" y="-82" width="172" height="200" rx="8" fill="#000" opacity="0.25" /><g style={{ pointerEvents: 'none' }}>{shut(b)}{tap === i && <g transform="translate(0 88)">{paw}</g>}</g></g>)
            : <g>
              <g style={{ pointerEvents: 'none' }}><rect x="42" y="30" width="612" height="414" rx="12" fill="#000" opacity="0.25" /><rect x="30" y="18" width="620" height="418" rx="12" fill="#3f7fbf" stroke="#6eb7ff" strokeWidth="3" /><path d="M 44 28 H 634 V 426 H 44 Z" fill="#66472e" /><path d="M 44 28 H 628 V 420 H 44 Z" fill="url(#sbPage)" stroke="#b8ad92" strokeWidth="1.5" /></g>
              {WORDS.map((w, i) => <g key={i} id={'word-' + i} onClick={() => setTap(i)} style={{ cursor: 'pointer' }} transform={`translate(${wx(i)} ${wy(i)})`}><rect x="-82" y="-42" width="164" height="78" rx="14" fill={read === i ? '#fde68a' : '#fff'} fillOpacity={read === i ? 0.9 : 0.001} /><g style={{ pointerEvents: 'none' }}>{w.split('').map((l, k) => <text key={k} x={(k - (w.length - 1) / 2) * 32} y="0" textAnchor="middle" dominantBaseline="central" fontSize="52" fontFamily="'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b">{l}</text>)}</g></g>)}
              <g id="picture" onClick={() => setTap('picture')} style={{ cursor: 'pointer' }}><rect x="196" y="44" width="288" height="176" rx="10" fill="#d7f0fb" stroke="#7c93b8" strokeWidth="3" /><g style={{ pointerEvents: 'none' }}><path d="M 198 150 Q 270 128 340 146 T 482 140 V 210 Q 482 218 474 218 H 206 Q 198 218 198 210 Z" fill="#153423" /><ellipse cx="422" cy="188" rx="54" ry="18" fill="#5cb8dc" /><circle cx="226" cy="74" r="16" fill="#fde047" /><g transform="translate(296 148)">{duck(0.95)}</g></g></g>
              {tap !== null && <g transform={tap === 'picture' ? 'translate(340 176)' : `translate(${wx(tap)} ${wy(tap) + 26})`}>{paw}</g>}
            </g>}
        </g>
      </svg>
    </Panel>
  );
}
