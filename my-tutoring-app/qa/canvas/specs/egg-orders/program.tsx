function Display({ params, lumina }) {
  // 'pack': read the order slip and load the van. 'pick': the van is loaded; choose its slip.
  const mode = params?.mode ?? 'pack';
  const order = params?.order ?? 14;
  // A second slip beside the first, to compare two orders (never packed).
  const also = params?.also ?? null;
  // The slip also shows its eggs as a picture: full rows of ten, then the loose ones.
  const showPicture = params?.showPicture ?? false;
  // Each carton is drawn open, with its ten eggs in view.
  const openCartons = params?.openCartons ?? false;
  const loaded = params?.load ?? { cartons: 2, eggs: 6 };
  const slips = params?.slips ?? [26, 62, 8, 206];

  const CARTONS = 6, EGGS = 9;
  const [vanCartons, setVanCartons] = useState([]);
  const [vanEggs, setVanEggs] = useState([]);
  const [picked, setPicked] = useState(null);

  const loadValue = loaded.cartons * 10 + loaded.eggs;

  useEffect(() => {
    if (mode === 'pick') {
      lumina.goal(picked === loadValue);
      lumina.scene({ vanHolds: { cartonsOfTen: loaded.cartons, looseEggs: loaded.eggs }, cartonsAreOpen: openCartons, slipsToPickFrom: slips, slipPicked: picked === null ? 'none yet' : picked });
      // The number on the right slip. Each wrong slip is what one wrong rule gives.
      const why = (n) => (n === loaded.eggs * 10 + loaded.cartons ? 'read the loose eggs as the tens'
        : n === loaded.cartons + loaded.eggs ? 'added the cartons and the loose eggs' : 'wrote the two counts side by side as hundreds and ones');
      lumina.answer(loadValue, slips.filter((n) => n !== loadValue).slice(0, 3).map((n) => ({ says: n, because: why(n) })));
      return;
    }
    lumina.goal(vanCartons.length * 10 + vanEggs.length === order);
    lumina.scene({
      orderSlip: order,
      ...(also !== null ? { secondSlip: also } : {}),
      slipShowsAPictureOfTheEggs: showPicture,
      cartonsOfTenInVan: vanCartons.length,
      looseEggsInVan: vanEggs.length,
      cartonsOfTenOnShelf: CARTONS - vanCartons.length,
      looseEggsOnShelf: EGGS - vanEggs.length,
    });
  }, [vanCartons, vanEggs, picked]);

  const toggle = (list, set, i) => set(list.includes(i) ? list.filter((x) => x !== i) : list.concat(i));

  const egg = (cx, cy, r, key) => <g key={key}><ellipse cx={cx} cy={cy} rx={r} ry={r * 1.28} fill="#f3dfb4" stroke="#fff7e0" strokeWidth="1.5" /><ellipse cx={cx} cy={cy} rx={r} ry={r * 1.28} fill={Art.fill.sheen} /></g>;

  // A carton of ten at (x, y), 84 by 44: closed with its count on the lid, or open with the ten eggs in view.
  const carton = (x, y) => (
    <g>
      <rect x={x} y={y} width="84" height="44" rx="8" fill="#7c8597" stroke="#cbd5e1" strokeWidth="2" />
      <path d={`M${x + 5} ${y + 11} H${x + 79}`} stroke="#e2e8f0" strokeWidth="1.5" opacity="0.6" />
      {openCartons
        ? Array.from({ length: 10 }, (_, k) => egg(x + 10 + (k % 5) * 16, y + 12 + Math.floor(k / 5) * 20, 5.5, k))
        : <text x={x + 42} y={y + 23} textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="800" fill="#1c1917">10</text>}
    </g>
  );

  const slip = (x, n, id) => (
    <g id={id}>
      <rect x={x} y="16" width="170" height="150" rx="12" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
      <text x={x + 85} y="46" textAnchor="middle" fontSize="15" fill="#475569">ORDER</text>
      <text x={x + 85} y="108" textAnchor="middle" dominantBaseline="middle" fontSize="60" fontWeight="800" fill="#0f172a">{n}</text>
    </g>
  );

  const picture = (n) => {
    const tens = Math.floor(n / 10), ones = n % 10;
    return (
      <g id="slip-picture">
        <rect x="210" y="16" width="446" height="150" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {Array.from({ length: tens }, (_, t) => (
          <g key={t}>{Array.from({ length: 10 }, (_, k) => egg(232 + (t % 2) * 212 + k * 19, 44 + Math.floor(t / 2) * 34, 7, k))}</g>
        ))}
        {Array.from({ length: ones }, (_, k) => egg(232 + k * 19, 44 + Math.ceil(tens / 2) * 34, 7, 'o' + k))}
      </g>
    );
  };

  const shelfCarton = (i) => {
    const x = 40 + (i % 3) * 94, y = 214 + Math.floor(i / 3) * 54;
    if (vanCartons.includes(i)) return <rect key={i} x={x} y={y} width="84" height="44" rx="8" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="6 5" />;
    return <g key={i} id={'carton-' + i} onClick={() => toggle(vanCartons, setVanCartons, i)} style={{ cursor: 'pointer' }}>{carton(x, y)}</g>;
  };
  const shelfEgg = (i) => {
    const cx = 64 + (i % 5) * 54, cy = 356 + Math.floor(i / 5) * 54;
    if (vanEggs.includes(i)) return <ellipse key={i} cx={cx} cy={cy} rx="14" ry="18" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="6 5" />;
    return (
      <g key={i} id={'egg-' + i} onClick={() => toggle(vanEggs, setVanEggs, i)} style={{ cursor: 'pointer' }}>
        <rect x={cx - 24} y={cy - 24} width="48" height="48" fill="transparent" />
        {egg(cx, cy, 14, 'e')}
      </g>
    );
  };

  const vanCartonAt = (j) => ({ x: 366 + (j % 3) * 92, y: 228 + Math.floor(j / 3) * 54 });
  const vanEggAt = (j) => ({ cx: 392 + (j % 5) * 54, cy: 352 + Math.floor(j / 5) * 42 });

  return (
    <Panel title="Egg Orders" caption={mode === 'pick' ? 'Tap the slip that goes with this van. Tap it again to put it back.' : 'Tap a carton or an egg to put it in the van. Tap it in the van to take it back.'}>
      <svg viewBox="0 0 680 480" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="480" fill="#0f172a" /><Art.Defs />

        {mode === 'pick' ? (
          <g id="slip-place" onClick={() => setPicked(null)} style={{ cursor: picked !== null ? 'pointer' : 'default' }}>
            <rect x="24" y="16" width="170" height="150" rx="12" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
            {picked !== null ? slip(24, picked, 'slip-chosen') : <text x="109" y="96" textAnchor="middle" dominantBaseline="middle" fontSize="15" fill="#94a3b8">the slip goes here</text>}
          </g>
        ) : (
          <g>
            {slip(24, order, 'order-slip')}
            {also !== null ? slip(210, also, 'second-slip') : null}
            {showPicture && also === null ? picture(order) : null}
          </g>
        )}

        <rect x="24" y="180" width="300" height="284" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {mode === 'pick' ? (
          <g>
            <text x="40" y="204" fontSize="15" fill="#cbd5e1">order slips</text>
            {slips.map((n, s) => {
              const x = 40 + (s % 2) * 142, y = 220 + Math.floor(s / 2) * 104;
              return (
                picked === n
                  ? <rect key={n} x={x} y={y} width="126" height="88" rx="12" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="6 5" />
                  : (
                    <g key={n} id={'slip-' + n} onClick={() => setPicked(n)} style={{ cursor: 'pointer' }}>
                      <rect x={x} y={y} width="126" height="88" rx="12" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
                      <text x={x + 63} y={y + 46} textAnchor="middle" dominantBaseline="middle" fontSize="38" fontWeight="800" fill="#0f172a">{n}</text>
                    </g>
                  )
              );
            })}
          </g>
        ) : (
          <g>
            <text x="40" y="204" fontSize="15" fill="#cbd5e1">shelf</text>
            {Array.from({ length: CARTONS }, (_, i) => shelfCarton(i))}
            {Array.from({ length: EGGS }, (_, i) => shelfEgg(i))}
          </g>
        )}

        <g id="van">
          <rect x="340" y="180" width="316" height="284" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <text x="356" y="204" fontSize="15" fill="#cbd5e1">van</text>
          <rect x="354" y="214" width="288" height="206" rx="12" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
          <circle cx="400" cy="440" r="15" fill="#0b1120" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="596" cy="440" r="15" fill="#0b1120" stroke="#94a3b8" strokeWidth="3" />
          {mode === 'pick' ? (
            <g>
              {Array.from({ length: loaded.cartons }, (_, j) => { const p = vanCartonAt(j); return <g key={j}>{carton(p.x, p.y)}</g>; })}
              {Array.from({ length: loaded.eggs }, (_, j) => { const p = vanEggAt(j); return egg(p.cx, p.cy, 14, 'v' + j); })}
            </g>
          ) : (
            <g>
              {vanCartons.map((i, j) => { const p = vanCartonAt(j); return <g key={i} id={'carton-' + i} onClick={() => toggle(vanCartons, setVanCartons, i)} style={{ cursor: 'pointer' }}>{carton(p.x, p.y)}</g>; })}
              {vanEggs.map((i, j) => { const p = vanEggAt(j); return (
                <g key={i} id={'egg-' + i} onClick={() => toggle(vanEggs, setVanEggs, i)} style={{ cursor: 'pointer' }}>
                  <rect x={p.cx - 24} y={p.cy - 22} width="48" height="44" fill="transparent" />
                  {egg(p.cx, p.cy, 14, 'e')}
                </g>); })}
            </g>
          )}
        </g>
      </svg>
    </Panel>
  );
}
