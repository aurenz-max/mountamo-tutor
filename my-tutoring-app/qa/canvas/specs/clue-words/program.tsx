function Display({ params, lumina }) {
  // Clue Words: the meaning of a word you do not know can come from the words around it: a meaning set off in commas,
  // examples, an opposite, or what a character does next. A short passage holds a made-up word in bold. The child taps
  // the words that give its meaning away (they light up; tap again to let go), taps the meaning it must have, and taps
  // the kind of clue. Some passages give no clue at all. Tapping the bold word reads the passage aloud.
  // params.text: the passage; the made-up word is wrapped in *stars*. params.clue: [first, last] word indexes of the
  //   clue span (read by the goal only; null when there is no clue). params.meanings: [{ id, pic, text }].
  // params.want: the right meaning id. params.type: 'def' | 'ex' | 'opp' | 'act' | 'none' (read by the goal only).
  const words = String(params.text || 'We rowed across the lake in a *blen,* a small boat, and fished until dark.').split(/\s+/);
  const isMade = w => /^\*.*\*[.,!?]?$/.test(w) || /^\*/.test(w);
  const show = w => w.replace(/\*/g, '');
  const meanings = Array.isArray(params.meanings) ? params.meanings.slice(0, 4) : [{ id: 'a', pic: '🚣', text: 'a small boat' }, { id: 'b', pic: '🐟', text: 'a fish' }];
  const TYPES = [{ k: 'def', label: ['says what', 'it is'] }, { k: 'ex', label: ['gives', 'examples'] }, { k: 'opp', label: ['says the', 'opposite'] },
    { k: 'act', label: ['shows what', 'happens'] }, { k: 'none', label: ['no clue', 'here'] }];

  const [lit, setLit] = useState([]);
  const [mean, setMean] = useState(null);
  const [type, setType] = useState(null);
  const span = Array.isArray(params.clue) ? params.clue : null;
  const inSpan = i => span && i >= span[0] && i <= span[1];
  const goalMet = mean === params.want && type === params.type
    && (span ? lit.length > 0 && lit.some(inSpan) && lit.every(inSpan) : lit.length === 0);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      passage: words.map(show).join(' '),
      wordsLit: lit.length ? lit.slice().sort((a, b) => a - b).map(i => show(words[i])).join(' ') : 'none',
      meaningPicked: mean ? meanings.find(m => m.id === mean).text : 'none',
      clueKind: type ? TYPES.find(t => t.k === type).label.join(' ') : 'none',
    });
  }, [lit, mean, type, goalMet]);

  const tapWord = i => {
    if (isMade(words[i])) { lumina.say(words.map(show).join(' ')); return; }
    setLit(o => (o.includes(i) ? o.filter(v => v !== i) : [...o, i]));
  };

  const W = 700, FS = 25, LH = 46, X0 = 26, XMAX = W - 26;
  let x = X0, ln = 0;
  const laid = words.map((w, i) => {
    const ww = show(w).length * FS * 0.5 + 12;
    if (x + ww > XMAX) { x = X0; ln += 1; }
    const at = { i, w, x, ln, ww };
    x += ww + 6;
    return at;
  });
  const PY = 22, passH = (ln + 1) * LH + 24;
  const MY = PY + passH + 40, TYy = MY + 146, H = TYy + 100;
  const mw = (W - 40 - (meanings.length - 1) * 12) / meanings.length;
  const tw = (W - 40 - 4 * 10) / 5;

  return (
    <Panel title="Clue Words" caption="Tap the words that give away what the bold word means. Then tap its meaning and the kind of clue.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs /><rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect x="12" y={PY - 8} width={W - 24} height={passH} rx="14" fill="#f8fafc" />
        {laid.map(p => {
          const y = PY + p.ln * LH + 8, on = lit.includes(p.i), made = isMade(p.w);
          return <g key={p.i} id={'w-' + p.i} onClick={() => tapWord(p.i)} style={{ cursor: 'pointer' }}>
            <rect x={p.x - 2} y={y} width={p.ww} height={LH - 8} rx="8" fill={on ? '#fde047' : 'transparent'} stroke={on ? '#a16207' : 'none'} strokeWidth="2" />
            <text x={p.x + p.ww / 2 - 2} y={y + (LH - 8) / 2 + 1} textAnchor="middle" dominantBaseline="middle" fontSize={FS}
              fontWeight={made ? 800 : 500} fill={made ? '#7c2d12' : '#0f172a'} textDecoration={made ? 'underline' : 'none'}>{show(p.w)}</text>
          </g>;
        })}
        <text x="20" y={MY - 12} fontSize="18" fontWeight="700" fill="#cbd5e1">It means:</text>
        {meanings.map((m, k) => {
          const mx = 20 + k * (mw + 12), on = mean === m.id;
          return <g key={m.id} id={'m-' + m.id} onClick={() => setMean(m.id)} style={{ cursor: 'pointer' }}>
            <rect x={mx} y={MY} width={mw} height="104" rx="14" fill={on ? '#1d4ed8' : '#1e293b'} stroke={on ? '#93c5fd' : '#475569'} strokeWidth={on ? 4 : 2} />
            {m.pic === '❓' ? <text x={mx + mw / 2} y={MY + 38} textAnchor="middle" dominantBaseline="middle" fontSize="44" fontWeight="800" fill="#f1f5f9">?</text> : <Drawn lift x={mx + mw / 2} y={MY + 34} textAnchor="middle" dominantBaseline="middle" fontSize="50">{m.pic}</Drawn>}
            <text x={mx + mw / 2} y={MY + 82} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(19, (mw - 12) / (m.text.length * 0.55))} fontWeight="700" fill="#f1f5f9">{m.text}</text>
          </g>;
        })}
        <text x="20" y={TYy - 12} fontSize="18" fontWeight="700" fill="#cbd5e1">The clue:</text>
        {TYPES.map((t, k) => {
          const tx = 20 + k * (tw + 10), on = type === t.k;
          return <g key={t.k} id={'t-' + t.k} onClick={() => setType(t.k)} style={{ cursor: 'pointer' }}>
            <rect x={tx} y={TYy} width={tw} height="76" rx="12" fill={on ? '#7c3aed' : '#1e293b'} stroke={on ? '#ddd6fe' : '#475569'} strokeWidth={on ? 4 : 2} />
            <text x={tx + tw / 2} y={TYy + 30} textAnchor="middle" fontSize="17" fontWeight="700" fill="#f1f5f9">{t.label[0]}</text>
            <text x={tx + tw / 2} y={TYy + 54} textAnchor="middle" fontSize="17" fontWeight="700" fill="#f1f5f9">{t.label[1]}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
