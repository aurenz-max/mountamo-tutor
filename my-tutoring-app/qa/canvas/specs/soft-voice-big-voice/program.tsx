function Display({ params, lumina }) {
  // Soft voice, big voice (preschool, age 3): the child uses their own voice, softly or loudly, and the meadow answers.
  // A bunny hides in its hole and comes out only for a soft voice; a big voice sends it back down. A lion sleeps on a
  // rock and wakes only for a big loud voice. How the child used their voice is the lesson's reading of each turn
  // (useVoiceHeard: the decisions model hears the turn's clip), never the mic level, which the mic's gain control
  // flattens. The level (useVoice) only draws the voice: rings round the child's spot grow with it, and the bunny's ears
  // come up while it hears something, so the child sees they are heard. Offline the tester's stand-in plays both.
  // params.who: 'bunny' | 'lion' | 'both'. params.sky: 'day' | 'evening'.
  const W = 680, H = 450;
  const who = params.who === 'lion' || params.who === 'both' ? params.who : 'bunny';
  const evening = params.sky === 'evening';
  const hasBunny = who !== 'lion', hasLion = who !== 'bunny';
  const v = useVoice();
  const [bunny, setBunny] = useState('in');
  const [lion, setLion] = useState('asleep');
  const [startled, setStartled] = useState(0);
  const [lastVoice, setLastVoice] = useState('none yet');

  useVoiceHeard((voice) => {
    if (voice === 'none') return;
    setLastVoice(voice === 'soft' ? 'a soft voice' : voice === 'loud' ? 'a big loud voice' : 'an ordinary voice');
    if (voice === 'soft') { if (hasBunny) setBunny('out'); return; }
    if (voice === 'loud') {
      if (hasBunny && bunny === 'out') { setBunny('in'); setStartled(n => n + 1); }
      if (hasLion && lion === 'asleep') { setLion('awake'); playSound('boing'); }
    }
    // An ordinary voice: the shy bunny stays down (or goes back down) and the lion sleeps on.
    if (voice === 'ordinary' && hasBunny) setBunny('in');
  });

  useEffect(() => {
    const goal = who === 'bunny' ? bunny === 'out' : who === 'lion' ? lion === 'awake' : bunny === 'out' && lion === 'asleep';
    lumina.goal(goal);
    lumina.scene({
      ...(hasBunny ? { bunny: bunny === 'out' ? 'out of its hole' : 'down in its hole' } : {}),
      ...(hasLion ? { lion: lion } : {}),
      childIsTalkingNow: v.band === 'quiet' ? 'no' : 'yes',
      theLastVoiceTheMeadowHeard: lastVoice,
      timesTheBunnyDuckedBackDown: startled,
    });
  }, [bunny, lion, v.band === 'quiet', lastVoice, startled]);

  const BX = hasLion ? 210 : 340, HOLE = 330;
  const bunnyY = bunny === 'out' ? 0 : v.band !== 'quiet' ? 52 : 96;
  const ring = Math.round(v.level * 100) / 100;

  return (
    <Panel title="The Meadow" caption="Use your voice. Watch who hears it.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <defs>
          <linearGradient id="svSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={evening ? '#fca5a5' : '#7dd3fc'} /><stop offset="1" stopColor={evening ? '#fde68a' : '#e0f2fe'} /></linearGradient>
          <clipPath id="svHole"><rect x={BX - 90} y="0" width="180" height={HOLE} /></clipPath>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="url(#svSky)" />
        {evening ? <circle cx="560" cy="80" r="34" fill="#fb923c" opacity="0.85" /> : <circle cx="590" cy="62" r="28" fill="#fde047" />}
        {[[90, 60], [300, 40]].map(([x, y]) => <g key={x} fill="#fff" opacity="0.85"><circle cx={x} cy={y} r="16" /><circle cx={x + 22} cy={y - 8} r="20" /><circle cx={x + 46} cy={y} r="15" /></g>)}
        <path d="M 0 250 Q 170 200 340 236 T 680 226 V 450 H 0 Z" fill="#a3d65c" />
        <path d={`M 0 300 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#6fae3e" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${30 + i * 56} ${330 + (i % 3) * 30} l -5 -12 m 5 12 l 0 -15 m 0 15 l 5 -12`} stroke="#365314" strokeOpacity="0.55" strokeWidth="2.5" fill="none" />)}

        {hasLion && <g>
          <ellipse cx="520" cy="300" rx="120" ry="16" fill="#000" opacity="0.2" />
          <path d="M 410 300 Q 420 236 500 228 Q 600 224 630 300 Z" fill="#94a3b8" stroke="#475569" strokeWidth="3" />
          <path d="M 440 270 Q 470 250 500 254" stroke="#cbd5e1" strokeWidth="5" fill="none" strokeLinecap="round" />
          <Buddy id="lion" kind="lion" x={520} y={246} size={0.78} mood={lion === 'asleep' ? 'sleepy' : 'surprised'} act={lion === 'asleep' ? 'sleep' : 'jump'} actKey={lion} />
        </g>}

        {hasBunny && <g>
          <g clipPath="url(#svHole)">
            <g style={{ transform: `translate(${BX}px, ${HOLE - 10 + bunnyY}px)`, transition: 'transform .7s cubic-bezier(.3,1.4,.5,1)' }}>
              <Buddy id="bunny" kind="bunny" x={0} y={0} size={0.62} mood={bunny === 'out' ? 'happy' : 'scared'} actKey={startled} />
            </g>
          </g>
          <ellipse cx={BX} cy={HOLE} rx="62" ry="16" fill="#3f2a14" />
          <path d={`M ${BX - 90} ${HOLE + 4} Q ${BX} ${HOLE + 36} ${BX + 90} ${HOLE + 4} L ${BX + 90} ${HOLE + 40} L ${BX - 90} ${HOLE + 40} Z`} fill="#6fae3e" />
          <path d={`M ${BX - 74} ${HOLE + 2} Q ${BX} ${HOLE + 26} ${BX + 74} ${HOLE + 2}`} stroke="#8a5a2b" strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>}

        {/* the child's spot: rings grow with their voice */}
        <g transform={`translate(${W / 2} ${H - 30})`}>
          {[1, 2, 3].map(k => <path key={k} d={`M ${-40 - k * 26} 0 A ${40 + k * 26} ${40 + k * 26} 0 0 1 ${40 + k * 26} 0`} fill="none" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round"
            opacity={ring * 3 >= k - 0.6 ? 0.85 : 0.12} style={{ transition: 'opacity .1s' }} />)}
          <circle r="34" fill="#fde68a" stroke="#92400e" strokeWidth="3" />
          <text y="12" textAnchor="middle" fontSize="34">🧒</text>
        </g>
      </svg>
    </Panel>
  );
}
