function Display({ params, lumina }) {
  // Word steps (ready for kindergarten): a sentence is made of words, and a long word is still one word. A friend wants to cross the
  // water. The child puts in one stone for each word heard. A tap on the pile adds a stone; a tap on the stones takes the last one out.
  // params.sentence: what is said. params.picture: a picture of it. params.friend: who crosses. params.start: stones there at first.
  const W = 680, H = 450, MAX = 6, sentence = String(params.sentence || 'Bears like honey'), words = sentence.trim().split(/\s+/).length, picture = params.picture || '🍯', kind = params.friend || 'bear';
  const [n, setN] = useState(Math.max(0, Math.min(MAX, Number(params.start) || 0)));
  useEffect(() => { lumina.goal(n === words); lumina.scene({ friend: kind, sentence, stonesInTheWater: n }); }, [n]);
  const add = () => { if (n < MAX) { playSound('splash'); setN(n + 1); } }, off = () => { if (n > 0) { playSound('pop'); setN(n - 1); } };
  const stone = (x, y, k) => <g key={k} transform={`translate(${x} ${y})`}><ellipse cy="10" rx="39" ry="24" fill="#0c4a6e" opacity="0.35" /><path d="M -38 2 Q -38 22 0 24 Q 38 22 38 2 Z" fill="#78716c" /><ellipse rx="38" ry="21" fill="#a8a29e" stroke="#cbd5e1" strokeWidth="3" /><ellipse cx="-9" cy="-6" rx="17" ry="7" fill="#e7e5e4" opacity="0.8" /></g>;
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="wsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><linearGradient id="wsWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24607c" /><stop offset="1" stopColor="#133242" /></linearGradient><clipPath id="wsView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#wsView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#wsSky)" /><path d="M 0 150 Q 170 110 340 138 T 680 128 V 450 H 0 Z" fill="#153423" /><rect y="214" width="680" height="104" fill="url(#wsWater)" />{[232, 262, 296].map((y, i) => <path key={y} d={`M ${-20 + i * 14} ${y} ` + 'q 20 -9 40 0 t 40 0 '.repeat(9)} stroke="#e0f2fe" strokeWidth="3" fill="none" opacity="0.6" />)}<path d="M 0 198 H 120 Q 138 260 112 330 H 0 Z" fill="#2a7a4c" stroke="#4d9a3a" strokeWidth="4" /><path d="M 0 314 H 680 V 450 H 0 Z" fill="#153423" /><path d="M 112 316 H 680" stroke="#4d9a3a" strokeWidth="4" />
            <path d="M 136 24 H 300 Q 316 24 316 40 V 128 Q 316 144 300 144 H 160 L 112 160 L 124 128 V 40 Q 124 24 136 24 Z" fill="#3b4e72" stroke="#cbd5e1" strokeWidth="4" strokeLinejoin="round" /><text x="220" y="87" textAnchor="middle" dominantBaseline="central" fontSize="84">{picture}</text></g>
          <g id="friend" onClick={() => lumina.say(sentence)} style={{ cursor: 'pointer' }}><rect x="10" y="130" width="104" height="160" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}><Buddy kind={kind} x={62} y={286} size={0.82} mood="happy" act="nod" actKey={n} /></g></g>
          <g id="stones" onClick={off} style={{ cursor: 'pointer' }}>{n > 0 && <rect x="136" y="222" width={n * 86} height="88" fill="#fff" fillOpacity="0.001" />}{Array.from({ length: n }, (_, i) => stone(180 + i * 86, 264, i))}</g>
          <g id="pile" onClick={add} style={{ cursor: 'pointer' }} transform="translate(340 386)"><rect x="-104" y="-54" width="208" height="112" rx="22" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="5" /><g style={{ pointerEvents: 'none' }}>{stone(-42, 20, 'a')}{stone(42, 20, 'b')}{stone(0, -16, 'c')}</g></g>
        </g>
      </svg>
    </Panel>
  );
}
