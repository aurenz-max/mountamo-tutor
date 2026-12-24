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
        <Art.Defs /><defs><radialGradient id="bcRound" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#1a0a04" stopOpacity="0.45" /></radialGradient><linearGradient id="bcIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1f6" /><stop offset="1" stopColor="#fbcfe0" /></linearGradient><linearGradient id="bcSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#862749" /><stop offset="1" stopColor="#691f39" /></linearGradient><clipPath id="bcView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#bcView)">
          <g style={{ pointerEvents: 'none' }}>
            <Art.Scene w={W} h={H} place="room" ground={300} window={false} life={false} wall="#60a5fa" />
            <path d="M 0 18 Q 170 58 340 18 T 680 18" stroke="#64748b" strokeWidth="3" fill="none" />{[40, 110, 180, 250, 320].map((x, i) => <path key={x} d={`M ${x - 16} ${18 + 19 * Math.sin((x / 340) * Math.PI)} h 32 l -16 30 Z`} fill={COL[i]} stroke={Art.line(COL[i])} strokeWidth="1.5" strokeLinejoin="round" />)}
            <path d="M 0 392 H 680 V 470 H 0 Z" fill="#5a3a20" /><path d="M 0 392 H 680 V 470 H 0 Z" fill={Art.fill.wood} opacity="0.7" /><path d="M 0 392 H 680" stroke="#d6a36a" strokeWidth="5" opacity="0.7" />
            <Buddy kind={kind} x={200} y={250} size={1.06} mood="happy" act={taps ? 'nod' : null} actKey={taps} />
            <g transform="translate(440 132)"><rect x="-72" y="-74" width="152" height="158" rx="16" fill="#000" opacity="0.16" /><rect x="-76" y="-80" width="152" height="158" rx="16" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="7" /><text y="4" textAnchor="middle" dominantBaseline="central" fontSize="124" fontWeight="700" fontFamily="'Trebuchet MS', Verdana, sans-serif" fill="#1e3a8a">{age}</text></g>
            <ellipse cx="340" cy="404" rx="296" ry="58" fill="#000" opacity="0.35" /><ellipse cx="340" cy="398" rx="290" ry="56" fill="#dfe7f2" stroke="#fff" strokeWidth="2.5" /><ellipse cx="340" cy="396" rx="272" ry="50" fill="#a9b7cb" />
            <path d="M 88 328 V 390 Q 88 442 340 442 Q 592 442 592 390 V 328 Z" fill="#e8b765" /><path d="M 88 352 Q 100 404 340 404 Q 580 404 592 352 V 366 Q 580 418 340 418 Q 100 418 88 366 Z" fill="#fbe9f0" opacity="0.9" /><path d="M 88 328 V 390 Q 88 442 340 442 Q 592 442 592 390 V 328 Z" fill={Art.fill.cylinder} opacity="0.75" />
            <path d="M 88 328 V 352 Q 104 380 122 362 Q 138 350 154 380 Q 172 408 190 384 Q 206 370 224 396 Q 244 420 262 398 Q 280 384 298 406 Q 320 426 340 402 Q 360 388 378 408 Q 400 422 418 396 Q 434 380 454 398 Q 474 412 490 382 Q 506 364 524 382 Q 544 394 558 360 Q 578 370 592 350 V 328 Z" fill="#ee86ad" stroke="#ffc1d8" strokeWidth="2" /><path d="M 88 328 V 352 Q 104 380 122 362 Q 138 350 154 380 Q 172 408 190 384 Q 206 370 224 396 Q 244 420 262 398 Q 280 384 298 406 Q 320 426 340 402 Q 360 388 378 408 Q 400 422 418 396 Q 434 380 454 398 Q 474 412 490 382 Q 506 364 524 382 Q 544 394 558 360 Q 578 370 592 350 V 328 Z" fill={Art.fill.cylinder} opacity="0.6" />
            <ellipse cx="340" cy="328" rx="252" ry="92" fill="url(#bcIce)" stroke="#ffd3e3" strokeWidth="3" /><ellipse cx="300" cy="300" rx="170" ry="46" fill="#fff" opacity="0.35" filter={Art.filter.soft} />
            {Array.from({ length: 52 }, (_, k) => { const a = (k / 52) * Math.PI * 2; return [Math.sin(a), k, 340 + Math.cos(a) * 244, 328 + Math.sin(a) * 86]; }).sort((a, b) => a[0] - b[0]).map(([, k, x, y]) => <g key={k}><circle cx={x} cy={y} r="13" fill="#f7a8c6" /><circle cx={x} cy={y} r="13" fill="url(#bcRound)" /></g>)}
          </g>
          {Array.from({ length: 10 }, (_, i) => <g key={i} id={'place-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer' }}>
            <rect x={px(i) - 43} y={py(i) - 54} width="86" height="75" fill="#fff" fillOpacity="0.001" /><ellipse cx={px(i)} cy={py(i) + 6} rx="17" ry="8" fill="#f4b6cd" stroke="#c45c86" strokeWidth="3" />
            {on.includes(i) && <g style={{ pointerEvents: 'none' }}><rect x={px(i) - 8} y={py(i) - 34} width="16" height="42" rx="4" fill={COL[i % 5]} stroke={Art.line(COL[i % 5])} strokeWidth="1.5" /><path d={`M ${px(i) - 7} ${py(i) - 14} l 14 -8 M ${px(i) - 7} ${py(i)} l 14 -8`} stroke="#fff" strokeWidth="4" /><rect x={px(i) - 8} y={py(i) - 34} width="16" height="42" rx="4" fill={Art.fill.cylinder} /><path d={`M ${px(i)} ${py(i) - 34} v -6`} stroke="#1c1917" strokeWidth="2.5" /><circle cx={px(i)} cy={py(i) - 48} r="17" fill="#fde68a" opacity="0.4" filter={Art.filter.soft} /><path d={`M ${px(i)} ${py(i) - 60} q 12 15 0 24 q -12 -9 0 -24`} fill="#f97316" /><path d={`M ${px(i)} ${py(i) - 53} q 7 10 0 16 q -7 -6 0 -16`} fill="#fde047" /></g>}
          </g>)}
        </g>
      </svg>
    </Panel>
  );
}
