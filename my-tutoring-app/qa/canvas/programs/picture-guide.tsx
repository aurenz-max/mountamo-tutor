// Picture guide (K engineering). Two or three cards show how to build something, one step after another, each with its new pieces bright.
// The child builds it on the board from a bin of blocks. A piece with nothing under it falls, so the steps have to go in order. The build
// may stand anywhere on the board; what counts is that it matches the last card.
// params.steps: 2 or 3 lists of pieces { kind, col, row }, the pieces each step adds; col from the left, row from the ground. params.spare: kinds in the bin the build does not use.
// params.title: the Panel's title.
function Display({ params, lumina }) {
  const W = 680, H = 540, KINDS = { cube: { w: 1, h: 1, c: '#38bdf8', n: 'blue block' }, plank: { w: 3, h: 1, c: '#fbbf24', n: 'yellow plank' }, post: { w: 1, h: 2, c: '#f472b6', n: 'pink post' }, roof: { w: 3, h: 1, c: '#ef4444', n: 'red roof', cap: true }, long: { w: 4, h: 1, c: '#34d399', n: 'green long plank' } };
  const raw = (Array.isArray(params.steps) ? params.steps : []).filter(s => Array.isArray(s) && s.length).slice(0, 3), steps = raw.length >= 2 ? raw : [[{ kind: 'post', col: 0, row: 0 }, { kind: 'post', col: 2, row: 0 }], [{ kind: 'plank', col: 0, row: 2 }]];
  const all = steps.flat(), spare = (Array.isArray(params.spare) ? params.spare : []).filter(k => KINDS[k]), kinds = [...new Set([...all.map(p => p.kind), ...spare])].slice(0, 4), COLS = 10, ROWS = 5, C = 42, BX = 30, BY = 190;
  const parts = Object.fromEntries(kinds.map(k => [k, { w: KINDS[k].w, h: KINDS[k].h, cap: !!KINDS[k].cap }])), svgRef = useRef(null);
  const b = useBuild({ svgRef, board: { x: BX, y: BY, cols: COLS, rows: ROWS, cell: C }, parts, settle: ps => settleBlocks(ps, { cols: COLS }), max: 10 });
  const key = ps => { const lo = Math.min(...ps.map(p => p.col)); return ps.map(p => `${p.kind}@${p.col - lo},${p.row}`).sort().join('|'); }, stand = b.standing, now = key(stand.length ? stand : [{ kind: 'none', col: 0, row: 0 }]) + b.pieces.length;
  useEffect(() => { lumina.goal(b.pieces.length === all.length && stand.length === all.length && key(stand) === key(all)); lumina.scene({ guide: steps.map((s, i) => `card ${i + 1} adds ${s.map(p => KINDS[p.kind].n).join(' and ')}`), onTheBoard: stand.map(p => `${KINDS[p.kind].n} at place ${p.col + 1}, ${p.row === 0 ? 'on the ground' : `${p.row} up`}`), fallen: b.pieces.filter(p => p.fell).length }); }, [now]);
  const piece = (kind, x, y, w, h, dim) => <g opacity={dim ? 0.4 : 1}>{kind === 'roof' ? <path d={`M ${x} ${y + h - 1} L ${x + w / 2} ${y + 2} L ${x + w} ${y + h - 1} Z`} fill={KINDS.roof.c} stroke="#fff" strokeWidth="2" strokeLinejoin="round" /> : <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={Math.min(6, h / 5)} fill={KINDS[kind].c} stroke="#fff" strokeWidth="2" />}{kind !== 'roof' && <rect x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={Math.min(6, h / 5)} fill={Art.fill.shade} opacity="0.4" />}</g>;
  const card = (s, i) => { const n = steps.length, cw = 194, x = 13 + i * (cw + 36) + (n === 2 ? 115 : 0), wide = Math.max(...all.map(p => p.col + KINDS[p.kind].w)), tall = Math.max(...all.map(p => p.row + KINDS[p.kind].h)), u = Math.min(34, 124 / tall, 150 / wide), ox = x + (cw - wide * u) / 2 + 8, gy = 158; return <g key={i} style={{ pointerEvents: 'none' }}><rect x={x} y="10" width={cw} height="164" rx="14" fill="#f5e9d0" stroke="#c58a4e" strokeWidth="4" /><circle cx={x + 24} cy="34" r="17" fill="#c2623a" /><text x={x + 24} y="42" fontSize="22" fontWeight="800" textAnchor="middle" fill="#fff">{i + 1}</text><path d={`M ${x + 12} ${gy + 1} H ${x + cw - 12}`} stroke="#8a5226" strokeWidth="4" strokeLinecap="round" />
      {steps.slice(0, i + 1).map((t, j) => t.map((p, k) => <g key={j + '-' + k}>{piece(p.kind, ox + p.col * u, gy - (p.row + KINDS[p.kind].h) * u, KINDS[p.kind].w * u, KINDS[p.kind].h * u, j < i)}</g>))}{i < n - 1 && <path d={`M ${x + cw + 7} 92 h 20 m -9 -10 l 10 10 l -10 10`} stroke="#fbbf24" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}</g>; };
  const gy = BY + ROWS * C, bin = 466, xs = kinds.map((_, i) => W / 2 + (i - (kinds.length - 1) / 2) * 162);
  return (
    <Panel title={params.title || 'Picture Guide'} caption="Follow the cards. Drag blocks to the board. Drag a block away to take it off.">
      <svg ref={svgRef} {...b.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />{steps.map(card)}
        <rect x="8" y={BY - 6} width={W - 16} height={ROWS * C + 32} rx="16" fill="#24477e" style={{ pointerEvents: 'none' }} /><rect x="8" y={gy} width={W - 16} height="26" rx="8" fill="#3f9a4f" style={{ pointerEvents: 'none' }} /><rect {...b.board()} x={BX} y={BY} width={COLS * C} height={ROWS * C} fill="transparent" />
        {Array.from({ length: COLS * ROWS }, (_, q) => <rect key={q} id={`c${q % COLS}-${Math.floor(q / COLS)}`} x={BX + (q % COLS) * C} y={gy - (Math.floor(q / COLS) + 1) * C} width={C} height={C} fill="none" stroke="#8fb4e8" strokeOpacity="0.22" strokeWidth="1" style={{ pointerEvents: 'none' }} />)}
        <g style={{ pointerEvents: 'none' }}><Buddy kind="bear" x={566} y={gy + 6} size={0.8} mood="calm" /></g>
        {b.ghost && <rect x={BX + b.ghost.col * C} y={gy - (b.ghost.row + b.ghost.h) * C} width={b.ghost.w * C} height={b.ghost.h * C} rx="6" fill="#fff" fillOpacity="0.16" stroke="#fff" strokeWidth="2.5" strokeDasharray="7 5" style={{ pointerEvents: 'none' }} />}
        {b.pieces.map(p => { if (b.held && b.held.id === p.id) return null; const r = b.rect(p); return <g key={p.id} {...b.piece(p.id)} transform={p.fell ? `rotate(14 ${r.x + r.w / 2} ${r.y + r.h / 2})` : ''} opacity={p.fell ? 0.7 : 1}>{piece(p.kind, r.x, r.y, r.w, r.h)}</g>; })}
        <rect x="8" y={bin - 38} width={W - 16} height="104" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {kinds.map((k, i) => { const u = 34, w = KINDS[k].w * u, h = KINDS[k].h * u, x = xs[i], y = bin + 14; return <g key={k} {...b.bin(k)} aria-label={KINDS[k].n}><rect x={x - Math.max(w, 60) / 2 - 6} y={y - 46} width={Math.max(w, 60) + 12} height="92" rx="12" fill="#fff" fillOpacity={b.picked === k ? 0.18 : 0.001} stroke="#fff" strokeOpacity={b.picked === k ? 0.9 : 0} strokeWidth="2.5" />{piece(k, x - w / 2, y - h / 2, w, h)}</g>; })}
        {b.held && <g style={{ pointerEvents: 'none' }}>{piece(b.held.kind, b.held.x - b.held.w / 2, b.held.y - b.held.h / 2, b.held.w, b.held.h)}</g>}
      </svg>
    </Panel>
  );
}
