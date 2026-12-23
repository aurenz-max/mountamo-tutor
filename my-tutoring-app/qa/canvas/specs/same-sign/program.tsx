function Display({ params, lumina }) {
  // Same Sign (preschool, age 3): find the shape that is just the same, the first step to telling letters apart. A dog
  // carries a sign. Three kennels each have a sign over the door. The child taps a kennel and the dog trots to it; another
  // tap sends it elsewhere. Every kennel takes the dog alike.
  // params.sign: the dog's sign. params.doors: the three kennels' signs, left to right. params.paint: colour of all signs.
  // It stands in the kit's Art.Scene forest (no loose flowers or butterflies that could look like a sign); a tapped
  // kennel wobbles and the dog hops off to it in a puff of dust, whichever kennel it is.
  // Signs: star, heart, disc, ring, moon, cross, ex, up, down, side.
  const W = 680, H = 450;
  const doors = (Array.isArray(params.doors) && params.doors.length === 3 ? params.doors : ['heart', 'star', 'disc']);
  const sign = params.sign || 'star', paint = params.paint || '#dc2626';
  const [at, setAt] = useState(null);
  const [taps, setTaps] = useState({ n: 0, by: {} });
  const go = i => { setAt(i); setTaps(t => ({ n: t.n + 1, by: { ...t.by, [i]: (t.by[i] || 0) + 1 } })); };
  const X = i => 124 + i * 216;
  const NAME = { disc: 'filled circle', ring: 'ring', ex: 'slanted cross', cross: 'upright cross', up: 'arrow up', down: 'arrow down', side: 'arrow to the side' };

  useEffect(() => {
    lumina.goal(at !== null && doors[at] === sign);
    lumina.scene({ dogsSign: NAME[sign] || sign, kennelSigns: doors.map(d => NAME[d] || d), dogIsAt: at === null ? 'the front, no kennel yet' : `the ${['left', 'middle', 'right'][at]} kennel` });
  }, [at]);

  // Every sign fits a circle of about 30.
  const shape = s => {
    const arrow = 'M 0 -30 L 28 0 H 11 V 29 H -11 V 0 H -28 Z', plus = 'M -10 -30 H 10 V -10 H 30 V 10 H 10 V 30 H -10 V 10 H -30 V -10 H -10 Z';
    if (s === 'disc') return <circle r="28" fill={paint} />;
    if (s === 'ring') return <circle r="22" fill="none" stroke={paint} strokeWidth="12" />;
    if (s === 'heart') return <path d="M 0 28 C -14 14 -32 4 -30 -13 C -28 -30 -7 -31 0 -15 C 7 -31 28 -30 30 -13 C 32 4 14 14 0 28 Z" fill={paint} />;
    if (s === 'moon') return <path d="M 10 -29 A 30 30 0 1 0 10 29 A 23 23 0 1 1 10 -29 Z" fill={paint} transform="translate(6 0)" />;
    if (s === 'cross' || s === 'ex') return <path d={plus} fill={paint} transform={s === 'ex' ? 'rotate(45)' : ''} />;
    if (['up', 'down', 'side'].includes(s)) return <path d={arrow} fill={paint} transform={`rotate(${{ up: 0, down: 180, side: 90 }[s]})`} />;
    return <path d="M 0 -31 L 9 -11 L 30 -9 L 14 6 L 19 27 L 0 16 L -19 27 L -14 6 L -30 -9 L -9 -11 Z" fill={paint} />;
  };
  const board = (s, k) => <g transform={`scale(${k})`}><rect x="-43" y="-40" width="90" height="84" rx="10" fill="#000" opacity="0.25" /><rect x="-45" y="-43" width="90" height="84" rx="10" fill="#fffdf5" stroke="#78350f" strokeWidth="4" /><g transform="translate(0 -1)">{shape(s)}</g></g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ssWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e0b07a" /><stop offset="1" stopColor="#b5763a" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="forest" ground={204} life={false} clouds={3} sun={false}>
        <g style={{ pointerEvents: 'none' }}>
          {[0, 1, 2].map(i => <path key={i} d={`M ${X(i) - 26} 290 H ${X(i) + 26} L ${340 + (i - 1) * 56 + 34} 400 H ${340 + (i - 1) * 56 - 34} Z`} fill="#e7d3a8" opacity="0.75" />)}
          <ellipse cx="340" cy="402" rx="180" ry="36" fill="#e7d3a8" />
          {[[40, 340], [84, 416], [600, 352], [648, 420], [560, 424]].map(([x, y]) => <path key={x} d={`M ${x - 8} ${y} l 3 -13 l 5 10 l 4 -14 l 3 17 Z`} fill="#3f7a2a" />)}
        </g>
        {doors.map((d, i) => <g key={i} id={'kennel-' + d} onClick={() => go(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} 0)`}>
          <rect x="-104" y="36" width="208" height="266" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}>
            <Art.Shadow x={0} y={292} w={200} h={11} />
            <Art.Bounce play={taps.by[i] || 0} kind="wobble">
            <rect x="-82" y="150" width="164" height="140" fill="url(#ssWood)" stroke="#78350f" strokeWidth="3" /><rect x="-82" y="150" width="164" height="140" fill={Art.fill.shade} />{[184, 218, 252].map(y => <path key={y} d={`M -82 ${y} H 82`} stroke="#78350f" strokeOpacity="0.35" strokeWidth="2" />)}
            <path d="M -40 290 V 226 Q -40 186 0 186 Q 40 186 40 226 V 290 Z" fill="#2a1506" stroke="#78350f" strokeWidth="4" />
            <path d="M -104 156 L 0 44 L 104 156 L 88 166 L 0 74 L -88 166 Z" fill="#475569" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" /><path d="M -104 156 L 0 44 L 104 156 L 88 166 L 0 74 L -88 166 Z" fill={Art.fill.shade} /><path d="M -82 158 L 0 74 L 82 158 Z" fill="#d29a5b" />
            <g transform="translate(0 128)">{board(d, 1)}</g>
            </Art.Bounce>
          </g>
        </g>)}
        <g style={{ pointerEvents: 'none' }}>
          <g transform="translate(414 366)"><path d="M 0 36 V 64" stroke="#78350f" strokeWidth="9" strokeLinecap="round" />{board(sign, 1)}</g>
          <g id="dog" style={{ transform: at === null ? 'translate(282px, 372px)' : `translate(${X(at)}px, 262px)`, transition: 'transform .6s ease-in-out' }}><Art.Shadow x={0} y={42} w={88} h={7} /><Art.Bounce play={taps.n} kind="hop"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="92">🐕</Drawn></Art.Bounce></g>
          {at !== null && <Art.Burst x={X(at)} y={300} kind="dust" play={taps.n} />}
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
