function Display({ params, lumina }) {
  // Freeze Dance (preschool, age 4): dance while the music plays and freeze when it stops. Tap the radio to start the
  // song; tap the dance mat to make your friend dance. When the music stops (or, last, when Bear holds up the freeze
  // sign while the music goes on) the friend must stand still: a tap then makes the friend wobble. Listening, and
  // stopping on a signal (self-control); the tutor asks the child to dance and freeze too. The kit's useBeat,
  // playNote and Buddy, standing in the kit's Art.Scene (a room); the footprints hop and dust puffs on every dance tap.
  // params.parts: the song, in order: { play: ms } (music on) and { freeze: ms } (music off), or { sign: ms } (music on,
  // Bear shows the freeze sign). params.need: dance taps wanted in each part with music. params.friend: a Buddy kind.
  const W = 680, H = 450;
  const parts = (Array.isArray(params.parts) && params.parts.length ? params.parts : [{ play: 3000 }]).slice(0, 6)
    .map(p => (p.freeze ? { kind: 'freeze', ms: p.freeze } : p.sign ? { kind: 'sign', ms: p.sign } : { kind: 'play', ms: p.play || 3000 }));
  const need = Math.max(1, Math.min(6, Number(params.need) || 3));
  const friend = ['bear', 'cat', 'dog', 'bunny', 'lion', 'frog'].includes(params.friend) ? params.friend : 'cat';
  const [phase, setPhase] = useState(-1); // -1: not started; parts.length: the song is over
  const [taps, setTaps] = useState(() => parts.map(() => 0));
  const [wobbles, setWobbles] = useState(0);
  const music = phase >= 0 && phase < parts.length && parts[phase].kind !== 'freeze';
  const still = phase >= 0 && phase < parts.length && parts[phase].kind !== 'play';
  const beat = useBeat(112, music);
  const TUNE = ['C4', 'E4', 'G4', 'E4', 'F4', 'A4', 'G4', 'E4'];
  useEffect(() => { if (music && beat.count) playNote(TUNE[(beat.count - 1) % TUNE.length], { voice: 'xylophone', len: 0.25, loud: 0.5 }); }, [beat.count]);
  useEffect(() => {
    if (phase < 0 || phase >= parts.length) return;
    const t = setTimeout(() => setPhase(p => p + 1), parts[phase].ms);
    return () => clearTimeout(t);
  }, [phase]);
  const start = () => { if (phase >= 0 && phase < parts.length) return; setTaps(parts.map(() => 0)); setWobbles(0); setPhase(0); };
  const dance = () => {
    if (phase < 0 || phase >= parts.length) { setTaps(t => t); return; }
    setTaps(t => t.map((n, i) => (i === phase ? n + 1 : n)));
    if (still) { setWobbles(w => w + 1); playSound('boing', { loud: 0.4 }); } else playDrum('tap', { loud: 0.4 });
  };
  const over = phase >= parts.length;
  const met = over && parts.every((p, i) => (p.kind === 'play' ? taps[i] >= need : taps[i] === 0));
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      theSongGoes: parts.map(p => (p.kind === 'play' ? 'music' : p.kind === 'freeze' ? 'a stop' : 'music with the freeze sign up')).join(', then '),
      friend,
      song: phase < 0 ? 'not started' : over ? 'over' : music ? 'music playing' : 'music stopped',
      freezeSign: phase >= 0 && !over && parts[phase].kind === 'sign' ? 'Bear is holding up the freeze sign' : 'down',
      danceTapsWhileTheMusicPlayed: parts.map((p, i) => (p.kind === 'play' ? taps[i] : null)).filter(n => n !== null),
      tapsWhenItWasTimeToFreeze: wobbles,
    });
  }, [phase, taps, wobbles]);

  const showSign = phase >= 0 && !over && parts[phase].kind === 'sign';
  const n = taps.reduce((a, b) => a + b, 0);
  return (
    <Panel title="Freeze Dance" caption="Tap the radio to start. Tap the mat to dance.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="room" ground={330} wall="#fbcfe8" window={380}>
        {music && [0, 1, 2].map(k => <text key={k} x={120 + k * 30} y={80 - ((beat.count + k) % 3) * 14} fontSize="30" fill="#7c3aed" style={{ pointerEvents: 'none' }}>♪</text>)}
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={125} y={244} w={210} h={6} />
          <rect x="22" y="216" width="206" height="20" rx="6" fill={Art.fill.wood} />
          <rect x="22" y="216" width="206" height="6" rx="3" fill="#fff" opacity="0.25" />
          <rect x="40" y="236" width="14" height="94" fill={Art.fill.wood} /><rect x="196" y="236" width="14" height="94" fill={Art.fill.wood} />
          <Art.Shadow x={125} y={332} w={200} />
          <Art.Shadow x={380} y={334} w={170} />
        </g>
        <g id="radio" onClick={start} style={{ cursor: 'pointer' }}>
          <Art.Bounce play={phase === 0 ? 1 : 0} kind="hop">
            <rect x="40" y="96" width="170" height="120" rx="18" fill="#f97316" stroke="#ffa96e" strokeWidth="5" />
            <rect x="40" y="96" width="170" height="120" rx="18" fill={Art.fill.shade} />
            <circle cx="90" cy="156" r="34" fill="#1e293b" /><circle cx="90" cy="156" r={music ? 16 + (beat.count % 2) * 6 : 14} fill="#475569" />
            <circle cx="90" cy="156" r="34" fill={Art.fill.sheen} />
            <rect x="140" y="126" width="50" height="16" rx="6" fill="#fde68a" /><rect x="140" y="160" width="50" height="34" rx="8" fill="#22c55e" stroke="#6effa3" strokeWidth="3" />
            <path d="M 70 96 L 110 60" stroke="#7c2d12" strokeWidth="5" strokeLinecap="round" />
          </Art.Bounce>
        </g>
        <Buddy kind={friend} x={380} y={330} size={1.1} mood={wobbles && still ? 'surprised' : music ? 'happy' : 'calm'}
          act={still && wobbles ? 'shake' : music && n ? 'dance' : null} actKey={n} />
        <g style={{ pointerEvents: 'none', opacity: showSign ? 1 : 0, transition: 'opacity .2s' }}>
          <Art.Shadow x={590} y={332} w={110} />
          <Buddy kind="bear" x={590} y={330} size={0.7} mood="calm" />
          <path d="M 548 250 V 170" stroke="#475569" strokeWidth="6" />
          <polygon points="548,96 572,106 582,130 572,154 548,164 524,154 514,130 524,106" fill="#3b82f6" stroke="#fff" strokeWidth="4" />
          <Drawn x="548" y="140" textAnchor="middle" fontSize="34">✋</Drawn>
        </g>
        <g id="mat" onClick={dance} style={{ cursor: 'pointer' }}>
          <rect x="250" y="350" width="260" height="88" rx="18" fill="#fde047" stroke="#ffe86e" strokeWidth="5" />
          <rect x="250" y="350" width="260" height="88" rx="18" fill={Art.fill.shade} />
        </g>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Bounce play={n} kind="hop">
            {[330, 430].map(x => <g key={x} fill="#1d4ed8">{[-1, 1].map(d => <g key={d} transform={`translate(${x + d * 14} ${394 - d * 5}) rotate(${d * 8})`}><path d="M 0 -13 C 9 -13 10 -3 7 4 C 5 9 8 17 0 18 C -8 17 -5 9 -7 4 C -10 -3 -9 -13 0 -13 Z" />{[-8, -4, 0, 4, 8].map((t, k) => <circle key={k} cx={t} cy={-18 + Math.abs(t + d * 4) * 0.35} r={2.2 + (d < 0 ? k : 4 - k) * 0.3} />)}</g>)}</g>)}
          </Art.Bounce>
        </g>
        <Art.Burst x={380} y={420} kind="dust" play={n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
