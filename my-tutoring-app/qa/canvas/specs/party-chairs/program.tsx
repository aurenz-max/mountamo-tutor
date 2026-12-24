function Display({ params, lumina }) {
  const tables = Array.isArray(params?.tables) && params.tables.length ? params.tables : [{ guests: 10, chairs: 6 }];
  // How the chairs already at the table are drawn: 'rows' (a seat outline for every guest, in rows of five),
  // 'round' (a seat outline for every guest, around a round table), 'none' (the chairs in a loose group, no seats).
  const layout = params?.layout ?? 'rows';
  // The chairs at the table are behind a curtain marked with their number.
  const hidden = params?.hidden ?? false;

  const STACK = 10, CART = 10;
  // Each chair on the cart, in the order it was put there: 'stack', or the index of the table it was taken from.
  const [moves, setMoves] = useState([]);

  const fromStack = moves.filter((m) => m === 'stack').length;
  const takenAt = (i) => moves.filter((m) => m === i).length;
  const taken = moves.length - fromStack;

  const guests = tables.reduce((s, t) => s + t.guests, 0);
  const chairs = tables.reduce((s, t) => s + t.chairs, 0);
  const missing = Math.abs(guests - chairs);

  useEffect(() => {
    // The cart brings what came from the stack and takes away what came from a table.
    lumina.goal(chairs + fromStack - taken === guests);
    lumina.scene({
      tables: tables.map((t, i) => ({
        guests: t.guests,
        chairsAtTable: hidden ? 'behind a curtain marked ' + t.chairs : t.chairs - takenAt(i),
        aSeatIsDrawnForEachGuest: !hidden && layout !== 'none',
      })),
      chairsOnCartFromTheStack: fromStack,
      chairsOnCartTakenFromATable: taken,
      chairsLeftInTheStack: STACK - fromStack,
      canBeTappedNow: taken > 0 ? 'chairs at a table, or the cart to put one back' : fromStack > 0 ? 'the stack, or the cart to put one back' : hidden ? 'the stack' : 'the stack or chairs at a table',
    });
    // The one number the cart needs. Each wrong value is what one wrong rule gives.
    const wrong = [
      tables.length > 1 ? { says: Math.abs(tables[0].guests - tables[0].chairs), because: 'loaded the chairs for one table only' } : null,
      { says: guests, because: 'loaded one chair for every guest and did not count the chairs already at the table' },
      { says: chairs, because: hidden ? 'copied the number on the curtain' : 'said how many chairs are already at the table' },
    ].filter((m, i, all) => m && m.says !== missing && all.findIndex((x) => x && x.says === m.says) === i).slice(0, 3);
    // With too many chairs the number alone does not say which way they go ("three" is also what a child who brings
    // three more would say), so no said answer is reported: Check judges the cart.
    if (chairs <= guests) lumina.answer(missing, wrong);
  }, [moves]);

  // The cart holds chairs to bring or chairs to take away, never both. While it holds one kind, the other source is
  // dimmed and a tap on it does nothing; the child empties the cart by tapping it.
  const add = (from) => setMoves((m) => (m.length >= CART || m.some((x) => (from === 'stack') !== (x === 'stack')) ? m : m.concat([from])));
  const putBack = () => setMoves((m) => m.slice(0, -1));

  const W = tables.length === 1 ? 632 : 308;
  const cardX = (i) => 24 + i * (W + 16);

  const chair = (x, y, key) => <Drawn key={key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="38" lift>🪑</Drawn>;

  // A chair at a table. It is dimmed while the cart holds chairs from the stack, when a tap cannot take it.
  const dimT = fromStack > 0 ? 0.4 : 1;
  const tchair = (x, y, key) => <g key={key} opacity={dimT}>{chair(x, y, key)}</g>;

  const seatsInRows = (t, now, x0) => {
    const at = (k) => ({ x: x0 + 38 + (k % 5) * 46, y: 132 + Math.floor(k / 5) * 46 });
    const extra = Math.max(0, now - t.guests);
    return (
      <g>
        {Array.from({ length: t.guests }, (_, k) => {
          const p = at(k);
          return (
            <g key={k}>
              <rect x={p.x - 20} y={p.y - 20} width="40" height="40" rx="8" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
              {k < now ? tchair(p.x, p.y, 'c' + k) : null}
            </g>
          );
        })}
        {Array.from({ length: extra }, (_, k) => tchair(x0 + 300 + (k % 3) * 44, 132 + Math.floor(k / 3) * 46, 'x' + k))}
      </g>
    );
  };

  const seatsRound = (t, now, x0) => {
    const cx = x0 + W / 2, cy = 172, r = 62;
    return (
      <g>
        <circle cx={cx} cy={cy} r="30" fill={Art.fill.wood} stroke="#fdba74" strokeWidth="2" />
        {Array.from({ length: t.guests }, (_, k) => {
          const a = (-90 + (k * 360) / t.guests) * (Math.PI / 180);
          const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
          return (
            <g key={k}>
              <circle cx={x} cy={y} r="20" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
              {k < now ? tchair(x, y, 'c' + k) : null}
            </g>
          );
        })}
      </g>
    );
  };

  // In a half-width card the table sits under the chairs, so it never covers one.
  const tableTop = (x0) => <rect x={W < 400 ? x0 + (W - 120) / 2 : x0 + W - 150} y={W < 400 ? 186 : 136} width="120" height={W < 400 ? 56 : 74} rx="12" fill={Art.fill.wood} stroke="#fdba74" strokeWidth="2" />;

  const looseChairs = (now, x0) => (
    <g>
      {Array.from({ length: now }, (_, k) => tchair(x0 + 44 + (k % 4) * 50 + (Math.floor(k / 4) % 2) * 20, 126 + Math.floor(k / 4) * 44, 'c' + k))}
    </g>
  );

  const curtain = (t, x0) => (
    <g>
      <rect x={x0 + 24} y="104" width="170" height="130" rx="10" fill="#881337" stroke="#fda4af" strokeWidth="2" />
      {[0, 1, 2, 3].map((k) => <line key={k} x1={x0 + 58 + k * 34} y1="108" x2={x0 + 58 + k * 34} y2="230" stroke="#be123c" strokeWidth="3" />)}
      <rect x={x0 + 64} y="140" width="90" height="56" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" />
      <text x={x0 + 90} y="170" textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="800" fill="#e2e8f0">{t.chairs}</text>
      <Drawn x={x0 + 128} y="170" textAnchor="middle" dominantBaseline="middle" fontSize="38" lift>🪑</Drawn>
    </g>
  );

  const table = (t, i) => {
    const x0 = cardX(i), now = t.chairs - takenAt(i);
    const step = Math.min(34, (W - 48) / t.guests);
    return (
      <g key={i} id={'table-' + i}>
        <rect x={x0} y="16" width={W} height="238" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x={x0 + 16} y="42" fontSize="18" fontWeight="700" fill="#e2e8f0">{t.guests}</text>
        <text x={x0 + 16 + (t.guests > 9 ? 28 : 18)} y="42" fontSize="15" fill="#cbd5e1">guests</text>
        {Array.from({ length: t.guests }, (_, k) => <Drawn key={k} x={x0 + 32 + k * step} y="72" textAnchor="middle" dominantBaseline="middle" fontSize="38">🧒</Drawn>)}
        {layout === 'none' || hidden ? tableTop(x0) : null}
        {hidden ? curtain(t, x0) : (
          // The chairs at this table: a tap puts one on the cart.
          <g id={'chairs-' + i} onClick={() => { if (now > 0) add(i); }} style={{ cursor: now > 0 && !fromStack ? 'pointer' : 'default' }}>
            <rect x={x0 + 10} y="98" width={W < 400 ? W - 20 : 440} height={W < 400 ? 82 : 148} rx="12" fill="transparent" stroke="#64748b" strokeWidth="2" strokeOpacity={dimT} />
            {layout === 'round' ? seatsRound(t, now, x0) : layout === 'none' ? looseChairs(now, x0) : seatsInRows(t, now, x0)}
          </g>
        )}
      </g>
    );
  };

  return (
    <Panel title="Party Chairs" caption="Tap a chair in the stack or at a table to put it on the cart. Tap the cart to put one back.">
      <svg viewBox="0 0 680 430" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="430" fill="#0f172a" /><Art.Defs />
        {tables.map(table)}

        <g id="cart" onClick={putBack} style={{ cursor: moves.length ? 'pointer' : 'default' }}>
          <rect x="24" y="274" width="250" height="120" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <circle cx="74" cy="400" r="13" fill="#0b1120" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="224" cy="400" r="13" fill="#0b1120" stroke="#94a3b8" strokeWidth="3" />
          {moves.map((_, k) => chair(62 + (k % 5) * 44, 312 + Math.floor(k / 5) * 44, 'l' + k))}
          {moves.length === 0 ? <text x="149" y="334" textAnchor="middle" dominantBaseline="middle" fontSize="15" fill="#94a3b8">chair cart</text> : null}
        </g>

        <g id="chair-stack" onClick={() => { if (fromStack < STACK) add('stack'); }} opacity={taken > 0 ? 0.4 : 1} style={{ cursor: taken > 0 ? 'default' : 'pointer' }}>
          <rect x="296" y="274" width="360" height="120" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
          <text x="312" y="298" fontSize="15" fill="#cbd5e1">stack of chairs</text>
          {Array.from({ length: STACK - fromStack }, (_, k) => chair(336 + (k % 5) * 44 + Math.floor(k / 5) * 22, 326 + Math.floor(k / 5) * 38, 's' + k))}
        </g>
      </svg>
    </Panel>
  );
}
