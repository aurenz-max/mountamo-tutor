// Cut a big shape into smaller ones, or fit smaller ones together to make it (K math).
// params.shape: 'square' | 'rectangle' | 'house' | 'hexagon' | 'triangle'.
// params.want: the kinds of piece to end with, such as ['triangle', 'triangle']: 'triangle' | 'square' | 'rectangle'.
// params.join: true turns it round: the outline is empty, and the child drags pieces from the tray to fill it.
// params.pieces: with join, which pieces wait in the tray: 'slot-1' (the piece that fits place 1), and so on, or a spare
//   'triangle' | 'square' | 'rectangle' | 'circle'. params.places: with join, the cuts that make the places, as dot pairs.
// To cut: tap a dot and then another, and the shape is cut along the line between them. A tap on a cut takes it away.
// Goal: the pieces are exactly the kinds in want, or every place of the outline is full.
function Display({ params, lumina }) {
  const SHAPES = { square: [[0, 0], [240, 0], [240, 240], [0, 240]], rectangle: [[0, 0], [360, 0], [360, 180], [0, 180]], house: [[0, 100], [100, 0], [200, 100], [200, 260], [0, 260]], triangle: [[140, 0], [280, 230], [0, 230]], hexagon: [[70, 0], [210, 0], [280, 121], [210, 242], [70, 242], [0, 121]] };
  const pts = SHAPES[params.shape] || SHAPES.square, want = Array.isArray(params.want) ? params.want : ['triangle', 'triangle'], join = params.join === true;
  const W = 680, H = join ? 430 : 330, bw = Math.max(...pts.map(p => p[0])), bh = Math.max(...pts.map(p => p[1])), OX = (W - bw) / 2, OY = (join ? 14 : 28) + (join ? 0 : (270 - bh) / 2), svgRef = useRef(null);
  const dots = pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]; });
  const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const split = (poly, a, b) => { const out = [[], []]; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], s = side(a, b, p), t = side(a, b, q); if (s >= -1) out[0].push(p); if (s <= 1) out[1].push(p); if ((s > 1 && t < -1) || (s < -1 && t > 1)) { const f = s / (s - t), m = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; out[0].push(m); out[1].push(m); } }); const area = g => Math.abs(g.reduce((u, p, i) => { const q = g[(i + 1) % g.length]; return u + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; return out.filter(g => g.length > 2 && area(g) > 40); };
  const tidy = g => g.filter((p, i) => Math.abs(side(g[(i + g.length - 1) % g.length], g[(i + 1) % g.length], p)) > 60);
  const kind = g0 => { const g = tidy(g0), len = g.map((p, i) => Math.hypot(g[(i + 1) % g.length][0] - p[0], g[(i + 1) % g.length][1] - p[1])); if (g.length === 3) return 'triangle'; if (g.length !== 4) return 'other'; const right = g.every((p, i) => { const q = g[(i + 1) % 4], r = g[(i + 2) % 4]; return Math.abs((q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1])) < 60; }); return !right ? 'other' : Math.abs(len[0] - len[1]) < 8 ? 'square' : 'rectangle'; };
  const cutUp = list => list.reduce((ps, [a, b]) => ps.flatMap(g => split(g, dots[a], dots[b])), [pts]);
  const mid = g => [g.reduce((s, p) => s + p[0], 0) / g.length, g.reduce((s, p) => s + p[1], 0) / g.length], d = g => 'M ' + g.map(p => p.join(' ')).join(' L ') + ' Z';
  const HUES = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb923c', '#22d3ee', '#fda4af'];
  const [cuts, setCuts] = useState([]), [first, setFirst] = useState(null);
  const slots = join ? cutUp(Array.isArray(params.places) ? params.places : []).map(tidy) : [], pieces = (join && Array.isArray(params.pieces) ? params.pieces : []).slice(0, 7);
  const SPARE = { triangle: [[0, 70], [40, 0], [80, 70]], square: [[0, 0], [66, 0], [66, 66], [0, 66]], rectangle: [[0, 0], [110, 0], [110, 40], [0, 40]], circle: Array.from({ length: 20 }, (_, i) => [36 + 36 * Math.cos(i * 0.314), 36 + 36 * Math.sin(i * 0.314)]) };
  const pieceShape = p => (p.startsWith('slot-') ? slots[Number(p.slice(5)) - 1] : SPARE[p]), same = (a, b) => { const c = mid(a), e = mid(b), k = g => g.map(p => p.slice()), A = k(a).map(p => [p[0] - c[0], p[1] - c[1]]), B = k(b).map(p => [p[0] - e[0], p[1] - e[1]]); return A.length === B.length && A.every(p => B.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 6)); };
  const zones = {}; slots.forEach((s, k) => { const m = mid(s); zones['place-' + (k + 1)] = { x: OX + m[0] - 44, y: OY + m[1] - 40, w: 88, h: 80 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 26, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const got = join ? [] : cutUp(cuts), kinds = got.map(kind).sort().join(), fits = k => { const p = dd.inZone('place-' + (k + 1))[0]; return !!p && same(pieceShape(pieces[Number(p.slice(6)) - 1]), slots[k]); };
  const met = join ? slots.length > 0 && slots.every((_, k) => fits(k)) : cuts.length > 0 && kinds === [...want].sort().join();
  useEffect(() => { lumina.goal(met); lumina.scene(join ? { outline: params.shape, placesToFill: slots.length, filled: Object.values(dd.at).filter(Boolean).length } : { bigShape: params.shape, cutsMade: cuts.length, pieces: got.map(kind).map(k => (k === 'other' ? 'another shape' : k)) }); }, [cuts, dd.at, met]);
  const dot = i => { if (first === null || first === i) { playSound('pop', { loud: 0.5 }); setFirst(first === i ? null : i); return; } const [a, b] = [Math.min(first, i), Math.max(first, i)]; setFirst(null); const next = cutUp([...cuts, [a, b]]); if (cuts.some(c => c[0] === a && c[1] === b) || next.length === cutUp(cuts).length) { playSound('pop', { loud: 0.3 }); return; } playSound('snip'); setCuts(c => [...c, [a, b]]); };
  const paint = (g, k, extra = {}) => <g {...extra}><path d={d(g)} fill={HUES[k % 8]} stroke="#f8fafc" strokeWidth="2.5" strokeLinejoin="round" /><path d={d(g)} fill={Art.fill.shade} opacity="0.7" /></g>;
  return (
    <Panel title={join ? 'Fit the Pieces' : 'Cut the Shape'} caption={join ? 'Drag pieces to fill the shape.' : 'Tap one dot, then another, to cut. Tap a cut to take it away.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <g transform={`translate(${OX}, ${OY})`}>
          {join ? <g><path d={d(pts)} fill="#1e293b" stroke="#e2e8f0" strokeWidth="4" strokeLinejoin="round" />{slots.map((s, k) => { const m = mid(s), z = 'place-' + (k + 1); return <g key={k}><rect {...dd.zone(z)} x={m[0] - 44} y={m[1] - 40} width="88" height="80" rx="10" fill="transparent" />{dd.hover === z && <path d={d(s)} fill="#334155" style={{ pointerEvents: 'none' }} />}</g>; })}</g>
            : got.map((g, k) => { const m = mid(g), c = [bw / 2, bh / 2], L = Math.hypot(m[0] - c[0], m[1] - c[1]) || 1, s = got.length > 1 ? 7 : 0; return <g key={k} transform={`translate(${((m[0] - c[0]) / L) * s}, ${((m[1] - c[1]) / L) * s})`}>{paint(g, k)}</g>; })}
          {!join && cuts.map(([a, b], k) => <path key={k} id={'cut-' + (k + 1)} onClick={() => { playSound('pop'); setCuts(c => c.filter((_, i) => i !== k)); }} d={`M ${dots[a].join(' ')} L ${dots[b].join(' ')}`} stroke="#0f172a" strokeOpacity="0.01" strokeWidth="34" style={{ cursor: 'pointer' }} />)}
          {!join && dots.map((p, i) => <g key={i} id={'dot-' + (i + 1)} onClick={() => dot(i)} transform={`translate(${p[0]}, ${p[1]})`} style={{ cursor: 'pointer' }}><circle r="24" fill="transparent" /><circle r={first === i ? 15 : 11} fill={first === i ? '#fde68a' : '#f8fafc'} stroke="#0f172a" strokeWidth="3" /></g>)}
        </g>
        {join && <g><rect x="8" y="286" width={W - 16} height="136" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />{pieces.map((q, k) => { const g = pieceShape(q); if (!g) return null; const id = 'piece-' + (k + 1), c = mid(g), at = dd.at[id], t = at ? mid(slots[Number(at.slice(6)) - 1]) : null, p = dd.pos(id, t ? { x: OX + t[0], y: OY + t[1] } : { x: W / 2 + (k - (pieces.length - 1) / 2) * Math.min(150, 640 / pieces.length), y: 354 }), big = Math.max(...pieces.map(pieceShape).filter(Boolean).flatMap(u => { const m = mid(u); return u.map(v => Math.hypot(v[0] - m[0], v[1] - m[1])); })), s = at || (dd.dragging && dd.held === id) ? 1 : Math.min(1, 58 / big); return <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y}) scale(${s}) translate(${-c[0]}, ${-c[1]})`}><circle cx={c[0]} cy={c[1]} r={30 / s} fill="transparent" />{paint(g, k, dd.picked === id ? { opacity: 0.75 } : {})}</g>; })}</g>}
      </svg>
    </Panel>
  );
}
