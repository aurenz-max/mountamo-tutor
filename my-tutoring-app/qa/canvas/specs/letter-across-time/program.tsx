function Display({ params, lumina }) {
  // Get the Letter There (grades 1-3): a letter has to get from one town to another by a day on the calendar. The child
  // picks a way to carry it from the ways people had at that time (walking, a horse, a sailing ship, a train, a car, a
  // plane) and taps Go to send it; a day counter runs while it travels. Ways not invented yet are there but greyed:
  // "not yet". A sea between the towns stops anything that cannot cross water. New ways made the same trip shorter.
  // params.era: 'long-ago' | 'ships' | 'trains' | 'today'. params.sea: true puts a sea between the towns.
  // params.days: the letter must arrive by this day.
  const W = 680, H = 460;
  const ERAS = ['long-ago', 'ships', 'trains', 'today'];
  const era = ERAS.includes(params.era) ? params.era : 'long-ago';
  const sea = !!params.sea;
  const limit = Math.max(1, Number(params.days) || 5);
  // Each way: when people first had it, whether it crosses land and sea, and days for the trip.
  const WAYS = [
    { id: 'walk', emoji: '🚶', word: 'walk', from: 0, land: true, water: false, days: 10 },
    { id: 'horse', emoji: '🐎', word: 'horse', from: 0, land: true, water: false, days: 4 },
    { id: 'ship', emoji: '⛵', word: 'ship', from: 1, land: false, water: true, days: 6 },
    { id: 'train', emoji: '🚂', word: 'train', from: 2, land: true, water: false, days: 1 },
    { id: 'plane', emoji: '✈️', word: 'plane', from: 3, land: true, water: true, days: 0.25 },
  ];
  const now = ERAS.indexOf(era);
  const [pick, setPick] = useState(null);
  const [trip, setTrip] = useState(null); // { way, t0 }
  const [clock, setClock] = useState(0);

  const fits = (w) => w.from <= now && (sea ? w.water : w.land);
  const chosen = WAYS.find(w => w.id === pick);
  // Check judges the choice: a way people had then that can make this trip by the day it must arrive.
  const goal = !!chosen && fits(chosen) && chosen.days <= limit;

  const choose = (w) => {
    if (w.from > now) { playSound('bonk', { loud: 0.3 }); return; }
    setPick(w.id); setTrip(null); playSound('click', { loud: 0.3 });
  };
  const go = () => {
    if (!chosen) return;
    setTrip({ way: chosen.id, t0: Date.now() }); playSound('whoosh', { loud: 0.4 });
  };
  // The trip plays out over at most three seconds; the counter counts the days it takes.
  const RUN = (w) => Math.min(3000, 600 + w.days * 240);
  useEffect(() => {
    if (!trip) return undefined;
    const t = setInterval(() => setClock(Date.now()), 60);
    return () => clearInterval(t);
  }, [trip]);
  const tw = trip && WAYS.find(w => w.id === trip.way);
  const f = tw ? Math.min(1, (clock - trip.t0) / RUN(tw)) : 0;
  // A way that cannot cross the sea (or a ship on dry land) stops at the shore.
  const blocked = tw && !(sea ? tw.water : tw.land);
  const reach = blocked ? (tw.water ? 0.04 : 0.2) : 1;
  const along = Math.min(f, reach);
  const daysGone = tw ? (blocked ? Math.ceil(tw.days * along) : tw.days * f) : 0;
  const arrived = tw && !blocked && f >= 1;

  useEffect(() => {
    lumina.goal(goal);
    lumina.scene({
      time: { 'long-ago': 'long ago, before ships crossed the sea', ships: 'long ago, when there were sailing ships', trains: 'when trains came', today: 'today' }[era],
      between: sea ? 'a sea between the two towns' : 'land between the two towns',
      waysPeopleHadThen: WAYS.filter(w => w.from <= now).map(w => w.word).join(', '),
      notInventedYet: WAYS.filter(w => w.from > now).map(w => w.word).join(', ') || 'none',
      mustArriveBy: `day ${limit}`,
      picked: chosen ? chosen.word : 'nothing yet',
      letter: !tw ? 'not sent yet' : blocked && f >= reach ? `the ${tw.word} stopped at the ${tw.water ? 'land' : 'sea'}` : arrived ? `arrived after ${tw.days < 1 ? 'less than a day' : tw.days + ' days'}` : 'on its way',
    });
  }, [goal, pick, arrived, blocked && f >= reach]);

  // The map: a town on each side, a road (or the sea) between.
  const A = { x: 96, y: 222 }, B = { x: 584, y: 222 };
  const at = (k) => ({ x: A.x + (B.x - A.x) * k, y: A.y - Math.sin(k * Math.PI) * 30 });
  const p = at(along);
  const card = (w, i) => {
    const later = w.from > now, sel = pick === w.id;
    const x = 34 + i * 126, y = 336;
    return <g key={w.id} id={w.id} onClick={() => choose(w)} style={{ cursor: later ? 'default' : 'pointer' }} aria-label={w.word} opacity={later ? 0.4 : 1}>
      <rect x={x} y={y} width="110" height="104" rx="16" fill={sel ? '#1e3a8a' : '#0f2547'} stroke={sel ? '#fde68a' : '#7dd3fc'} strokeWidth={sel ? 4 : 2} strokeDasharray={later ? '6 5' : 'none'} />
      <Drawn x={x + 55} y={y + 46} textAnchor="middle" dominantBaseline="middle" fontSize={52}>{w.emoji}</Drawn>
      <text x={x + 55} y={y + 90} textAnchor="middle" fontSize="17" fill="#e2e8f0" fontWeight="600">{later ? 'not yet' : w.word}</text>
    </g>;
  };
  const dayShown = Math.min(Math.round(daysGone * 10) / 10, 99);

  return (
    <Panel title="Get the Letter There" caption="Tap a way to send the letter, then tap Go.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <style>{`.ltBob{animation:ltBob .5s ease-in-out infinite alternate}@keyframes ltBob{to{transform:translateY(-4px)}}
.ltWave{animation:ltWave 3s ease-in-out infinite alternate}@keyframes ltWave{to{transform:translateX(10px)}}`}</style>
        <Art.Scene w={W} h={300} place="meadow" ground={190} sun clouds={2} decor={false} life={false}>
          <g style={{ pointerEvents: 'none' }}>
            {sea && <g>
              <path d="M 200 186 C 230 220 220 270 250 300 H 430 C 460 270 450 220 480 186 Z" fill="#1d4ed8" stroke="#7dd3fc" strokeWidth="2" />
              {[214, 240, 266].map((y, k) => <path key={y} className="ltWave" d={`M ${250 + k * 6} ${y} q 12 -6 24 0 t 24 0 M ${340 - k * 4} ${y + 10} q 12 -6 24 0 t 24 0`} stroke="#bfdbfe" strokeWidth="2" fill="none" />)}
            </g>}
            {!sea && <path d={`M ${A.x} 250 C 250 230 430 270 ${B.x} 250`} stroke="#d6b98c" strokeWidth="16" fill="none" strokeLinecap="round" opacity="0.8" />}
            <Drawn x={A.x} y={A.y} textAnchor="middle" dominantBaseline="middle" fontSize={86}>🏠</Drawn>
            <Drawn thing="post-office" x={B.x} y={B.y - 6} textAnchor="middle" dominantBaseline="middle" fontSize={96} />
          </g>
        </Art.Scene>
        {/* the calendar: the day the letter must arrive by, and the days gone */}
        <g style={{ pointerEvents: 'none' }}>
          <rect x="225" y="14" width="230" height="62" rx="12" fill="#0b1730" stroke="#fde68a" strokeWidth="2" />
          <text x="340" y="38" textAnchor="middle" fontSize="16" fill="#fde68a" fontWeight="700">{`Must get there by day ${limit}`}</text>
          <text x="340" y="64" textAnchor="middle" fontSize="18" fill="#f8fafc" fontWeight="700">{tw && dayShown > 0 && dayShown < 1 ? 'Less than a day' : `Day ${tw ? Math.ceil(dayShown) : 0}`}</text>
        </g>
        {/* the letter on its way */}
        {tw && <g transform={`translate(${p.x} ${tw.id === 'plane' ? 120 - Math.sin(along * Math.PI) * 30 : 236})`} style={{ pointerEvents: 'none' }}>
          <g className="ltBob"><g transform={tw.id === 'walk' ? '' : 'scale(-1 1)'}><Drawn x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize={56}>{tw.emoji}</Drawn></g>
          <Drawn x={22} y={-30} textAnchor="middle" dominantBaseline="middle" fontSize={30}>✉️</Drawn></g>
        </g>}
        {!tw && <g style={{ pointerEvents: 'none' }}><Drawn x={A.x + 52} y={A.y - 40} textAnchor="middle" dominantBaseline="middle" fontSize={34}>✉️</Drawn></g>}
        <rect x="0" y="300" width={W} height={H - 300} fill="#0a1428" />
        {WAYS.map(card)}
        <g id="go" onClick={go} style={{ cursor: chosen ? 'pointer' : 'default' }} opacity={chosen ? 1 : 0.4} aria-label="Go">
          <rect x="592" y="18" width="72" height="56" rx="14" fill="#0369a1" stroke="#7dd3fc" strokeWidth="2" />
          <text x="628" y="53" textAnchor="middle" fontSize="20" fill="#f8fafc" fontWeight="700">Go</text>
        </g>
      </svg>
    </Panel>
  );
}
