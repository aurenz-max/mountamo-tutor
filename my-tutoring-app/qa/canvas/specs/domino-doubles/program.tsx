function Display({ params, lumina }) {
  // Each row: a domino (a, b pips), its tag on a number strip.
  // tag: a number to start on, or null (tag waits in its slot). fixed: the tag cannot move.
  // edit: the halves take taps. digits: the domino shows numerals, not pips.
  // want: a number (the domino must total it) or 'double' (a double one pip away from row `of`).
  const rows = params?.rows ?? [
    { a: 5, b: 1, tag: 6, fixed: true },
    { a: 6, b: 1, tag: 7, fixed: true },
    { a: 7, b: 1, tag: null },
  ];
  const lo = params?.from ?? 5, hi = params?.to ?? 11;

  const [pips, setPips] = useState(() => rows.map((r) => [r.a, r.b]));
  const [tags, setTags] = useState(() => rows.map((r) => r.tag ?? null));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const total = (i) => pips[i][0] + pips[i][1];
  const wantOk = (r, i) => {
    if (r.want === undefined) return true;
    if (r.want === 'double') return pips[i][0] === pips[i][1] && Math.abs(total(i) - total(r.of)) === 1;
    return total(i) === r.want && (!r.edit || pips[i][0] !== pips[i][1]);
  };

  useEffect(() => {
    lumina.goal(rows.every((r, i) => tags[i] === total(i) && wantOk(r, i)));
    lumina.scene({
      dominoes: rows.map((r, i) => ({
        row: i + 1,
        halves: r.digits ? 'numerals ' + pips[i][0] + ' and ' + pips[i][1] : pips[i][0] + ' pips and ' + pips[i][1] + ' pips',
        tagOn: tags[i] === null ? 'not placed' : tags[i],
        tagCanMove: !r.fixed,
      })),
    });
  }, [pips, tags]);

  useEffect(() => {
    const t = rows.findIndex((r) => r.say);
    if (t >= 0) {
      const v = typeof rows[t].want === 'number' ? rows[t].want : rows[t].a + rows[t].b, d = Math.min(rows[t].a, rows[t].b);
      lumina.answer(v, [
        { says: 2 * d, because: 'stopped at the double' },
        { says: v + 1, because: 'moved two places for one more pip' },
      ].filter((m) => m.says !== v));
    }
  }, []);

  const ROW_H = rows.some((r) => r.edit) ? 122 : 92, TOP = 20;
  const rowY = (i) => TOP + i * ROW_H;
  const STRIP_X = 250, STRIP_W = 410;
  const n = hi - lo + 1, cw = STRIP_W / n;
  const cellX = (v) => STRIP_X + (v - lo) * cw;

  const grab = (i, e) => {
    if (rows[i].fixed) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ i, x: p.x, y: p.y });
  };
  const move = (e) => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    const i = drag.i;
    setDrag(null);
    const y0 = rowY(i);
    let v = null;
    if (p.x >= STRIP_X && p.x < STRIP_X + STRIP_W && p.y > y0 - 10 && p.y < y0 + 80) v = lo + Math.floor((p.x - STRIP_X) / cw);
    setTags((t) => t.map((x, k) => (k === i ? v : x)));
  };

  const PIP = [[], [[1, 1]], [[0, 0], [2, 2]], [[0, 0], [1, 1], [2, 2]], [[0, 0], [2, 0], [0, 2], [2, 2]], [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
    [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]], [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [2, 2]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]]];

  const half = (i, k) => {
    const r = rows[i], x = 24 + k * 78, y = rowY(i) + 4, c = pips[i][k];
    return (
      <g key={k}>
        <g id={'half-' + i + '-' + k} onClick={r.edit ? () => setPips((p) => p.map((v, j) => (j === i ? v.map((q, h) => (h === k && q < 9 ? q + 1 : q)) : v))) : undefined} style={{ cursor: r.edit ? 'pointer' : 'default' }}>
          <rect x={x} y={y} width="76" height="66" rx="8" fill="#f8fafc" stroke={r.edit ? '#64748b' : '#cbd5e1'} strokeWidth="2" />
          {r.digits
            ? <text x={x + 38} y={y + 35} textAnchor="middle" dominantBaseline="middle" fontSize="34" fontWeight="800" fill="#0f172a">{c}</text>
            : PIP[c].map(([px, py], j) => <circle key={j} cx={x + 16 + px * 22} cy={y + 11 + py * 22} r="7" fill="#0f172a" />)}
        </g>
        {r.edit ? (
          <g id={'less-' + i + '-' + k} onClick={() => setPips((p) => p.map((v, j) => (j === i ? v.map((q, h) => (h === k && q > 0 ? q - 1 : q)) : v)))} style={{ cursor: c > 0 ? 'pointer' : 'default', opacity: c > 0 ? 1 : 0.3 }}>
            <rect x={x + 16} y={y + 68} width="44" height="44" rx="8" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
            <text x={x + 38} y={y + 90} textAnchor="middle" dominantBaseline="middle" fontSize="22" fontWeight="800" fill="#e2e8f0">−</text>
          </g>
        ) : null}
      </g>
    );
  };

  const tagAt = (i) => {
    if (drag && drag.i === i) return { x: drag.x, y: drag.y };
    const y = rowY(i) + 37;
    if (tags[i] === null) return { x: 215, y };
    return { x: cellX(tags[i]) + cw / 2, y };
  };

  return (
    <Panel title="Domino Doubles" caption="Tap a domino half to add a pip, tap its minus to take one off. Drag a tag along its number strip.">
      <svg ref={svgRef} viewBox={'0 0 680 ' + (TOP + rows.length * ROW_H + 10)} onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height={TOP + rows.length * ROW_H + 10} fill="#0f172a" />
        {rows.map((r, i) => (
          <g key={i}>
            <rect x="20" y={rowY(i)} width="162" height="74" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            {half(i, 0)}{half(i, 1)}
            <line x1="101" y1={rowY(i) + 8} x2="101" y2={rowY(i) + 66} stroke="#0f172a" strokeWidth="3" />
            {r.tag === null || r.tag === undefined ? <rect x="190" y={rowY(i) + 15} width="50" height="44" rx="8" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" /> : null}
            {Array.from({ length: n }, (_, k) => (
              <g key={k} id={'cell-' + i + '-' + (lo + k)}>
                <rect x={cellX(lo + k) + 2} y={rowY(i) + 12} width={cw - 4} height="50" rx="6" fill="none" stroke="#475569" strokeWidth="1.5" strokeDasharray="6 5" />
                <text x={cellX(lo + k) + cw / 2} y={rowY(i) + 38} textAnchor="middle" dominantBaseline="middle" fontSize="18" fill="#94a3b8">{tags[i] === lo + k && !(drag && drag.i === i) ? '' : lo + k}</text>
              </g>
            ))}
          </g>
        ))}
        {rows.map((r, i) => { const t = tagAt(i); return (
          <g key={'t' + i} id={'tag-' + i} transform={'translate(' + t.x + ',' + t.y + ')'} onPointerDown={(e) => grab(i, e)} onPointerUp={(e) => { e.stopPropagation(); drop(e); }} style={{ cursor: r.fixed ? 'default' : 'grab', touchAction: 'none' }}>
            <rect x={-Math.max(22, cw / 2 - 4)} y="-24" width={Math.max(44, cw - 8)} height="48" rx="8" fill={r.fixed ? '#cbd5e1' : '#fbbf24'} stroke={r.fixed ? '#94a3b8' : '#a16207'} strokeWidth="2" />
            <circle cx="0" cy="-15" r="3.5" fill="#422006" />
            <text y="5" textAnchor="middle" dominantBaseline="middle" fontSize="22" fontWeight="800" fill="#422006">{tags[i] === null || (drag && drag.i === i) ? '' : tags[i]}</text>
          </g>); })}
      </svg>
    </Panel>
  );
}
