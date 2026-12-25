function Display({ params, lumina }) {
  // Five senses (ready for kindergarten): which part of the body tells us about a thing. A child's face and hands fill the
  // screen, with one thing in the round window. The child taps the part, or the parts, that do the job. A ring marks a part that
  // is picked; another tap takes it off. params.thing: an emoji. params.want: a list of 'eyes', 'ears', 'nose', 'mouth', 'hands'.
  const W = 680, H = 460, want = (Array.isArray(params.want) ? params.want : ['ears']).filter(x => ['eyes', 'ears', 'nose', 'mouth', 'hands'].includes(x)), thing = params.thing || '🔔';
  const [on, setOn] = useState([]);
  useEffect(() => { lumina.goal(on.length === want.length && want.every(w => on.includes(w))); lumina.scene({ thingInTheWindow: thing, partsWithARing: on.length ? on : 'none' }); }, [on]);
  const tap = p => { playSound('pop'); setOn(o => (o.includes(p) ? o.filter(x => x !== p) : [...o, p])); };
  const ring = p => ({ fill: '#fff', fillOpacity: on.includes(p) ? 0.28 : 0.001, stroke: '#1d4ed8', strokeWidth: 8, strokeOpacity: on.includes(p) ? 1 : 0 });
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <Art.Defs /><defs><linearGradient id="fvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><linearGradient id="fvGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c5f3f" /><stop offset="1" stopColor="#0f2f20" /></linearGradient><clipPath id="fvView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#fvView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#fvSky)" /><path d="M 0 360 Q 170 330 340 352 T 680 344 V 460 H 0 Z" fill="url(#fvGrass)" />
            <Drawn thing="child-with-hands" x="343" y="236" textAnchor="middle" dominantBaseline="middle" fontSize="548" />
            <circle cx="80" cy="82" r="68" fill="#fffdf5" stroke="#64748b" strokeWidth="5" /><Drawn x="80" y="85" textAnchor="middle" dominantBaseline="central" fontSize="92">{thing}</Drawn>
          </g>
          <g id="part-eyes" onClick={() => tap('eyes')} style={{ cursor: 'pointer' }}><rect x="262" y="150" width="158" height="52" rx="26" {...ring('eyes')} /></g>
          <g id="part-ear-1" onClick={() => tap('ears')} style={{ cursor: 'pointer' }}><circle cx="226" cy="220" r="38" {...ring('ears')} /></g><g id="part-ear-2" onClick={() => tap('ears')} style={{ cursor: 'pointer' }}><circle cx="456" cy="220" r="38" {...ring('ears')} /></g>
          <g id="part-nose" onClick={() => tap('nose')} style={{ cursor: 'pointer' }}><rect x="298" y="203" width="86" height="44" rx="22" {...ring('nose')} /></g>
          <g id="part-mouth" onClick={() => tap('mouth')} style={{ cursor: 'pointer' }}><rect x="280" y="248" width="122" height="60" rx="30" {...ring('mouth')} /></g>
          <g id="part-hand-1" onClick={() => tap('hands')} style={{ cursor: 'pointer' }}><circle cx="100" cy="284" r="76" {...ring('hands')} /></g><g id="part-hand-2" onClick={() => tap('hands')} style={{ cursor: 'pointer' }}><circle cx="584" cy="284" r="76" {...ring('hands')} /></g>
        </g>
      </svg>
    </Panel>
  );
}
