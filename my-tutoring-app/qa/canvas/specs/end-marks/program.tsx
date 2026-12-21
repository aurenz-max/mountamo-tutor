function Display({ params, lumina }) {
  // Sign Painter: an end mark matches the kind of sentence. Telling gets a period, asking a question mark, a strong
  // feeling an exclamation mark. Each character holds a sign with a sentence and an empty place at its end; the face
  // and the scene show who tells, who asks and who shouts, so the mark comes from meaning, not from a first word.
  // The child taps a paint pot (. ? !) and then a sign's end to paint that mark; painting again replaces it.
  // params.signs: [{ id, who (an emoji: the character and their face), text (the sentence without its end mark),
  //   want ('.' | '?' | '!'; read by the goal only, never drawn or put in the scene) }], up to 3.
  const signs = (Array.isArray(params.signs) && params.signs.length ? params.signs : [
    { id: 'a', who: '🧒', text: 'I have a red ball', want: '.' },
  ]).slice(0, 3);
  const MARKS = ['.', '?', '!'];

  const [mark, setMark] = useState(() => Object.fromEntries(signs.map(s => [s.id, ''])));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = m => { picked.current = m; setPick(m); };

  const goalMet = signs.every(s => mark[s.id] === s.want);
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      signs: signs.map((s, i) => `sign ${i + 1}, held by ${s.who}: "${s.text}${mark[s.id] || ' (no end mark yet)'}"`).join('; '),
      paintPicked: pick === null ? 'none' : pick === '.' ? 'period' : pick === '?' ? 'question mark' : 'exclamation mark',
    });
  }, [mark, pick, goalMet]);

  const paint = id => { const m = picked.current; if (m === null) return; setMark(o => ({ ...o, [id]: m })); };

  const W = 700, CH = 120, GAP = 14, TOP = 16, FS = 30;
  const H = TOP + signs.length * (CH + GAP) + 120;
  const font = { fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' };

  const sign = (s, i) => {
    const y = TOP + i * (CH + GAP), mid = y + CH / 2;
    const tw = s.text.length * FS * 0.55, boxX = Math.min(150 + tw + 6, W - 86);
    return <g key={s.id}>
      <g id={'who-' + s.id} onClick={() => lumina.say(s.text + (mark[s.id] || ''))} style={{ cursor: 'pointer' }}>
        <rect x={12} y={y} width={118} height={CH} rx="16" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
        <text x={71} y={mid - 8} textAnchor="middle" dominantBaseline="central" fontSize="58" style={{ pointerEvents: 'none' }}>{s.who}</text>
        <text x={71} y={y + CH - 14} textAnchor="middle" fontSize="15" fill="#94a3b8" style={{ pointerEvents: 'none' }}>🔊</text>
      </g>
      <rect x={140} y={y + 12} width={W - 152} height={CH - 24} rx="10" fill="#fef3c7" stroke="#92400e" strokeWidth="3" />
      <text x={154} y={mid} dominantBaseline="central" fontSize={FS} fontWeight="600" fill="#1e293b" style={{ ...font, pointerEvents: 'none' }}>{s.text}</text>
      <g id={'end-' + s.id} onClick={() => paint(s.id)} style={{ cursor: pick !== null ? 'pointer' : 'default' }}>
        <rect x={boxX} y={mid - 30} width={52} height={60} rx="10" fill={mark[s.id] ? '#fde68a' : '#fffbeb'} stroke={pick !== null ? '#0891b2' : '#b45309'} strokeWidth="3" strokeDasharray={mark[s.id] ? undefined : '7 5'} />
        <text x={boxX + 26} y={mid + 2} textAnchor="middle" dominantBaseline="central" fontSize="40" fontWeight="800" fill="#7c2d12" style={{ ...font, pointerEvents: 'none' }}>{mark[s.id]}</text>
      </g>
    </g>;
  };

  const PY = TOP + signs.length * (CH + GAP) + 10, PW = 120, PG = 26;
  const px = j => (W - (3 * PW + 2 * PG)) / 2 + j * (PW + PG);
  return (
    <Panel title="Sign Painter" caption="Tap a paint pot, then tap the end of a sign to paint that mark. Tap a person to hear their sign.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {signs.map(sign)}
        <rect x={12} y={PY - 6} width={W - 24} height={100} rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {MARKS.map((m, j) => (
          <g key={m} id={'pot-' + ['period', 'question', 'exclaim'][j]} onClick={() => choose(m)} style={{ cursor: 'pointer' }}>
            <rect x={px(j)} y={PY + 8} width={PW} height={74} rx="16" fill={pick === m ? '#0e7490' : '#334155'} stroke={pick === m ? '#22d3ee' : '#94a3b8'} strokeWidth={pick === m ? 4 : 2} />
            <text x={px(j) + PW / 2} y={PY + 45} textAnchor="middle" dominantBaseline="central" fontSize="48" fontWeight="800" fill="#f8fafc" style={{ ...font, pointerEvents: 'none' }}>{m}</text>
          </g>
        ))}
      </svg>
    </Panel>
  );
}
