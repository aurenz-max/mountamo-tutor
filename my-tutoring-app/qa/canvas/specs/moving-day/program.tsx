function Display({ params, lumina }) {
  // Gaps along the back wall of the new room; furniture in the hall. Tap a measuring lane to lay a unit end to end.
  // Drag a piece into a gap to move it there, or back out to the hall. With `split`, the room and the hall are two
  // places the child walks between, so a gap and a piece are never on screen together: the units laid along the gap
  // (shown small on the gap's door tile in the hall) are the only way to compare them.
  const gaps = params?.gaps ?? [{ len: 6 }];
  const pieces = params?.pieces ?? [{ name: 'bench', emoji: '🪑', len: 5, standing: false }, { name: 'sofa', emoji: '🛋️', len: 7, standing: false }];
  const unit = params?.unit ?? 1; // 1: a cube; 2: a long block worth 2 cubes
  const exact = params?.exact ?? false;
  const split = params?.split ?? false;

  // One length unit is as wide as the furniture in the hall and the gaps along the wall leave room for.
  const lying = pieces.filter((p) => !p.standing), standing = pieces.filter((p) => p.standing);
  const SW = 64, SL = 42; // a standing piece's width, and its lane's
  const U = Math.floor(Math.min(38,
    lying.length ? (640 - standing.length * (SW + SL) - 28 * (pieces.length - 1)) / lying.reduce((s, p) => s + p.len + 1, 0) : 38,
    standing.length ? 206 / Math.max(...standing.map((p) => p.len)) : 38,
    (640 - 26 * (gaps.length + 1)) / gaps.reduce((s, g) => s + (g.card ? 0 : g.len), 0.1)));
  const LT = 34; // how thick a measuring lane is
  const maxLen = Math.max(...gaps.map((g) => g.len), ...pieces.map((p) => p.len));
  const capOf = Math.ceil((maxLen + 2) / unit);

  const [laid, setLaid] = useState(() => (params?.gapsMeasured ? Object.fromEntries(gaps.map((g, j) => ['gap-' + j, Math.ceil(g.len / unit)])) : {}));
  const [where, setWhere] = useState(() => pieces.map(() => null));
  const [held, setHeld] = useState(null);
  const [place, setPlace] = useState('room');
  const showRoom = !split || place === 'room';
  const showHall = !split || place === 'hall';
  const svgRef = useRef(null);

  const unitWord = unit === 2 ? 'long blocks' : 'cubes';
  const count = (key) => laid[key] ?? 0;

  useEffect(() => {
    const load = gaps.map((g, j) => pieces.reduce((s, p, i) => (where[i] === j ? s + p.len : s), 0));
    const within = load.every((l, j) => l <= gaps[j].len);
    const full = exact
      ? load.every((l, j) => l === gaps[j].len)
      : pieces.every((p, i) => where[i] !== null || gaps.every((g, j) => p.len > g.len - load[j]));
    lumina.goal(within && full && where.some((w) => w !== null));
    lumina.scene({
      ...(split ? { childIsIn: place === 'room' ? 'the new room (the hall furniture is out of sight)' : 'the hall (the gaps are out of sight; each gap door shows the units laid along it)' } : {}),
      measuringWith: unitWord,
      gaps: gaps.map((g, j) => ({
        gap: j + 1,
        ...(g.card ? { cardSays: g.len + ' cubes long' } : { laidAlongIt: count('gap-' + j) + ' ' + unitWord }),
        holds: pieces.filter((_, i) => where[i] === j).map((p) => p.name),
      })),
      hall: pieces.map((p, i) => ({ piece: p.name, stands: p.standing ? 'on its end' : 'lying down', laidAlongIt: count('piece-' + i) + ' ' + unitWord, movedToGap: where[i] === null ? 'not moved' : where[i] + 1 })),
    });
  }, [laid, where, place]);

  const tapLane = (key, e) => { e.stopPropagation(); setLaid((l) => ({ ...l, [key]: Math.min(capOf, (l[key] ?? 0) + 1) })); };

  // Layout. Back wall on top with gaps between wall cupboards; the hall below.
  // When the child walks between the two places, the room has the whole picture and its gaps are taller.
  const roomOnly = split && place === 'room';
  const WALL_Y = roomOnly ? 76 : 58, GAP_H = roomOnly ? 146 : 78;
  const WALL_B = roomOnly ? 306 : split ? 164 : 190; // the foot of the wall
  const gapBoxes = [];
  {
    const widths = gaps.map((g) => (g.card ? 90 : g.len * U));
    const total = widths.reduce((a, b) => a + b, 0);
    const block = Math.max(24, Math.min(70, (640 - total) / (gaps.length + 1)));
    let x = 20 + (640 - total - block * (gaps.length + 1)) / 2 + block;
    widths.forEach((w, j) => { gapBoxes.push({ x, y: WALL_Y, w, h: GAP_H }); x += w + block; });
  }
  const tileBoxes = gaps.map((g, j) => ({ x: 36 + j * 150, y: 58, w: 132, h: 94 }));
  const dropBoxes = split && place === 'hall' ? tileBoxes : gapBoxes;
  const FLOOR = 404;
  const pieceBoxes = [];
  {
    const sizes = pieces.map((p) => (p.standing ? { w: SW, h: p.len * U, lane: SL } : { w: p.len * U, h: 86, lane: U }));
    const total = sizes.reduce((a, s) => a + s.w + s.lane, 0);
    const gapX = Math.min(56, (640 - total) / (pieces.length + 1));
    let x = 20 + (640 - total - gapX * (pieces.length - 1)) / 2;
    sizes.forEach((s, i) => {
      const y = pieces[i].standing ? FLOOR - s.h : FLOOR - LT - 90;
      pieceBoxes.push({ x, y, w: s.w, h: s.h, standing: pieces[i].standing });
      x += s.w + s.lane + gapX;
    });
  }

  const grab = (i, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setHeld({ i, x: p.x, y: p.y });
  };
  const move = (e) => { if (held) { const p = svgPoint(svgRef.current, e); setHeld({ ...held, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!held) return;
    const p = svgPoint(svgRef.current, e);
    const j = dropBoxes.findIndex((b) => p.x > b.x - 20 && p.x < b.x + b.w + 20 && p.y > b.y - 30 && p.y < b.y + b.h + 40);
    setWhere((w) => w.map((v, i) => (i === held.i ? (j >= 0 ? j : null) : v)));
    setHeld(null);
  };

  // A measuring lane: a dashed track as long as the thing beside it, with the units the child laid packed end to end
  // from its start. Units may run past its end, as a ruler laid too far would.
  const lane = (key, x, y, vertical, units) => {
    const n = count(key);
    const len = units * U;
    return (
      <g key={key}>
        <rect x={x} y={vertical ? y - len : y} width={vertical ? LT : len} height={vertical ? len : LT} rx="4" fill="#0b1222" stroke="#334155" strokeDasharray="5 5" pointerEvents="none" />
        <rect id={'lane-' + key} x={x} y={vertical ? y - len : y} width={vertical ? 44 : len} height={vertical ? len : 44} fill="transparent" onClick={(e) => tapLane(key, e)} style={{ cursor: 'pointer' }} />
        {Array.from({ length: n }, (_, k) => {
          const a = k * unit * U, b = unit * U - 2;
          return (
            <rect key={k} x={vertical ? x + 2 : x + a + 1} y={vertical ? y - a - b - 1 : y + 2} width={vertical ? LT - 4 : b} height={vertical ? b : LT - 4} rx="3"
              fill={unit === 2 ? '#f97316' : '#fbbf24'} stroke={unit === 2 ? '#ffd0a8' : '#fff0b8'} strokeWidth="1.5" pointerEvents="none" />
          );
        })}
        {n < capOf ? (() => {
          const a = n * unit * U, b = unit * U;
          return <rect id={'next-' + key} x={vertical ? x : x + a + b / 2 - 22} y={vertical ? y - a - b / 2 - 22 : y} width="44" height="44" fill="transparent" onClick={(e) => tapLane(key, e)} style={{ cursor: 'pointer' }} />;
        })() : null}
      </g>
    );
  };

  const chipFor = (i, x, y, s = 1) => (
    <g key={'chip' + i} id={'chip-' + i} onPointerDown={(e) => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
      <rect x={x - 22 * s} y={y - 22 * s} width={44 * s} height={44 * s} rx="10" fill="#334155" stroke="#94a3b8" />
      <Drawn x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" lift fontSize={34 * s}>{pieces[i].emoji}</Drawn>
    </g>
  );
  const button = (id, x, y, w, pic, label, go) => (
    <g id={id} onClick={(e) => { e.stopPropagation(); setPlace(go); }} style={{ cursor: 'pointer' }}>
      <rect x={x} y={y} width={w} height="52" rx="12" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
      <Drawn x={x + 26} y={y + 26} textAnchor="middle" dominantBaseline="middle" fontSize="32">{pic}</Drawn>
      <text x={x + w / 2 + 18} y={y + 27} textAnchor="middle" dominantBaseline="middle" fontSize="18" fontWeight="700" fill="#e2e8f0">{label}</text>
    </g>
  );

  return (
    <Panel title="Moving Day" caption={'Tap a dashed lane to lay ' + unitWord + ' along it. Drag furniture into a gap.'}>
      <svg ref={svgRef} viewBox="0 0 680 424" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="424" fill="#0f172a" />
        <rect x="12" y="12" width="656" height={WALL_B - 12} rx="10" fill="#1b2c4b" stroke="#7fa6dd" strokeWidth="1.5" /><path d={`M 13 ${WALL_B - 10} H 667`} stroke="#7fa6dd" strokeOpacity="0.5" strokeWidth="1.5" /><Art.Defs />
        {showRoom ? <Drawn x="36" y="37" textAnchor="middle" dominantBaseline="middle" fontSize="30">🏠</Drawn> : <Drawn x="36" y="37" textAnchor="middle" dominantBaseline="middle" fontSize="30">🚪</Drawn>}
        <text x="56" y="43" fontSize="18" fill="#cbd5e1">{showRoom ? 'new room, back wall' : 'doors to the gaps'}</text>
        {!showRoom ? tileBoxes.map((b, j) => {
          const inGap = pieces.map((_, i) => i).filter((i) => where[i] === j && !(held && held.i === i));
          const n = count('gap-' + j);
          return (
            <g key={'t' + j}>
              <rect id={'gap-' + j} x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill="#6b4425" stroke="#ffcf96" strokeWidth="2" />
              <text x={b.x + 10} y={b.y + 20} fontSize="16" fontWeight="700" fill="#fef3c7">gap {j + 1}</text>
              {Array.from({ length: n }, (_, k) => <rect key={k} x={b.x + 10 + (k % 10) * 11} y={b.y + 28 + Math.floor(k / 10) * 11} width="9" height="9" rx="1.5" fill={unit === 2 ? '#f97316' : '#fbbf24'} stroke="#78350f" />)}
              {inGap.map((i, k) => chipFor(i, b.x + 32 + k * 48, b.y + b.h - 26))}
            </g>
          );
        }) : null}
        {split && !showRoom ? button('go-room', 520, 84, 132, '🏠', 'room', 'room') : null}
        {showRoom && gapBoxes.map((b, j) => {
          const g = gaps[j];
          const inGap = pieces.map((_, i) => i).filter((i) => where[i] === j && !(held && held.i === i));
          return (
            <g key={'g' + j}>
              {g.card
                ? <rect id={'gap-' + j} x={b.x} y={b.y - 4} width={b.w} height={b.h + 8} rx="4" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="2" />
                : <rect id={'gap-' + j} x={b.x} y={b.y} width={b.w} height={b.h} fill="#0b1426" stroke="#a9b9d6" strokeWidth="2" strokeDasharray="6 5" />}
              {g.card ? <circle cx={b.x + b.w - 12} cy={b.y + b.h / 2} r="4" fill="#fde68a" /> : null}
              {g.card ? (
                <text x={b.x + b.w / 2} y={b.y + b.h + 30} textAnchor="middle" fontSize="18" fontWeight="700" fill="#fde68a">gap behind a door: {g.len} cubes long</text>
              ) : null}
              {inGap.map((i, k) => chipFor(i, b.x + 38 + k * 74, b.y + b.h / 2, 1.5))}
              {!g.card ? lane('gap-' + j, b.x, b.y + b.h + 8, false, g.len) : null}
            </g>
          );
        })}
        {roomOnly ? null : <rect x="12" y={FLOOR} width="656" height="12" rx="3" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1" />}
        {roomOnly ? null : <g><Drawn x="40" y={WALL_B + 28} textAnchor="middle" dominantBaseline="middle" fontSize="38">🚚</Drawn><text x="68" y={WALL_B + 34} fontSize="18" fill="#cbd5e1">hall</text></g>}
        {split && !showHall ? button('go-hall', 230, 342, 220, '🚪', 'go to the hall', 'hall') : null}
        {unit === 2 ? (
          <g>
            <rect x="430" y="206" width={2 * U - 2} height="22" rx="3" fill="#f97316" stroke="#78350f" strokeWidth="1.5" />
            <text x={430 + 2 * U + 8} y="223" fontSize="17" fill="#cbd5e1">is as long as</text>
            <rect x={430 + 2 * U + 112} y="206" width={U - 2} height="22" rx="3" fill="#fbbf24" stroke="#78350f" strokeWidth="1.5" />
            <rect x={430 + 3 * U + 112} y="206" width={U - 2} height="22" rx="3" fill="#fbbf24" stroke="#78350f" strokeWidth="1.5" />
          </g>
        ) : null}
        {pieceBoxes.map((b, i) => {
          const p = pieces[i];
          if (!showHall || where[i] !== null || (held && held.i === i)) return null;
          return (
            <g key={'p' + i}>
              <g id={'piece-' + i} onPointerDown={(e) => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
                <rect x={b.x} y={b.y - 4} width={b.w} height={b.h + 8} fill="transparent" />
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="4" fill="#8a5a30" /><rect x={b.x} y={b.y} width={b.w} height={b.h} rx="4" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="2" />
                <path d={b.standing ? `M ${b.x + 7} ${b.y + 3} V ${b.y + b.h - 3} M ${b.x + b.w - 7} ${b.y + 3} V ${b.y + b.h - 3}` : `M ${b.x + 3} ${b.y + 7} H ${b.x + b.w - 3} M ${b.x + 3} ${b.y + b.h - 7} H ${b.x + b.w - 3}`} stroke="#5e3817" strokeWidth="2" />
                <Drawn x={b.x + b.w / 2} y={b.y + Math.min(b.h / 2, 44) + 2} textAnchor="middle" dominantBaseline="middle" lift fontSize={b.standing ? 54 : 72}>{p.emoji}</Drawn>
              </g>
              {b.standing ? lane('piece-' + i, b.x + b.w + 4, FLOOR - 2, true, p.len) : lane('piece-' + i, b.x, b.y + b.h + 2, false, p.len)}
            </g>
          );
        })}
        {held ? chipFor(held.i, held.x, held.y, 1.5) : null}
      </svg>
    </Panel>
  );
}
