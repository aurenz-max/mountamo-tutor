function Display({ params, lumina }) {
  // Loud and soft (preschool, age 3): loud and soft sounds. Bear lies in bed; three things to play stand on the rug. Each
  // tap plays one, and rings as wide as the sound is loud go out from it. A loud one wakes Bear; after a soft one he lies
  // asleep. The child may play them all; Check asks about the one played last.
  // params.things: three { pic, loud }, left to right. params.want: 'loud' | 'soft'.
  const W = 680, H = 450;
  const things = (Array.isArray(params.things) && params.things.length ? params.things : [{ pic: '🥁', loud: true }, { pic: '🔔', loud: false }, { pic: '🎺', loud: true }]).slice(0, 3);
  const [last, setLast] = useState(null); // { i, k }: which was played, and the how-manieth play it is
  const audio = useRef(null);
  const awake = last ? !!things[last.i].loud : false;

  useEffect(() => { lumina.goal(!!last && !!things[last.i].loud === (params.want === 'loud')); lumina.scene({ bearIs: awake ? 'awake' : 'asleep', playedLast: last ? `number ${last.i + 1} from the left, ${things[last.i].pic}` : 'nothing yet', timesPlayed: last ? last.k : 0 }); }, [last]);

  const play = i => {
    setLast(l => ({ i, k: (l ? l.k : 0) + 1 }));
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!audio.current) audio.current = new Ctx();
      const ctx = audio.current, t = ctx.currentTime, loud = !!things[i].loud;
      if (ctx.state === 'suspended') ctx.resume();
      // Each picture has its own sound, and loud or soft changes only how hard it is played, so the same drum played
      // soft is still a drum. Every sound has an upper part a tablet speaker carries; soft is about 15 dB below loud.
      const pic = String(things[i].pic || ''), vol = loud ? 0.6 : 0.09;
      const voice = /🥁/.test(pic) ? [[180, 80, 'sine', 1, 0.3], [360, 160, 'triangle', 0.6, 0.18]]
        : /🔔|🎐/.test(pic) ? [[1180, 1180, 'sine', 0.8, 0.9], [2360, 2360, 'sine', 0.25, 0.5]]
        : [[392, 380, 'sawtooth', 0.5, 0.4], [784, 760, 'triangle', 0.4, 0.4]];
      (loud ? [0, 0.18, 0.36] : [0, 0.3]).forEach(d => voice.forEach(([f0, f1, type, part, len]) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type; osc.frequency.setValueAtTime(f0, t + d);
        if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + d + len);
        gain.gain.setValueAtTime(0.0001, t + d); gain.gain.exponentialRampToValueAtTime(vol * part, t + d + 0.01); gain.gain.exponentialRampToValueAtTime(0.0001, t + d + len);
        osc.connect(gain); gain.connect(ctx.destination); osc.start(t + d); osc.stop(t + d + len + 0.02);
      }));
    } catch (e) { /* no sound device: the rings still show how loud it was */ }
  };
  const X = i => 340 + (i - 1) * 204, fur = 'url(#lsFur)', ln = { stroke: '#713f12', strokeWidth: 3 };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="lsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4c5a91" /><stop offset="1" stopColor="#8f9bcb" /></linearGradient>
          <radialGradient id="lsFur" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#dca35a" /><stop offset="1" stopColor="#b0712a" /></radialGradient>
          <linearGradient id="lsQuilt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f9a8d4" /><stop offset="1" stopColor="#db5b9b" /></linearGradient>
          <style>{`.lsBig{animation:lsB .9s ease-out forwards}@keyframes lsB{0%{transform:scale(.4);opacity:1}100%{transform:scale(2.3);opacity:0}}.lsSmall{animation:lsS .9s ease-out forwards}@keyframes lsS{0%{transform:scale(.5);opacity:.8}100%{transform:scale(1.02);opacity:0}}.lsZ{animation:lsZ 3s ease-in-out infinite}@keyframes lsZ{0%,100%{transform:translateY(4px);opacity:.5}50%{transform:translateY(-5px);opacity:1}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#lsWall)" />
          <rect x="34" y="26" width="104" height="108" rx="8" fill="#0b1030" stroke="#fff7ed" strokeWidth="8" /><circle cx="94" cy="66" r="20" fill="#fef3c7" /><circle cx="104" cy="59" r="17" fill="#0b1030" />{[[56, 50], [62, 104], [116, 108]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#fff" />)}
          <path d={`M 0 256 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#8a6142" /><rect y="250" width={W} height="9" fill="#fff7ed" /><ellipse cx="340" cy="372" rx="324" ry="70" fill="#a7f3d0" /><ellipse cx="340" cy="372" rx="304" ry="60" fill="none" stroke="#059669" strokeWidth="4" strokeDasharray="12 9" />
          {/* the bed, seen from the side, and Bear */}
          <rect x="178" y="84" width="18" height="194" rx="8" fill="#92400e" /><rect x="524" y="140" width="18" height="138" rx="8" fill="#92400e" /><rect x="190" y="206" width="342" height="50" rx="6" fill="#b5763a" stroke="#78350f" strokeWidth="3" /><rect x="192" y="174" width="338" height="42" rx="12" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2.5" /><ellipse cx="248" cy="166" rx="52" ry="23" fill="#e0e7ff" stroke="#94a3b8" strokeWidth="2.5" />
          <g style={{ transform: awake ? 'translate(22px, -34px)' : 'none', transition: 'transform .25s' }}>
            {awake && <ellipse cx="256" cy="190" rx="40" ry="44" fill={fur} {...ln} />}
            {[-1, 1].map(s => <g key={s}><circle cx={254 + s * 36} cy="106" r="18" fill={fur} {...ln} /><circle cx={254 + s * 36} cy="106" r="9" fill="#f3d9b1" /></g>)}<circle cx="254" cy="140" r="49" fill={fur} {...ln} /><ellipse cx="254" cy="158" rx="25" ry="18" fill="#f3d9b1" /><ellipse cx="254" cy="150" rx="9" ry="6" fill="#1c1917" />
            {awake ? <g>{[234, 274].map(x => <g key={x}><circle cx={x} cy="132" r="11" fill="#fff" stroke="#1c1917" strokeWidth="2" /><circle cx={x} cy="132" r="5.5" fill="#1c1917" /></g>)}<ellipse cx="254" cy="167" rx="7" ry="6" fill="#7f1d1d" /></g> : <path d="M 224 134 q 9 8 18 0 M 266 134 q 9 8 18 0 M 246 163 q 8 5 16 0" fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" />}
          </g>
          <path d="M 296 184 Q 350 136 430 158 Q 500 156 534 186 V 236 H 296 Z" fill="url(#lsQuilt)" stroke="#9d174d" strokeWidth="3" /><path d="M 350 160 V 236 M 410 156 V 236 M 470 160 V 236 M 298 200 H 534" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" strokeDasharray="7 6" />
          {!awake && <path className="lsZ" d="M 318 96 h 18 l -18 20 h 18 M 350 62 h 24 l -24 26 h 24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
        {things.map((t, i) => <g key={i} transform={`translate(${X(i)} 356)`}>
          {last && last.i === i && <g key={last.k} style={{ pointerEvents: 'none' }} fill="none" stroke={t.loud ? '#f97316' : '#6366f1'}><circle r="66" strokeWidth={t.loud ? 12 : 4} className={t.loud ? 'lsBig' : 'lsSmall'} />{t.loud && <circle r="46" strokeWidth="10" className="lsBig" />}</g>}
          <g id={'play-' + i} onClick={() => play(i)} style={{ cursor: 'pointer' }}><rect x="-66" y="-60" width="132" height="120" fill="transparent" /><ellipse cy="50" rx="50" ry="9" fill="#000" opacity="0.2" style={{ pointerEvents: 'none' }} /><text textAnchor="middle" dominantBaseline="central" fontSize="104" style={{ pointerEvents: 'none' }}>{t.pic}</text></g>
        </g>)}
      </svg>
    </Panel>
  );
}
