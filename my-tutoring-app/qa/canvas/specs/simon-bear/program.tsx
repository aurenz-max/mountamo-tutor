function Display({ params, lumina }) {
  // Simon Bear (preschool, age 4): do what is said, and only then. Bear leads a band. He thinks of a drum, a bell or a horn.
  // When his hat is on, the child plays that thing. When his hat is off, the child keeps still and Bear goes on by himself.
  // Every instrument sounds whenever it is touched, and the game moves on alike after a right or a wrong touch. A turn
  // with the hat on waits for the child, so nothing has to be fast. Stands in the kit's Art.Scene (a room at night, the
  // stage curtains drawn here); every touch of an instrument puffs notes (Art.Burst) and Bear's band stage has a spotlight.
  // params.turns: [{ play: 'drum' | 'bell' | 'horn', hat: true | false }], the first with the hat on. params.band: 2-3 of the same names.
  const W = 680, H = 450, STILL = 3600;
  const PIC = { drum: '🥁', bell: '🔔', horn: '🎺' };
  const turns = Array.isArray(params.turns) && params.turns.length ? params.turns : [{ play: 'drum', hat: true }, { play: 'bell', hat: false }, { play: 'drum', hat: true }];
  const band = (Array.isArray(params.band) && params.band.length ? params.band : ['drum', 'bell']).slice(0, 3);
  const [turn, setTurn] = useState(0);
  const [pause, setPause] = useState(false); // Bear drops his thought for a moment between turns
  const [slips, setSlips] = useState(0);
  const [hit, setHit] = useState(null);
  const timers = useRef([]), audio = useRef(null);
  const over = turn >= turns.length, now = over ? null : turns[turn];
  const later = (f, ms) => { timers.current.push(setTimeout(f, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const next = () => { setPause(true); later(() => { setPause(false); setTurn(t => t + 1); }, 800); };
  useEffect(() => {
    if (over || pause) return undefined;
    if (turn > 0) lumina.say(now.hat ? `Bear says ${now.play}` : now.play);
    if (now.hat) return undefined;
    const t = setTimeout(next, STILL);
    return () => clearTimeout(t);
  }, [turn, pause]);
  useEffect(() => {
    lumina.goal(over && slips === 0);
    lumina.scene({ turn: over ? 'the song is over' : `${turn + 1} of ${turns.length}`, bearsHat: over ? 'off, he bows' : now.hat ? 'on' : 'off', bearThinksOf: over || pause ? 'nothing' : now.play, instruments: band });
  }, [turn, pause, slips]);

  const sound = what => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audio.current) audio.current = new Ctx();
      const ctx = audio.current, t = ctx.currentTime;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator(), gain = ctx.createGain(), long = what === 'drum' ? 0.22 : what === 'bell' ? 0.8 : 0.45;
      osc.type = what === 'horn' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(what === 'drum' ? 170 : what === 'bell' ? 1180 : 392, t);
      if (what === 'drum') osc.frequency.exponentialRampToValueAtTime(60, t + 0.2);
      gain.gain.setValueAtTime(what === 'horn' ? 0.12 : 0.4, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(t); osc.stop(t + long + 0.02);
      if (what === 'drum') { // an upper partial, so a tablet speaker (nothing below about 400 Hz) still carries the drum
        const o2 = ctx.createOscillator(), g2 = ctx.createGain();
        o2.type = 'triangle'; o2.frequency.setValueAtTime(420, t); o2.frequency.exponentialRampToValueAtTime(150, t + 0.15);
        g2.gain.setValueAtTime(0.3, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o2.connect(g2); g2.connect(ctx.destination); o2.start(t); o2.stop(t + 0.18);
      }
    } catch (e) { /* no sound device: the instrument still jumps */ }
  };
  const touch = what => {
    sound(what); setHit(h => ({ what, n: (h ? h.n : 0) + 1 }));
    if (over || pause) return; // between turns a touch only makes its sound
    if (!now.hat || now.play !== what) { if (!slips) lumina.event('wrong-try', now.hat ? `played the ${what} when Bear asked for the ${now.play}` : `played the ${what} while Bear's hat was off`); setSlips(s => s + 1); }
    next();
  };

  const hatOn = !over && now.hat, X = i => W / 2 + (i - (band.length - 1) / 2) * 190, fur = '#b7791f', line = '#713f12';
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="siBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.26" /></radialGradient>
          <linearGradient id="siCloth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3a111c" /><stop offset="0.5" stopColor="#541825" /><stop offset="1" stopColor="#3a111c" /></linearGradient>
          <style>{`.siHit{animation:siHit .35s ease-out}@keyframes siHit{0%{transform:scale(1)}40%{transform:scale(1.18) rotate(-5deg)}100%{transform:scale(1)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="room" time="night" ground={262} wall="#3730a3" window={false}>
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 180 270 L 270 0 H 410 L 500 270 Z" fill="#fef9c3" opacity="0.16" />
          {[0, 1, 2].map(i => <g key={i}><path d={`M ${i * 38} 0 H ${i * 38 + 38} Q ${i * 38 + 30} 150 ${i * 30 + 26} 282 H ${i * 30 - 2} Z`} fill="url(#siCloth)" /><path d={`M ${W - i * 38} 0 H ${W - i * 38 - 38} Q ${W - i * 38 - 30} 150 ${W - i * 30 - 26} 282 H ${W - i * 30 + 2} Z`} fill="url(#siCloth)" /></g>)}
          <ellipse cx="340" cy="300" rx="230" ry="40" fill="#fef9c3" opacity="0.18" />
          {/* one lamp for each turn; a lamp goes out as its turn ends */}
          {turns.map((_, i) => <circle key={i} cx={W / 2 + (i - (turns.length - 1) / 2) * 34} cy="20" r="9" fill={i < turn ? '#475569' : '#fde68a'} stroke="#1e1b4b" strokeWidth="2.5" />)}
          <Art.Shadow x={250} y={276} w={200} h={12} />
          <g id="bear" transform="translate(250 20)">
            {[-1, 1].map(s => <g key={s}><circle cx={s * 42} cy="76" r="19" fill={fur} stroke={Art.line(fur)} strokeWidth="3" /><circle cx={s * 42} cy="76" r="10" fill="#e7c78f" /><ellipse cx={s * 28} cy="252" rx="27" ry="15" fill={fur} stroke={Art.line(fur)} strokeWidth="3" /></g>)}
            <path d="M -50 248 Q -66 166 0 160 Q 66 166 50 248 Z" fill="#1d4ed8" stroke="#6e94ff" strokeWidth="3" />{[186, 208, 230].map(y => <circle key={y} cy={y} r="4.5" fill="#fde047" />)}
            <circle cy="114" r="58" fill={fur} stroke={Art.line(fur)} strokeWidth="3" /><circle cy="114" r="58" fill="url(#siBall)" /><ellipse cy="134" rx="30" ry="21" fill="#e7c78f" />
            {[-22, 22].map(x => <g key={x}><circle cx={x} cy="106" r="7.5" fill="#1c1917" /><circle cx={x + 2.5} cy="103" r="2.6" fill="#fff" /></g>)}<ellipse cy="124" rx="9" ry="6.5" fill="#1c1917" /><path d="M -12 138 Q 0 148 12 138" fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="-50" cy="204" rx="13" ry="28" fill="#1d4ed8" stroke="#6e94ff" strokeWidth="3" transform="rotate(20 -50 204)" />
            {/* the hat: on his head, or down in his paw */}
            <g id="hat" style={{ transform: hatOn ? 'translate(0px, 66px)' : 'translate(-92px, 240px) rotate(-14deg)', transition: 'transform .3s ease-out' }}><path d="M -30 0 L -35 -42 Q 0 -54 35 -42 L 30 0 Z" fill="#dc2626" stroke="#ff6e6e" strokeWidth="3" /><path d="M -32 -14 H 32" stroke="#fde047" strokeWidth="9" /><path d="M -40 2 Q 0 -10 40 2 Q 0 16 -40 2 Z" fill="#1e293b" /><circle cy="-30" r="7" fill="#fde047" /></g>
          </g>
          {!over && !pause && <g transform="translate(456 130)"><circle cx="-102" cy="20" r="8" fill="#fff" /><circle cx="-82" cy="8" r="12" fill="#fff" /><path d="M -56 38 Q -82 6 -56 -24 Q -44 -70 4 -62 Q 56 -76 68 -28 Q 92 2 64 36 Q 46 68 4 56 Q -38 68 -56 38 Z" fill="#fff" stroke="#c7d2fe" strokeWidth="3" /><Drawn x="6" y="0" textAnchor="middle" dominantBaseline="central" fontSize="74">{PIC[now.play]}</Drawn></g>}
        </g>
        {band.map((b, i) => <g key={b} id={'play-' + b} onClick={() => touch(b)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} 366)`}>
          <rect x="-76" y="-66" width="152" height="136" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}><Art.Shadow x={0} y={60} w={160} h={12} /><ellipse cy="50" rx="72" ry="17" fill="#c7d2fe" stroke="#6e8bff" strokeWidth="3" /><ellipse cy="50" rx="72" ry="17" fill={Art.fill.sheen} /><g key={hit && hit.what === b ? hit.n : 0} className={hit && hit.what === b ? 'siHit' : ''}><Drawn textAnchor="middle" dominantBaseline="central" fontSize="96">{PIC[b]}</Drawn></g></g>
        </g>)}
        {band.map((b, i) => <Art.Burst key={'n' + b} x={X(i)} y={326} kind="notes" play={hit && hit.what === b ? hit.n : 0} />)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
