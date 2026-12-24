function Display({ params, lumina }) {
  // Five senses (ready for kindergarten): which part of the body tells us about a thing. A child's face and hands fill the
  // screen, with one thing in the round window. The child taps the part, or the parts, that do the job. A ring marks a part that
  // is picked; another tap takes it off. params.thing: an emoji. params.want: a list of 'eyes', 'ears', 'nose', 'mouth', 'hands'.
  const W = 680, H = 460, want = (Array.isArray(params.want) ? params.want : ['ears']).filter(x => ['eyes', 'ears', 'nose', 'mouth', 'hands'].includes(x)), thing = params.thing || '🔔';
  const [on, setOn] = useState([]);
  useEffect(() => { lumina.goal(on.length === want.length && want.every(w => on.includes(w))); lumina.scene({ thingInTheWindow: thing, partsWithARing: on.length ? on : 'none' }); }, [on]);
  const tap = p => { playSound('pop'); setOn(o => (o.includes(p) ? o.filter(x => x !== p) : [...o, p])); };
  const SKIN = '#c98a5b', LINE = '#6b3b1c', ring = p => ({ fill: '#fff', fillOpacity: on.includes(p) ? 0.28 : 0.001, stroke: '#1d4ed8', strokeWidth: 8, strokeOpacity: on.includes(p) ? 1 : 0 });
  const palm = s => <g style={{ pointerEvents: 'none' }} transform={`translate(${340 + s * 246} 350) scale(${s} 1)`}><path d="M -26 34 L -34 120 H 34 L 26 34 Z" fill="#f97316" stroke="#ffa96e" strokeWidth="3" />{[-27, -9, 9, 27].map((x, i) => <rect key={x} x={x - 9} y={[-52, -62, -60, -48][i]} width="18" height="62" rx="9" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="3" />)}<rect x="-58" y="-18" width="44" height="20" rx="10" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="3" transform="rotate(34 -20 0)" /><rect x="-37" y="-14" width="74" height="58" rx="22" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="3" /><rect x="-32" y="-16" width="64" height="16" fill={SKIN} /></g>;
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="fvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><clipPath id="fvView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#fvView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#fvSky)" /><path d="M 0 360 Q 170 330 340 352 T 680 344 V 460 H 0 Z" fill="#153423" />
            <path d="M 226 460 Q 232 350 340 344 Q 448 350 454 460 Z" fill="#f97316" stroke="#ffa96e" strokeWidth="4" /><rect x="308" y="312" width="64" height="50" rx="20" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="3" />
            {[-1, 1].map(s => <g key={s}><circle cx={340 + s * 156} cy="188" r="30" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="4" /><path d={`M ${340 + s * 150} 174 q ${s * 18} 12 ${s * 2} 28`} stroke={LINE} strokeWidth="3.5" fill="none" strokeLinecap="round" /></g>)}
            <ellipse cx="340" cy="186" rx="150" ry="152" fill={SKIN} stroke={Art.line(SKIN)} strokeWidth="4" />
            <path d="M 192 168 Q 176 30 340 22 Q 504 30 488 168 Q 470 92 404 84 Q 340 106 262 82 Q 210 100 192 168 Z" fill="#3b2314" stroke="#24140a" strokeWidth="3" strokeLinejoin="round" />
            {[-1, 1].map(s => <g key={s}><path d={`M ${340 + s * 58 - 24} 112 q 24 -13 48 0`} stroke="#24140a" strokeWidth="6" fill="none" strokeLinecap="round" /><ellipse cx={340 + s * 58} cy="148" rx="26" ry="23" fill="#fff" stroke={LINE} strokeWidth="3" /><circle cx={340 + s * 58} cy="149" r="13" fill="#4b2e1a" /><circle cx={340 + s * 58 + 4} cy="144" r="4" fill="#fff" /><circle cx={340 + s * 98} cy="226" r="17" fill="#e0704e" opacity="0.3" /></g>)}
            <path d="M 340 178 Q 318 218 330 224 Q 340 232 350 224 Q 362 218 340 178" fill="#b87849" stroke={Art.line('#b87849')} strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M 292 262 Q 340 284 388 262 Q 380 314 340 316 Q 300 314 292 262 Z" fill="#7f1d1d" stroke={Art.line('#7f1d1d')} strokeWidth="3.5" strokeLinejoin="round" /><path d="M 312 304 Q 340 280 368 304 Q 340 322 312 304 Z" fill="#fb7185" /><path d="M 298 266 Q 340 284 382 266 L 378 277 Q 340 294 302 277 Z" fill="#fff" />
            {palm(-1)}{palm(1)}
            <circle cx="88" cy="104" r="72" fill="#fffdf5" stroke="#64748b" strokeWidth="5" /><Drawn x="88" y="107" textAnchor="middle" dominantBaseline="central" fontSize="98">{thing}</Drawn>
          </g>
          <g id="part-eyes" onClick={() => tap('eyes')} style={{ cursor: 'pointer' }}><rect x="240" y="112" width="200" height="68" rx="34" {...ring('eyes')} /></g>
          <g id="part-ear-1" onClick={() => tap('ears')} style={{ cursor: 'pointer' }}><circle cx="178" cy="188" r="38" {...ring('ears')} /></g><g id="part-ear-2" onClick={() => tap('ears')} style={{ cursor: 'pointer' }}><circle cx="502" cy="188" r="38" {...ring('ears')} /></g>
          <g id="part-nose" onClick={() => tap('nose')} style={{ cursor: 'pointer' }}><rect x="300" y="182" width="80" height="70" rx="30" {...ring('nose')} /></g>
          <g id="part-mouth" onClick={() => tap('mouth')} style={{ cursor: 'pointer' }}><rect x="280" y="254" width="120" height="72" rx="32" {...ring('mouth')} /></g>
          <g id="part-hand-1" onClick={() => tap('hands')} style={{ cursor: 'pointer' }}><circle cx="94" cy="336" r="62" {...ring('hands')} /></g><g id="part-hand-2" onClick={() => tap('hands')} style={{ cursor: 'pointer' }}><circle cx="586" cy="336" r="62" {...ring('hands')} /></g>
        </g>
      </svg>
    </Panel>
  );
}
