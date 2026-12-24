function Display({ params, lumina }) {
  // Show it on your fingers (ready for kindergarten): make a number with fingers, and past five with a whole hand and some
  // more. The hands start as fists. A tap lifts a finger and another tap folds it. Any fingers that make the number are right.
  // params.n: the number asked for, 1-10. params.hands: 1 or 2. params.sleeves: the colour of each sleeve.
  const W = 680, H = 450, two = Number(params.hands) !== 1, n = Math.max(1, Math.min(10, Number(params.n) || 3));
  const sleeves = Array.isArray(params.sleeves) ? params.sleeves : ['#16a34a', '#2563eb'];
  const [up, setUp] = useState([]);
  useEffect(() => { lumina.goal(up.length === n); lumina.scene({ handsShown: two ? 2 : 1, fingersUpOnFirstHand: up.filter(k => k < 5).length, ...(two ? { fingersUpOnSecondHand: up.filter(k => k > 4).length } : {}) }); }, [up]);
  const tap = k => { playSound('pop'); setUp(u => (u.includes(k) ? u.filter(x => x !== k) : [...u, k])); };

  const SKIN = '#d99a68', LINE = '#7a4524', NAIL = '#f6d3b8';
  // One hand: four fingers side by side and a thumb on the inner side. k0 is the number of its first finger.
  const hand = (cx, s, k0) => <g key={k0} transform={`translate(${cx} 0) scale(${s} 1)`}>
    <path d="M -84 376 L -70 450 H 70 L 84 376 Z" fill={sleeves[k0 ? 1 : 0] || '#16a34a'} stroke={Art.line(sleeves[k0 ? 1 : 0] || '#16a34a')} strokeWidth="2.5" style={{ pointerEvents: 'none' }} /><path d="M -84 376 L -70 450 H 70 L 84 376 Z" fill={Art.fill.cylinder} style={{ pointerEvents: 'none' }} />
    {[0, 1, 2, 3].map(f => { const k = k0 + f, x = -93 + f * 62, on = up.includes(k), top = on ? [128, 100, 96, 120][f] : 232; return <g key={k} id={'finger-' + k} onClick={() => tap(k)} style={{ cursor: 'pointer' }}>
      <rect x={x - 31} y="90" width="62" height="208" fill="#fff" fillOpacity="0.001" />
      <rect x={x - 24} y={top} width="48" height={on ? 200 : 84} rx="24" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="2" /><rect x={x - 24} y={top} width="48" height={on ? 200 : 84} rx="24" fill="url(#sfFinger)" />{on ? <g><rect x={x - 13} y={top + 9} width="26" height="28" rx="12" fill={NAIL} stroke={Art.line(NAIL)} strokeOpacity="0.4" strokeWidth="2" /><path d={`M ${x - 13} ${top + 84} h 26 m -24 7 h 22`} stroke={LINE} strokeOpacity="0.5" strokeWidth="2.5" strokeLinecap="round" /></g> : <path d={`M ${x - 13} 256 q 13 -9 26 0`} stroke={LINE} strokeOpacity="0.5" strokeWidth="3" fill="none" strokeLinecap="round" />}
    </g>; })}
    <rect x="-120" y="286" width="240" height="112" rx="40" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="2" style={{ pointerEvents: 'none' }} /><rect x="-108" y="278" width="216" height="34" fill={SKIN} style={{ pointerEvents: 'none' }} /><g style={{ pointerEvents: 'none' }}><rect x="-120" y="286" width="240" height="112" rx="40" fill="url(#sfThumb)" />{[-62, 0, 62].map(x => <path key={x} d={`M ${x} 284 q 3 14 0 26`} fill="none" stroke={LINE} strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />)}<path d="M -96 330 Q -50 350 0 338" fill="none" stroke={LINE} strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" /></g>
    <g id={'finger-' + (k0 + 4)} onClick={() => tap(k0 + 4)} style={{ cursor: 'pointer' }}>{up.includes(k0 + 4) ? <rect x="112" y="206" width="68" height="172" fill="#fff" fillOpacity="0.001" /> : <rect x="24" y="306" width="124" height="72" fill="#fff" fillOpacity="0.001" />}
      {up.includes(k0 + 4) ? <g transform="translate(112 352) rotate(16)"><rect x="-22" y="-132" width="48" height="146" rx="24" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="2" /><rect x="-22" y="-132" width="48" height="146" rx="24" fill="url(#sfFinger)" /><rect x="-11" y="-123" width="26" height="28" rx="12" fill={NAIL} stroke={Art.line(NAIL)} strokeOpacity="0.4" strokeWidth="2" /></g>
        : <g><rect x="28" y="318" width="114" height="48" rx="24" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="2" /><rect x="28" y="318" width="114" height="48" rx="24" fill="url(#sfThumb)" /><rect x="36" y="329" width="28" height="26" rx="12" fill={NAIL} stroke={Art.line(NAIL)} strokeOpacity="0.4" strokeWidth="2" /></g>}</g>
  </g>;
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="sfFinger" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5a2408" stopOpacity="0.45" /><stop offset="0.35" stopColor="#ffe3c4" stopOpacity="0.45" /><stop offset="0.65" stopColor="#ffe3c4" stopOpacity="0" /><stop offset="1" stopColor="#5a2408" stopOpacity="0.5" /></linearGradient><linearGradient id="sfThumb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe3c4" stopOpacity="0.5" /><stop offset="0.5" stopColor="#ffe3c4" stopOpacity="0" /><stop offset="1" stopColor="#5a2408" stopOpacity="0.5" /></linearGradient><clipPath id="sfView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#sfView)">
          <g style={{ pointerEvents: 'none' }}><Art.Scene w={W} h={H} place="room" ground={330} window={false} life={false} wall="#fb923c" /><path d="M 0 22 Q 170 62 340 22 T 680 22" stroke="#64748b" strokeWidth="3" fill="none" />{[40, 100, 160, 220, 280].flatMap(x => [x, x + 340]).map((x, i) => { const y = 22 + 20 * Math.sin(((x % 340) / 340) * Math.PI) * (x < 340 ? 1 : -1); return <path key={x} d={`M ${x - 16} ${y} h 32 l -16 30 Z`} fill={['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7'][i % 5]} stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />; })}</g>
          {two ? [hand(150, 1.06, 0), hand(530, -1.06, 5)] : hand(318, 1.06, 0)}
        </g>
      </svg>
    </Panel>
  );
}
