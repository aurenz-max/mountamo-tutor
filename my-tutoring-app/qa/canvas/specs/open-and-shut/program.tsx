function Display({ params, lumina }) {
  // Open and shut (preschool, age 3): the words open, shut, on and off, done with one tap. Three things stand in a row:
  // a door, a window, a box or a lamp. A tap opens what is shut and shuts what is open, every time, and somebody is
  // always behind a door or in a box.
  // params.things: 3 of { kind: 'door' | 'window' | 'box' | 'lamp', open: true | false } (a lamp that is open is on),
  // left to right. params.end: the three states that were asked for. params.wall: the wall's colour.
  // It stands in the kit's Art.Scene (a room by day, its tinted wall, no window of its own); a tapped thing squashes and puffs dust.
  const W = 680, H = 450, things = (Array.isArray(params.things) && params.things.length ? params.things : [{ kind: 'door' }, { kind: 'window' }, { kind: 'box', open: true }]).slice(0, 3);
  const end = Array.isArray(params.end) ? params.end : things.map(() => true);
  const [open, setOpen] = useState(() => things.map(t => !!t.open));
  const [taps, setTaps] = useState(() => things.map(() => 0));
  const WHO = ['bunny', 'dog', 'frog'], X = [126, 340, 554];

  useEffect(() => { lumina.goal(open.every((o, i) => o === !!end[i])); lumina.scene({ fromTheLeft: things.map((t, i) => `${t.kind}, ${t.kind === 'lamp' ? (open[i] ? 'on' : 'off') : open[i] ? 'open' : 'shut'}`) }); }, [open]);

  const tap = i => { playSound(things[i].kind === 'lamp' ? 'pop' : open[i] ? 'boing' : 'whoosh'); setOpen(o => o.map((v, k) => (k === i ? !v : v))); setTaps(a => a.map((v, k) => (k === i ? v + 1 : v))); };
  const dark = things.some((t, i) => t.kind === 'lamp' && !open[i]);
  // each is drawn standing on y = 0, about 170 wide and 250 tall
  const DRAW = {
    door: (o, i) => <g><rect x="-76" y="-236" width="152" height="236" fill={o ? '#bfe6fb' : '#4b3a66'} stroke="#fff" strokeWidth="12" />{o && <g><path d="M -70 -60 Q -20 -84 70 -62 V -4 H -70 Z" fill="#8ecb6c" /><Buddy kind={WHO[i]} x={18} y={-6} size={0.82} mood="happy" act="wave" actKey={1} /></g>}{o ? <path d="M -72 -232 L -34 -216 V 14 L -72 -2 Z" fill="#d9534a" stroke="#ff776e" strokeWidth="4" strokeLinejoin="round" /> : <g><rect x="-70" y="-230" width="140" height="226" fill="#e2635a" stroke="#ff786e" strokeWidth="4" /><rect x="-70" y="-230" width="140" height="226" fill={Art.fill.shade} /><rect x="-50" y="-210" width="100" height="84" rx="4" fill="#ef8a80" stroke="#ff7b6e" strokeWidth="3" /><rect x="-50" y="-104" width="100" height="82" rx="4" fill="#ef8a80" stroke="#ff7b6e" strokeWidth="3" /><circle cx="54" cy="-115" r="9" fill="#fde047" stroke="#ffe86e" strokeWidth="3" /></g>}</g>,
    window: o => <g><rect x="-66" y="-228" width="132" height="136" fill="#9bd7f7" stroke="#fff" strokeWidth="11" /><circle cx="34" cy="-196" r="17" fill="#fde047" /><path d="M -60 -98 Q -26 -136 6 -114 T 60 -118 V -98 Z" fill="#8ecb6c" />{o ? <g><path d="M -66 -230 L -96 -242 V -82 L -66 -92 Z M 66 -230 L 96 -242 V -82 L 66 -92 Z" fill="#5aa0e0" stroke="#6ebaff" strokeWidth="4" strokeLinejoin="round" /><g transform="translate(-22 -104)"><ellipse cy="-16" rx="18" ry="14" fill="#f59e0b" stroke="#ffc96e" strokeWidth="3" /><circle cx="12" cy="-32" r="11" fill="#f59e0b" stroke="#ffc96e" strokeWidth="3" /><path d="M 22 -34 L 33 -30 L 22 -27 Z" fill="#ef4444" /><circle cx="14" cy="-35" r="2.5" fill="#1f2937" /><path d="M -10 -18 Q 0 -6 8 -18" fill="none" stroke="#7c4a03" strokeWidth="3" /></g></g> : <g><rect x="-64" y="-227" width="62" height="134" fill="#5aa0e0" stroke="#6ebaff" strokeWidth="4" /><rect x="2" y="-227" width="62" height="134" fill="#5aa0e0" stroke="#6ebaff" strokeWidth="4" /><rect x="-64" y="-227" width="128" height="134" fill={Art.fill.shade} />{[-210, -188, -166, -144, -122].map(y => <path key={y} d={`M -54 ${y} H -12 M 12 ${y} H 54`} stroke="#1e3a8a" strokeWidth="6" strokeLinecap="round" opacity="0.5" />)}</g>}<rect x="-84" y="-92" width="168" height="14" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="3" /></g>,
    box: (o, i) => <g><Art.Shadow x={0} y={2} w={184} h={11} />{o && <g><path d="M -74 -104 L -62 -176 H 62 L 74 -104 Z" fill="#7c5ce0" stroke="#916eff" strokeWidth="5" strokeLinejoin="round" /><Buddy kind={WHO[i]} x={0} y={-46} size={0.86} mood="happy" /></g>}<rect x="-74" y="-104" width="148" height="104" rx="6" fill="#8f74ee" stroke="#8e6eff" strokeWidth="5" /><rect x="-74" y="-104" width="148" height="104" rx="6" fill={Art.fill.shade} />{[[-40, -62], [40, -62], [0, -34], [-40, -18], [40, -18]].map(([x, y]) => <path key={x + ',' + y} transform={`translate(${x} ${y})`} d="M 0 -11 L 3 -3 L 11 0 L 3 3 L 0 11 L -3 3 L -11 0 L -3 -3 Z" fill="#fde68a" />)}{!o && <g><path d="M -84 -106 Q -80 -138 -52 -140 H 52 Q 80 -138 84 -106 Z" fill="#7c5ce0" stroke="#916eff" strokeWidth="5" strokeLinejoin="round" /><path d="M -84 -106 Q -80 -138 -52 -140 H 52 Q 80 -138 84 -106 Z" fill={Art.fill.shade} /><rect x="-13" y="-118" width="26" height="28" rx="5" fill="#fde047" stroke="#ffe86e" strokeWidth="3" /></g>}</g>,
    lamp: o => <g><Art.Shadow x={0} y={2} w={100} />{o && <Art.Glow x={0} y={-150} r={130} color="#fef08a" />}{o && <path d="M -50 -152 L -104 0 H 104 L 50 -152 Z" fill="#fef08a" opacity="0.5" />}<path d="M 0 -150 V -8" stroke="#64748b" strokeWidth="10" /><ellipse cy="-6" rx="40" ry="10" fill="#94a3b8" stroke="#6eaaff" strokeWidth="4" /><ellipse cy="-6" rx="40" ry="10" fill={Art.fill.metal} />{o && <circle cy="-150" r="22" fill="#fffbe0" />}<path d="M -34 -236 H 34 L 66 -152 H -66 Z" fill={o ? '#fcd34d' : '#8a7a50'} stroke="#6b4a10" strokeWidth="5" strokeLinejoin="round" /><path d="M -34 -236 H 34 L 66 -152 H -66 Z" fill={Art.fill.shade} /></g>,
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="room" ground={340} window={false} wall={params.wall || undefined}>
        <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 72 + 10} width="22" height="332" fill="#fff" opacity="0.07" />)}<path d="M 0 58 H 680" stroke="#fff" strokeWidth="6" opacity="0.7" />
        </g>
        {things.map((t, i) => <g key={i} id={'thing-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer' }} transform={`translate(${X[i]} ${t.kind === 'box' ? 366 : 344})`}><rect x="-100" y="-250" width="200" height="262" fill="transparent" /><g style={{ pointerEvents: 'none' }}><Art.Bounce play={taps[i]} kind="squash">{(DRAW[t.kind] || DRAW.box)(open[i], i)}</Art.Bounce><Art.Burst x={0} y={-4} kind="dust" play={taps[i]} /></g></g>)}
        {dark && <rect width={W} height={H} rx="14" fill="#1e2350" opacity="0.42" style={{ pointerEvents: 'none' }} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
