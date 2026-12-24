function Display({ params, lumina }) {
  // Balloon size (ready for kindergarten): bigger than, smaller than, and both at once. A mouse, a puppy, a bear and a house stand in
  // a row from small to big. The child pumps air into a balloon or lets some out until it fits what was said.
  // Nine sizes. params.start: the first size. params.min and params.max: the sizes that fit. params.color: the balloon's colour.
  const W = 680, H = 470, G = 330, at = n => 30 + (n - 1) * 28, clamp = n => Math.max(1, Math.min(9, n));
  const [size, setSize] = useState(clamp(Number(params.start) || 1));
  const min = Number(params.min) || 1, max = Number(params.max) || 9, color = params.color || '#ef4444', d = at(size);
  const TALL = [['mouse', 44], ['puppy', 100], ['bear', 156], ['house', 212]];
  useEffect(() => { lumina.goal(size >= min && size <= max); lumina.scene({ balloon: TALL.map(([k, h]) => `${d > h ? 'taller' : 'shorter'} than the ${k}`) }); }, [size]);
  const blow = () => { if (size < 9) { playSound('whoosh'); setSize(size + 1); } }, let1 = () => { if (size > 1) { playSound('pop'); setSize(size - 1); } };
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="bsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><linearGradient id="bsGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#1a412c" /></linearGradient><clipPath id="bsView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#bsView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#bsSky)" />{[[90, 60], [250, 40], [470, 34]].map(([x, y]) => <g key={x} fill="#fff" opacity="0.85"><ellipse cx={x} cy={y} rx="38" ry="14" /><ellipse cx={x + 12} cy={y - 11} rx="20" ry="13" /></g>)}<path d="M 0 296 Q 170 270 340 292 T 680 284 V 470 H 0 Z" fill="#153423" /><path d="M 0 318 H 680 V 470 H 0 Z" fill="url(#bsGrass)" />
            <g transform={`translate(46 ${G})`}><ellipse cy="2" rx="22" ry="5" fill="#000" opacity="0.2" /><path d="M 18 -6 q 22 2 20 -18" stroke="#9ca3af" strokeWidth="4" fill="none" strokeLinecap="round" /><ellipse cy="-13" rx="18" ry="14" fill="#9ca3af" stroke="#cbd5e1" strokeWidth="2.5" />{[-11, 11].map(x => <circle key={x} cx={x} cy="-34" r="9" fill="#fbcfe8" stroke="#ff6ec0" strokeWidth="2.5" />)}<circle cy="-26" r="13" fill="#9ca3af" stroke="#cbd5e1" strokeWidth="2.5" /><circle cx="-5" cy="-28" r="2.2" fill="#111827" /><circle cx="5" cy="-28" r="2.2" fill="#111827" /><circle cy="-22" r="2.6" fill="#ec4899" /></g>
            <Buddy kind="dog" x={132} y={G} size={0.62} mood="calm" /><Buddy kind="bear" x={250} y={G} size={0.96} mood="calm" />
            <g transform={`translate(386 ${G})`}><path d="M -52 0 V -140 H 52 V 0 Z" fill="#fde9c8" stroke="#ffc86e" strokeWidth="4" /><path d="M -66 -136 L 0 -212 L 66 -136 Z" fill="#b45309" stroke="#ffad6e" strokeWidth="4" strokeLinejoin="round" /><rect x="-18" y="-58" width="36" height="58" fill="#7a4a1f" stroke="#ffb36e" strokeWidth="3" /><circle cx="10" cy="-28" r="3" fill="#fde047" />{[-40, 14].map(x => <rect key={x} x={x} y="-118" width="26" height="28" fill="#bae6fd" stroke="#6ecdff" strokeWidth="3" />)}</g>
            <ellipse cx="562" cy={G + 2} rx={16 + d * 0.3} ry="7" fill="#000" opacity="0.2" /><path d={`M 562 ${G} q -20 14 0 26 t 0 22`} stroke="#64748b" strokeWidth="3" fill="none" /><path d={`M 554 ${G + 2} L 562 ${G - 9} L 570 ${G + 2} Z`} fill={color} stroke={Art.line(color)} strokeWidth="2" /><ellipse cx="562" cy={G - 5 - (d - 5) / 2} rx={(d - 5) * 0.43} ry={(d - 5) / 2} fill={color} stroke={Art.line(color)} strokeWidth="3" /><ellipse cx={562 - d * 0.17} cy={G - 5 - d * 0.66} rx={d * 0.07} ry={d * 0.11} fill="#fff" opacity="0.6" transform={`rotate(24 ${562 - d * 0.17} ${G - 5 - d * 0.66})`} /></g>
          <g id="let-out" onClick={let1} style={{ cursor: 'pointer' }} transform="translate(230 412)"><rect x="-92" y="-38" width="184" height="88" rx="22" fill="#000" opacity="0.2" /><rect x="-94" y="-44" width="188" height="88" rx="22" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="4" /><g style={{ pointerEvents: 'none' }}><ellipse cx="-34" rx="17" ry="20" fill={color} stroke={Art.line(color)} strokeWidth="3" /><path d="M -8 -15 q 24 -12 44 0 M -8 0 h 58 M -8 15 q 24 12 44 0" stroke="#64748b" strokeWidth="6" fill="none" strokeLinecap="round" /></g></g>
          <g id="pump" onClick={blow} style={{ cursor: 'pointer' }} transform="translate(450 412)"><rect x="-92" y="-38" width="184" height="88" rx="22" fill="#000" opacity="0.2" /><rect x="-94" y="-44" width="188" height="88" rx="22" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="4" /><g style={{ pointerEvents: 'none' }}><path d="M -44 -32 V 0 M -62 -32 H -26" stroke="#b45309" strokeWidth="8" strokeLinecap="round" /><rect x="-56" y="-12" width="24" height="46" rx="5" fill="#60a5fa" stroke="#6eafff" strokeWidth="3.5" /><path d="M -32 26 q 20 4 24 -12" stroke="#1e293b" strokeWidth="5" fill="none" /><ellipse cx="32" cy="-2" rx="30" ry="35" fill={color} stroke={Art.line(color)} strokeWidth="3.5" /><ellipse cx="22" cy="-16" rx="6" ry="9" fill="#fff" opacity="0.6" /></g></g>
        </g>
      </svg>
    </Panel>
  );
}
