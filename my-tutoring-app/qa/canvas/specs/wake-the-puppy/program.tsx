function Display({ params, lumina }) {
  // Wake the puppy (preschool, age 3): tap the one that is named. Two or three things lie on cushions: sleeping animals,
  // a ball, a shoe. The child taps one. A tapped animal opens its eyes and sits up, a tapped toy hops, and whoever was
  // awake before lies down again. Nothing says which one was meant.
  // params.on: 2-3 of { kind: 'puppy' | 'kitty' | 'bunny' | 'ball' | 'shoe', cushion: 'red' | 'blue' | 'yellow' | 'green' },
  // left to right. params.wake: the place of the one to wake, from 0.
  // It stands in the kit's Art.Scene (a bedroom by day); a tapped cushion squashes and pops, whatever lies on it.
  const W = 680, H = 440;
  const on = (Array.isArray(params.on) && params.on.length ? params.on : [{ kind: 'puppy', cushion: 'blue' }, { kind: 'ball', cushion: 'red' }]).slice(0, 3);
  const [up, setUp] = useState(null);
  const [taps, setTaps] = useState(0);
  const X = i => W / 2 + (i - (on.length - 1) / 2) * 210, Y = 300;
  const CUSH = { red: ['#f87171', '#991b1b'], blue: ['#60a5fa', '#1e40af'], yellow: ['#fcd34d', '#a16207'], green: ['#4ade80', '#166534'] };
  const FUR = { puppy: { kind: 'dog', fur: '#cfa468' }, kitty: { kind: 'cat', coat: '#9aa5b5', fur: '#9aa5b5' }, bunny: { kind: 'bunny', fur: '#dfe2e8' } };

  useEffect(() => { lumina.goal(up === Number(params.wake)); lumina.scene({ onTheCushions: on.map(o => `${o.kind} on the ${o.cushion} cushion`), tapped: up === null ? 'nothing yet' : on[up].kind, ...(up !== null && FUR[on[up].kind] ? { awake: on[up].kind } : {}) }); }, [up]);

  // Asleep: curled up, its head on the cushion. Awake: up on its feet.
  const animal = (name, awake) => { const { kind, coat, fur } = FUR[name]; return awake
    ? <Art.Bounce play={taps} kind="pop-in"><Buddy kind={kind} x={0} y={42} size={0.78} color={coat} mood="happy" floor={false} /></Art.Bounce>
    : <g><path d="M 78 10 Q 108 28 66 34" fill="none" stroke={fur} strokeWidth="13" strokeLinecap="round" opacity={name === 'bunny' ? 0 : 1} />
      <ellipse cx="34" cy="2" rx="58" ry="34" fill={fur} /><ellipse cx="34" cy="2" rx="58" ry="34" fill={Art.fill.shade} />
      <Buddy part="head" kind={kind} x={-40} y={-6} size={1.05} turn={-8} color={coat} mood="sleepy" />
      <path d="M 50 -62 h 16 l -16 17 h 16 M 76 -88 h 12 l -12 13 h 12" fill="none" stroke="#4f46e5" strokeWidth="5" strokeLinecap="round" /></g>; };
  const toy = (kind, hop) => <g style={{ transform: hop ? 'translate(0px, -34px) rotate(14deg)' : 'none', transition: 'transform .3s cubic-bezier(.4,1.8,.6,1)' }}>{kind === 'ball' ? <g transform="translate(0 -12)"><circle r="47" fill="#f472b6" stroke="#831843" strokeWidth="3.5" /><path d="M -45 -12 Q 0 12 45 -12 L 43 18 Q 0 40 -43 18 Z" fill="#fef08a" stroke="#831843" strokeWidth="3" /><circle r="47" fill={Art.fill.sheen} /><ellipse cx="-15" cy="-26" rx="13" ry="7" fill="#fff" opacity="0.6" transform="rotate(-24 -15 -26)" /></g> : <Drawn y="-8" textAnchor="middle" dominantBaseline="central" fontSize="100">👟</Drawn>}</g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="bedroom" time="day" ground={268}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Rug x={340} y={366} rx={326} ry={58} color="#e9d5f5" />
        </g>
        {on.map((o, i) => { const [c, d] = CUSH[o.cushion] || CUSH.blue; return <g key={i} id={'on-' + i} onClick={() => { setUp(i); setTaps(n => n + 1); }} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} ${Y})`}><rect x="-98" y="-100" width="196" height="172" fill="transparent" /><Art.Shadow x={0} y={64} w={200} h={11} /><Art.Bounce play={up === i ? taps : 0} kind="squash"><path d="M -88 30 Q -108 60 -78 62 Q 0 72 78 62 Q 108 60 88 30 Q 60 12 0 12 Q -60 12 -88 30 Z" fill={c} stroke={d} strokeWidth="4" strokeLinejoin="round" /><path d="M -88 30 Q -108 60 -78 62 Q 0 72 78 62 Q 108 60 88 30 Q 60 12 0 12 Q -60 12 -88 30 Z" fill={Art.fill.shade} /><path d="M -74 34 Q 0 18 74 34" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.45" />{FUR[o.kind] ? animal(o.kind, up === i) : toy(o.kind, up === i)}</Art.Bounce></g>; })}
        {up !== null && <Art.Burst x={X(up)} y={Y - 20} kind="pop" play={taps} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
