// Bus stop (1.OA.A.1, change unknown and start unknown). A double-decker bus: the riders who were on before the stop
// sit on the top deck, the riders who get on come in by the door and sit on the bottom deck, and the driver's board
// shows the count after the stop. find 'change': the child taps people at the stop onto the bus. find 'start': the
// riders who got on are seated and the child seats the riders who were on before. A curtain can hide one deck behind
// a number sign (count on from it). No total is printed: the child counts the riders.
function Display({ params, lumina }) {
  const find = params.find === 'start' ? 'start' : 'change';
  const count = Number(params.count) || 8;
  const known = find === 'change' ? (Number(params.start) || 5) : (Number(params.boarded) || 4);
  const waiting = find === 'change' ? (Number(params.waiting) || count) : 0;
  const hide = params.hide === 'start' || params.hide === 'boarded' ? params.hide : 'none';
  const SEATS = 12;
  const [made, setMade] = useState(0);
  const unknown = count - known;

  useEffect(() => {
    const misrules = [
      { says: count, because: 'gave the driver\'s count, which is everyone on the bus after the stop' },
      { says: known + count, because: 'added the two numbers in the story' },
    ].filter(m => m.says !== unknown);
    lumina.answer(unknown, misrules);
  }, []);

  const curtained = find === 'change' ? hide === 'start' : hide === 'boarded';
  useEffect(() => {
    lumina.goal(made === unknown);
    const fixed = curtained ? 'behind a curtain with a sign that says ' + known : known;
    lumina.scene(find === 'change'
      ? { ridersOnTopDeckBeforeTheStop: fixed, ridersTheChildPutOnTheBottomDeck: made, peopleStillWaitingAtTheStop: waiting - made, numberOnTheDriversBoard: count }
      : { ridersOnBottomDeckWhoGotOn: fixed, ridersTheChildSatOnTheTopDeck: made, numberOnTheDriversBoard: count });
  }, [made]);

  const add = () => setMade(n => Math.min(n + 1, find === 'change' ? Math.min(waiting, SEATS) : SEATS));
  const take = () => setMade(n => Math.max(0, n - 1));

  // Seats in fives, with a wider gap after each fifth. The door takes the left end of the bottom deck.
  const seatX = i => 96 + i * 46 + Math.floor(i / 5) * 10;
  const DECK = { top: 50, bottom: 124 };
  const topCount = find === 'change' ? known : made, bottomCount = find === 'change' ? made : known;
  const topMine = find === 'start', bottomMine = find === 'change';

  const person = (x, y, color) => (
    <g>
      <circle cx={x} cy={y} r="22" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2.5" />
      <Drawn x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="38">🧒</Drawn>
    </g>
  );

  const deck = (which, n, mine, color, hidden) => {
    const y = DECK[which], x0 = 66, w = 594;
    if (hidden) {
      return (
        <g>
          <rect x={x0} y={y - 30} width={w} height="60" rx="10" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="2" />
          {Array.from({ length: 13 }, (_, k) => <line key={k} x1={x0 + 22 + k * 46} x2={x0 + 22 + k * 46} y1={y - 28} y2={y + 28} stroke="#450a0a" strokeWidth="2" opacity="0.6" />)}
          <rect x="327" y={y - 24} width="72" height="48" rx="8" fill="#fef3c7" stroke="#fbbf24" strokeWidth="2" />
          <text x="363" y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="800" fill="#451a03">{n}</text>
        </g>
      );
    }
    return (
      <g>
        <rect x={x0} y={y - 30} width={w} height="60" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {Array.from({ length: SEATS }, (_, i) => {
          const x = seatX(i), full = i < n;
          if (!mine) return full ? <g key={i}>{person(x, y, color)}</g> : null;
          return (
            <g key={i} id={full ? 'rider-' + i : 'seat-' + i} onPointerDown={full ? take : add} style={{ cursor: 'pointer' }}>
              <rect x={x - 23} y={y - 28} width="46" height="56" fill="#000" fillOpacity="0" />
              {full ? person(x, y, color) : <rect x={x - 20} y={y - 24} width="40" height="48" rx="10" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />}
            </g>
          );
        })}
      </g>
    );
  };

  const queueX = j => 96 + j * 48;
  const left = waiting - made;

  return (
    <Panel title="Bus Stop" caption={find === 'change' ? 'Tap a person to put them on the bus. Tap a rider to take them off.' : 'Tap a seat to sit a rider there. Tap a rider to take them off.'}>
      <svg viewBox="0 0 680 322" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="322" fill="#0f172a" /><Art.Defs />
        <rect x="10" y="10" width="660" height="156" rx="18" fill="#c98a08" stroke="#fde047" strokeWidth="2.5" />
        <rect x="10" y="10" width="660" height="156" rx="18" fill={Art.fill.shade} />
        <rect x="10" y="84" width="660" height="6" fill="#713f12" />
        <rect x="20" y="20" width="38" height="60" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <rect x="20" y="94" width="38" height="70" rx="6" fill="#0f172a" stroke="#fef3c7" strokeWidth="2.5" />
        <line x1="39" x2="39" y1="96" y2="162" stroke="#fef3c7" strokeWidth="2" />
        {deck('top', topCount, topMine, '#22d3ee', find === 'change' && curtained)}
        {deck('bottom', bottomCount, bottomMine, '#fbbf24', find === 'start' && curtained)}
        <circle cx="150" cy="172" r="19" fill="#0b1120" stroke="#94a3b8" strokeWidth="3" />
        <circle cx="150" cy="172" r="9" fill={Art.fill.metal} /><circle cx="570" cy="172" r="19" fill="#0b1120" stroke="#94a3b8" strokeWidth="3" />
        <circle cx="570" cy="172" r="9" fill={Art.fill.metal} />
        <rect x="0" y="198" width="680" height="124" fill="#1a2438" />
        <line x1="0" x2="680" y1="198" y2="198" stroke="#475569" strokeWidth="2" />
        <rect x="36" y="220" width="5" height="88" fill="#94a3b8" />
        <rect x="16" y="210" width="46" height="26" rx="5" fill="#38bdf8" />
        <text x="39" y="224" textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="800" fill="#0f172a">BUS</text>
        {Array.from({ length: Math.max(0, left) }, (_, j) => (
          <g key={j} id={'waiting-' + j} onPointerDown={add} style={{ cursor: 'pointer' }}>
            <rect x={queueX(j) - 24} y="232" width="48" height="60" fill="#000" fillOpacity="0" />
            <circle cx={queueX(j)} cy="262" r="22" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <Drawn x={queueX(j)} y="264" textAnchor="middle" dominantBaseline="middle" fontSize="38">🧒</Drawn>
          </g>
        ))}
        <g>
          <Drawn x="640" y="288" textAnchor="middle" dominantBaseline="middle" fontSize="46">🧑‍✈️</Drawn>
          <rect x="612" y="210" width="56" height="50" rx="8" fill="#fef3c7" stroke="#fbbf24" strokeWidth="2" />
          <text x="640" y="237" textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="800" fill="#451a03">{count}</text>
        </g>
      </svg>
    </Panel>
  );
}
