// Rows of chairs (3.OA.A.1; built for array.rows-columns-swapped). A school hall with a stage. Every floor strip is
// labelled "Row 1", "Row 2", ... so which way a row runs is never in doubt: what is left to decide is which number of
// "3 rows of 5" is the rows and which is the chairs in a row. The child lays each row by hand. On some problems the
// doors open and one team walks into each row, so a swapped hall leaves children standing beside empty rows.
// Check judges the chairs, never the doors.
function Display({ params, lumina }) {
  const wantRows = Number(params.rows) || 3, wantPer = Number(params.per) || 5;
  const event = String(params.event || 'Puppet Show');
  const withTeams = params.teams === true;
  const start = Array.isArray(params.start) ? params.start : [0, 0]; // chairs left out from before: [rows, chairs in each]
  const ROWS = 8, COLS = 8, CELL = 46, GX = 92, GY = 100;
  const [hall, setHall] = useState(() => Array.from({ length: ROWS }, (_, r) => (r < start[0] ? start[1] : 0)));
  const [drag, setDrag] = useState(null); // { r, col }
  const [inside, setInside] = useState(-1); // teams inside; -1 while the doors are shut
  const svgRef = useRef(null);

  const used = hall.map((n, r) => ({ r, n })).filter(x => x.n > 0);
  const opened = inside >= 0;
  // Team t takes the t-th laid row; a team with no row waits in the aisle beside a bare strip.
  const bare = hall.map((n, r) => r).filter(r => !hall[r]);
  const teams = Array.from({ length: wantRows }, (_, t) => {
    const row = used[t];
    return { t, strip: row ? row.r : bare[t - used.length], seated: row ? Math.min(wantPer, row.n) : 0 };
  });
  const standing = teams.reduce((s, k) => s + wantPer - k.seated, 0);
  const emptyChairs = used.reduce((s, x) => s + x.n, 0) - teams.reduce((s, k) => s + k.seated, 0);

  useEffect(() => {
    if (inside < 0 || inside >= wantRows) return undefined;
    const id = setTimeout(() => setInside(n => n + 1), 320);
    return () => clearTimeout(id);
  }, [inside]);
  useEffect(() => {
    lumina.goal(used.length === wantRows && used.every(x => x.n === wantPer));
    lumina.scene({
      board: `${event}: ${wantRows} rows of ${wantPer}`,
      rowsWithChairs: used.length,
      chairsInEachLaidRow: used.length ? used.map(x => x.n).join(', ') : 'no chairs out',
      ...(withTeams ? { doors: opened ? 'open' : 'shut' } : {}),
      ...(withTeams && inside >= wantRows ? { childrenStanding: standing, emptyChairs } : {}),
    });
  }, [hall, inside]);

  const put = (r, n) => { setInside(-1); setHall(h => h.map((v, i) => (i === r ? n : v))); };
  const down = (r, c) => { put(r, hall[r] === c ? c - 1 : c); setDrag({ r, col: c }); };
  const move = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), c = Math.max(0, Math.min(COLS, Math.floor((p.x - GX) / CELL) + 1));
    if (c !== drag.col) { put(drag.r, c); setDrag({ ...drag, col: c }); }
  };

  const SHIRTS = ['#22d3ee', '#fbbf24', '#f472b6', '#818cf8', '#fb7185', '#a3e635'];
  const HAIR = ['#3f2a1d', '#1c1917', '#78350f', '#a16207', '#292524', '#57534e'];
  const child = (x, y, t, k) => (
    <g key={'k' + t + '-' + k} transform={`translate(${x}, ${y})`} pointerEvents="none">
      <ellipse cx="0" cy="17" rx="11" ry="3" fill="#000" opacity="0.3" />
      <path d="M -11 16 Q -11 3 0 3 Q 11 3 11 16 Z" fill={SHIRTS[t % 6]} stroke="#0f172a" strokeWidth="1" />
      <path d="M -11 16 Q -11 3 0 3 Q 11 3 11 16 Z" fill="url(#shade)" />
      <circle cx="0" cy="-5" r="8.5" fill="#e0ac7e" />
      <path d="M -8.5 -3 Q -10 -15 0 -14.5 Q 10 -15 8.5 -3 Q 5 3 0 3 Q -5 3 -8.5 -3 Z" fill={HAIR[(t * 2 + k) % 6]} />
    </g>
  );
  // A chair seen from behind: the seat, then whoever sits on it, then the back rest nearest to us.
  const chair = (r, c, who) => {
    const x = GX + c * CELL + CELL / 2, y = GY + r * CELL + CELL / 2;
    return (
      <g key={'ch' + r + '-' + c} pointerEvents="none">
        <ellipse cx={x} cy={y + 19} rx="17" ry="3.5" fill="#000" opacity="0.35" />
        <path d={`M ${x - 13} ${y + 18} V ${y - 6} M ${x + 13} ${y + 18} V ${y - 6}`} stroke="#94a3b8" strokeWidth="2.5" />
        <path d={`M ${x - 14} ${y + 3} L ${x - 11} ${y - 9} H ${x + 11} L ${x + 14} ${y + 3} Z`} fill="#c2410c" stroke="#431407" strokeWidth="1" />
        {who}
        <rect x={x - 15} y={y + 3} width="30" height="13" rx="4" fill="#9a3412" stroke="#431407" strokeWidth="1" />
        <rect x={x - 15} y={y + 3} width="30" height="13" rx="4" fill="url(#shade)" />
        <path d={`M ${x - 11} ${y + 5} H ${x + 11}`} stroke="#fdba74" strokeWidth="1.5" opacity="0.7" />
      </g>
    );
  };
  const floorH = ROWS * CELL;
  return (
    <Panel title="School Hall" caption="Tap a spot or drag along a row to set out chairs. Tap the last chair to take it away.">
      <svg ref={svgRef} viewBox="0 0 680 486" onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></linearGradient>
          <linearGradient id="curtain" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.16" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></linearGradient>
        </defs>
        <rect width="680" height="486" fill="#0f172a" />
        {/* the stage: curtain folds, the board, the front of the stage */}
        {Array.from({ length: 17 }, (_, i) => <g key={i}><rect x={i * 40} y="0" width="40" height="62" fill="#7f1d1d" /><rect x={i * 40} y="0" width="40" height="62" fill="url(#curtain)" /></g>)}
        <polygon points="0,62 680,62 680,72 0,72" fill="#b45309" />
        <rect x="0" y="72" width="680" height="16" fill="#78350f" />
        <rect x="0" y="72" width="680" height="16" fill="url(#shade)" />
        {Array.from({ length: 16 }, (_, i) => <line key={i} x1={42 + i * 42} x2={42 + i * 42} y1="72" y2="88" stroke="#451a03" strokeWidth="1.5" />)}
        <rect x="170" y="5" width="270" height="53" rx="8" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
        <text x="305" y="24" textAnchor="middle" fontSize="14" fill="#cbd5e1">{event}</text>
        <text x="305" y="48" textAnchor="middle" fontSize="20" fontWeight="700" fill="#e2e8f0">{`${wantRows} rows of ${wantPer}`}</text>
        {/* the floor: one strip for each row, with its name */}
        {hall.map((n, r) => (
          <g key={'s' + r}>
            <rect x="16" y={GY + r * CELL + 1} width="648" height={CELL - 2} rx="6" fill={r % 2 ? '#3b2f28' : '#44362d'} />
            <text x="28" y={GY + r * CELL + 29} fontSize="15" fill="#e2e8f0">{`Row ${r + 1}`}</text>
          </g>
        ))}
        <line x1={GX + COLS * CELL + 8} x2={GX + COLS * CELL + 8} y1={GY} y2={GY + floorH} stroke="#94a3b8" strokeWidth="2" strokeDasharray="10 8" opacity="0.5" />
        {hall.map((n, r) => Array.from({ length: COLS }, (_, c) => (
          <g key={r + '-' + c} id={`spot-${r + 1}-${c + 1}`} onPointerDown={() => down(r, c + 1)} style={{ cursor: 'pointer' }}>
            <rect x={GX + c * CELL} y={GY + r * CELL} width={CELL} height={CELL} fill="#000" fillOpacity="0" />
            {c >= n ? <circle cx={GX + c * CELL + CELL / 2} cy={GY + r * CELL + CELL / 2} r="5" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" /> : null}
          </g>
        )))}
        {hall.map((n, r) => {
          const team = teams.find(k => k.strip === r && k.seated > 0 && k.t < inside);
          return Array.from({ length: n }, (_, c) => chair(r, c, team && c < team.seated
            ? child(GX + c * CELL + CELL / 2, GY + r * CELL + CELL / 2 - 4, team.t, c) : null));
        })}
        {/* children with no chair stand in the aisle beside their strip */}
        {teams.filter(k => k.t < inside).map(k => Array.from({ length: wantPer - k.seated }, (_, i) =>
          child(GX + COLS * CELL + 30 + i * 27, GY + k.strip * CELL + CELL / 2 + 2, k.t, k.seated + i)))}
        {withTeams ? (
          <g id="doors" onPointerDown={() => used.length && setInside(0)} style={{ cursor: used.length ? 'pointer' : 'default' }} opacity={used.length ? 1 : 0.4}>
            <rect x="500" y="8" width="164" height="48" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
            {opened ? <g><rect x="511" y="15" width="32" height="34" fill="#0f172a" /><polygon points="511,15 517,19 517,52 511,49" fill="#a16207" stroke="#451a03" strokeWidth="1" /><polygon points="543,15 537,19 537,52 543,49" fill="#a16207" stroke="#451a03" strokeWidth="1" /></g>
              : <g><rect x="511" y="15" width="16" height="34" fill="#a16207" stroke="#451a03" strokeWidth="1.5" /><rect x="527" y="15" width="16" height="34" fill="#a16207" stroke="#451a03" strokeWidth="1.5" /><circle cx="523" cy="33" r="1.8" fill="#fde68a" /><circle cx="531" cy="33" r="1.8" fill="#fde68a" /></g>}
            <text x="553" y="38" fontSize="16" fill="#e2e8f0">Let teams in</text>
          </g>
        ) : null}
      </svg>
    </Panel>
  );
}
