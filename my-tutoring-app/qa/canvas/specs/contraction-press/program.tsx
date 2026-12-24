function Display({ params, lumina }) {
  // Word Press: a contraction is two words pressed into one, and the apostrophe sits where letters came out. The two
  // words sit in the press as letter tiles. The child taps letters to pop them out (tap again to put one back) and
  // then taps the apostrophe and a gap to set it there. The word under the press shows what the press now makes.
  // params.words: the two words, e.g. ['do', 'not']. params.want: the contraction (read by the goal only, never
  // drawn or put in the scene). params.ask2: optional second pair on the same press is not supported; one pair a problem.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;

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
        <defs><linearGradient id="cpKey" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffdf3" /><stop offset="1" stopColor="#ecd9a8" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="room" ground={300} window={false} />
        {/* the press */}
        <Art.Shadow x={W / 2} y={RY + T + 52} w={rowW + 60} />
        {[-1, 1].map(s => <g key={s}>{paint('#475a7d', <rect x={W / 2 + s * (rowW / 2 - 34) - 9} y={36} width="18" height="26" rx="3" />)}{[42, 48, 54].map(y => <path key={y} d={`M ${W / 2 + s * (rowW / 2 - 34) - 9} ${y} h 18`} stroke="#0b1224" strokeWidth="1.6" opacity="0.6" />)}</g>)}
        <rect x={W / 2 - 13} y={0} width="26" height="24" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="1.2" />{[5, 11, 17].map(y => <path key={y} d={`M ${W / 2 - 13} ${y} l 26 4`} stroke="#334155" strokeWidth="2" />)}
        {paint('#b3261e', <rect x={x0 - 24} y={20} width={rowW + 48} height={26} rx="5" />)}
        {paint('#33456b', <rect x={x0 - 24} y={RY - 16} width={rowW + 48} height={T + 64} rx="10" />)}
        <rect x={x0 - 12} y={RY - 7} width={rowW + 24} height={T + 46} rx="6" fill="#0d1526" stroke="#0b1224" strokeWidth="2" /><path d={`M ${x0 - 12} ${RY + T + 38} H ${x0 + rowW + 12}`} stroke="#8ea3c7" strokeOpacity="0.5" strokeWidth="1.4" />
        {[x0 - 18, x0 + rowW + 18].flatMap(x => [RY - 8, RY + T + 40].map(y => <circle key={x + '-' + y} cx={x} cy={y} r="3" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.7" />))}
        {letters.map((l, i) => (
          <g key={i} id={'letter-' + i} onClick={() => tapLetter(i)} style={{ cursor: 'pointer' }}>
            <rect x={tileX(i)} y={out[i] ? RY + 40 : RY} width={T} height={T} rx="10" fill={out[i] ? '#1e293b' : 'url(#cpKey)'} stroke={out[i] ? '#94a3b8' : '#fffbeb'} strokeWidth={out[i] ? 2.5 : 2} strokeDasharray={out[i] ? '6 5' : undefined} />{!out[i] && <path d={`M ${tileX(i) + 5} ${RY + T - 5} H ${tileX(i) + T - 5}`} stroke="#a8844a" strokeWidth="5" strokeLinecap="round" style={{ pointerEvents: 'none' }} />}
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
          <rect x={W / 2 - 40} y={RY + T + 70} width={80} height={70} rx="14" fill={holding ? '#0e7490' : '#26344f'} stroke={holding ? '#22d3ee' : '#a9b8d0'} strokeWidth={holding ? 4 : 2} /><rect x={W / 2 - 40} y={RY + T + 70} width={80} height={70} rx="14" fill={Art.fill.shade} opacity="0.7" style={{ pointerEvents: 'none' }} />
          <text x={W / 2} y={RY + T + 112} textAnchor="middle" dominantBaseline="central" fontSize="64" fontWeight="800" fill={apos === null ? '#f97316' : '#64748b'} style={{ ...font, pointerEvents: 'none' }}>'</text>
        </g>
        {/* what comes out of the press */}
        <g style={{ pointerEvents: 'none' }}><Art.Shadow x={W / 2} y={H - 3} w={made.length * 26 + 90} /><rect x={W / 2 - made.length * 13 - 34} y={H - 60} width={made.length * 26 + 68} height={56} rx="4" fill="#fffdf5" stroke="#fff" strokeWidth="1.5" /><path d={`M ${W / 2 - made.length * 13 - 24} ${H - 13} H ${W / 2 + made.length * 13 + 24}`} stroke="#cbd5e1" strokeWidth="1.6" /></g>
        <text x={W / 2} y={H - 32} textAnchor="middle" dominantBaseline="central" fontSize="40" fontWeight="700" fill="#1e293b" style={{ ...font, pointerEvents: 'none' }}>{made}</text>
      </svg>
    </Panel>
  );
}
