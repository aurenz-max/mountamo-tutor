function Display({ params, lumina }) {
  // Key Letters (ready for kindergarten): find a letter on a computer keyboard. The keys show capital letters, the way
  // real keyboards do. A card shows a letter (a capital, then a small one, whose key is its capital), then the tutor
  // only says a letter's name, then the card shows a short word to type in order. Pressed letters appear on the strip
  // above the keys; the back key rubs out the last one. Real keys work, and so do the drawn ones. Letter names and
  // shapes (b and d, m and n), capital and small, and a first typed word. The kit's useKeys.
  // params.card: what the card shows (a letter or a word; '' for no card). params.small: true shows the card in small
  // letters. params.want: the letters to type, in order. params.pic: a picture beside a word.
  const W = 680, H = 450;
  const want = String(params.want || 'b').toLowerCase().replace(/[^a-z]/g, '').slice(0, 6) || 'b';
  const card = typeof params.card === 'string' ? params.card : want;
  const small = params.small === true;
  const word = want.length > 1;
  const [typed, setTyped] = useState('');
  const keys = useKeys((k) => {
    if (k === 'backspace' || k === 'back') { setTyped(t => t.slice(0, -1)); return; }
    if (!/^[a-z]$/.test(k)) return;
    playDrum('tap', { loud: 0.3 });
    setTyped(t => (word ? (t + k).slice(0, 6) : k));
  });
  useEffect(() => {
    lumina.goal(typed === want);
    lumina.scene({ card: card ? `the card shows ${small ? 'small' : 'capital'} ${card.split('').join(' ')}${params.pic ? ' beside a picture' : ''}` : 'no card',
      lettersOnTheStrip: typed ? typed.toUpperCase().split('').join(' ') : 'none yet', keysShow: 'capital letters, like a real keyboard' });
  }, [typed]);

  const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const KW = 58, GAP = 6;
  const key = (id, x, y, w, label, name) => {
    const down = keys.down === name;
    return <g key={id} id={id} onClick={() => keys.press(name)} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y + (down ? 3 : 0)} width={w} height={KW} rx="9" fill={down ? '#cbd5e1' : '#f8fafc'} stroke="#334155" strokeWidth="2.5" />
      <text x={x + w / 2} y={y + (down ? 3 : 0) + 39} textAnchor="middle" fontSize="27" fontWeight="700" fill="#1e293b" style={{ pointerEvents: 'none' }}>{label}</text>
    </g>;
  };
  const top = 236;
  return (
    <Panel title="Key Letters" caption="Press a letter key on your keyboard, or tap one here.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="#16244f" />
        {card && <g style={{ pointerEvents: 'none' }}>
          <rect x="30" y="24" width={word ? 260 : 150} height="160" rx="16" fill="#fff" stroke="#6366f1" strokeWidth="5" />
          <text x={word ? 160 : 105} y={word ? 118 : 140} textAnchor="middle" fontSize={word ? 64 : 110} fontWeight="700" fill="#1e1b4b" fontFamily="Andika, 'Comic Sans MS', sans-serif">{small ? card.toLowerCase() : card.toUpperCase()}</text>
          {params.pic && <Drawn x="160" y="170" textAnchor="middle" fontSize="54">{params.pic}</Drawn>}
        </g>}
        <g style={{ pointerEvents: 'none' }}>
          <rect x={card ? (word ? 320 : 220) : 140} y="54" width={card ? (word ? 330 : 300) : 400} height="100" rx="12" fill="#1e293b" />
          {typed.split('').map((c, i) => <text key={i} x={(card ? (word ? 320 : 220) : 140) + 40 + i * 50} y="126" fontSize="56" fontWeight="700" fill="#fde047" textAnchor="middle">{c.toUpperCase()}</text>)}
        </g>
        <rect x="14" y={top - 12} width={W - 28} height="214" rx="14" fill="#334155" />
        {ROWS.map((row, r) => row.split('').map((L, i) => key('key-' + L.toLowerCase(), 24 + r * 30 + i * (KW + GAP), top + r * (KW + GAP), KW, L, L.toLowerCase())))}
        {key('key-back', 24 + 60 + 7 * (KW + GAP), top + 2 * (KW + GAP), KW * 2 + GAP, '⌫', 'back')}
      </svg>
    </Panel>
  );
}
