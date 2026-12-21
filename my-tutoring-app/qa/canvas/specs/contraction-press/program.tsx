function Display({ params, lumina }) {
  // Word Press: a contraction is two words pressed into one, and the apostrophe sits where letters came out. The two
  // words sit in the press as letter tiles. The child taps letters to pop them out (tap again to put one back) and
  // then taps the apostrophe and a gap to set it there. The word under the press shows what the press now makes.
  // params.words: the two words, e.g. ['do', 'not']. params.want: the contraction (read by the goal only, never
  // drawn or put in the scene). params.ask2: optional second pair on the same press is not supported; one pair a problem.
  const words = (Array.isArray(params.words) && params.words.length === 2 ? params.words : ['do', 'not']).map(String);
  const want = String(params.want || '');
  const letters = (words[0] + words[1]).split('');
  const split = words[0].length;

  const [out, setOut] = useState(() => letters.map(() => false));
  const [apos, setApos] = useState(null);   // gap index: the apostrophe sits before letter i (i = letters.length is the end)
  const [holding, setHolding] = useState(false);

  const made = letters.map((l, i) => (apos === i ? "'" : '') + (out[i] ? '' : l)).join('') + (apos === letters.length ? "'" : '');
  const goalMet = made === want;
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      inThePress: `${words[0]} + ${words[1]}`,
      poppedOut: letters.filter((_, i) => out[i]).join(', ') || 'none',
      apostrophe: apos === null ? (holding ? 'picked up, not placed' : 'in its box') : 'placed',
      pressMakes: made,
    });
  }, [out, apos, holding, goalMet]);

  const tapLetter = i => setOut(o => o.map((v, k) => (k === i ? !v : v)));
  const tapGap = i => { if (!holding && apos === null) return; setApos(i); setHolding(false); };
  const tapApos = () => { if (apos !== null) { setApos(null); setHolding(true); } else setHolding(h => !h); };

  const W = 700, T = 64, G = 22, n = letters.length;
  const rowW = n * T + (n + 1) * G + 24;           // a small extra gap between the two words
  const x0 = (W - rowW) / 2;
  const gapX = i => x0 + i * (T + G) + (i > split ? 24 : 0);
  const tileX = i => gapX(i) + G;
  const RY = 70, H = 400;
  const font = { fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' };

  return (
    <Panel title="Word Press" caption="Tap a letter to pop it out. Tap the apostrophe, then a gap, to set it there.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {/* the press */}
        <rect x={x0 - 24} y={20} width={rowW + 48} height={26} rx="6" fill="#475569" />
        <rect x={x0 - 24} y={RY - 16} width={rowW + 48} height={T + 64} rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
        {letters.map((l, i) => (
          <g key={i} id={'letter-' + i} onClick={() => tapLetter(i)} style={{ cursor: 'pointer' }}>
            <rect x={tileX(i)} y={out[i] ? RY + 40 : RY} width={T} height={T} rx="10" fill={out[i] ? '#334155' : '#fef3c7'} stroke={out[i] ? '#64748b' : '#92400e'} strokeWidth="3" strokeDasharray={out[i] ? '6 5' : undefined} />
            <text x={tileX(i) + T / 2} y={(out[i] ? RY + 40 : RY) + T / 2 + 2} textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight="700" fill={out[i] ? '#94a3b8' : '#1e293b'} style={{ ...font, pointerEvents: 'none' }}>{l}</text>
          </g>
        ))}
        {Array.from({ length: n + 1 }, (_, i) => (
          <g key={'g' + i} id={'gap-' + i} onClick={() => tapGap(i)} style={{ cursor: holding ? 'pointer' : 'default' }}>
            <rect x={gapX(i) + (i > split ? -24 : 0)} y={RY - 6} width={G + (i === split + 1 ? 24 : 0)} height={T + 12} fill="transparent" />
            {holding && <rect x={gapX(i) + G / 2 - 3 + (i === split + 1 ? -12 : 0)} y={RY} width={6} height={T} rx="3" fill="#22d3ee" opacity="0.7" />}
            {apos === i && <text x={gapX(i) + G / 2 + (i === split + 1 ? -12 : 0)} y={RY + 20} textAnchor="middle" dominantBaseline="central" fontSize="52" fontWeight="800" fill="#f97316" style={{ ...font, pointerEvents: 'none' }}>'</text>}
          </g>
        ))}
        {/* the apostrophe box */}
        <g id="apostrophe" onClick={tapApos} style={{ cursor: 'pointer' }}>
          <rect x={W / 2 - 40} y={RY + T + 70} width={80} height={70} rx="14" fill={holding ? '#0e7490' : '#334155'} stroke={holding ? '#22d3ee' : '#94a3b8'} strokeWidth={holding ? 4 : 2} />
          <text x={W / 2} y={RY + T + 112} textAnchor="middle" dominantBaseline="central" fontSize="64" fontWeight="800" fill={apos === null ? '#f97316' : '#64748b'} style={{ ...font, pointerEvents: 'none' }}>'</text>
        </g>
        {/* what comes out of the press */}
        <text x={W / 2} y={H - 30} textAnchor="middle" dominantBaseline="central" fontSize="40" fontWeight="700" fill="#f8fafc" style={{ ...font, pointerEvents: 'none' }}>{made}</text>
      </svg>
    </Panel>
  );
}
