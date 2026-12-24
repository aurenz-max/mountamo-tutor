function Display({ params, lumina }) {
  // A robot on a number track. The child taps move cards into the program slots (tap a slot to empty it) so the
  // robot ends on the flag. Run plays the program as hops; Check judges the program, not the run.
  const start = params?.start ?? 4;
  const target = params?.target ?? 9;
  const slots = params?.slots ?? 1;
  const cards = params?.cards ?? [1, 2, 3, 4, 5, 6];
  const lo = params?.from ?? 0;
  const hi = params?.to ?? 12;
  const labels = params?.labels ?? 'all'; // 'all' | 'fives' | 'ends'
  const say = params?.say ?? false;

  const [prog, setProg] = useState(() => Array.from({ length: slots }, () => null));
  const [hops, setHops] = useState(0); // how many cards the robot has played
  const timer = useRef(null);

  const cardText = (c) => (c > 0 ? '+' + c : '−' + -c);
  const cardId = (c) => (c > 0 ? 'p' + c : 'm' + -c);
  const posAfter = (k) => prog.slice(0, k).reduce((a, c) => a + (c ?? 0), start);

  useEffect(() => {
    const full = prog.every((c) => c !== null);
    lumina.goal(full && posAfter(slots) === target);
    lumina.scene({
      robotStartsOn: start,
      flagOn: target,
      programSlots: prog.map((c) => (c === null ? 'empty' : cardText(c))),
      cardsToChooseFrom: cards.map(cardText),
      robotNowOn: posAfter(hops),
      trackNumbersShown: labels === 'all' ? 'every number' : labels === 'fives' ? 'every fifth number' : 'only the start and the flag',
    });
  }, [prog, hops]);

  useEffect(() => {
    if (!say || slots !== 1) return;
    const d = target - start;
    const mis = [];
    const counted = d > 0 ? d + 1 : d - 1;
    mis.push({ says: Math.abs(counted), because: 'counted the square the robot starts on as a step' });
    if (target !== Math.abs(d) && target !== Math.abs(counted)) mis.push({ says: target, because: 'gave the flag number, not the move' });
    lumina.answer(Math.abs(d), mis);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const reset = () => { clearTimeout(timer.current); setHops(0); };
  const tapCard = (c) => { reset(); setProg((p) => { const i = p.indexOf(null); if (i < 0) return p; const n = p.slice(); n[i] = c; return n; }); };
  const tapSlot = (i) => { reset(); setProg((p) => { const n = p.slice(); n[i] = null; return n; }); };
  const run = () => {
    if (!prog.every((c) => c !== null)) return;
    clearTimeout(timer.current);
    setHops(0);
    let k = 0;
    const step = () => { k += 1; setHops(k); if (k < slots) timer.current = setTimeout(step, 650); };
    timer.current = setTimeout(step, 350);
  };

  const LINE_Y = 168, X_L = 40, X_R = 640;
  const xOf = (v) => X_L + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (X_R - X_L);
  const showLabel = (v) => labels === 'all' || (labels === 'fives' && v % 5 === 0) || v === start || v === target;
  const robotAt = posAfter(hops);
  const full = prog.every((c) => c !== null);

  const SLOT_W = 96, SLOT_H = 56;
  const slotX = (i) => 340 - (slots * (SLOT_W + 12)) / 2 + i * (SLOT_W + 12);
  const CARD_W = 66, CARD_H = 52;
  const cardX = (k) => 340 - (cards.length * (CARD_W + 10)) / 2 + k * (CARD_W + 10);

  return (
    <Panel title="Robot Track" caption="Tap a card to put it in the program; tap a program card to take it out. Run plays it.">
      <svg viewBox="0 0 680 400" style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <rect width="680" height="400" fill="#0b1224" />
        <line x1={X_L - 10} y1={LINE_Y} x2={X_R + 10} y2={LINE_Y} stroke="#e2e8f0" strokeWidth="3" />
        {Array.from({ length: hi - lo + 1 }, (_, k) => {
          const v = lo + k, x = xOf(v), big = v % 5 === 0;
          return (
            <g key={'t' + v}>
              <line x1={x} y1={LINE_Y - (big ? 10 : 7)} x2={x} y2={LINE_Y + (big ? 10 : 7)} stroke="#e2e8f0" strokeWidth={big ? 2.5 : 1.5} />
              {showLabel(v) ? <text x={x} y={LINE_Y + 30} textAnchor="middle" fontSize={hi - lo > 20 ? 13 : 16} fontWeight={v === start || v === target ? 800 : 500} fill="#cbd5e1">{v}</text> : null}
            </g>
          );
        })}
        {Array.from({ length: hops }, (_, k) => {
          const a = xOf(posAfter(k)), b = xOf(posAfter(k + 1)), mid = (a + b) / 2, h = Math.min(60, 14 + Math.abs(b - a) / 3);
          return <path key={'h' + k} d={'M' + a + ' ' + (LINE_Y - 6) + ' Q' + mid + ' ' + (LINE_Y - 6 - 2 * h) + ' ' + b + ' ' + (LINE_Y - 6)} fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="7 5" />;
        })}
        <Drawn x={xOf(target)} y={LINE_Y - 18} textAnchor="middle" fontSize="38">🚩</Drawn>
        <g style={{ transform: `translateX(${xOf(robotAt)}px)`, transition: 'transform 0.5s ease' }}><Drawn x={0} y={LINE_Y - 54} textAnchor="middle" fontSize="44">🤖</Drawn></g>

        <text x="30" y="226" fontSize="15" fill="#cbd5e1">program</text>
        {prog.map((c, i) => (
          <g key={'s' + i} id={'slot-' + i} onClick={() => tapSlot(i)} style={{ cursor: c === null ? 'default' : 'pointer' }}>
            <rect x={slotX(i)} y="208" width={SLOT_W} height={SLOT_H} rx="10" fill={c === null ? '#0b1222' : '#334155'} stroke={c === null ? '#64748b' : '#94a3b8'} strokeWidth="2" strokeDasharray={c === null ? '6 5' : undefined} />
            {c !== null ? <text x={slotX(i) + SLOT_W / 2} y="238" textAnchor="middle" dominantBaseline="middle" fontSize="26" fontWeight="800" fill={c > 0 ? '#86efac' : '#fda4af'}>{cardText(c)}</text> : null}
          </g>
        ))}
        <g id="run" onClick={run} style={{ cursor: full ? 'pointer' : 'default' }} opacity={full ? 1 : 0.4}>
          <rect x="560" y="208" width="96" height="56" rx="12" fill="#334155" stroke="#94a3b8" />
          <text x="608" y="238" textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="700" fill="#e2e8f0">▶ Run</text>
        </g>

        <rect x="20" y="292" width="640" height="88" rx="12" fill="#1e293b" stroke="#334155" />
        {cards.map((c, k) => (
          <g key={'c' + k} id={'card-' + cardId(c)} onClick={() => tapCard(c)} style={{ cursor: 'pointer' }}>
            <rect x={cardX(k)} y="310" width={CARD_W} height={CARD_H} rx="8" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
            <text x={cardX(k) + CARD_W / 2} y="337" textAnchor="middle" dominantBaseline="middle" fontSize="24" fontWeight="800" fill={c > 0 ? '#15803d' : '#be123c'}>{cardText(c)}</text>
          </g>
        ))}
      </svg>
    </Panel>
  );
}
