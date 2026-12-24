function Display({ params, lumina }) {
  // First this, then that (ready for kindergarten): do two or three things in the order said. Four things stand in a room:
  // a lamp to switch on, a curtain to open, a plant to water, a cat to feed, a radio to play. A tap does the thing and
  // a second tap undoes it. Everything can be tapped at any time; what counts is which were done and in what order.
  // params.things: four of 'lamp' | 'curtain' | 'plant' | 'cat' | 'radio', left to right. params.order: the ones asked for, in order.
  const W = 680, H = 450, FLOOR = 318;
  const DID = { lamp: 'switched on the lamp', curtain: 'opened the curtain', plant: 'watered the plant', cat: 'fed the cat', radio: 'played the radio' };
  const things = (Array.isArray(params.things) && params.things.length ? params.things : ['curtain', 'lamp', 'cat', 'plant']).filter(t => DID[t]).slice(0, 4);
  const order = Array.isArray(params.order) && params.order.length ? params.order : ['lamp', 'cat'];
  const [done, setDone] = useState([]);
  const X = i => 98 + i * 161;

  useEffect(() => {
    lumina.goal(done.length === order.length && done.every((d, i) => d === order[i]));
    lumina.scene({ inTheRoom: things, doneSoFarInOrder: done.length ? done.map(d => DID[d]) : 'nothing yet' });
  }, [done]);
  const tap = t => setDone(d => (d.includes(t) ? d.filter(x => x !== t) : [...d, t]));

  // Each thing is drawn around its own middle line; the floor is at FLOOR.
  const draw = (t, on) => {
    if (t === 'lamp') return <g><ellipse cy={FLOOR + 60} rx="44" ry="9" fill="#000" opacity="0.25" />{on && <path d="M -44 152 L -92 350 H 92 L 44 152 Z" fill="url(#ftBeam)" />}<rect x="-5" y="150" width="10" height="220" fill="#78716c" /><rect x="-5" y="150" width="10" height="220" fill={Art.fill.shade} /><ellipse cy={FLOOR + 54} rx="36" ry="10" fill="#57534e" /><path d="M -30 78 H 30 L 54 154 H -54 Z" fill={on ? '#fde047' : '#a8a29e'} stroke="#57534e" strokeWidth="3" /><path d="M -30 78 H 30 L 54 154 H -54 Z" fill={Art.fill.shade} /><path d="M 26 154 V 190" stroke="#57534e" strokeWidth="3" /><circle cx="26" cy="194" r="6" fill="#dc2626" /></g>;
    if (t === 'curtain') return <g><rect x="-68" y="60" width="136" height="176" rx="6" fill="#f8fafc" /><rect x="-58" y="70" width="116" height="156" fill="#1d5a96" /><circle cx="26" cy="104" r="17" fill="#fde047" /><path d="M -58 226 V 190 Q -20 168 14 190 T 58 184 V 226 Z" fill="#1f6b45" /><path d="M 0 70 V 226 M -58 148 H 58" stroke="#f8fafc" strokeWidth="6" />
      {[-1, 1].map(s => <g key={s} style={{ transform: `translateX(${s * (on ? 64 : 38)}px) scaleX(${on ? 0.32 : 1})`, transition: 'transform .5s ease-in-out' }}><path d="M -39 56 H 39 V 244 Q 26 252 13 244 T -13 244 T -39 244 Z" fill="#43131e" stroke="#ff6e8e" strokeWidth="2.5" /><path d="M -39 56 H 39 V 244 Q 26 252 13 244 T -13 244 T -39 244 Z" fill={Art.fill.shade} />{[-20, 0, 20].map(x => <path key={x} d={`M ${x} 58 V 242`} stroke="#881337" strokeOpacity="0.5" strokeWidth="4" />)}</g>)}
      <rect x="-86" y="48" width="172" height="11" rx="5" fill="#92400e" />{[-86, 86].map(x => <circle key={x} cx={x} cy="53" r="9" fill="#b45309" />)}</g>;
    if (t === 'plant') return <g><ellipse cy={FLOOR + 60} rx="50" ry="9" fill="#000" opacity="0.25" /><path d={on ? 'M 0 322 Q -6 250 0 196' : 'M 0 322 Q -4 270 14 244 Q 34 226 40 256'} fill="none" stroke="#15803d" strokeWidth="8" strokeLinecap="round" /><path d={on ? 'M -2 290 Q -44 284 -52 250 Q -14 250 -2 290 Z M 0 270 Q 38 264 48 230 Q 10 232 0 270 Z' : 'M -2 300 Q -38 304 -46 332 Q -16 330 -2 300 Z M 2 290 Q 30 300 34 326 Q 10 318 2 290 Z'} fill="#22c55e" stroke="#6effa3" strokeWidth="2.5" />
      <g transform={on ? 'translate(0 184)' : 'translate(42 270) scale(.6) rotate(150)'}>{[0, 60, 120, 180, 240, 300].map(a => <ellipse key={a} cy="-21" rx="13" ry="19" fill="#f472b6" stroke="#ff6eba" strokeWidth="2" transform={`rotate(${a})`} />)}<circle r="13" fill="#fde047" stroke="#ffe86e" strokeWidth="2" /></g>
      <path d="M -40 316 H 40 L 30 376 H -30 Z" fill="#ea580c" stroke="#ffa06e" strokeWidth="3" /><path d="M -40 316 H 40 L 30 376 H -30 Z" fill={Art.fill.shade} /><rect x="-46" y="306" width="92" height="16" rx="4" fill="#fb923c" stroke="#ffaf6e" strokeWidth="3" /><rect x="-46" y="306" width="92" height="16" rx="4" fill={Art.fill.shade} />{on && <g fill="#38bdf8" stroke="#6ed2ff" strokeWidth="1.5">{[[-24, 290], [4, 284], [26, 294]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q 8 12 0 18 q -8 -6 0 -18 Z`} />)}</g>}</g>;
    if (t === 'cat') return <g><ellipse cy={FLOOR + 60} rx="62" ry="10" fill="#000" opacity="0.25" /><Drawn x="8" y="302" textAnchor="middle" dominantBaseline="central" fontSize="108">🐈</Drawn><path d="M -62 350 H 6 L -4 378 H -52 Z" fill="#3b82f6" stroke="#6ea5ff" strokeWidth="3" /><path d="M -62 350 H 6 L -4 378 H -52 Z" fill={Art.fill.shade} /><ellipse cx="-28" cy="350" rx="34" ry="9" fill="#1e3a8a" />{on && <path d="M -56 350 Q -50 330 -36 334 Q -28 322 -18 334 Q -4 332 0 350 Q -28 360 -56 350 Z" fill="#b45309" stroke="#ffad6e" strokeWidth="2" />}</g>;
    return <g><ellipse cy={FLOOR + 60} rx="66" ry="9" fill="#000" opacity="0.25" /><path d="M -62 262 H 62 V 280 H -62 Z" fill="#3e2714" stroke="#ffb56e" strokeWidth="3" /><path d="M -62 262 H 62 V 280 H -62 Z" fill={Art.fill.shade} />{[-50, 40].map(x => <rect key={x} x={x} y="280" width="11" height="96" fill="#8a5426" />)}<Drawn y="212" textAnchor="middle" dominantBaseline="central" fontSize="104">📻</Drawn>{on && <g fill="#4f46e5" stroke="#766eff" strokeWidth="4"><path d="M -44 130 V 98 L -22 92 V 124" fill="none" /><circle cx="-50" cy="131" r="7" /><circle cx="-28" cy="125" r="7" /><path d="M 34 118 V 84 Q 48 90 50 102" fill="none" /><circle cx="28" cy="119" r="7" /></g>}</g>;
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs /><defs>
          <linearGradient id="ftWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#314471" /><stop offset="1" stopColor="#2c4781" /></linearGradient>
          <linearGradient id="ftBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef08a" stopOpacity="0.85" /><stop offset="1" stopColor="#fef08a" stopOpacity="0.1" /></linearGradient>
          <linearGradient id="ftFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#523823" /><stop offset="1" stopColor="#3b2717" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#ftWall)" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${i * 60 + 14} 0 V 312`} stroke="#fff" strokeOpacity="0.07" strokeWidth="14" />)}
          <rect y="310" width={W} height="12" fill="#3a4c70" /><path d={`M 0 322 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#ftFloor)" />
          <ellipse cx="340" cy="404" rx="312" ry="38" fill="#0f5a5c" /><ellipse cx="340" cy="404" rx="292" ry="30" fill="none" stroke="#f0fdfa" strokeWidth="4" strokeDasharray="12 9" />
        </g>
        {things.map((t, i) => <g key={t} id={'thing-' + t} onClick={() => tap(t)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} 0)`}>
          <rect x="-80" y="44" width="160" height="350" fill="transparent" /><g style={{ pointerEvents: 'none' }}>{draw(t, done.includes(t))}</g>
        </g>)}
      </svg>
    </Panel>
  );
}
