function Display({ params, lumina }) {
  // Robot talk (ready for kindergarten): hear the beats of a word one by one and put them together. Robot says a word with
  // gaps between the beats (in the ask, read aloud), and a lamp on Robot's chest stands for each beat. The child taps the
  // picture of the word. The picture's name is not said, so the child does the joining.
  // params.pictures: 4 names. params.word: the name Robot means. params.beats: how many beats, 2 or 3.
  const W = 680, H = 470;
  const PIC = { tiger: '🐯', spider: '🕷️', dog: '🐶', turtle: '🐢', cupcake: '🧁', cake: '🎂', cup: '🥤', pancakes: '🥞', popcorn: '🍿', corn: '🌽', lollipop: '🍭', unicorn: '🦄', banana: '🍌', balloon: '🎈', apple: '🍎', panda: '🐼', butterfly: '🦋', butter: '🧈', dragonfly: '🪰', bee: '🐝', ladybug: '🐞', sunflower: '🌻' };
  const pictures = (Array.isArray(params.pictures) ? params.pictures : ['spider', 'tiger', 'dog', 'turtle']).filter(p => PIC[p]).slice(0, 4), word = pictures.includes(params.word) ? params.word : pictures[1], beats = Math.max(2, Math.min(3, Number(params.beats) || 2));
  const [pick, setPick] = useState(null);

  useEffect(() => { lumina.goal(pick !== null && pictures[pick] === word); lumina.scene({ beatsInRobotsWord: beats, pictures, pictureOnTheBelt: pick === null ? 'none' : pictures[pick] }); }, [pick]);

  const px = i => 340 + (i - (pictures.length - 1) / 2) * 156;
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="rtWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#16294a" /><stop offset="1" stopColor="#234572" /></linearGradient>
          <linearGradient id="rtMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7dd3c8" /><stop offset="1" stopColor="#2f9e93" /></linearGradient>
          <style>{`.rtLamp{animation:rtLamp 2.4s infinite}@keyframes rtLamp{0%,12%{fill:#fff7c2}24%,100%{fill:#eab308}}`}</style>
          <clipPath id="rtView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#rtView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#rtWall)" />
            {/* a workshop wall: a window, a shelf with tools, then the bench */}
            <rect x="36" y="38" width="138" height="126" rx="10" fill="#123a6e" stroke="#64748b" strokeWidth="7" /><circle cx="74" cy="72" r="13" fill="#fde047" /><path d="M 105 42 V 160 M 40 101 H 170" stroke="#64748b" strokeWidth="5" /><path d="M 40 150 Q 80 120 120 142 T 170 136 V 160 H 40 Z" fill="#153423" />
            <rect x="494" y="138" width="156" height="14" rx="4" fill="#a8733d" stroke="#ffb76e" strokeWidth="2" /><Drawn x="536" y="104" textAnchor="middle" dominantBaseline="central" fontSize="60">🔧</Drawn><Drawn x="610" y="104" textAnchor="middle" dominantBaseline="central" fontSize="60">⚙️</Drawn>
            <rect y="262" width="680" height="208" fill="#322316" /><rect y="262" width="680" height="16" fill="#3e2b1c" />
            {/* Robot */}
            <path d="M 248 150 Q 210 170 214 222 M 432 150 Q 470 170 466 222" stroke="#1f6f67" strokeWidth="24" fill="none" strokeLinecap="round" /><path d="M 248 150 Q 210 170 214 222 M 432 150 Q 470 170 466 222" stroke="#7dd3c8" strokeWidth="14" fill="none" strokeLinecap="round" strokeDasharray="10 8" />{[214, 466].map(x => <circle key={x} cx={x} cy="232" r="19" fill="#cbd5e1" stroke="#cbd5e1" strokeWidth="4" />)}
            <path d="M 340 26 V 8" stroke="#475569" strokeWidth="6" /><circle cx="340" cy="12" r="9" fill="#ef4444" stroke="#ff6e6e" strokeWidth="2.5" />
            <rect x="268" y="26" width="144" height="96" rx="22" fill="url(#rtMetal)" stroke="#1f6f67" strokeWidth="4" /><rect x="322" y="120" width="36" height="16" fill="#94a3b8" stroke="#6eaaff" strokeWidth="3" />{[308, 372].map(x => <g key={x}><circle cx={x} cy="62" r="18" fill="#fff" stroke="#cbd5e1" strokeWidth="4" /><circle cx={x} cy="64" r="8" fill="#0f172a" /></g>)}<rect x="304" y="90" width="72" height="20" rx="8" fill="#0f172a" />{[0, 1, 2, 3].map(i => <rect key={i} x={312 + i * 15} y="95" width="10" height="10" rx="2" fill="#a7f3d0" />)}
            <rect x="248" y="134" width="184" height="132" rx="20" fill="url(#rtMetal)" stroke="#1f6f67" strokeWidth="4" /><rect x="264" y="166" width="152" height="66" rx="14" fill="#0f3d39" />
            {Array.from({ length: beats }, (_, i) => <circle key={i} className="rtLamp" cx={340 + (i - (beats - 1) / 2) * 48} cy="199" r="18" fill="#eab308" stroke="#fef9c3" strokeWidth="3" style={{ animationDelay: i * 0.6 + 's' }} />)}
            <rect x="0" y="446" width="680" height="24" fill="#334155" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={28 + i * 57} cy="458" r="8" fill="#94a3b8" stroke="#6eaaff" strokeWidth="2" />)}
          </g>
          {pictures.map((p, i) => <g key={i} id={'picture-' + i} onClick={() => setPick(i)} style={{ cursor: 'pointer', transform: `translate(${px(i)}px, ${pick === i ? 352 : 370}px)`, transition: 'transform .2s' }}>
            <rect x="-64" y="-64" width="136" height="140" rx="20" fill="#000" opacity="0.25" /><rect x="-69" y="-70" width="138" height="140" rx="20" fill={pick === i ? '#dbeafe' : '#fffdf5'} stroke={pick === i ? '#1d4ed8' : '#78716c'} strokeWidth={pick === i ? 8 : 3} /><Drawn y="3" textAnchor="middle" dominantBaseline="central" fontSize="92" style={{ pointerEvents: 'none' }}>{PIC[p]}</Drawn></g>)}
        </g>
      </svg>
    </Panel>
  );
}
