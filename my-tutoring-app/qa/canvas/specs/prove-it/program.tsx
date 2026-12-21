function Display({ params, lumina }) {
  // Prove It: a claim about a text needs the words in the text that show it. A sentence can share the claim's words
  // without proving it, and some claims need two sentences together; some claims the passage does not prove at all.
  // A claim card sits above a short passage of numbered sentences. The child taps sentences to highlight the proof
  // (tap again to clear), or taps No proof here when no sentence proves the claim. Nothing on screen says whether the
  // highlights prove it: the lesson's Check does that. Tapping the claim reads it aloud.
  // params.claim: the claim. params.sentences: [{ id, text }] in passage order. params.proof: the ids that prove the
  //   claim, [] for none (read by the goal only).
  const sentences = (Array.isArray(params.sentences) && params.sentences.length ? params.sentences : [
    { id: 's1', text: 'Rex is a big brown dog.' }, { id: 's2', text: 'Rex dug up all of Mom\'s tulips.' },
  ]).slice(0, 6);
  const proof = Array.isArray(params.proof) ? params.proof : [];
  const claim = params.claim || 'The dog dug up the garden.';

  const [lit, setLit] = useState([]);
  const [none, setNone] = useState(false);
  const goalMet = proof.length === 0
    ? none && lit.length === 0
    : !none && lit.length === proof.length && proof.every(id => lit.includes(id));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      claim,
      highlighted: lit.length ? sentences.filter(s => lit.includes(s.id)).map(s => sentences.indexOf(s) + 1 + ': ' + s.text).join(' ') : 'none',
      noProofTag: none ? 'on' : 'off',
    });
  }, [lit, none, goalMet]);

  const tap = id => setLit(o => (o.includes(id) ? o.filter(v => v !== id) : [...o, id]));
  const W = 700, FS = 20, TOP = 14;
  const wrap = (t, max) => {
    const out = []; let line = '';
    t.split(' ').forEach(w => { if ((line + ' ' + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
    if (line) out.push(line);
    return out;
  };
  const claimLines = wrap(claim, 52);
  const CH = 22 + claimLines.length * 28;
  let y = TOP + CH + 24;
  const rows = sentences.map(s => { const lines = wrap(s.text, 54); const r = { s, y, lines, h: 24 + lines.length * 27 }; y += r.h + 10; return r; });
  const NY = y + 8, H = NY + 70;

  return (
    <Panel title="Prove It" caption="Highlight the sentence or sentences that prove the claim, and nothing else. If no sentence proves it, tap No proof here.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <g id="claim" onClick={() => lumina.say(claim)} style={{ cursor: 'pointer' }}>
          <rect x="14" y={TOP} width={W - 28} height={CH} rx="14" fill="#312e81" stroke="#a5b4fc" strokeWidth="2.5" />
          <text x="32" y={TOP + 31} fontSize="15" fontWeight="800" fill="#c7d2fe">CLAIM</text>
          {claimLines.map((l, k) => <text key={k} x="104" y={TOP + 32 + k * 28} fontSize="22" fontWeight="700" fill="#f8fafc">{l}</text>)}
        </g>
        {rows.map((r, i) => {
          const on = lit.includes(r.s.id);
          return <g key={r.s.id} id={'sent-' + r.s.id} onClick={() => tap(r.s.id)} style={{ cursor: 'pointer' }}>
            <rect x="14" y={r.y} width={W - 28} height={r.h} rx="10" fill={on ? '#fde047' : '#f8fafc'} stroke={on ? '#a16207' : '#cbd5e1'} strokeWidth={on ? 3 : 1.5} />
            <circle cx="40" cy={r.y + r.h / 2} r="14" fill="#334155" />
            <text x="40" y={r.y + r.h / 2 + 1} textAnchor="middle" dominantBaseline="middle" fontSize="15" fontWeight="800" fill="#f8fafc">{i + 1}</text>
            {r.lines.map((l, k) => <text key={k} x="66" y={r.y + 30 + k * 27} fontSize={FS} fill="#0f172a">{l}</text>)}
          </g>;
        })}
        <g id="no-proof" onClick={() => setNone(v => !v)} style={{ cursor: 'pointer' }}>
          <rect x={W / 2 - 120} y={NY} width="240" height="54" rx="27" fill={none ? '#7c3aed' : '#1e293b'} stroke={none ? '#ddd6fe' : '#64748b'} strokeWidth={none ? 4 : 2} />
          <text x={W / 2} y={NY + 28} textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="800" fill="#f1f5f9">No proof here</text>
        </g>
      </svg>
    </Panel>
  );
}
