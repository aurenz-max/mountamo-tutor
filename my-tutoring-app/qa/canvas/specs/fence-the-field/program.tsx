// Fence the field (3.MD.D.8; built for perimeter.two-sides-only). A field drawn to scale with lengths written on some
// sides only, as a school picture does. The child loads one-meter fence panels for the trip all the way round. Nothing
// counts the panels and nothing points at the unmarked sides. Where the crew is there, "Put up the fence" sets the
// loaded panels round the edge from the first marked corner, so a load that is only the written numbers ends at an
// unmarked side and the sheep walks out. Check judges the load, never the fence that was put up.
function Display({ params, lumina }) {
  const w = Number(params.across) || 6, h = Number(params.down) || 4;
  const marked = Array.isArray(params.marked) && params.marked.length ? params.marked : ['top', 'right'];
  const crew = params.crew === true;
  const MAX = 40, total = 2 * (w + h);
  const lengthOf = s => (s === 'top' || s === 'bottom' ? w : h);
  const [load, setLoad] = useState(0);
  const [up, setUp] = useState(-1); // panels standing; -1 while the fence is not being put up
  const standing = Math.max(0, up), goesUp = Math.min(load, total);
  const done = up >= 0 && up >= goesUp;
  const out = done && goesUp < total;

  useEffect(() => {
    const written = marked.reduce((s, k) => s + lengthOf(k), 0);
    const misrules = [
      { says: written, because: 'added only the lengths written on the picture and left out the sides with no number' },
      { says: w * h, because: 'multiplied the sides, which gives the space inside, not the distance around' },
    ].filter((m, i, all) => m.says !== total && all.findIndex(x => x.says === m.says) === i);
    lumina.answer(total, misrules);
  }, []);
  useEffect(() => {
    if (up < 0 || up >= goesUp) return undefined;
    const id = setTimeout(() => setUp(n => n + 1), 70);
    return () => clearTimeout(id);
  }, [up, load]);
  useEffect(() => {
    lumina.goal(load === total);
    lumina.scene({
      lengthsWrittenOnTheField: marked.map(s => `${lengthOf(s)} m on the ${s} side`).join(', '),
      fieldIsASquare: w === h,
      panelsTheChildLoaded: load,
      ...(crew ? { fence: up < 0 ? 'not put up' : done ? 'put up' : 'going up' } : {}),
      ...(crew && done ? { panelsStanding: goesUp, sheep: out ? 'walked out through an open side' : 'in the field' } : {}),
    });
  }, [load, up]);
  const change = d => { setUp(-1); setLoad(n => Math.max(0, Math.min(MAX, n + d))); };

  // The field, to scale, with room round it for the lengths and the sheep.
  const U = Math.min(330 / w, 216 / h, 46), FX = 84 + (330 - w * U) / 2, FY = 56 + (222 - h * U) / 2, R = FX + w * U, B = FY + h * U;
  const ORDER = ['top', 'right', 'bottom', 'left'], first = ORDER.indexOf(marked[0]);
  const edge = [0, 1, 2, 3].flatMap(i => { const s = ORDER[(first + i) % 4]; return Array.from({ length: lengthOf(s) }, (_, k) => ({ s, k })); });
  const spot = ({ s, k }) => (s === 'top' ? [FX + k * U, FY] : s === 'right' ? [R, FY + k * U] : s === 'bottom' ? [R - (k + 1) * U, B] : [FX, B - (k + 1) * U]);
  const gap = edge[goesUp + Math.floor((total - goesUp) / 2)] || edge[0];
  const sheepAt = () => {
    if (!out) return [FX + w * U * 0.5, FY + h * U * 0.56];
    const [x, y] = spot(gap);
    return gap.s === 'top' ? [x + U / 2, FY - 26] : gap.s === 'bottom' ? [x + U / 2, B + 34] : gap.s === 'right' ? [R + 36, y + U / 2] : [FX - 38, y + U / 2];
  };
  const [sx, sy] = sheepAt();

  const post = (x, y, t, k) => (
    <g key={k}>
      <rect x={x - 2.5} y={y - t} width="5" height={t + 3} rx="1" fill="#c2843c" stroke="#fcd9a8" strokeWidth="0.7" />
      <polygon points={`${x - 2.5},${y - t} ${x},${y - t - 4} ${x + 2.5},${y - t}`} fill="#e7b27a" stroke="#fcd9a8" strokeWidth="0.5" />
    </g>
  );
  // A panel seen from the front: two posts and three rails, the top rail catching the light.
  const panelFront = (x, y, len, t, k) => (
    <g key={k}>
      <ellipse cx={x + len / 2} cy={y + 3} rx={len / 2 + 2} ry="2.5" fill="#000" opacity="0.28" />
      {[0.25, 0.55, 0.85].map((f, i) => <rect key={i} x={x} y={y - t * f - 2} width={len} height="4" fill={i === 2 ? '#e7b27a' : '#b87333'} stroke="#fcd9a8" strokeWidth="0.6" />)}
      {post(x + 2, y, t, 'a')}{post(x + len - 2, y, t, 'b')}
    </g>
  );
  // The same panel running away from us down a side of the field.
  const panelSide = (x, y, len, k) => (
    <g key={k}>
      <rect x={x - 2} y={y - 14} width="4" height={len + 8} fill="#b87333" stroke="#fcd9a8" strokeWidth="0.6" />
      <rect x={x - 2} y={y - 14} width="2" height={len + 8} fill="#e7b27a" />
      {post(x, y + 1, 16, 'a')}{post(x, y + len, 16, 'b')}
    </g>
  );
  const placed = edge.slice(0, standing);
  const draw = list => list.map(e => { const [x, y] = spot(e); return e.s === 'top' || e.s === 'bottom' ? panelFront(x, y, U, 16, e.s + e.k) : panelSide(x, y, U, e.s + e.k); });

  const mark = s => {
    const flat = s === 'top' || s === 'bottom';
    const x = s === 'left' ? FX - 40 : s === 'right' ? R + 40 : FX + w * U / 2, y = s === 'top' ? FY - 34 : s === 'bottom' ? B + 28 : FY + h * U / 2;
    return (
      <g key={s} pointerEvents="none">
        {flat ? <path d={`M ${FX} ${y} H ${R} M ${FX} ${y - 6} V ${y + 6} M ${R} ${y - 6} V ${y + 6}`} stroke="#cbd5e1" strokeWidth="1.5" />
          : <path d={`M ${x} ${FY} V ${B} M ${x - 6} ${FY} H ${x + 6} M ${x - 6} ${B} H ${x + 6}`} stroke="#cbd5e1" strokeWidth="1.5" />}
        <rect x={x - 26} y={y - 14} width="52" height="28" rx="6" fill="#0f172a" />
        <text x={x} y={y + 7} textAnchor="middle" fontSize="20" fontWeight="700" fill="#e2e8f0">{`${lengthOf(s)} m`}</text>
      </g>
    );
  };
  const sheep = <g transform={`translate(${sx}, ${sy})`} pointerEvents="none"><ellipse cy="15" rx="17" ry="4" fill="#000" opacity="0.3" /><Drawn y="13" textAnchor="middle" fontSize="46" lift>🐑</Drawn></g>;
  const onTrailer = load - standing;
  const at = i => ({ x: 62 + (i % 20) * 26 + Math.floor((i % 20) / 5) * 14, y: i < 20 ? 410 : 450 });
  return (
    <Panel title="Sheep Field" caption="Tap a stack to load panels on the trailer. Tap the panels on the trailer to take one off.">
      <svg viewBox="0 0 680 500" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.25" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.38" /></linearGradient>
          <radialGradient id="grass" cx="0.4" cy="0.3" r="0.9"><stop offset="0" stopColor="#2f6b3a" /><stop offset="1" stopColor="#17402a" /></radialGradient>
        </defs>
        <rect width="680" height="500" fill="#0f172a" /><Art.Defs />
        <rect x={FX - 5} y={FY - 5} width={w * U + 10} height={h * U + 10} rx="3" fill={Art.fill.soil} stroke="#c08457" strokeWidth="1.5" />
        <rect x={FX} y={FY} width={w * U} height={h * U} fill="url(#grass)" />
        {Array.from({ length: 26 }, (_, i) => {
          const x = FX + 12 + ((i * 73) % 97) / 97 * (w * U - 24), y = FY + 14 + ((i * 41) % 89) / 89 * (h * U - 22);
          return <path key={i} d={`M ${x - 4} ${y} L ${x - 2} ${y - 7} L ${x} ${y} L ${x + 3} ${y - 8} L ${x + 4} ${y}`} stroke="#6ee7a0" strokeWidth="1.2" fill="none" opacity="0.5" />;
        })}
        {marked.map(mark)}
        {draw(placed.filter(e => e.s !== 'bottom'))}
        {!out ? sheep : null}
        {draw(placed.filter(e => e.s === 'bottom'))}
        {out ? sheep : null}

        {/* the fence yard: one panel, or five tied together */}
        <rect x="492" y="20" width="172" height={crew ? 300 : 236} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="578" y="46" textAnchor="middle" fontSize="16" fill="#cbd5e1">Fence panels</text>
        <g id="one" onPointerDown={() => load + 1 <= MAX && change(1)} style={{ cursor: 'pointer' }} opacity={load + 1 <= MAX ? 1 : 0.4}>
          <rect x="506" y="58" width="144" height="82" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {panelFront(556, 108, 44, 34, 'one')}
          <text x="578" y="131" textAnchor="middle" fontSize="15" fill="#e2e8f0">1 m long</text>
        </g>
        <g id="five" onPointerDown={() => load + 5 <= MAX && change(5)} style={{ cursor: 'pointer' }} opacity={load + 5 <= MAX ? 1 : 0.4}>
          <rect x="506" y="152" width="144" height="90" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {[4, 3, 2, 1, 0].map(i => panelFront(528 + i * 13, 214 - i * 5, 44, 30, 'f' + i))}
          <text x="578" y="236" textAnchor="middle" fontSize="15" fill="#e2e8f0">5 panels</text>
        </g>
        {crew ? (
          <g id="put-up" onPointerDown={() => load > 0 && setUp(0)} style={{ cursor: load ? 'pointer' : 'default' }} opacity={load ? 1 : 0.4}>
            <rect x="506" y="256" width="144" height="50" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="578" y="287" textAnchor="middle" fontSize="16" fill="#e2e8f0">Put up the fence</text>
          </g>
        ) : null}

        {/* the trailer: far side, load, near side, wheels */}
        <ellipse cx="340" cy="491" rx="300" ry="6" fill="#000" opacity="0.4" />
        <path d="M 628 468 H 664" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
        <polygon points="44,374 56,362 636,362 624,374" fill={Art.fill.woodLight} stroke="#fdba74" strokeWidth="1.5" />
        <rect id="trailer" x="44" y="374" width="580" height="90" fill="#3b1f10" stroke="#c08457" strokeWidth="1.5" />
        <g id="load" onPointerDown={() => onTrailer > 0 && change(-1)} style={{ cursor: onTrailer > 0 ? 'pointer' : 'default' }}>
          {onTrailer > 0 ? <rect x="44" y="374" width="580" height="90" fill="#000" fillOpacity="0" /> : null}
          {Array.from({ length: onTrailer }, (_, i) => panelFront(at(i).x, at(i).y, 17, 26, 't' + i))}
        </g>
        <rect x="38" y="460" width="592" height="14" rx="2" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="38" y="460" width="592" height="14" rx="2" fill="url(#shade)" />
        {[150, 520].map(x => <g key={x}><circle cx={x} cy="478" r="14" fill="#0b1120" stroke="#94a3b8" strokeWidth="2.5" /><circle cx={x} cy="478" r="6" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1.5" /></g>)}
      </svg>
    </Panel>
  );
}
