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

  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  const land = (x, y, w, h) => <g><rect x={x} y={y} width={w} height={h} fill="#8fd0ee" /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.6" /><path d={`M ${x} ${y + h * 0.56} q ${w * 0.25} ${-h * 0.16} ${w * 0.5} ${-h * 0.03} t ${w * 0.5} ${-h * 0.03} V ${y + h} H ${x} Z`} fill="#3f8a55" /><path d={`M ${x} ${y + h * 0.56} q ${w * 0.25} ${-h * 0.16} ${w * 0.5} ${-h * 0.03} t ${w * 0.5} ${-h * 0.03} V ${y + h} H ${x} Z`} fill={Art.fill.shade} /></g>;
  const paw = <g style={{ pointerEvents: 'none' }}><ellipse cx="4" cy="42" rx="24" ry="8" fill="#020617" opacity="0.35" filter={Art.filter.soft} /><path d="M -20 42 V 18 Q -22 -6 0 -6 Q 22 -6 20 18 V 42 Q 0 50 -20 42 Z" fill="#a8652c" stroke="#ffb56e" strokeWidth="2.5" /><path d="M -20 42 V 18 Q -22 -6 0 -6 Q 22 -6 20 18 V 42 Q 0 50 -20 42 Z" fill={Art.fill.cylinder} opacity="0.7" /><ellipse cy="14" rx="11" ry="9" fill="#f0cfa4" /><ellipse cy="14" rx="11" ry="9" fill={Art.fill.sheen} opacity="0.7" />{[-12, 0, 12].map(x => <circle key={x} cx={x} cy={x ? -1 : -4} r="4.5" fill="#f0cfa4" />)}</g>;
  const cloth = <g><rect x="-82" y="-98" width="164" height="200" rx="6" fill="#2f6dac" /><rect x="-82" y="-98" width="164" height="200" rx="6" fill={Art.fill.shade} stroke="#7dbdf5" strokeWidth="2" /></g>;
  const spine = x => <g><rect x={x} y="-97" width="16" height="198" fill="#173a5e" opacity="0.6" /><path d={`M ${x < 0 ? x + 18 : x - 2} -96 V 100`} stroke="#0b2038" strokeOpacity="0.55" strokeWidth="3" /><path d={`M ${x < 0 ? x + 21 : x - 5} -96 V 100`} stroke="#fff" strokeOpacity="0.22" strokeWidth="2" /></g>;
  const shut = kind => <g>
    <path d="M -76 -98 L -66 -108 H 92 L 82 -98 Z" fill="#f3ead6" /><path d="M 82 -98 L 92 -108 V 92 L 82 102 Z" fill="#d6c9ac" />{[84, 86.5, 89].map(x => <path key={x} d={`M ${x} ${-98 - (x - 82)} V ${102 - (x - 82)}`} stroke="#8d7f60" strokeOpacity="0.7" strokeWidth="1" />)}{[-101, -104].map(y => <path key={y} d={`M ${-76 - (y + 98)} ${y} H ${82 - (y + 98)}`} stroke="#a89a78" strokeOpacity="0.7" strokeWidth="1" />)}
    {cloth}
    {kind === 'back' ? <g>{spine(66)}<rect x="-60" y="62" width="44" height="26" fill="#fff" />{[0, 5, 9, 16, 20, 27, 31].map(x => <path key={x} d={`M ${-56 + x} 66 V 84`} stroke="#1e293b" strokeWidth={x % 2 ? 3 : 1.5} />)}</g>
      : <g transform={kind === 'upside' ? 'rotate(180 0 2)' : undefined}>{spine(-82)}<g clipPath="url(#sbCover)">{land(-54, -38, 124, 122)}<ellipse cx="8" cy="80" rx="70" ry="22" fill="#1b6fa3" /><ellipse cx="8" cy="80" rx="70" ry="22" fill={Art.fill.water} opacity="0.6" />{pic('duck', 6, 18, 86)}</g><rect x="-54" y="-38" width="124" height="122" rx="8" fill="none" stroke="#fde68a" strokeWidth="3" />{'DUCK'.split('').map((l, i) => <text key={i} x={-35 + i * 29} y="-66" textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#fde68a">{l}</text>)}</g>}
  </g>;
  const bx = i => 340 + (i - 1) * 214, wx = i => 168 + (i % 3) * 172, wy = i => (i < 3 ? 276 : 368);

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <clipPath id="sbCover"><rect x="-54" y="-38" width="124" height="122" rx="8" /></clipPath><clipPath id="sbPic"><rect x="196" y="44" width="288" height="176" rx="10" /></clipPath>
          <linearGradient id="sbPage" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d9cfb8" /><stop offset="0.08" stopColor="#fffdf5" /><stop offset="1" stopColor="#fffaf0" /></linearGradient>
          <clipPath id="sbView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#sbView)">
          <g style={{ pointerEvents: 'none' }}>
            <Art.Scene w={W} h={H} place="table" decor={false} />
            {covers && <g><ellipse cx="344" cy="248" rx="334" ry="200" fill="#020617" opacity="0.5" filter={Art.filter.soft} /><ellipse cx="340" cy="238" rx="330" ry="196" fill="#3a2670" stroke="#a78bfa" strokeWidth="2" />{[[306, 176, '#c4b5fd', 0.75], [276, 152, '#7c5cd6', 0.9], [240, 126, '#c4b5fd', 0.35]].map(([rx, ry, c, o]) => <ellipse key={rx} cx="340" cy="238" rx={rx} ry={ry} fill="none" stroke={c} strokeOpacity={o} strokeWidth="9" strokeDasharray="4 3" />)}<ellipse cx="340" cy="238" rx="330" ry="196" fill={Art.fill.shade} opacity="0.5" /></g>}
          </g>
          {covers ? books.map((b, i) => <g key={i} id={'book-' + i} onClick={() => setTap(i)} style={{ cursor: 'pointer', transform: `translate(${bx(i)}px, ${tap === i ? 206 : 228}px)`, transition: 'transform .2s' }}><rect x="-74" y="-84" width="176" height="200" rx="8" fill="#020617" opacity="0.6" filter={Art.filter.soft} /><g style={{ pointerEvents: 'none' }}>{shut(b)}{tap === i && <g transform="translate(0 88)">{paw}</g>}</g></g>)
            : <g>
              <g style={{ pointerEvents: 'none' }}><rect x="42" y="30" width="614" height="416" rx="12" fill="#020617" opacity="0.6" filter={Art.filter.soft} /><rect x="30" y="18" width="620" height="418" rx="12" fill="#2f6dac" /><rect x="30" y="18" width="620" height="418" rx="12" fill={Art.fill.shade} stroke="#7dbdf5" strokeWidth="2" /><path d="M 44 28 H 638 V 429 H 44 Z" fill="#cbbd9b" />{[631, 634.5].map(x => <path key={x} d={`M ${x} 30 V ${x - 206} H 46`} fill="none" stroke="#8d7f60" strokeOpacity="0.7" strokeWidth="1.2" />)}<path d="M 44 28 H 628 V 420 H 44 Z" fill="url(#sbPage)" stroke="#b8ad92" strokeWidth="1.5" /></g>
              {WORDS.map((w, i) => <g key={i} id={'word-' + i} onClick={() => setTap(i)} style={{ cursor: 'pointer' }} transform={`translate(${wx(i)} ${wy(i)})`}><rect x="-82" y="-42" width="164" height="78" rx="14" fill={read === i ? '#fde68a' : '#fff'} fillOpacity={read === i ? 0.9 : 0.001} /><g style={{ pointerEvents: 'none' }}>{w.split('').map((l, k) => <text key={k} x={(k - (w.length - 1) / 2) * 32} y="0" textAnchor="middle" dominantBaseline="central" fontSize="52" fontFamily="'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b">{l}</text>)}</g></g>)}
              <g id="picture" onClick={() => setTap('picture')} style={{ cursor: 'pointer' }}><rect x="196" y="44" width="288" height="176" rx="10" fill="#8fd0ee" /><g style={{ pointerEvents: 'none' }}><g clipPath="url(#sbPic)">{land(196, 44, 288, 176)}<circle cx="228" cy="74" r="16" fill="#fcd34d" /><circle cx="228" cy="74" r="16" fill={Art.fill.sheen} /><g transform="translate(400 72) scale(.5)">{pic('cloud', 0, 0, 100)}</g><ellipse cx="426" cy="190" rx="62" ry="20" fill="#1b6fa3" /><ellipse cx="426" cy="190" rx="62" ry="20" fill={Art.fill.water} opacity="0.7" /><path d="M 384 184 Q 410 174 440 175" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.5" strokeLinecap="round" /><Art.Shadow x={302} y={204} w={70} h={6} /><g transform="translate(600 0) scale(-1 1)">{pic('duck', 300, 146, 104)}</g></g><rect x="196" y="44" width="288" height="176" rx="10" fill="none" stroke="#5c78a8" strokeWidth="3" /></g></g>
              {tap !== null && <g transform={tap === 'picture' ? 'translate(340 176)' : `translate(${wx(tap)} ${wy(tap) + 26})`}>{paw}</g>}
            </g>}
        </g>
      </svg>
    </Panel>
  );
}
