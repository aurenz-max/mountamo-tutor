function Display({ params, lumina }) {
  // A window of square panes with a broken part (the hole) and a tray of glass pieces. The child taps a piece, then a
  // pane to put it there (the tapped pane is the middle pane of the piece, kept inside the window); "turn" turns the picked
  // piece a quarter turn; tapping a placed piece picks it up again, tapping the picked piece lets go of it where it is,
  // and tapping the tray puts a picked piece back.
  // Shapes are made of quarter-panes (the four triangles a pane's two diagonals make: N, E, S, W).
  // params.cols, params.rows: panes in the window. params.holes: one list per hole of [col, row, 'NESW' quarters].
  // params.tray: [kind, turns] pieces (tri, sq, rect, trap). params.guide: [kind, turns, col, row] faint outlines.
  // params.different: with two holes, the two must be filled with different sets of pieces.
  // Nothing shows whether the hole is filled: the lesson's Check does that.
  const Q = ['N', 'E', 'S', 'W'];
  const BASE = {
    tri: [[0, 0, 'NE']], sq: [[0, 0, 'NESW']], rect: [[0, 0, 'NESW'], [1, 0, 'NESW']],
    trap: [[0, 0, 'ES'], [1, 0, 'NESW'], [2, 0, 'SW']],
  };
  const NAME = { tri: 'triangle', sq: 'square', rect: 'rectangle', trap: 'trapezoid' };
  const TINT = { tri: '#22a3b8', sq: '#6d72d9', rect: '#b8922a', trap: '#c2649a' };
  const cols = Math.max(1, Math.min(8, Number(params.cols) || 3));
  const rows = Math.max(1, Math.min(3, Number(params.rows) || 2));
  const holes = (Array.isArray(params.holes) && params.holes.length ? params.holes : [[[1, 0, 'NESW']]]);
  const trayDef = (Array.isArray(params.tray) && params.tray.length ? params.tray : [['tri', 0], ['tri', 2]]).filter(p => BASE[p[0]]);
  const guide = Array.isArray(params.guide) ? params.guide.filter(g => BASE[g[0]]) : [];
  const different = !!params.different;

  // Quarters of a kind turned t quarter turns clockwise, moved so the top-left of its box is (0, 0).
  const shape = (kind, t) => {
    let qs = [];
    for (const [c, r, s] of BASE[kind]) for (const q of s) qs.push([c, r, q]);
    for (let k = 0; k < ((t % 4) + 4) % 4; k++) qs = qs.map(([c, r, q]) => [-r, c, Q[(Q.indexOf(q) + 1) % 4]]);
    const mc = Math.min(...qs.map(x => x[0])), mr = Math.min(...qs.map(x => x[1]));
    return qs.map(([c, r, q]) => [c - mc, r - mr, q]);
  };
  const key = (c, r, q) => c + ',' + r + ',' + q;
  const holeKeys = holes.map(h => new Set(h.flatMap(([c, r, s]) => s.split('').map(q => key(c, r, q)))));
  const allHole = new Set(holeKeys.flatMap(s => [...s]));

  const [pieces, setPieces] = useState(() => trayDef.map(([kind, t]) => ({ kind, t: Number(t) || 0, at: null })));
  const [pick, setPick] = useState(null);

  const quartersOf = p => (p.at ? shape(p.kind, p.t).map(([c, r, q]) => [c + p.at[0], r + p.at[1], q]) : []);
  const cover = {};
  let outside = false;
  for (const p of pieces) for (const [c, r, q] of quartersOf(p)) {
    if (c >= cols || r >= rows) outside = true;
    cover[key(c, r, q)] = (cover[key(c, r, q)] || 0) + 1;
  }
  const open = [...allHole].filter(k => !cover[k]).length;
  const overlap = Object.values(cover).some(n => n > 1);
  const onGlass = Object.keys(cover).some(k => !allHole.has(k));
  const setOf = h => pieces.filter(p => p.at && quartersOf(p).every(([c, r, q]) => holeKeys[h].has(key(c, r, q)))).map(p => p.kind).sort().join('+');
  const full = h => [...holeKeys[h]].every(k => cover[k]);
  const offenders = pieces.filter(p => quartersOf(p).some(([c, r, q]) => c >= cols || r >= rows || !allHole.has(key(c, r, q)) || cover[key(c, r, q)] > 1));
  const goalMet = open === 0 && !overlap && !onGlass && !outside
    && (!different || holes.length < 2 || setOf(0) !== setOf(1));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      window: `${cols} panes across and ${rows} down, ${holes.length === 1 ? 'one broken part' : holes.length + ' broken parts'}`,
      holeShape: String(params.holeName || 'a hole'),
      holePanes: holes.map(h => [...new Set(h.map(([c, r]) => `row ${r + 1} pane ${c + 1}`))].join(' and ')).join('; '),
      guideLines: guide.length ? 'faint lines show where piece edges go' : 'none',
      piecesInTray: pieces.filter(p => !p.at).map(p => NAME[p.kind]).join(', ') || 'none',
      piecesInWindow: pieces.filter(p => p.at).map(p => NAME[p.kind]).join(', ') || 'none',
      holeStillOpen: open > 0 ? 'some of the hole is still open' : 'no open part of the hole',
      piecesOverlapOrSitOnGoodGlass: overlap || onGlass || outside ? 'yes: ' + [...new Set(offenders.map(p => NAME[p.kind]))].join(', ') : 'no',
      ...(different && holes.length > 1 ? { holesUseTheSamePieces: !(full(0) && full(1)) ? 'not known until both holes are filled' : setOf(0) === setOf(1) ? 'yes: ' + setOf(0).split('+').map(k => NAME[k]).join(', ') + ' in each hole' : 'no' } : {}),
      pickedPiece: pick === null ? 'none' : NAME[pieces[pick].kind],
    });
  }, [pieces, pick, goalMet]);

  const W = 680, S = 64;
  const GX = (W - cols * S) / 2, GY = 36;
  const TRAY_Y = GY + rows * S + 40;
  // Tray layout: a flow of pieces at full size, wrapping at 520px; the turn button sits at the right.
  const tray = [];
  { let x = 40, y = TRAY_Y + 16, rowH = 0;
    pieces.forEach((p, i) => {
      if (p.at) return;
      const qs = shape(p.kind, p.t), w = (Math.max(...qs.map(q => q[0])) + 1) * S, h = (Math.max(...qs.map(q => q[1])) + 1) * S;
      if (x + w > 560) { x = 40; y += rowH + 16; rowH = 0; }
      tray.push({ i, x, y }); x += w + 20; rowH = Math.max(rowH, h);
    });
    var TRAY_H = Math.max(S + 32, y + rowH + 16 - TRAY_Y); }
  const H = TRAY_Y + TRAY_H + 16;

  const tri = (x, y, q) => {
    const cx = x + S / 2, cy = y + S / 2;
    const pts = { N: [[x, y], [x + S, y]], E: [[x + S, y], [x + S, y + S]], S: [[x + S, y + S], [x, y + S]], W: [[x, y + S], [x, y]] }[q];
    return `${pts[0][0]},${pts[0][1]} ${pts[1][0]},${pts[1][1]} ${cx},${cy}`;
  };
  // The outline of a set of quarters: the triangle edges that are not shared inside the set.
  const outline = (qs, ox, oy) => {
    const seen = {};
    for (const [c, r, q] of qs) {
      const x = 2 * c, y = 2 * r, m = [x + 1, y + 1];
      const corner = { N: [[x, y], [x + 2, y]], E: [[x + 2, y], [x + 2, y + 2]], S: [[x + 2, y + 2], [x, y + 2]], W: [[x, y + 2], [x, y]] }[q];
      for (const [a, b] of [[corner[0], corner[1]], [corner[1], m], [m, corner[0]]]) {
        const k = [a.join(':'), b.join(':')].sort().join('|');
        seen[k] = seen[k] ? { n: seen[k].n + 1, a, b } : { n: 1, a, b };
      }
    }
    return Object.values(seen).filter(e => e.n === 1).map(e => `M${ox + e.a[0] * S / 2} ${oy + e.a[1] * S / 2} L${ox + e.b[0] * S / 2} ${oy + e.b[1] * S / 2}`).join(' ');
  };

  const drawPiece = (i, ox, oy) => {
    const p = pieces[i], qs = shape(p.kind, p.t), on = pick === i;
    return <g key={'p' + i} id={'piece-' + i} onClick={e => { if (pick === null || !p.at || on) { e.stopPropagation(); setPick(on ? null : i); } }} style={{ cursor: 'pointer' }}>
      <g opacity="0.88">{qs.map(([c, r, q], k) => <polygon key={k} points={tri(ox + c * S, oy + r * S, q)} fill={TINT[p.kind]} stroke={TINT[p.kind]} strokeWidth="1.5" />)}</g>
      <path d={outline(qs, ox, oy)} fill="none" stroke={on ? '#22d3ee' : '#e2e8f0'} strokeWidth={on ? 4 : 2} strokeLinejoin="round" />
    </g>;
  };

  const tapGrid = e => {
    if (pick === null) return;
    const pt = svgPoint(e.currentTarget.ownerSVGElement || e.currentTarget, e);
    const c = Math.floor((pt.x - GX) / S), r = Math.floor((pt.y - GY) / S);
    if (c < 0 || r < 0 || c >= cols || r >= rows) return;
    // The tapped pane is the middle pane of the piece's box; the box stays inside the window when it can.
    const qs = shape(pieces[pick].kind, pieces[pick].t), bw = Math.max(...qs.map(q => q[0])) + 1, bh = Math.max(...qs.map(q => q[1])) + 1;
    const ac = Math.max(0, Math.min(cols - bw, c - Math.floor((bw - 1) / 2))), ar = Math.max(0, Math.min(rows - bh, r - Math.floor((bh - 1) / 2)));
    setPieces(P => P.map((p, j) => (j === pick ? { ...p, at: [ac, ar] } : p)));
    setPick(null);
  };
  const tapTray = () => { if (pick !== null) { setPieces(P => P.map((p, j) => (j === pick ? { ...p, at: null } : p))); setPick(null); } };
  const turn = () => { if (pick !== null) setPieces(P => P.map((p, j) => (j === pick ? { ...p, t: (p.t + 1) % 4 } : p))); };

  const glassQuarters = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) for (const q of Q) if (!allHole.has(key(c, r, q))) glassQuarters.push([c, r, q]);

  return (
    <Panel title="Window Fixer" caption="Tap a glass piece, then a pane. Turn turns the piece you picked.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        <rect x={GX - 16} y={GY - 16} width={cols * S + 32} height={rows * S + 32} rx="6" fill="#6f3d14" stroke="#f0b574" strokeWidth="2.4" /><rect x={GX - 16} y={GY - 16} width={cols * S + 32} height={rows * S + 32} rx="6" fill={Art.fill.shade} /><path d={`M ${GX - 10} ${GY - 10} H ${GX + cols * S * 0.6} M ${GX + cols * S * 0.3} ${GY + rows * S + 9} H ${GX + cols * S + 8}`} stroke="#3b1f08" strokeWidth="1.8" strokeLinecap="round" />
        <g id="window" onClick={tapGrid}>
          <rect x={GX} y={GY} width={cols * S} height={rows * S} fill="#0b1120" />
          {glassQuarters.map(([c, r, q], k) => <polygon key={'g' + k} points={tri(GX + c * S, GY + r * S, q)} fill="#3b5b7a" stroke="#3b5b7a" strokeWidth="1.5" />)}
          {holes.map((h, k) => <path key={'h' + k} d={outline(h.flatMap(([c, r, s]) => s.split('').map(q => [c, r, q])), GX, GY)} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />)}
          {Array.from({ length: cols - 1 }, (_, c) => <path key={'v' + c} d={`M${GX + (c + 1) * S} ${GY} V${GY + rows * S}`} stroke="#c98d5c" strokeWidth="3" opacity="0.7" />)}
          {Array.from({ length: rows - 1 }, (_, r) => <path key={'hz' + r} d={`M${GX} ${GY + (r + 1) * S} H${GX + cols * S}`} stroke="#c98d5c" strokeWidth="3" opacity="0.7" />)}
          {guide.map(([kind, t, c, r], k) => <path key={'gd' + k} d={outline(shape(kind, t), GX + c * S, GY + r * S)} fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 5" />)}
          {Array.from({ length: cols * rows }, (_, k) => { const c = k % cols, r = Math.floor(k / cols); return <rect key={'c' + k} id={`cell-${c}-${r}`} x={GX + c * S} y={GY + r * S} width={S} height={S} fill="transparent" />; })}
          {pieces.map((p, i) => (p.at ? drawPiece(i, GX + p.at[0] * S, GY + p.at[1] * S) : null))}
        </g>
        <g id="tray" onClick={tapTray}>
          <rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </g>
        {tray.map(o => drawPiece(o.i, o.x, o.y))}
        <g id="turn" onClick={turn} opacity={pick === null ? 0.3 : 1} style={{ cursor: pick === null ? 'default' : 'pointer' }}>
          <circle cx={W - 72} cy={TRAY_Y + TRAY_H / 2} r="34" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <text x={W - 72} y={TRAY_Y + TRAY_H / 2 - 4} textAnchor="middle" dominantBaseline="central" fontSize="28" fill="#e2e8f0">⟳</text>
          <text x={W - 72} y={TRAY_Y + TRAY_H / 2 + 20} textAnchor="middle" fontSize="16" fill="#e2e8f0">turn</text>
        </g>
      </svg>
    </Panel>
  );
}
