function Display({ params, lumina }) {
  // Next page: an open book shows three pages of a pattern story, each with its repeated line printed under it (the
  // tutor reads them). On some stories someone peeks in at the edge of page three. Page four is blank: the child taps
  // characters and places in the tray to put them on page four, left to right (tap one on the page to take it off).
  // params.pages: three lists of keys, left to right. params.lines: the line under each page. params.peek: the key
  // peeking in, or null. params.pattern: 'repeat' | 'addon' | 'chain' | 'back' (read by the goal only).
  // params.extras: more keys in the tray. Nothing shows whether page four is right: the lesson's Check does that.
  const E = {
    bear: '🐻', cat: '🐱', dog: '🐶', pig: '🐷', duck: '🦆', hen: '🐔', cow: '🐮', frog: '🐸', fox: '🦊', mouse: '🐭',
    bird: '🐦', rabbit: '🐰', house: '🏠', tree: '🌳', pond: '🌊', moon: '🌙', sun: '☀️', owl: '🦉',
  };
  const pages = (Array.isArray(params.pages) && params.pages.length === 3 ? params.pages : [['bear', 'cat'], ['bear', 'dog'], ['bear', 'pig']]).map(p => p.filter(k => E[k]));
  const lines = Array.isArray(params.lines) ? params.lines.map(String) : ['', '', ''];
  const peek = E[params.peek] ? params.peek : null;
  const pattern = ['repeat', 'addon', 'chain', 'back'].includes(params.pattern) ? params.pattern : 'repeat';
  const extras = (Array.isArray(params.extras) ? params.extras : []).filter(k => E[k]);

  const expected = pattern === 'repeat' ? [...pages[2].filter(k => k !== pages[2][pages[2].length - 1]), ...(peek ? [peek] : [])]
    : pattern === 'addon' ? [...pages[2], ...(peek ? [peek] : [])]
    : pattern === 'chain' ? [pages[2][pages[2].length - 1], ...(peek ? [peek] : [])]
    : pages[0];
  const tray = [...new Set([...pages.flat(), ...(peek ? [peek] : []), ...extras])].sort();

  const [page4, setPage4] = useState([]);
  const goalMet = pattern === 'addon'
    ? page4.length === expected.length && page4.every((k, i) => k === expected[i])
    : page4.length === expected.length && expected.every(k => page4.includes(k));
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      pages: pages.map((p, i) => `page ${i + 1}: ${p.join(', ')}${lines[i] ? ` ("${lines[i]}")` : ''}`).join('; '),
      peekingIn: peek || 'nobody',
      pageFour: page4.join(', ') || 'blank',
    });
  }, [page4, goalMet]);

  const add = k => setPage4(P => (P.includes(k) || P.length >= 5 ? P : [...P, k]));
  const remove = k => setPage4(P => P.filter(x => x !== k));

  const W = 680, PW = 200, PG = 20, PY = 16, PH = 150, LINE_H = 46;
  const ppx = i => (W - (3 * PW + 2 * PG)) / 2 + i * (PW + PG);
  const P4_Y = PY + PH + LINE_H + 18, P4_H = 120;
  const TRAY_Y = P4_Y + P4_H + 18, TC = 6, TRAY_H = Math.ceil(tray.length / TC) * 76 + 16;
  const H = TRAY_Y + TRAY_H + 12;
  const sizeFor = n => (n <= 2 ? 52 : n === 3 ? 44 : 34);
  // The pond is drawn (blue water with a reed), not the wave emoji, so a child can name it. Every other key is its emoji.
  const Thing = ({ k, x, y, size }) => k === 'pond'
    ? <g style={{ pointerEvents: 'none' }}>
        <ellipse cx={x} cy={y + size * 0.18} rx={size * 0.55} ry={size * 0.26} fill="#3b82f6" stroke="#1d4ed8" strokeWidth="2" />
        <ellipse cx={x - size * 0.12} cy={y + size * 0.12} rx={size * 0.22} ry={size * 0.07} fill="#93c5fd" opacity="0.8" />
        <path d={`M ${x + size * 0.38} ${y + size * 0.2} Q ${x + size * 0.34} ${y - size * 0.15} ${x + size * 0.42} ${y - size * 0.42}`} stroke="#15803d" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x={x + size * 0.36} y={y - size * 0.5} width={size * 0.1} height={size * 0.24} rx={size * 0.05} fill="#78350f" />
      </g>
    : <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} style={{ pointerEvents: 'none' }}>{E[k]}</text>;
  // Page characters sit between the page number and the right edge (or the visitor peeking in), never on a border.
  const PEEK_SIZE = 64, PEEK_SHOW = 32;
  const pageLayout = (i, n) => {
    const x = ppx(i), L = x + 14, R = x + PW - (i === 2 && peek ? PEEK_SHOW + 10 : 12), w = R - L;
    const s = Math.min(sizeFor(n), Math.floor((w - (n - 1) * 12) / n));
    return { s, at: j => (L + R) / 2 + (j - (n - 1) / 2) * (s + 12) };
  };

  return (
    <Panel title="Next Page" caption="Tap a character in the tray to put it on page 4. Tap one on page 4 to take it off.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {pages.map((p, i) => {
          const x = ppx(i), { s, at } = pageLayout(i, p.length);
          return <g key={i}>
            <rect x={x} y={PY} width={PW} height={PH} rx="10" fill="#fef9ef" stroke="#d6b37a" strokeWidth="2" />
            <text x={x + 14} y={PY + 20} fontSize="14" fill="#92400e">{i + 1}</text>
            {p.map((k, j) => <Thing key={k} k={k} x={at(j)} y={PY + PH / 2 + 8} size={s} />)}
            {i === 2 && peek && <g>
              <clipPath id="peek-clip"><rect x={x + PW - PEEK_SHOW} y={PY} width={PEEK_SHOW} height={PH} /></clipPath>
              <text x={x + PW - 12} y={PY + PH / 2 + 8} textAnchor="middle" dominantBaseline="central" fontSize={PEEK_SIZE} clipPath="url(#peek-clip)">{E[peek]}</text>
            </g>}
            <text x={x + PW / 2} y={PY + PH + 18} textAnchor="middle" fontSize={lines[i] && lines[i].length > 26 ? 13 : 15} fill="#cbd5e1">{lines[i] || ''}</text>
          </g>;
        })}
        <rect x="20" y={P4_Y} width={W - 40} height={P4_H} rx="12" fill="#fef9ef" stroke="#d6b37a" strokeWidth="2" strokeDasharray="8 6" />
        <text x="36" y={P4_Y + 22} fontSize="14" fill="#92400e">4</text>
        {page4.map((k, j) => {
          const x = W / 2 + (j - (page4.length - 1) / 2) * 96;
          return <g key={k} onClick={() => remove(k)}>
            <rect style={{ cursor: 'pointer' }} id={'p4-' + k} x={x - 40} y={P4_Y + 20} width="80" height="80" rx="10" fill="transparent" />
            <Thing k={k} x={x} y={P4_Y + 62} size={56} />
          </g>;
        })}
        <rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {tray.map((k, j) => {
          const row = Math.floor(j / TC), inRow = Math.min(TC, tray.length - row * TC);
          const x = W / 2 + ((j % TC) - (inRow - 1) / 2) * 98, y = TRAY_Y + 46 + row * 76, used = page4.includes(k);
          return <g key={k} onClick={() => add(k)} opacity={used ? 0.3 : 1}>
            <rect style={{ cursor: used ? 'default' : 'pointer' }} id={'tray-' + k} x={x - 34} y={y - 34} width="68" height="68" rx="12" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
            <Thing k={k} x={x} y={y} size={44} />
          </g>;
        })}
      </svg>
    </Panel>
  );
}
