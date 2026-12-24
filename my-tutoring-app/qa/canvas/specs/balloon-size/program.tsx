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
        <defs><radialGradient id="bsBall" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#1a0a04" stopOpacity="0.45" /></radialGradient><clipPath id="bsView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#bsView)">
          <g style={{ pointerEvents: 'none' }}>
            <Art.Scene w={W} h={H} place="meadow" ground={300} sun={false} clouds={3} life={false} decor={false} />
            <g transform={`translate(0 ${G})`}><Art.Shadow x={50} y={0} w={84} h={5} /><Art.Shadow x={134} y={0} w={84} h={6} /><Art.Shadow x={242} y={0} w={130} h={8} /><Drawn thing="mouse" x="50" y="-30.6" textAnchor="middle" dominantBaseline="central" fontSize="70.5" lift /><Drawn thing="puppy" x="138" y="-43.6" textAnchor="middle" dominantBaseline="central" fontSize="82.9" /><Drawn thing="teddy-bear" x="246" y="-68.7" textAnchor="middle" dominantBaseline="central" fontSize="128.6" /></g>
            <g transform={`translate(386 ${G})`}><Art.Shadow x={6} y={2} w={150} />
              <path d="M 40 -138 L 56 -146 V -6 L 40 0 Z" fill="#8d7a5e" /><path d="M -56 0 V -140 H 40 V 0 Z" fill="#efe0c0" stroke="#fff0cf" strokeWidth="2" />{Array.from({ length: 9 }, (_, k) => <path key={k} d={`M -56 ${-14 - k * 14} H 40`} stroke="#a8946f" strokeWidth="1.5" opacity="0.7" />)}<path d="M -56 0 V -140 H 40 V 0 Z" fill={Art.fill.shade} />
              <rect x="20" y="-206" width="18" height="44" fill="#a0452f" stroke="#ff9b7d" strokeWidth="1.5" /><rect x="20" y="-206" width="18" height="44" fill={Art.fill.cylinder} />
              <path d="M -8 -212 L 40 -134 L 62 -146 L 14 -212 Z" fill="#6d2717" /><path d="M -66 -134 L -8 -212 L 48 -134 Z" fill="#b5442a" stroke="#ff9b7d" strokeWidth="2.5" strokeLinejoin="round" />{[[-54, 38, -150], [-42, 26, -166], [-30, 14, -182], [-18, 2, -198]].map(([a, b, y]) => <path key={y} d={`M ${a} ${y} H ${b}`} stroke="#6d2717" strokeWidth="2" />)}<path d="M -66 -134 L -8 -212 L 48 -134 Z" fill={Art.fill.shade} />
              <rect x="-26" y="-58" width="36" height="58" rx="2" fill="#23548f" stroke="#cfe4ff" strokeWidth="3" /><rect x="-20" y="-52" width="24" height="20" fill="none" stroke="#123360" strokeWidth="2" /><rect x="-20" y="-27" width="24" height="21" fill="none" stroke="#123360" strokeWidth="2" /><circle cx="4" cy="-28" r="2.6" fill="#fde047" />
              {[-46, 6].map(x => <g key={x}><rect x={x} y="-118" width="26" height="30" fill="#7cc4ea" stroke="#f8fafc" strokeWidth="3.5" /><path d={`M ${x} -88 L ${x + 26} -118 V -88 Z`} fill="#3b86b8" opacity="0.6" /><path d={`M ${x + 13} -118 V -88 M ${x} -103 H ${x + 26}`} stroke="#f8fafc" strokeWidth="2" /></g>)}</g>
            <ellipse cx="562" cy={G + 2} rx={16 + d * 0.3} ry="7" fill="#000" opacity="0.2" /><path d={`M 562 ${G} q -20 14 0 26 t 0 22`} stroke="#64748b" strokeWidth="3" fill="none" /><path d={`M 554 ${G + 2} L 562 ${G - 9} L 570 ${G + 2} Z`} fill={color} stroke={Art.line(color)} strokeWidth="2" /><ellipse cx="562" cy={G - 5 - (d - 5) / 2} rx={(d - 5) * 0.43} ry={(d - 5) / 2} fill={color} stroke={Art.line(color)} strokeWidth="3" /><ellipse cx="562" cy={G - 5 - (d - 5) / 2} rx={(d - 5) * 0.43} ry={(d - 5) / 2} fill="url(#bsBall)" /><ellipse cx={562 - d * 0.17} cy={G - 5 - d * 0.66} rx={d * 0.07} ry={d * 0.11} fill="#fff" opacity="0.6" transform={`rotate(24 ${562 - d * 0.17} ${G - 5 - d * 0.66})`} /></g>
          <g id="let-out" onClick={let1} style={{ cursor: 'pointer' }} transform="translate(230 412)"><rect x="-92" y="-38" width="184" height="88" rx="22" fill="#000" opacity="0.2" /><rect x="-94" y="-44" width="188" height="88" rx="22" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="4" /><g style={{ pointerEvents: 'none' }}><ellipse cx="-34" rx="17" ry="20" fill={color} stroke={Art.line(color)} strokeWidth="3" /><ellipse cx="-34" rx="17" ry="20" fill="url(#bsBall)" /><path d="M -8 -15 q 24 -12 44 0 M -8 0 h 58 M -8 15 q 24 12 44 0" stroke="#64748b" strokeWidth="6" fill="none" strokeLinecap="round" /></g></g>
          <g id="pump" onClick={blow} style={{ cursor: 'pointer' }} transform="translate(450 412)"><rect x="-92" y="-38" width="184" height="88" rx="22" fill="#000" opacity="0.2" /><rect x="-94" y="-44" width="188" height="88" rx="22" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="4" /><g style={{ pointerEvents: 'none' }}><path d="M -44 -32 V 0 M -62 -32 H -26" stroke="#b45309" strokeWidth="8" strokeLinecap="round" /><rect x="-56" y="-12" width="24" height="46" rx="5" fill="#60a5fa" stroke="#6eafff" strokeWidth="3.5" /><rect x="-56" y="-12" width="24" height="46" rx="5" fill={Art.fill.cylinder} /><path d="M -32 26 q 20 4 24 -12" stroke="#1e293b" strokeWidth="5" fill="none" /><ellipse cx="32" cy="-2" rx="30" ry="35" fill={color} stroke={Art.line(color)} strokeWidth="3.5" /><ellipse cx="32" cy="-2" rx="30" ry="35" fill="url(#bsBall)" /><ellipse cx="22" cy="-16" rx="6" ry="9" fill="#fff" opacity="0.6" /></g></g>
        </g>
      </svg>
    </Panel>
  );
}
