function Display({ params, lumina }) {
  // Birthday candles (ready for kindergarten): read a numeral and make that many. A friend holds a card with a number on it.
  // The cake has ten places. A tap on an empty place puts a candle in; a tap on a candle takes it out. Some cakes already have
  // candles, so the child adds more or takes some away. params.age: 1-9. params.start: candles there at first. params.friend: a Buddy.
  const W = 680, H = 470, age = Math.max(1, Math.min(9, Number(params.age) || 4)), kind = params.friend || 'bear';
  const [on, setOn] = useState(() => Array.from({ length: Math.max(0, Math.min(10, Number(params.start) || 0)) }, (_, i) => i));
  const [taps, setTaps] = useState(0);
  useEffect(() => { lumina.goal(on.length === age); lumina.scene({ numberOnTheCard: age, birthdayOf: kind, placesWithACandle: on.map(i => `${i < 5 ? 'back' : 'front'} row ${(i % 5) + 1}`) }); }, [on]);
  const tap = i => { playSound('pop'); setTaps(t => t + 1); setOn(o => (o.includes(i) ? o.filter(x => x !== i) : [...o, i])); };
  const COL = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7'];
  const px = i => 340 + ((i % 5) - 2) * 88, py = i => (i < 5 ? 286 : 362);
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="bcIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1f6" /><stop offset="1" stopColor="#fbcfe0" /></linearGradient><linearGradient id="bcSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#862749" /><stop offset="1" stopColor="#691f39" /></linearGradient><clipPath id="bcView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#bcView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#244a7d" />{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 80 + 20} width="36" height={H} fill="#bfdbfe" opacity="0.07" />)}
            <path d="M 0 18 Q 170 58 340 18 T 680 18" stroke="#64748b" strokeWidth="3" fill="none" />{[40, 110, 180, 250, 320].map((x, i) => <path key={x} d={`M ${x - 16} ${18 + 19 * Math.sin((x / 340) * Math.PI)} h 32 l -16 30 Z`} fill={COL[i]} />)}
            <path d="M 0 410 H 680 V 470 H 0 Z" fill="#3e2815" /><path d="M 0 410 H 680" stroke="#d6a36a" strokeWidth="10" />
            <Buddy kind={kind} x={200} y={250} size={1.06} mood="happy" act={taps ? 'nod' : null} actKey={taps} />
            <g transform="translate(440 132)"><rect x="-72" y="-74" width="152" height="158" rx="16" fill="#000" opacity="0.16" /><rect x="-76" y="-80" width="152" height="158" rx="16" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="7" /><text y="4" textAnchor="middle" dominantBaseline="central" fontSize="124" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#1e3a8a">{age}</text></g>
            <path d="M 88 328 V 396 Q 88 448 340 448 Q 592 448 592 396 V 328 Z" fill="url(#bcSide)" stroke="#9d3b63" strokeWidth="4" /><ellipse cx="340" cy="328" rx="252" ry="92" fill="url(#bcIce)" stroke="#9d3b63" strokeWidth="4" />
          </g>
          {Array.from({ length: 10 }, (_, i) => <g key={i} id={'place-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer' }}>
            <rect x={px(i) - 43} y={py(i) - 54} width="86" height="75" fill="#fff" fillOpacity="0.001" /><ellipse cx={px(i)} cy={py(i) + 6} rx="17" ry="8" fill="#f4b6cd" stroke="#c45c86" strokeWidth="3" />
            {on.includes(i) && <g style={{ pointerEvents: 'none' }}><rect x={px(i) - 8} y={py(i) - 34} width="16" height="42" rx="4" fill={COL[i % 5]} stroke="#1e293b" strokeWidth="2.5" /><path d={`M ${px(i) - 7} ${py(i) - 14} l 14 -8 M ${px(i) - 7} ${py(i)} l 14 -8`} stroke="#fff" strokeWidth="4" /><path d={`M ${px(i)} ${py(i) - 58} q 11 14 0 23 q -11 -9 0 -23`} fill="#fbbf24" stroke="#ea580c" strokeWidth="2.5" /></g>}
          </g>)}
        </g>
      </svg>
    </Panel>
  );
}
