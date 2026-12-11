function Display({ params, lumina }) {
  // Preschool syllable drum. A picture of a thing, a big drum and a bead string. Each drum tap bounces the drum, plays a
  // drum tone and drops one bead onto the string; a tap on the last bead lifts it off. A tap on the picture asks the
  // tutor to say its name. Nothing tells right from wrong: Check judges whether the beads equal the word's beats.
  // params.word: the word; params.emoji: its picture; params.beats: its syllables (1-5);
  // params.size: 'big' or 'tiny' when the thing's size tempts a wrong count (a big animal, a tiny bug), else absent.
  const word = String(params.word || 'apple');
  const emoji = String(params.emoji || '🍎');
  const beats = Math.max(1, Math.min(5, Number(params.beats) || 2));
  const size = params.size || '';
  const MAX = 5;
  const [beads, setBeads] = useState(0);
  const [hit, setHit] = useState(0);   // drum bounce counter
  const [lift, setLift] = useState(null); // { n } a bead lifting off at index n
  const audio = useRef(null);

  useEffect(() => {
    const misrules = [];
    misrules.push({ says: 1, because: size === 'tiny' ? 'a tiny thing must be a short word' : 'counted the one thing in the picture, not the beats' });
    if (size === 'big') misrules.push({ says: 4, because: 'a big animal must be a long word' });
    if (word.length <= 5) misrules.push({ says: word.length, because: 'counted the letters, not the beats' });
    lumina.answer(beats, misrules.filter((m, i, all) => m.says !== beats && all.findIndex(x => x.says === m.says) === i).slice(0, 3));
  }, []);

  useEffect(() => {
    lumina.goal(beads === beats);
    lumina.scene({ picture: word, beadsOnTheString: beads });
  }, [beads]);

  const boom = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audio.current) audio.current = new Ctx();
      const ctx = audio.current;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime, osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.25);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.9, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.37);
    } catch (e) { /* no sound device: the drum still bounces */ }
  };

  const drum = () => { boom(); setHit(h => h + 1); setBeads(b => Math.min(MAX, b + 1)); };
  const unbead = () => { if (!beads) return; setLift({ n: beads - 1, k: Date.now() }); setBeads(b => Math.max(0, b - 1)); };

  const W = 680, H = 450, FLOOR = 300, SY = 384; // SY: the string's height
  const beadX = i => 140 + i * 100;
  const BEAD = ['#22d3ee'];
  const DX = 470, DY = 190; // drum centre

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="cwShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></linearGradient>
          <linearGradient id="cwSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.35" /><stop offset="0.3" stopColor="#fff" stopOpacity="0.25" /><stop offset="0.6" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></linearGradient>
          <radialGradient id="cwBall" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.6" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></radialGradient>
          <linearGradient id="cwWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dbeafe" /><stop offset="1" stopColor="#bfdbfe" /></linearGradient>
          <linearGradient id="cwFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9783f" /><stop offset="1" stopColor="#8a5426" /></linearGradient>
          <style>{`.cwHit{animation:cwHit .3s ease-out;transform-box:fill-box;transform-origin:50% 100%}@keyframes cwHit{30%{transform:scale(1.06,.9)}65%{transform:scale(.97,1.05)}}
.cwDrop{animation:cwDrop .45s cubic-bezier(.3,1.4,.6,1)}@keyframes cwDrop{from{transform:translateY(-150px);opacity:.3}to{transform:translateY(0);opacity:1}}
.cwLift{animation:cwLift .45s ease-in forwards}@keyframes cwLift{to{transform:translateY(-90px);opacity:0}}
.cwRing{animation:cwRing .4s ease-out forwards;transform-box:fill-box;transform-origin:center}@keyframes cwRing{from{opacity:.8;transform:scale(.6)}to{opacity:0;transform:scale(1.5)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#cwWall)" />
          {Array.from({ length: 6 }, (_, r) => Array.from({ length: 11 }, (_, c) => <circle key={r + '-' + c} cx={c * 66 + (r % 2 ? 33 : 0) + 10} cy={r * 48 + 22} r="4" fill="#93c5fd" opacity="0.55" />))}
          <rect y={FLOOR - 12} width={W} height="12" fill="#fffaf0" />
          <path d={`M 0 ${FLOOR} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#cwFloor)" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 85} ${FLOOR} L ${(i - 4) * 150 + 340} ${H}`} stroke="#6b3f1a" strokeOpacity="0.4" strokeWidth="2" />)}
          {/* the bead string between two posts */}
          {[70, 610].map(x => <g key={x}><rect x={x - 8} y={SY - 40} width="16" height="64" rx="5" fill="#92400e" /><rect x={x - 8} y={SY - 40} width="16" height="64" rx="5" fill="url(#cwSide)" /><circle cx={x} cy={SY - 42} r="11" fill="#b45309" /><circle cx={x} cy={SY - 42} r="11" fill="url(#cwBall)" /></g>)}
          <path d={`M 70 ${SY - 30} Q 340 ${SY - 18} 610 ${SY - 30}`} fill="none" stroke="#f8fafc" strokeWidth="4" />
        </g>
        {/* the picture card, an easel on the wall */}
        <g id="picture" onClick={() => lumina.say(word)} style={{ cursor: 'pointer' }}>
          <rect x="44" y="34" width="232" height="226" rx="16" fill="#000" opacity="0.18" transform="translate(6 8)" />
          <rect x="44" y="34" width="232" height="226" rx="16" fill="#fffbeb" stroke="#92400e" strokeWidth="8" />
          <text x="160" y="150" textAnchor="middle" dominantBaseline="middle" fontSize="120">{emoji}</text>
        </g>
        {/* the drum */}
        <g id="drum" onClick={drum} style={{ cursor: 'pointer' }}>
          <ellipse cx={DX} cy={DY + 100} rx="110" ry="16" fill="#000" opacity="0.3" />
          <rect x={DX - 120} y={DY - 100} width="240" height="210" fill="transparent" />
          <g key={hit} className={hit ? 'cwHit' : ''}>
            <path d={`M ${DX - 100} ${DY - 40} V ${DY + 70} A 100 26 0 0 0 ${DX + 100} ${DY + 70} V ${DY - 40} Z`} fill="#dc2626" />
            <path d={`M ${DX - 100} ${DY - 40} V ${DY + 70} A 100 26 0 0 0 ${DX + 100} ${DY + 70} V ${DY - 40} Z`} fill="url(#cwSide)" />
            {[-80, -40, 0, 40, 80].map((x, i) => <path key={x} d={`M ${DX + x} ${DY - 14 + (Math.abs(x) > 60 ? -6 : 0)} L ${DX + x + (i % 2 ? -20 : 20)} ${DY + 84 - (Math.abs(x) > 60 ? 8 : 0)}`} stroke="#fde68a" strokeWidth="4" />)}
            <path d={`M ${DX - 100} ${DY + 64} A 100 26 0 0 0 ${DX + 100} ${DY + 64}`} fill="none" stroke="#fbbf24" strokeWidth="10" />
            <ellipse cx={DX} cy={DY - 40} rx="100" ry="28" fill="#fbbf24" />
            <ellipse cx={DX} cy={DY - 44} rx="92" ry="23" fill="#fef3c7" />
            <ellipse cx={DX - 20} cy={DY - 48} rx="40" ry="8" fill="#fff" opacity="0.6" />
          </g>
          {hit > 0 && <ellipse key={'r' + hit} className="cwRing" cx={DX} cy={DY - 44} rx="96" ry="26" fill="none" stroke="#fde68a" strokeWidth="5" />}
          {/* a drumstick resting on the drum */}
          <g style={{ pointerEvents: 'none' }}>
            <path d={`M ${DX + 74} ${DY - 104} L ${DX + 136} ${DY - 30}`} stroke="#d97706" strokeWidth="8" strokeLinecap="round" /><circle cx={DX + 72} cy={DY - 106} r="11" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
          </g>
        </g>
        {/* beads on the string */}
        {Array.from({ length: beads }, (_, i) => {
          const last = i === beads - 1;
          return <g key={i} id={'bead-' + i} onClick={last ? unbead : undefined} className="cwDrop" style={{ cursor: last ? 'pointer' : 'default' }}>
            <circle cx={beadX(i)} cy={SY - 26} r="38" fill="transparent" />
            <ellipse cx={beadX(i) + 4} cy={SY + 12} rx="24" ry="6" fill="#000" opacity="0.22" />
            <circle cx={beadX(i)} cy={SY - 26} r="28" fill={BEAD[i % BEAD.length]} />
            <circle cx={beadX(i)} cy={SY - 26} r="28" fill="url(#cwBall)" stroke="#0f172a" strokeOpacity="0.35" strokeWidth="2" />
            <ellipse cx={beadX(i)} cy={SY - 30} rx="28" ry="4" fill="#f8fafc" opacity="0.9" />
          </g>;
        })}
        {lift && <g key={lift.k} className="cwLift" style={{ pointerEvents: 'none' }}>
          <circle cx={beadX(lift.n)} cy={SY - 26} r="28" fill={BEAD[lift.n % BEAD.length]} /><circle cx={beadX(lift.n)} cy={SY - 26} r="28" fill="url(#cwBall)" />
        </g>}
      </svg>
    </Panel>
  );
}
