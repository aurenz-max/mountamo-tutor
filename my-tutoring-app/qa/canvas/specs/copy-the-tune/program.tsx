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
          <linearGradient id="ctGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a4a10" /><stop offset="0.22" stopColor="#d39a2c" /><stop offset="0.36" stopColor="#fff0b8" /><stop offset="0.52" stopColor="#dba437" /><stop offset="0.86" stopColor="#8a5512" /><stop offset="1" stopColor="#c58a2e" /></linearGradient>
          <radialGradient id="ctBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
          <style>{`.ctRing{transform-origin:0 0;animation:ctR .7s ease-out}@keyframes ctR{0%{transform:rotate(0)}20%{transform:rotate(13deg)}45%{transform:rotate(-10deg)}70%{transform:rotate(6deg)}100%{transform:rotate(0)}}.ctNote{animation:ctN .6s ease-out forwards}@keyframes ctN{0%{transform:translate(0,0);opacity:1}100%{transform:translate(26px,-22px);opacity:0}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={352} sun={false} clouds={1} life={false} decor={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the bird's tree: a barked trunk, its branches and a leafy crown */}
          <Art.Shadow x={68} y={414} w={170} />
          <g fill="none" strokeLinecap="round">{[[196, 246, 182], ...(hops ? [[246, 246, 229], [150, 246, 137]] : [])].map(([a, x, b]) => <g key={a}><path d={`M 60 ${a} Q 130 ${a - 20} ${x} ${b}`} stroke="#4a2d16" strokeWidth="14" /><path d={`M 60 ${a - 2} Q 130 ${a - 22} ${x} ${b - 2}`} stroke="#80542c" strokeWidth="9" /><path d={`M 70 ${a - 6} Q 134 ${a - 24} ${x - 4} ${b - 5}`} stroke="#b98a55" strokeWidth="2.5" /></g>)}</g>
          <path d="M 22 416 Q 54 300 44 110 L 78 104 Q 80 300 112 416 Q 92 408 84 414 Q 66 404 52 414 Q 38 408 22 416 Z" fill="#6b4423" stroke="#a87b4e" strokeWidth="2" /><path d="M 22 416 Q 54 300 44 110 L 78 104 Q 80 300 112 416 Q 92 408 84 414 Q 66 404 52 414 Q 38 408 22 416 Z" fill={Art.fill.cylinder} opacity="0.55" />
          <g fill="none" stroke="#2f1b0c" strokeLinecap="round" strokeWidth="2.5" opacity="0.7"><path d="M 56 140 q 6 60 0 110 M 70 170 q -6 70 4 130 M 58 280 q 2 60 -10 110 M 78 320 q 2 40 12 76 M 64 330 q 4 30 0 60" /></g>
          <Art.Bush x={52} y={156} s={1.5} /><Art.Bush x={20} y={106} s={1.5} /><Art.Bush x={92} y={92} s={1.6} /><Art.Bush x={46} y={60} s={1.5} />
          {[[244, 172], [244, 127], [246, 219]].slice(0, hops ? 3 : 1).map(([x, y]) => <Drawn key={y} thing="leaf" x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="26" transform={`rotate(20 ${x} ${y})`} />)}
          {/* the bell bar */}
          <Art.Shadow x={472} y={416} w={400} />
          {[284, 644].map(x => <g key={x}><rect x={x} y="96" width="14" height="318" rx="5" fill="#7a5230" stroke="#c79763" strokeWidth="2" /><rect x={x} y="96" width="14" height="318" rx="5" fill={Art.fill.cylinder} opacity="0.5" /></g>)}
          <rect x="270" y="86" width="400" height="18" rx="8" fill={Art.fill.woodLight} stroke="#e2b888" strokeWidth="2" /><path d="M 282 93 q 90 5 190 0 t 184 2" fill="none" stroke="#5a371b" strokeWidth="1.5" opacity="0.5" />
          {tune.map((_, i) => <g key={i} transform={`translate(${472 + (i - (tune.length - 1) / 2) * 60} 380)`}><circle r="20" fill="#fffbeb" stroke="#cbd5e1" strokeWidth="3" /><circle r="19" fill={Art.fill.sheen} opacity="0.6" />{i < played.length && <circle r="14" fill={DOT[played[i]]} />}{i < played.length && <circle r="14" fill="url(#ctBall)" />}</g>)}
        </g>
        <g id="bird" onClick={listen} style={{ cursor: 'pointer', transform: `translate(176px, ${by}px)`, transition: 'transform .18s ease-out' }}>
          <circle cy="4" r="56" fill="transparent" /><g style={{ pointerEvents: 'none' }}>
            {/* the library's bluebird; its beak opens on a note */}
            <Drawn thing="bird" x={6} y={2} textAnchor="middle" dominantBaseline="central" fontSize="98" />
            {singing && <path d="M -42 -28 L -66 -36 L -46 -18 L -62 -10 L -42 -14 Z" fill="#4b5563" stroke="#cbd5e1" strokeWidth="1.5" strokeLinejoin="round" />}
            {singing && <g key={sing} className="ctNote"><g transform="translate(-74 -52)" fill="#fde68a"><path d="M 5 0 V -28 Q 18 -24 20 -12" fill="none" stroke="#fde68a" strokeWidth="4" /><ellipse rx="8" ry="6" /></g></g>}
          </g>
        </g>
        {BELLS.map(([n, x, s]) => <g key={n} id={'bell-' + n} onClick={() => strike(n)} style={{ cursor: 'pointer' }} transform={`translate(${x} 100)`}>
          <rect x={-56} y="0" width="112" height="230" fill="transparent" /><g style={{ pointerEvents: 'none' }} key={ring && ring.n === n ? ring.k : 0} className={ring && ring.n === n ? 'ctRing' : ''}>
            <path d="M 0 0 V 50" stroke="#8a6a45" strokeWidth="5" /><path d="M -1 0 V 50" stroke="#d8b98a" strokeWidth="1.5" strokeDasharray="4 4" /><g transform={`translate(0 46) scale(${s})`}><circle cy="4" r="9" fill="none" stroke="#c58a2e" strokeWidth="5" /><circle cy="122" r="11" fill="#8a5a1c" /><circle cy="122" r="11" fill={Art.fill.sheen} /><path d="M -48 112 Q -32 92 -30 54 Q -28 14 0 14 Q 28 14 30 54 Q 32 92 48 112 Z" fill="url(#ctGold)" stroke="#ffdf8f" strokeWidth="2" strokeLinejoin="round" /><path d="M -13 34 Q -17 62 -24 92" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" /><path d="M -39 98 Q 0 106 39 98" fill="none" stroke="#7a4a10" strokeWidth="2.5" /><rect x="-52" y="106" width="104" height="13" rx="6" fill="url(#ctGold)" stroke="#ffdf8f" strokeWidth="2" /><path d="M -33 74 H 33" stroke={DOT[n]} strokeWidth="11" /></g>
          </g>
        </g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
