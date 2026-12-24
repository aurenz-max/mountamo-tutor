function Display({ params, lumina }) {
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // A boulder of radius s sitting on (x, y), with flat faces.
  const boulder = (x, y, s, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s / 30})`} style={{ pointerEvents: 'none' }}>
      <path d="M -26 0 L -31 -18 L -23 -42 L -5 -59 L 14 -57 L 28 -38 L 31 -16 L 24 0 Z" fill="#66718a" stroke="#d5deee" strokeWidth={48 / s} strokeLinejoin="round" />
      <path d="M -23 -42 L -5 -59 L 14 -57 L 6 -36 L -12 -30 Z" fill="#a7b2c8" /><path d="M -31 -18 L -23 -42 L -12 -30 L -15 -8 L -26 0 Z" fill="#7d889f" />
      <path d="M 14 -57 L 28 -38 L 31 -16 L 12 -14 L 6 -36 Z" fill="#566078" /><path d="M -15 -8 L 12 -14 L 31 -16 L 24 0 H -26 Z" fill="#434c62" />
    </g>
  );
  // A length of timber from (x1, y1) to (x2, y2), w thick, with its grain.
  const timber = (x1, y1, x2, y2, w, key) => {
    const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return (
      <g key={key} transform={`translate(${x1} ${y1}) rotate(${a})`} style={{ pointerEvents: 'none' }}>
        <rect x={-w / 3} y={-w / 2} width={L + w * 0.66} height={w} rx={w * 0.22} fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.6" />
        <path d={`M ${w * 0.2} ${-w * 0.14} H ${L * 0.6} M ${L * 0.3} ${w * 0.16} H ${L - w * 0.2}`} stroke="#4e270b" strokeWidth={Math.max(0.8, w * 0.09)} strokeLinecap="round" />
        <path d={`M 0 ${-w * 0.32} H ${L}`} stroke="#ffd9a8" strokeOpacity="0.45" strokeWidth={Math.max(0.8, w * 0.1)} strokeLinecap="round" />
      </g>
    );
  };

  const boulderWeight = params?.boulderWeight ?? 300;
  const maxPush = params?.maxPush ?? 60;
  const minLiftCm = params?.minLiftCm ?? 0;
  const showArms = params?.showArms !== false;
  const canTest = params?.canTest !== false;
  const totalSlots = 10;

  // Fulcrum position: slot 1 to 9 (boulder at slot 0, push at slot 10)
  const [fulcrumSlot, setFulcrumSlot] = useState(5);
  const [isPushing, setIsPushing] = useState(false);
  const [tested, setTested] = useState(false);
  const timer = useRef(null);

  const loadArm = fulcrumSlot;
  const effortArm = totalSlots - fulcrumSlot;
  const canLift = boulderWeight * loadArm <= maxPush * effortArm;

  // The hand moves 12 cm for each unit of effort arm; the boulder rises 12 cm for each unit of load arm.
  const pushCm = effortArm * 12;
  const liftCm = loadArm * 12;

  // A right placement is right whether or not the child has tested it, so the moving boulder is not the verdict.
  const wiredRight = canLift && liftCm >= minLiftCm;

  useEffect(() => {
    lumina.goal(wiredRight);
    lumina.scene({
      boulderN: boulderWeight,
      strongestPushN: maxPush,
      fulcrumSlot,
      ...(showArms ? { loadArm, effortArm } : {}),
      ...(minLiftCm ? { mustRiseCm: minLiftCm } : {}),
      lastPush: tested ? (canLift ? { boulder: 'rose', handMovedCm: pushCm, boulderRoseCm: liftCm } : { boulder: 'did not move' }) : 'none yet',
    });
  }, [wiredRight, boulderWeight, maxPush, fulcrumSlot, loadArm, effortArm, tested, canLift, pushCm, liftCm, minLiftCm, showArms]);

  const beamLeft = 90;
  const beamRight = 590;
  const beamLength = beamRight - beamLeft;
  const slotStep = beamLength / totalSlots;
  const fulcrumX = beamLeft + fulcrumSlot * slotStep;

  const moved = isPushing || tested;
  // The beam turns until its push end reaches the ground.
  const tiltAngle = moved ? (canLift ? Math.min(14, (Math.atan(44 / (beamRight - fulcrumX)) * 180) / Math.PI) : 1.2) : 0;

  const moveFulcrum = ({ x }) => {
    clearTimeout(timer.current);
    setIsPushing(false);
    setTested(false);
    setFulcrumSlot(Math.max(1, Math.min(totalSlots - 1, Math.round((x - beamLeft) / slotStep))));
  };

  const pushDown = () => {
    if (isPushing) return;
    setIsPushing(true);
    timer.current = setTimeout(() => { setIsPushing(false); setTested(true); }, 900);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  const WORLD_Y = 40; // the lever world sits below the info card
  const lastLines = !tested
    ? [canTest ? 'None yet' : 'No test pushes here']
    : canLift ? ['Hand moved ' + pushCm + ' cm.', 'Boulder rose ' + liftCm + ' cm.'] : ['The boulder did not move.'];

  return (
    <Panel title="Boulder and Lever" caption={canTest ? 'Drag the fulcrum along the ground. Tap PUSH to try the lever.' : 'Drag the fulcrum along the ground.'}>
      <svg viewBox="0 0 680 350" style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs />
        {night(680, 350, 240 + WORLD_Y, 0)}

        <rect x="16" y="14" width="648" height="86" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="36" y="42" fontSize="14" fill="#cbd5e1">Your strongest push</text>
        <text x="36" y="74" fontSize="24" fontWeight="700" fill="#e2e8f0">{maxPush} N</text>
        {minLiftCm > 0 && (
          <g>
            <text x="236" y="42" fontSize="14" fill="#cbd5e1">Boulder must rise</text>
            <text x="236" y="74" fontSize="24" fontWeight="700" fill="#e2e8f0">{minLiftCm} cm</text>
          </g>
        )}
        <text x="440" y="42" fontSize="14" fill="#cbd5e1">Last push</text>
        {lastLines.map((t, i) => (
          <text key={i} x="440" y={66 + i * 20} fontSize="15" fill="#e2e8f0">{t}</text>
        ))}

        <g transform={`translate(0, ${WORLD_Y})`}>
          <rect x="0" y="240" width="680" height="70" fill="#1a2b28" /><rect x="0" y="240" width="680" height="70" fill={Art.fill.shade} />
          <line x1="0" y1="240" x2="680" y2="240" stroke="#7be38f" strokeWidth="2" />

          {Array.from({ length: totalSlots + 1 }).map((_, i) => {
            const sx = beamLeft + i * slotStep;
            return (
              <g key={i}>
                <circle id={`slot-${i}`} cx={sx} cy="240" r="2" fill="transparent" pointerEvents="none" />
                <line x1={sx} y1="236" x2={sx} y2="244" stroke="#64748b" strokeWidth="2" />
                <text x={sx} y="262" fill="#cbd5e1" fontSize="14" textAnchor="middle">{i}</text>
              </g>
            );
          })}

          <g transform={`rotate(${tiltAngle}, ${fulcrumX}, 196)`}>
            {timber(beamLeft + 4, 196, beamRight - 4, 196, 14)}

            {showArms && !moved && (
              <g>
                <line x1={beamLeft + 6} y1="212" x2={fulcrumX - 8} y2="212" stroke="#fb7185" strokeWidth="2" strokeDasharray="3,3" />
                <text x={(beamLeft + fulcrumX) / 2} y="230" fill="#fb7185" fontSize="15" fontWeight="700" textAnchor="middle">{loadArm}</text>
                <line x1={fulcrumX + 8} y1="212" x2={beamRight - 6} y2="212" stroke="#22d3ee" strokeWidth="2" strokeDasharray="3,3" />
                <text x={(fulcrumX + beamRight) / 2} y="230" fill="#22d3ee" fontSize="15" fontWeight="700" textAnchor="middle">{effortArm}</text>
              </g>
            )}

            <g id="boulder" transform={`translate(${beamLeft + 8}, 189)`}>
              {boulder(0, 0, 36)}
              <text x="0" y="-26" fill="#fff" stroke="#1e293b" strokeWidth="4" paintOrder="stroke" fontSize="16" fontWeight="800" textAnchor="middle">{boulderWeight} N</text>
            </g>

            <g id={canTest ? 'effort-handle' : undefined} transform={`translate(${beamRight - 8}, 189)`} style={canTest ? { cursor: 'pointer' } : undefined} onClick={canTest ? pushDown : undefined}>
              <circle cx="0" cy="-16" r="24" fill="transparent" />
              <circle cx="0" cy="-6" r="14" fill="#22d3ee" stroke="#0891b2" strokeWidth="2" />
              {canTest && <text x="0" y="-34" fill="#22d3ee" fontSize="14" fontWeight="800" textAnchor="middle">PUSH</text>}
            </g>
          </g>

          <Handle id="fulcrum" x={fulcrumX} y={240} r={24} onDrag={p => moveFulcrum({ x: p.x })} onDrop={p => moveFulcrum({ x: p.x })}>
            {paint('#d98a10', <polygon points="-24,0 24,0 0,-44" />)}
            <path d="M -13 -5 H 13 L 0 -30 Z" fill="#5b3706" opacity="0.55" pointerEvents="none" />
            <text x="0" y="44" fill="#fbbf24" fontSize="14" fontWeight="700" textAnchor="middle">Fulcrum</text>
          </Handle>

          {moved && canLift && (
            <g>
              <line x1={beamLeft - 30} y1="210" x2={beamLeft - 30} y2="155" stroke="#22d3ee" strokeWidth="3" />
              <polygon points={`${beamLeft - 34},160 ${beamLeft - 26},160 ${beamLeft - 30},150`} fill="#22d3ee" />
              <line x1={beamRight + 30} y1="165" x2={beamRight + 30} y2="225" stroke="#22d3ee" strokeWidth="3" />
              <polygon points={`${beamRight + 26},220 ${beamRight + 34},220 ${beamRight + 30},230`} fill="#22d3ee" />
            </g>
          )}
        </g>
      </svg>
    </Panel>
  );
}
