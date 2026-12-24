function Display({ params, lumina }) {
  // Where did it go (preschool, age 3). A friend stands on the path, walks into one of three houses and the doors shut.
  // The child remembers which house and taps its door. A tapped door opens and stays open; an empty house shows its rug.
  // params.friends: [{ who: 'mouse' | 'bunny' | 'hedgehog' | 'kitten', house: 0-2 }], the first is the one to find.
  // params.wait: ms the doors stay shut before they can be tapped. While that runs a cloud drifts across the sky.
  // It stands in the kit's Art.Scene (a meadow by day); every door that is tapped open puffs a little dust.
  const W = 680, H = 440;
  const PIC = { mouse: '🐁', bunny: '🐇', hedgehog: '🦔', kitten: '🐈' };
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ who: 'mouse', house: 0 }]).slice(0, 2);
  const wait = Math.max(0, Number(params.wait) || 0);
  const ROOF = ['#ef4444', '#3b82f6', '#f59e0b'], WALL = ['#fef3c7', '#dbeafe', '#ffedd5'];
  const hx = i => 130 + i * 210, FLOOR = 318;
  const [step, setStep] = useState(0); // 0 on the path, 1 walking, 2 inside with the doors shutting, 3 the child's turn
  const [openDoors, setOpenDoors] = useState([]);
  const missed = useRef(false);

  useEffect(() => {
    const t = [setTimeout(() => setStep(1), 900), setTimeout(() => setStep(2), 2000), setTimeout(() => setStep(3), 2500 + wait)];
    return () => t.forEach(clearTimeout);
  }, []);

  const find = friends[0];
  useEffect(() => {
    lumina.goal(openDoors.includes(find.house));
    const seen = friends.filter(f => openDoors.includes(f.house)).map(f => f.who);
    lumina.scene({
      houses: 'three houses in a row: red roof, blue roof, yellow roof',
      doors: step < 2 ? 'open' : step < 3 ? 'just shut, not ready to tap yet' : openDoors.length ? `opened: ${openDoors.map(i => ['red', 'blue', 'yellow'][i]).join(', ')}` : 'all shut',
      friends: step === 0 ? `${friends.map(f => f.who).join(' and ')} on the path` : step === 1 ? 'walking to a house' : seen.length ? `${seen.join(' and ')} can be seen` : 'out of sight behind a door',
    });
  }, [step, openDoors]);

  const tap = i => {
    if (step < 3 || openDoors.includes(i)) return;
    if (i !== find.house && !openDoors.includes(find.house) && !missed.current) { missed.current = true; lumina.event('wrong-try', ['the house on the left', 'the house in the middle', 'the house on the right'][i]); }
    setOpenDoors(o => [...o, i]);
  };

  const house = i => {
    const open = step < 2 || openDoors.includes(i), x = hx(i);
    return <g key={i} id={'house-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer' }}>
      <Art.Shadow x={x + 6} y={FLOOR + 4} w={200} h={12} />
      <path d={`M ${x + 80} ${FLOOR} V 176 l 16 -14 V ${FLOOR - 14} Z`} fill="#78716c" />
      <rect x={x - 80} y="176" width="160" height={FLOOR - 176} fill={WALL[i]} stroke="#78716c" strokeWidth="2" /><rect x={x - 80} y="176" width="160" height={FLOOR - 176} fill="url(#wdShade)" />
      <path d={`M ${x - 98} 180 L ${x} 88 L ${x + 98} 180 Z`} fill={ROOF[i]} stroke="#1e293b" strokeOpacity="0.5" strokeWidth="2" strokeLinejoin="round" /><path d={`M ${x - 98} 180 L ${x} 88 L ${x + 98} 180 Z`} fill="url(#wdShade)" />
      {[0, 1, 2].map(r => <path key={r} d={`M ${x - 28 - r * 24} ${122 + r * 22} H ${x + 28 + r * 24}`} stroke="#000" strokeOpacity="0.18" strokeWidth="3" />)}
      <circle cx={x} cy="152" r="12" fill="#bae6fd" stroke="#f8fafc" strokeWidth="4" />
      {/* the doorway: dark inside, a rug on the floor, whoever is there, then the door that swings */}
      <rect x={x - 46} y="196" width="92" height={FLOOR - 196} fill="#3b2208" /><ellipse cx={x} cy={FLOOR - 7} rx="38" ry="6" fill="#a78bfa" />
      {step >= 2 && open && friends.filter(f => f.house === i).map(f => <Drawn key={f.who} x={x} y={FLOOR - 46} textAnchor="middle" dominantBaseline="central" fontSize="74">{PIC[f.who] || PIC.mouse}</Drawn>)}
      <g style={{ transform: open ? 'scaleX(0.14)' : 'scaleX(1)', transformOrigin: `${x - 46}px 0px`, transition: 'transform .4s ease-in-out' }}>
        <rect x={x - 46} y="196" width="92" height={FLOOR - 196} fill="#92400e" stroke="#ffa56e" strokeWidth="3" /><rect x={x - 46} y="196" width="92" height={FLOOR - 196} fill="url(#wdShade)" />
        <rect x={x - 34} y="208" width="68" height="40" rx="4" fill="none" stroke="#451a03" strokeOpacity="0.5" strokeWidth="3" /><circle cx={x + 32} cy="264" r="6" fill="#fcd34d" />
      </g>
    </g>;
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="wdShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={300} sun={{ x: 636, y: 42 }} clouds={0} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          <g style={{ transform: `translateX(${step >= 2 ? 330 : 0}px)`, transition: `transform ${Math.max(3000, wait)}ms linear` }}><Art.Cloud x={195} y={48} s={0.9} /></g>
          <path d="M 0 372 Q 170 350 340 372 T 680 372 V 424 Q 510 440 340 424 T 0 424 Z" fill="#653e1d" /><path d="M 0 372 Q 170 350 340 372 T 680 372" fill="none" stroke="#b08a52" strokeWidth="4" />
          {[0, 1, 2].map(i => <path key={i} d={`M ${hx(i) - 30} ${FLOOR} L ${hx(i) - 40} 376 H ${hx(i) + 40} L ${hx(i) + 30} ${FLOOR} Z`} fill="#e7c998" />)}
        </g>
        {[0, 1, 2].map(house)}
        {step < 2 && friends.map((f, k) => {
          const start = friends.length > 1 ? (k ? 400 : 280) : 340;
          return <g key={f.who} style={{ pointerEvents: 'none', transform: step === 0 ? `translate(${start}px, 378px) scale(1)` : `translate(${hx(f.house)}px, ${FLOOR - 44}px) scale(0.78)`, transition: 'transform .95s ease-in-out' }}>
            <Art.Shadow x={0} y={44} w={80} /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="94">{PIC[f.who] || PIC.mouse}</Drawn>
          </g>;
        })}
        {openDoors.length > 0 && <Art.Burst x={hx(openDoors[openDoors.length - 1])} y={FLOOR - 6} kind="dust" play={openDoors.length} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
