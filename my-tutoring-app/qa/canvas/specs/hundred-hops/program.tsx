// Hundred hops (2.NBT.B.8: 10 or 100 more or less than a three-digit number). A number line with a tick at every ten
// and a number under every hundred, a frog on its start number, and four hop cards below it that stay in one place:
// "100 less", "10 less", "10 more", "100 more" (the words of the ask), the two "less" cards on the left and the two
// "more" cards on the right. Tapping a card makes the frog hop that far. Each hop leaves an arc labelled +10, -10, +100
// or -100 (cyan for a ten, indigo for a hundred, like the small arc on its card) and, when params.trail is on, the
// number the frog landed on is written under the line where it landed. A hop straight back over the last hop takes
// that hop away. Nothing says whether the frog is on the right number.
// params.start: the frog's start. params.change: the asked change (+30, -200), read only for the said answer.
// params.lo: the first number on the line (the line shows 256). params.labels: numbers under the hundreds.
// params.trail: write each landing number as the frog reaches it.
function Display({ params, lumina }) {
  const start = Number(params.start) || 450;
  const change = Number(params.change) || 100;
  const lo = Number(params.lo) || Math.floor(start / 100) * 100 - 100;
  const labels = params.labels !== false;
  const trail = params.trail !== false;
  const SPAN = 256, hi = lo + SPAN;
  const [hops, setHops] = useState([]);
  const target = start + change;
  const pos = hops.reduce((a, d) => a + d, start);

  useEffect(() => {
    const dir = change < 0 ? -1 : 1, place = Math.abs(change) % 100 === 0 ? 100 : 10, k = Math.abs(change) / place;
    const kept = Math.floor(start / 100) * 100 + (((target % 100) + 100) % 100);
    const crosses = place === 10 && Math.floor(target / 100) !== Math.floor(start / 100);
    const misrules = [
      { says: crosses ? kept : target, because: 'kept the hundreds digit the same when the tens went past ' + (dir > 0 ? '9' : '0') },
      place === 10
        ? { says: start + dir * k * 100, because: 'changed the hundreds digit instead of the tens digit' }
        : { says: start + dir * k * 10, because: 'changed the tens digit instead of the hundreds digit' },
      { says: start + dir * k, because: 'changed the ones digit' },
    ].filter((m, i, all) => m.says !== target && m.says > 0 && m.says < 1000 && all.findIndex(o => o.says === m.says) === i);
    lumina.answer(target, misrules);
  }, []);

  // Every number the frog has stood on, in order: the start, then each landing.
  const stops = hops.reduce((a, d) => [...a, a[a.length - 1] + d], [start]);

  useEffect(() => {
    lumina.goal(pos === target);
    const count = d => hops.filter(h => h === d).length;
    lumina.scene({
      numberOnTheStartSign: start,
      hopsOfTenMore: count(10), hopsOfTenLess: count(-10), hopsOfHundredMore: count(100), hopsOfHundredLess: count(-100),
      frogIsOnItsStart: pos === start,
      ...(trail ? { landingNumbersWritten: stops.slice(1).join(', ') || 'none yet' } : {}),
      landingNumbersUnderTheLine: trail ? 'written' : 'not written',
      numbersUnderTheHundreds: labels ? 'shown' : 'hidden',
    });
  }, [hops]);

  const legal = d => pos + d >= lo && pos + d <= hi;
  const hop = d => {
    if (!legal(d)) return;
    setHops(h => (h.length && h[h.length - 1] === -d ? h.slice(0, -1) : [...h, d]));
  };

  const X = v => 20 + (v - lo) * 2.5, Y = 160;
  const ticks = [];
  for (let v = Math.ceil(lo / 10) * 10; v <= hi; v += 10) ticks.push(v);
  const CYAN = '#22d3ee', INDIGO = '#818cf8', AMBER = '#fbbf24';

  // Ten arcs alternate their label height so +10 +10 +10 side by side stay apart.
  const arcs = () => stops.slice(1).map((b0, i) => {
    const a0 = stops[i], d = b0 - a0, big = Math.abs(d) === 100;
    const a = X(a0), b = X(b0), lift = big ? 200 : 120, colour = big ? INDIGO : CYAN;
    return (
      <g key={i} style={{ pointerEvents: 'none' }}>
        <path d={'M ' + a + ' ' + (Y - 4) + ' Q ' + (a + b) / 2 + ' ' + (Y - lift) + ' ' + b + ' ' + (Y - 4)} fill="none" stroke={colour} strokeWidth="3.5" strokeLinecap="round" />
        <text x={(a + b) / 2} y={Y - lift / 2 - 10 - (big ? 0 : (i % 2) * 18)} textAnchor="middle" fontSize={big ? 18 : 15} fontWeight="700" fill={colour}>{(d > 0 ? '+' : '−') + Math.abs(d)}</text>
      </g>
    );
  });

  // The landing numbers, written under the line where each was reached, in two rows so tens 25px apart never overlap.
  const tag = (v, i) => {
    const now = i === stops.length - 1, first = i === 0;
    if (!first && !trail) return null;
    const y = Y + (labels ? 54 : 34) + (i % 2) * 26, colour = first ? CYAN : now ? AMBER : '#94a3b8';
    return (
      <g key={'t' + i} style={{ pointerEvents: 'none' }}>
        <line x1={X(v)} x2={X(v)} y1={Y + 8} y2={y - 13} stroke={colour} strokeWidth="1.5" strokeDasharray={first || now ? '' : '3 3'} />
        <text x={X(v)} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="17" fontWeight="700" fill={first || now ? colour : '#cbd5e1'}>{v}</text>
      </g>
    );
  };

  // A hop card: a raised card with a small arc in its hop's colour, so the card matches the arcs it draws on the line.
  const pad = (d, id, x) => {
    const big = Math.abs(d) === 100, colour = big ? INDIGO : CYAN, can = legal(d), w = 140, h = 58, y = 276;
    const ax = x + w / 2, aw = big ? 22 : 13;
    return (
      <g key={id} id={id} onPointerDown={() => hop(d)} style={{ cursor: can ? 'pointer' : 'default', opacity: can ? 1 : 0.35 }}>
        <rect x={x} y={y} width={w} height={h} rx="12" fill="#334155" stroke="#64748b" strokeWidth="2" />
        <path d={'M ' + (ax - aw) + ' ' + (y + 18) + ' Q ' + ax + ' ' + (y + 18 - (big ? 20 : 13)) + ' ' + (ax + aw) + ' ' + (y + 18)} fill="none" stroke={colour} strokeWidth="3" strokeLinecap="round" />
        <text x={ax} y={y + 40} textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="700" fill="#e2e8f0" style={{ pointerEvents: 'none' }}>{Math.abs(d) + (d > 0 ? ' more' : ' less')}</text>
      </g>
    );
  };

  return (
    <Panel title="Frog Hops" caption="Tap a hop card to make the frog hop.">
      <svg viewBox="0 0 680 350" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="350" fill="#0f172a" />
        <line x1="12" x2="668" y1={Y} y2={Y} stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
        {ticks.map(v => {
          const h = v % 100 === 0, m = v % 50 === 0;
          return (
            <g key={v}>
              <line x1={X(v)} x2={X(v)} y1={Y - (h ? 12 : m ? 9 : 6)} y2={Y + (h ? 12 : m ? 9 : 6)} stroke={h ? '#e2e8f0' : '#94a3b8'} strokeWidth={h ? 3 : 1.5} />
              {h && labels && <text x={X(v)} y={Y + 32} textAnchor="middle" fontSize="18" fontWeight="700" fill="#e2e8f0">{v}</text>}
            </g>
          );
        })}
        <circle cx={X(start)} cy={Y} r="6" fill={CYAN} />
        {arcs()}
        {stops.map(tag)}
        {pad(-100, 'hop-b100', 24)}
        {pad(-10, 'hop-b10', 176)}
        {pad(10, 'hop-f10', 364)}
        {pad(100, 'hop-f100', 516)}
        <g style={{ pointerEvents: 'none', transform: 'translateX(' + X(pos) + 'px)', transition: 'transform 0.25s ease-out' }}>
          <circle cx={0} cy={Y} r="5" fill={AMBER} />
          <Drawn x={0} y={Y - 24} textAnchor="middle" dominantBaseline="middle" fontSize="50" lift>🐸</Drawn>
        </g>
      </svg>
    </Panel>
  );
}
