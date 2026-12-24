function Display({ params, lumina }) {
  // Soft voice, big voice (preschool, age 3): the child uses their own voice, softly or loudly, and the meadow answers.
  // A bunny hides in its hole and comes out only for a soft voice; a big voice sends it back down. A lion sleeps on a
  // rock and wakes only for a big loud voice. How the child used their voice is the lesson's reading of each turn
  // (useVoiceHeard: the decisions model hears the turn's clip), never the mic level, which the mic's gain control
  // flattens. The level (useVoice) only draws the voice: rings round the child's spot grow with it, and the bunny's ears
  // come up while it hears something, so the child sees they are heard. Offline the tester's stand-in plays both.
  // params.who: 'bunny' | 'lion' | 'both'. params.sky: 'day' | 'evening'.
  // It stands in the kit's Art.Scene (a meadow by day or dusk); grass flies when the bunny pops up or ducks, dust when Lion wakes.
  const W = 680, H = 450;
  const who = params.who === 'lion' || params.who === 'both' ? params.who : 'bunny';
  const evening = params.sky === 'evening';
  const hasBunny = who !== 'lion', hasLion = who !== 'bunny';
  const v = useVoice();
  const [bunny, setBunny] = useState('in');
  const [lion, setLion] = useState('asleep');
  const [startled, setStartled] = useState(0);
  const [lastVoice, setLastVoice] = useState('none yet');
  const [moves, setMoves] = useState(0);
  useEffect(() => { if (bunny === 'out' || moves) setMoves(n => n + 1); }, [bunny]);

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

  const BX = hasLion ? 210 : 340, HOLE = 330, G = 262;
  const bunnyY = bunny === 'out' ? 0 : v.band !== 'quiet' ? 52 : 96;
  const ring = Math.round(v.level * 100) / 100;

  return (
    <Panel title="The Meadow" caption="Use your voice. Watch who hears it.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <defs>
          <linearGradient id="svLip" gradientUnits="userSpaceOnUse" x1="0" y1={G} x2="0" y2={H}><stop offset="0" stopColor={evening ? '#3d4a1c' : '#1c6b43'} /><stop offset="1" stopColor={evening ? '#2b3518' : '#124d33'} /></linearGradient>
          <clipPath id="svHole"><rect x={BX - 90} y="0" width="180" height={HOLE} /></clipPath>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" time={evening ? 'dusk' : 'day'} ground={G} decor={false} sun={{ x: hasLion ? 404 : 590, y: 70 }} clouds={hasLion ? 1 : 2} front>
        <Art.Flower x={40} y={318} s={0.7} color="#f472b6" /><Art.Flower x={646} y={330} s={0.7} color="#fde047" kind="tulip" />

        {hasLion && <g>
          <Art.Shadow x={520} y={300} w={240} h={14} />
          <path d="M 410 300 Q 420 236 500 228 Q 600 224 630 300 Z" fill="#94a3b8" stroke="#6eaaff" strokeWidth="3" /><path d="M 410 300 Q 420 236 500 228 Q 600 224 630 300 Z" fill={Art.fill.shade} />
          <path d="M 440 270 Q 470 250 500 254" stroke="#cbd5e1" strokeWidth="5" fill="none" strokeLinecap="round" />
          <Buddy id="lion" kind="lion" x={520} y={246} size={0.78} mood={lion === 'asleep' ? 'sleepy' : 'surprised'} act={lion === 'asleep' ? 'sleep' : 'jump'} actKey={lion} />
          <Art.Burst x={520} y={250} kind="dust" play={lion === 'awake' ? 1 : null} size={1.3} />
        </g>}

        {hasBunny && <g>
          <g clipPath="url(#svHole)">
            <g style={{ transform: `translate(${BX}px, ${HOLE - 10 + bunnyY}px)`, transition: 'transform .7s cubic-bezier(.3,1.4,.5,1)' }}>
              <Buddy id="bunny" kind="bunny" x={0} y={0} size={0.62} mood={bunny === 'out' ? 'happy' : 'scared'} actKey={startled} />
            </g>
          </g>
          <ellipse cx={BX} cy={HOLE} rx="62" ry="16" fill="#3f2a14" />
          <path d={`M ${BX - 90} ${HOLE + 4} Q ${BX} ${HOLE + 36} ${BX + 90} ${HOLE + 4} Q ${BX + 60} ${HOLE + 40} ${BX} ${HOLE + 42} Q ${BX - 60} ${HOLE + 40} ${BX - 90} ${HOLE + 4} Z`} fill="url(#svLip)" />
          <path d={`M ${BX - 74} ${HOLE + 2} Q ${BX} ${HOLE + 26} ${BX + 74} ${HOLE + 2}`} stroke="#8a5a2b" strokeWidth="8" fill="none" strokeLinecap="round" />
          <Art.Burst x={BX} y={HOLE - 6} kind="leaves" play={moves || null} />
        </g>}

        {/* the child's spot: rings grow with their voice */}
        <g transform={`translate(${W / 2} ${H - 30})`}>
          {[1, 2, 3].map(k => <path key={k} d={`M ${-40 - k * 26} 0 A ${40 + k * 26} ${40 + k * 26} 0 0 1 ${40 + k * 26} 0`} fill="none" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round"
            opacity={ring * 3 >= k - 0.6 ? 0.85 : 0.12} style={{ transition: 'opacity .1s' }} />)}
          <circle r="34" fill="#fde68a" stroke="#ffe26e" strokeWidth="3" /><circle r="34" fill={Art.fill.sheen} />
          <Drawn y="12" textAnchor="middle" fontSize="34">🧒</Drawn>
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
