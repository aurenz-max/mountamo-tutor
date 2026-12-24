function Display({ params, lumina }) {
  // Stop and Go (preschool, age 4): drive a little car home. Hold the green pedal to go and let go to stop. At the
  // crossing the car must wait for a red light, or for ducks walking over, and go on when the way is clear.
  // Road safety and stopping on a signal (self-control), with one hand action. The kit's useHold drives the car.
  // params.light: 'none' | 'green' | 'red-first' (red until redMs after the car first moves) | 'turns-red' (turns red as
  // the car comes near, green again after redMs). params.ducks: true sends ducks over as the car comes near.
  // params.redMs: how long a red light (or the ducks) holds the crossing.
  // It stands in the kit's Art.Scene (a meadow by day); each press on the pedal puffs dust behind the car.
  const W = 680, H = 450, START = 96, LINE = 318, CROSS_A = 330, CROSS_B = 430, HOME = 590, SPEED = 0.12, NEAR = 170;
  const light0 = ['none', 'green', 'red-first', 'turns-red'].includes(params.light) ? params.light : 'green';
  const ducks = params.ducks === true;
  const redMs = Math.max(1200, Math.min(5000, Number(params.redMs) || 2500));
  const [pos, setPos] = useState(START);
  const [light, setLight] = useState(light0 === 'red-first' ? 'red' : light0 === 'none' ? 'none' : 'green');
  const [duckPhase, setDuckPhase] = useState('waiting');
  const [broke, setBroke] = useState(false);
  const [moved, setMoved] = useState(false);
  const fired = useRef(false);
  const [press, setPress] = useState({ n: 0, x: 0 }); // juice: each press of the pedal, wherever the car is
  const hold = useHold({ max: 9000, onRelease: (id, ms) => setPos(p => Math.min(HOME, p + ms * SPEED)) });
  const live = hold.held ? Math.min(HOME, pos + hold.ms * SPEED) : pos;
  const blocked = light === 'red' || duckPhase === 'crossing';

  useEffect(() => { if (hold.held && !moved) setMoved(true); if (hold.held) setPress(f => ({ n: f.n + 1, x: pos })); }, [hold.held]);
  useEffect(() => {
    if (!moved || light0 !== 'red-first') return;
    const t = setTimeout(() => setLight('green'), redMs);
    return () => clearTimeout(t);
  }, [moved]);
  useEffect(() => {
    if (fired.current || live < NEAR) return;
    if (light0 === 'turns-red') { fired.current = true; setLight('amber'); setTimeout(() => setLight('red'), 600); setTimeout(() => setLight('green'), 600 + redMs); }
    if (ducks) { fired.current = true; setDuckPhase('crossing'); setTimeout(() => setDuckPhase('over'), redMs); }
  }, [live >= NEAR]);
  // Into the crossing while it is not clear: the cars honk and the ducks flap. It stays on the record until Start over.
  useEffect(() => {
    if (!broke && blocked && live > LINE + 8 && live < CROSS_B + 40) { setBroke(true); playSound('boing'); }
  }, [Math.round(live / 6), blocked]);

  useEffect(() => {
    lumina.goal(pos >= HOME && !broke);
    lumina.scene({
      car: pos >= HOME ? 'home' : pos <= START ? 'at the start' : pos < LINE - 20 ? 'on the road before the crossing' : pos <= LINE + 8 ? 'stopped at the line before the crossing' : pos < CROSS_B ? 'in the crossing' : 'past the crossing',
      carIsMoving: hold.held ? 'yes' : 'no',
      trafficLight: light === 'none' ? 'there is no light' : light,
      ducks: !ducks ? 'none' : duckPhase === 'waiting' ? 'on the grass' : duckPhase === 'crossing' ? 'walking over the crossing' : 'safe on the other side',
      carWentIntoTheCrossingWhileItWasNotClear: broke ? 'yes' : 'no',
    });
  }, [pos, hold.held, light, duckPhase, broke]);

  const lamp = (c, y, on) => <circle cx="0" cy={y} r="15" fill={on ? c : '#334155'} stroke="#0f172a" strokeWidth="3" />;
  const duckX = t => CROSS_A + 20 + t * 22;
  const car = x => <g transform={`translate(${x} 312)`}>
    <Art.Shadow x={-48} y={4} w={110} />
    <Art.Bounce play={press.n || null} kind="squash">
    <path d="M -78 -44 L -66 -70 H -30 L -16 -44 Z" fill="#fca5a5" stroke="#ff6e6e" strokeWidth="3" />
    <path d="M -72 -46 L -63 -66 H -50 L -50 -46 Z" fill={Art.fill.glass} />
    <rect x="-96" y="-44" width="96" height="34" rx="12" fill="#ef4444" stroke="#ff6e6e" strokeWidth="3" />
    <rect x="-96" y="-44" width="96" height="34" rx="12" fill={Art.fill.shade} />
    <circle cx="-74" cy="-8" r="13" fill="#1e293b" /><circle cx="-24" cy="-8" r="13" fill="#1e293b" />
    <circle cx="-74" cy="-8" r="5" fill="#cbd5e1" /><circle cx="-24" cy="-8" r="5" fill="#cbd5e1" />
    <circle cx="-4" cy="-32" r="5" fill="#fde047" />
    </Art.Bounce>
  </g>;

  return (
    <Panel title="Drive Home" caption="Hold the green pedal to go. Let go to stop.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={168} decor={false}>
        <rect y="226" width={W} height="108" fill="#263249" />
        <rect y="230" width={W} height="100" fill="#131c29" />
        <rect y="230" width={W} height="100" fill={Art.fill.shade} opacity="0.6" />
        <rect y="330" width={W} height="6" fill="#000" opacity="0.15" />
        <path d={`M 0 280 H ${W}`} stroke="#f8fafc" strokeWidth="4" strokeDasharray="26 18" />
        {Array.from({ length: 5 }, (_, i) => <rect key={i} x={CROSS_A + i * 20} y="232" width="12" height="96" fill="#f8fafc" />)}
        <rect x={LINE - 4} y="232" width="8" height="96" fill="#fde047" />
        <g transform={`translate(${HOME + 44} 230)`}><Art.Shadow x={0} y={0} w={100} /><path d="M -40 0 V -76 L 0 -110 L 40 -76 V 0 Z" fill="#fde68a" stroke="#ffe26e" strokeWidth="4" /><path d="M -40 0 V -76 L 0 -110 L 40 -76 V 0 Z" fill={Art.fill.shade} /><path d="M -44 -72 L 0 -114 L 44 -72" fill="none" stroke="#dc2626" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /><rect x="-12" y="-40" width="24" height="40" fill="#92400e" /><rect x="-12" y="-40" width="24" height="40" fill={Art.fill.wood} opacity="0.6" /></g>
        {light !== 'none' && <g transform={`translate(${LINE - 30} 110)`}><rect x="-4" y="40" width="8" height="80" fill="#334155" /><rect x="-4" y="40" width="8" height="80" fill={Art.fill.cylinder} /><rect x="-24" y="-48" width="48" height="104" rx="10" fill="#1e293b" /><rect x="-24" y="-48" width="48" height="104" rx="10" fill={Art.fill.metal} opacity="0.35" />
          {lamp('#ef4444', -28, light === 'red')}{lamp('#f59e0b', 3, light === 'amber')}{lamp('#22c55e', 34, light === 'green')}</g>}
        {ducks && duckPhase !== 'over' && [0, 1, 2].map(k => <Drawn lift key={k} x={duckPhase === 'crossing' ? duckX(k) : CROSS_A + 30 + k * 26} y={duckPhase === 'crossing' ? 300 - k * 22 : 208} fontSize="50" textAnchor="middle" style={{ transition: 'x 1s, y 1s' }}>🦆</Drawn>)}
        {ducks && duckPhase === 'over' && [0, 1, 2].map(k => <Drawn lift key={k} x={CROSS_A + 30 + k * 26} y={372} fontSize="50" textAnchor="middle">🦆</Drawn>)}
        {car(live)}
        <g {...hold.bind('go')} aria-label="go pedal">
          <rect x="22" y="350" width="150" height="92" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}>
            <rect x="36" y="368" width="122" height="68" rx="16" fill="#14532d" />
            <rect x="36" y={hold.held ? 368 : 358} width="122" height="68" rx="16" fill="#22c55e" stroke="#6effa3" strokeWidth="5" />
            <rect x="36" y={hold.held ? 368 : 358} width="122" height="68" rx="16" fill={Art.fill.shade} />
            {[0, 1, 2].map(k => <rect key={k} x="56" y={(hold.held ? 380 : 370) + k * 16} width="82" height="7" rx="3" fill="#14532d" opacity="0.5" />)}
          </g>
        </g>
        {press.n > 0 && <Art.Burst x={press.x - 104} y={306} kind="dust" play={press.n} size={0.7} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
