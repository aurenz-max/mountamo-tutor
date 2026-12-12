function Display({ params, lumina }) {
  // Copy the tune (ready for kindergarten): high and low notes. A bird sings a short tune when it is tapped, as often as
  // wanted. Three bells hang on a bar: the big one is low, the small one is high. The child plays the tune back. On the
  // first tunes the bird hops up for a high note and down for a low one; later it stays put and only the sound tells.
  // Beads under the bells fill as notes are played; when they are full the next note starts a new try.
  // params.tune: 2-3 of 'low' | 'middle' | 'high'. params.hops: true when the bird moves with the notes.
  const W = 680, H = 460, GAP = 620;
  const HZ = { low: 262, middle: 392, high: 659 };
  const tune = (Array.isArray(params.tune) && params.tune.length ? params.tune : ['low', 'high']).filter(n => HZ[n]).slice(0, 4), hops = !!params.hops;
  const [played, setPlayed] = useState([]);
  const [sing, setSing] = useState(-1); // the note the bird is on
  const [heard, setHeard] = useState(0);
  const [ring, setRing] = useState(null);
  const timers = useRef([]), audio = useRef(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    lumina.goal(played.length === tune.length && played.every((n, i) => n === tune[i]));
    lumina.scene({ birdsTune: `${tune.length} notes`, timesTheBirdSang: heard, birdIs: sing < 0 ? 'quiet' : 'singing', notesPlayedOnTheBells: played.length ? played : 'none yet' });
  }, [played, sing, heard]);

  const note = (n, bird) => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audio.current) audio.current = new Ctx();
      const ctx = audio.current, t = ctx.currentTime;
      if (ctx.state === 'suspended') ctx.resume();
      [1, bird ? 2 : 2.76].forEach((m, k) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain(), long = bird ? 0.42 : 0.95;
        osc.type = 'sine'; osc.frequency.value = HZ[n] * m;
        gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(k ? 0.07 : 0.35, t + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
        osc.connect(gain); gain.connect(ctx.destination); osc.start(t); osc.stop(t + long + 0.02);
      });
    } catch (e) { /* no sound device: the bells still swing */ }
  };
  const listen = () => {
    timers.current.forEach(clearTimeout);
    setPlayed([]); setHeard(h => h + 1);
    timers.current = [...tune.map((n, i) => setTimeout(() => { setSing(i); note(n, true); }, 150 + i * GAP)), setTimeout(() => setSing(-1), 150 + tune.length * GAP)];
  };
  const strike = n => { note(n, false); setRing(r => ({ n, k: (r ? r.k : 0) + 1 })); setPlayed(p => (p.length >= tune.length ? [n] : [...p, n])); };

  const UP = { low: 176, middle: 130, high: 84 };
  const by = hops && sing >= 0 ? UP[tune[sing]] : 130, singing = sing >= 0;
  const BELLS = [['low', 368, 1.1], ['middle', 478, 0.92], ['high', 588, 0.7]], DOT = { low: '#1d4ed8', middle: '#0d9488', high: '#db2777' };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ctSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbcfa4" /><stop offset="1" stopColor="#fef3e2" /></linearGradient>
          <linearGradient id="ctGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b45309" /><stop offset="0.35" stopColor="#fde68a" /><stop offset="1" stopColor="#d97706" /></linearGradient>
          <radialGradient id="ctBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
          <style>{`.ctRing{transform-origin:0 0;animation:ctR .7s ease-out}@keyframes ctR{0%{transform:rotate(0)}20%{transform:rotate(13deg)}45%{transform:rotate(-10deg)}70%{transform:rotate(6deg)}100%{transform:rotate(0)}}.ctNote{animation:ctN .6s ease-out forwards}@keyframes ctN{0%{transform:translate(0,0);opacity:1}100%{transform:translate(26px,-22px);opacity:0}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#ctSky)" />
          <path d="M 0 330 Q 150 280 330 316 T 680 304 V 400 H 0 Z" fill="#cfe0a8" /><path d={`M 0 366 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#8fbf6a" />
          {/* the bird's tree */}
          <ellipse cx="66" cy="412" rx="70" ry="12" fill="#000" opacity="0.2" /><path d="M 34 412 Q 56 300 44 120 L 78 112 Q 80 300 100 412 Z" fill="#92400e" /><path d="M 60 196 Q 130 176 246 182" fill="none" stroke="#92400e" strokeWidth="13" strokeLinecap="round" />
          {hops && <g stroke="#92400e" strokeLinecap="round" fill="none"><path d="M 62 246 Q 130 226 246 229" strokeWidth="13" /><path d="M 66 150 Q 130 132 246 137" strokeWidth="13" /></g>}
          <g fill="#4d9a3a"><circle cx="40" cy="62" r="54" /><circle cx="100" cy="40" r="46" /><circle cx="18" cy="112" r="38" /></g><g fill="#63b04f"><circle cx="64" cy="48" r="34" /><circle cx="112" cy="30" r="24" /></g>{[[236, 176], [232, 130], [238, 222]].slice(0, hops ? 3 : 1).map(([x, y]) => <path key={y} d={`M ${x} ${y} q 14 -20 30 -8 q -10 16 -30 8 Z`} fill="#63b04f" />)}
          {/* the bell bar */}
          <ellipse cx="472" cy="416" rx="196" ry="13" fill="#000" opacity="0.2" /><rect x="284" y="96" width="14" height="318" rx="5" fill="#b5763a" stroke="#78350f" strokeWidth="2.5" /><rect x="644" y="96" width="14" height="318" rx="5" fill="#b5763a" stroke="#78350f" strokeWidth="2.5" /><rect x="270" y="86" width="400" height="18" rx="8" fill="#d6a46c" stroke="#78350f" strokeWidth="3" />
          {tune.map((_, i) => <g key={i} transform={`translate(${472 + (i - (tune.length - 1) / 2) * 60} 380)`}><circle r="20" fill="#fffbeb" stroke="#78350f" strokeWidth="3" />{i < played.length && <circle r="14" fill={DOT[played[i]]} />}{i < played.length && <circle r="14" fill="url(#ctBall)" />}</g>)}
        </g>
        <g id="bird" onClick={listen} style={{ cursor: 'pointer', transform: `translate(176px, ${by}px)`, transition: 'transform .18s ease-out' }}>
          <circle cy="4" r="56" fill="transparent" /><g style={{ pointerEvents: 'none' }}>
            <path d="M 34 14 L 74 -2 L 70 22 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="2.5" strokeLinejoin="round" /><ellipse cy="10" rx="43" ry="34" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="2.5" /><ellipse cx="-8" cy="20" rx="26" ry="20" fill="#fde68a" /><circle cx="-24" cy="-20" r="27" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="2.5" /><circle cx="-24" cy="-20" r="27" fill="url(#ctBall)" /><path d="M 0 4 Q 34 -4 40 16 Q 20 32 2 22 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="2" />
            {singing ? <path d="M -48 -26 L -72 -34 L -50 -16 Z M -50 -14 L -68 -4 L -44 -8 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2" strokeLinejoin="round" /> : <path d="M -50 -26 L -72 -17 L -49 -10 Z" fill="#f59e0b" stroke="#92400e" strokeWidth="2" strokeLinejoin="round" />}<circle cx="-30" cy="-26" r="5.5" fill="#1c1917" /><circle cx="-28" cy="-28" r="1.9" fill="#fff" /><path d="M -8 42 V 52 M 10 42 V 52" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
            {singing && <g key={sing} className="ctNote"><g transform="translate(-74 -52)" fill="#4f46e5"><path d="M 5 0 V -28 Q 18 -24 20 -12" fill="none" stroke="#4f46e5" strokeWidth="4" /><ellipse rx="8" ry="6" /></g></g>}
          </g>
        </g>
        {BELLS.map(([n, x, s]) => <g key={n} id={'bell-' + n} onClick={() => strike(n)} style={{ cursor: 'pointer' }} transform={`translate(${x} 100)`}>
          <rect x={-56} y="0" width="112" height="230" fill="transparent" /><g style={{ pointerEvents: 'none' }} key={ring && ring.n === n ? ring.k : 0} className={ring && ring.n === n ? 'ctRing' : ''}>
            <path d="M 0 0 V 50" stroke="#78350f" strokeWidth="5" /><g transform={`translate(0 46) scale(${s})`}><circle cy="4" r="9" fill="none" stroke="#b45309" strokeWidth="5" /><circle cy="122" r="11" fill="#78350f" /><path d="M -48 112 Q -32 92 -30 54 Q -28 14 0 14 Q 28 14 30 54 Q 32 92 48 112 Z" fill="url(#ctGold)" stroke="#78350f" strokeWidth="3" strokeLinejoin="round" /><rect x="-52" y="106" width="104" height="13" rx="6" fill="url(#ctGold)" stroke="#78350f" strokeWidth="2.5" /><path d="M -33 74 H 33" stroke={DOT[n]} strokeWidth="11" /></g>
          </g>
        </g>)}
      </svg>
    </Panel>
  );
}
