function Display({ params, lumina }) {
  // Rhyme Scheme: a poem's line endings that rhyme get the same letter. The first ending is A, the next new sound is B,
  // and so on, so a poem's plan reads AABB, ABAB, ABCB. Each line is a card with its last word in bold and a tag spot
  // at its end. The child taps a letter tile and then a tag spot; tapping a spot with the letter it already holds clears it.
  // Tapping a line reads it aloud, because rhyme is a matter of sound: rough and though look alike and do not rhyme.
  // params.lines: [{ id, text, last (the line's last word, drawn bold), rhyme (a class key; read by the goal only) }].
  // params.letters: the tiles offered (default A to D).
  const lines = (Array.isArray(params.lines) && params.lines.length ? params.lines : [
    { id: 'a', text: 'The cat sat by the open', last: 'door,', rhyme: 'or' },
    { id: 'b', text: 'Then curled up on the kitchen', last: 'floor.', rhyme: 'or' },
  ]).slice(0, 6);
  const letters = Array.isArray(params.letters) && params.letters.length ? params.letters : ['A', 'B', 'C', 'D'];

  const [tag, setTag] = useState(() => Object.fromEntries(lines.map(l => [l.id, ''])));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = t => { picked.current = t; setPick(t); };

  const want = (() => { const seen = {}; let n = 0; return lines.map(l => { if (!(l.rhyme in seen)) seen[l.rhyme] = String.fromCharCode(65 + n++); return seen[l.rhyme]; }); })();
  const goalMet = lines.every((l, i) => tag[l.id] === want[i]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      poem: lines.map((l, i) => `line ${i + 1} ends "${l.last.replace(/[.,!?;]/g, '')}": tag ${tag[l.id] || 'none'}`).join('; '),
      scheme: lines.map(l => tag[l.id] || '_').join(''),
      tilePicked: pick || 'none',
    });
  }, [tag, pick, goalMet]);

  const tapSpot = id => {
    const t = picked.current;
    setTag(o => ({ ...o, [id]: t === null || o[id] === t ? '' : t }));
  };

  const W = 700, RH = 64, TOP = 14, FS = 21;
  const H = TOP + lines.length * RH + 100;
  const colors = { A: '#fca5a5', B: '#93c5fd', C: '#86efac', D: '#fde68a', E: '#d8b4fe', F: '#fdba74' };
  return (
    <Panel title="Rhyme Scheme" caption="Tap a line to hear it. Tap a letter, then the spot at the end of a line (tap it again with the same letter to clear it). Start with A; give lines that rhyme the same letter.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {lines.map((l, i) => {
          const y = TOP + i * RH, t = tag[l.id];
          const fs = Math.min(FS, 540 / ((l.text.length + l.last.length + 1) * 0.52));
          return <g key={l.id}>
            <g id={'line-' + l.id} onClick={() => lumina.say(l.text + ' ' + l.last)} style={{ cursor: 'pointer' }}>
              <rect x="14" y={y + 4} width="580" height={RH - 10} rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="30" y={y + RH / 2} dominantBaseline="middle" fontSize={fs} fill="#1e293b">{l.text + ' '}<tspan fontWeight="800" fill="#0f172a">{l.last}</tspan></text>
            </g>
            <g id={'tag-' + l.id} onClick={() => tapSpot(l.id)} style={{ cursor: 'pointer' }}>
              <rect x="606" y={y + 4} width="78" height={RH - 10} rx="12" fill={t ? colors[t] || '#e2e8f0' : '#0f172a'} stroke={t ? '#0f172a' : '#64748b'}
                strokeWidth="2.5" strokeDasharray={t ? '' : '7 6'} />
              {t ? <text x="645" y={y + RH / 2 + 1} textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="800" fill="#0f172a">{t}</text> : null}
            </g>
          </g>;
        })}
        {letters.map((t, k) => {
          const x = (W - letters.length * 96) / 2 + k * 96 + 8, y = H - 80, on = pick === t;
          return <g key={t} id={'tile-' + t} onClick={() => choose(t)} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width="80" height="62" rx="14" fill={colors[t] || '#e2e8f0'} stroke={on ? '#38bdf8' : '#0f172a'} strokeWidth={on ? 6 : 2} />
            <text x={x + 40} y={y + 33} textAnchor="middle" dominantBaseline="middle" fontSize="32" fontWeight="800" fill="#0f172a">{t}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
