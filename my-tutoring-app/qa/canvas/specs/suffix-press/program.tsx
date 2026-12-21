function Display({ params, lumina }) {
  // Ending Press: adding an ending follows a rule set by how the base word ends and how the ending starts. Before an
  // ending that starts with a vowel (-ing, -ed, -er, -est), a final silent e drops (hope, hoping) and a last consonant
  // after one short vowel doubles (hop, hopping); before any ending but -ing, a y after a consonant changes to i
  // (happy, happiness). Otherwise nothing changes (jump, jumping; care, careful). Each row holds a base word and an
  // ending; three levers sit beside it: drop the e, double the last letter, change y to i. The child pulls one lever
  // or none, and the row shows the word the press makes. The levers act on the last letter whatever it is (drop e on jump
  // makes juming), so a lever pulled where no rule calls for it shows a wrong spelling. Tap the made word to hear it.
  // params.rows: [{ id, base, end (without the dash) }], up to 4. params.levers: optional override per row id
  //   ('none' | 'drop' | 'double' | 'yi') for a word the rule below does not fit. The rule is code's, not drawn.
  const rows = (Array.isArray(params.rows) && params.rows.length ? params.rows : [
    { id: 'a', base: 'jump', end: 'ing' }, { id: 'b', base: 'hope', end: 'ing' },
  ]).slice(0, 4);
  const V = 'aeiou';
  const ruleOf = r => {
    if (params.levers && params.levers[r.id]) return params.levers[r.id];
    const b = r.base, e = r.end, last = b[b.length - 1], prev = b[b.length - 2], vowelEnd = V.includes(e[0]);
    if (vowelEnd && last === 'e' && !V.includes(prev)) return 'drop';
    if (last === 'y' && !V.includes(prev) && e !== 'ing') return 'yi';
    const vowels = b.split('').filter(c => V.includes(c)).length;
    if (vowelEnd && vowels === 1 && V.includes(prev) && !V.includes(b[b.length - 3] || 'x') && !'wxy'.includes(last) && !V.includes(last)) return 'double';
    return 'none';
  };
  const make = (r, lv) => {
    const b = r.base, e = r.end;
    if (lv === 'drop') return b.slice(0, -1) + e;
    if (lv === 'double') return b + b[b.length - 1] + e;
    if (lv === 'yi') return b.slice(0, -1) + 'i' + e;
    return b + e;
  };
  const LEVERS = [{ k: 'drop', label: 'drop e', icon: '✂️' }, { k: 'double', label: 'double', icon: '➕' }, { k: 'yi', label: 'y → i', icon: '🔁' }];

  const [lever, setLever] = useState(() => Object.fromEntries(rows.map(r => [r.id, 'none'])));
  const goalMet = rows.every(r => make(r, lever[r.id]) === make(r, ruleOf(r)));
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      rows: rows.map(r => `${r.base} + -${r.end}: lever ${lever[r.id] === 'none' ? 'none pulled' : LEVERS.find(l => l.k === lever[r.id]).label}, makes "${make(r, lever[r.id])}"`).join('; '),
    });
  }, [lever, goalMet]);

  const pull = (id, k) => {
    const r = rows.find(x => x.id === id);
    const next = lever[id] === k ? 'none' : k;
    setLever(o => ({ ...o, [id]: next }));
    lumina.say(make(r, next));
  };

  const W = 680, RH = 96, TOP = 14, FS = 28;
  const H = TOP + rows.length * RH + 10;
  return (
    <Panel title="Ending Press" caption="Pull one lever, or none, so the press spells the word right. Pull a lever again to let it go. Tap a made word to hear it.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {rows.map((r, i) => {
          const y = TOP + i * RH, cy = y + RH / 2 - 4, out = make(r, lever[r.id]);
          const bfs = Math.min(FS, 108 / (r.base.length * 0.6));
          const ofs = Math.min(FS, 142 / (out.length * 0.6));
          return <g key={r.id}>
            <rect x="10" y={y + 4} width={W - 20} height={RH - 12} rx="14" fill="#1e293b" stroke="#334155" strokeWidth="2" />
            <rect x="20" y={cy - 26} width="112" height="52" rx="10" fill="#e2e8f0" />
            <text x="76" y={cy + 2} textAnchor="middle" dominantBaseline="middle" fontSize={bfs} fontWeight="800" fill="#0f172a">{r.base}</text>
            <text x="146" y={cy + 2} textAnchor="middle" dominantBaseline="middle" fontSize="28" fontWeight="800" fill="#94a3b8">+</text>
            <rect x="160" y={cy - 26} width="84" height="52" rx="10" fill="#fde68a" />
            <text x="202" y={cy + 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(FS, 74 / ((r.end.length + 1) * 0.6))} fontWeight="800" fill="#422006">{'-' + r.end}</text>
            {LEVERS.map((l, k) => {
              const x = 256 + k * 84, onL = lever[r.id] === l.k;
              return <g key={l.k} id={`lever-${r.id}-${l.k}`} onClick={() => pull(r.id, l.k)} style={{ cursor: 'pointer' }}>
                <rect x={x} y={cy - 34} width="78" height="68" rx="12" fill={onL ? '#1d4ed8' : '#0f172a'} stroke={onL ? '#93c5fd' : '#64748b'} strokeWidth={onL ? 3.5 : 2} />
                <line x1={x + 39} y1={cy - 22} x2={x + 39 + (onL ? 14 : -14)} y2={cy - 6} stroke={onL ? '#bfdbfe' : '#94a3b8'} strokeWidth="5" strokeLinecap="round" />
                <circle cx={x + 39 + (onL ? 14 : -14)} cy={cy - 6} r="6" fill={onL ? '#bfdbfe' : '#94a3b8'} />
                <text x={x + 39} y={cy + 20} textAnchor="middle" fontSize="17" fontWeight="700" fill="#f1f5f9">{l.label}</text>
              </g>;
            })}
            <text x="520" y={cy + 2} textAnchor="middle" dominantBaseline="middle" fontSize="28" fill="#94a3b8">→</text>
            <g id={'out-' + r.id} onClick={() => lumina.say(out)} style={{ cursor: 'pointer' }}>
              <rect x="536" y={cy - 28} width="130" height="56" rx="10" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
              <text x="601" y={cy + 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(ofs, 122 / (out.length * 0.6))} fontWeight="800" fill="#0f172a">{out}</text>
            </g>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
