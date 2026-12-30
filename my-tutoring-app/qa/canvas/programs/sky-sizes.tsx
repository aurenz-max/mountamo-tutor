// Sky sizes (K science). Balls that stand for the Sun, the Earth and the Moon. In an order round the child puts them on stands from
// small to big; a pea, an orange or a giant ball can stand for one of them. In a row round the child lays Moons side by side across the
// Earth, or Earths across the Sun, until they reach from edge to edge. Sizes are true to each other as far as a screen can show them.
// params.round: 'order' | 'row'. params.balls: for order, 3 of BALLS. params.wide: for row, 'earth' (Moons across it) or 'sun' (Earths across it).
// params.look: true shows the balls all drawn the same size on the tray, the way far things look. params.title: the Panel's title.
// params.say: { of, choices } the biggest or smallest by name; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  // spoken name, true size (Moon is 1), how big it is drawn on a stand
  const BALLS = { moon: ['Moon', 1, 15], earth: ['Earth', 3.7, 42], sun: ['Sun', 400, 116], pea: ['a tiny seed', 0.9, 6], marble: ['a marble', 3.7, 20], beach: ['a ball as tall as a house', 400, 116] };
  const order = params.round !== 'row', given = (Array.isArray(params.balls) ? params.balls : []).filter(b => BALLS[b]).slice(0, 3), balls = given.length === 3 ? given : ['sun', 'moon', 'earth'], same = params.look === true, W = 680, svgRef = useRef(null);
  const wide = params.wide === 'sun' ? 'sun' : 'earth', bit = wide === 'sun' ? 'earth' : 'moon', NEED = wide === 'sun' ? 9 : 4, SPAN = wide === 'sun' ? 540 : 316, D = SPAN / NEED, TOT = NEED + 2;
  const H = order ? 470 : 466, STANDS = [{ x: 96, w: 130 }, { x: 256, w: 150 }, { x: 508, w: 300 }];
  const ZONES = Object.fromEntries(STANDS.map((s, i) => ['stand' + (i + 1), { x: s.x - s.w / 2, y: 30, w: s.w, h: 290 }]));
  const dnd = useDragDrop({ svgRef, zones: order ? ZONES : {}, reach: 24, onDrop: (b, z) => { if (z) { balls.forEach(o => { if (o !== b && dnd.at[o] === z) dnd.move(o, null); }); playSound('pop', { loud: 0.35 }); } } });
  const [row, setRow] = useState(0), at = b => (dnd.dragging && dnd.held === b ? null : dnd.at[b] || null), on = [1, 2, 3].map(i => balls.find(b => at(b) === 'stand' + i) || null), now = on.join() + row;
  useEffect(() => { if (order && dnd.picked) lumina.say(BALLS[dnd.picked][0]); }, [dnd.picked]);
  useEffect(() => {
    lumina.goal(order ? on.every(Boolean) && BALLS[on[0]][1] < BALLS[on[1]][1] && BALLS[on[1]][1] < BALLS[on[2]][1] : row === NEED);
    lumina.scene(order ? { stands: ['small stand', 'middle stand', 'big stand'].map((s, i) => `${s}: ${on[i] ? BALLS[on[i]][0] : 'empty'}`), onTheTray: balls.filter(b => !at(b)).map(b => BALLS[b][0]), ...(same ? { onTheTray2: 'they are all drawn the same size there' } : {}) } : { bigBall: BALLS[wide][0], laidAcrossIt: `${row} ${BALLS[bit][0]}${row === 1 ? '' : 's'}`, reachesTheEdge: row * D < SPAN - 1 ? 'there is still room' : row === NEED ? 'they reach from edge to edge' : 'they stick out past the edge' });
  }, [now]);
  useEffect(() => { const q = params.say; if (!q || !Array.isArray(q.choices)) return; const s = balls.filter(b => q.choices.includes(BALLS[b][0])).sort((a, b) => BALLS[a][1] - BALLS[b][1]), a = q.of === 'biggest' ? s[s.length - 1] : s[0]; if (a) lumina.answer(BALLS[a][0], Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  const ball = (b, r) => (b === 'earth' ? <Drawn thing="earth" x={0} y={-r * 0.05} fontSize={r * 1.84} textAnchor="middle" dominantBaseline="middle">⬜</Drawn> : b === 'moon' ? <g><circle r={r} fill="#d9d9d2" stroke="#fff" strokeWidth={Math.min(2, r / 8)} />{[[0.3, -0.35, 0.22], [-0.35, 0.05, 0.26], [0.25, 0.4, 0.18]].map(([x, y, c]) => <circle key={x} cx={x * r} cy={y * r} r={c * r} fill="#a8a8a0" />)}</g>
    : b === 'sun' ? <g><circle r={r} fill="#fbbf24" stroke="#fef3c7" strokeWidth="3" /><circle r={r} fill={Art.fill.sheen} opacity="0.55" />{Array.from({ length: 26 }, (_, k) => { const a = k * 2.4, d = r * 0.86 * Math.sqrt((k + 0.5) / 26); return <ellipse key={k} cx={d * Math.cos(a)} cy={d * Math.sin(a)} rx={r * (0.07 + (k % 3) * 0.02)} ry={r * 0.045} transform={`rotate(${k * 47} ${d * Math.cos(a)} ${d * Math.sin(a)})`} fill="#f97316" opacity="0.45" />; })}</g>
      : <g><circle r={r} fill={{ pea: '#84cc16', marble: '#22d3ee', beach: '#fb7185' }[b]} stroke="#fff" strokeWidth={Math.min(3, Math.max(1, r / 8))} /><path d={`M ${-r * 0.5} ${-r * 0.4} Q 0 ${-r * 0.9} ${r * 0.5} ${-r * 0.4}`} stroke="#fff" strokeOpacity="0.7" strokeWidth={Math.max(1, r * 0.08)} fill="none" strokeLinecap="round" /></g>);
  const stars = Array.from({ length: 50 }, (_, k) => <circle key={k} cx={16 + (k * 137) % 648} cy={14 + (k * 71) % 320} r={1 + (k % 3) * 0.6} fill="#fff" opacity="0.65" />);
  const tr = b => (same ? 32 : { moon: 13, earth: 26, sun: 44, pea: 6, marble: 17, beach: 44 }[b]);
  const piece = (b, i) => { const z = at(b), held = dnd.held === b, k = z ? Number(z[5]) - 1 : 0, r = z ? BALLS[b][2] : tr(b), home = z ? { x: STANDS[k].x, y: 296 - Math.max(r, 6) } : { x: 130 + i * 210, y: 400 }, q = dnd.pos(b, home); return <g key={b} {...dnd.item(b)} aria-label={BALLS[b][0]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)`, transition: held && dnd.dragging ? 'none' : 'transform .25s ease-out' }}><circle r={Math.max(44, r + 4)} fill="#fff" fillOpacity={held ? 0.14 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" /><g style={{ pointerEvents: 'none' }}>{ball(b, r)}{!z && ['sun', 'moon', 'earth'].includes(b) && <text x={tr(b) + 12} y="7" fontSize="20" fontWeight="800" fill="#e2e8f0">{BALLS[b][0]}</text>}</g></g>; };
  const X0 = (W - SPAN) / 2, CY = wide === 'sun' ? 170 : 176;
  return (
    <Panel title={params.title || 'Sky Sizes'} caption={order ? 'Drag each ball to a stand, small to big. Tap a ball to hear it.' : `Tap plus to lay one more across. Tap minus to take one off.`}>
      <svg ref={svgRef} {...(order ? dnd.svg : {})} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><clipPath id="ssClip"><rect x="8" y="8" width={W - 16} height="336" rx="16" /></clipPath><g clipPath="url(#ssClip)" style={{ pointerEvents: 'none' }}><rect width={W} height="346" fill="#0b1238" />{stars}
          {order ? STANDS.map((s, i) => <g key={i}><rect x={s.x - s.w / 2} y="298" width={s.w} height="16" rx="6" fill="#a86a30" stroke="#f0b574" strokeWidth="2.5" /><rect x={s.x - 9} y="314" width="18" height="34" fill="#8a5226" /></g>)
            : <g><g transform={`translate(${W / 2} ${wide === 'sun' ? CY + 20 : CY})`}>{wide === 'sun' ? <g>{ball('sun', SPAN / 2)}</g> : ball('earth', SPAN / 2)}</g><path d={`M ${X0} ${CY - D * 0.7 - 8} v ${D * 1.4 + 16} M ${X0 + SPAN} ${CY - D * 0.7 - 8} v ${D * 1.4 + 16}`} stroke="#fff" strokeWidth="3" strokeDasharray="7 6" />{Array.from({ length: row }, (_, k) => <g key={k} transform={`translate(${X0 + D * (k + 0.5)} ${CY})`}>{ball(bit, D / 2)}</g>)}</g>}</g>
        {order && STANDS.map((s, i) => { const z = 'stand' + (i + 1), b = ZONES[z]; return <rect key={z} {...dnd.zone(z)} id={z} x={b.x} y={b.y} width={b.w} height={b.h} rx="14" fill="transparent" stroke="#fff" strokeOpacity={dnd.hover === z ? 0.9 : dnd.held ? 0.35 : 0} strokeWidth="3" strokeDasharray="9 7" />; })}
        <rect x="8" y="352" width={W - 16} height={H - 360} rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {order ? <g>{balls.map((b, i) => (dnd.held === b ? null : piece(b, i)))}{balls.map((b, i) => (dnd.held === b ? piece(b, i) : null))}</g>
          : <g>{[['minus', 236, row > 0], ['plus', 444, row < TOT]].map(([k, x, can]) => <g key={k} id={k} role="button" aria-label={k === 'plus' ? 'one more' : 'take one off'} onClick={() => { if (!can) return; setRow(r => r + (k === 'plus' ? 1 : -1)); playSound('pop', { loud: 0.35 }); }} opacity={can ? 1 : 0.4} style={{ cursor: 'pointer' }}><rect x={x - 70} y="364" width="140" height="82" rx="18" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="3" /><path d={`M ${x - 46} 405 h 30 ${k === 'plus' ? `M ${x - 31} 390 v 30` : ''}`} stroke="#fbbf24" strokeWidth="7" strokeLinecap="round" /><g transform={`translate(${x + 30} 405)`} style={{ pointerEvents: 'none' }}>{ball(bit, 26)}</g></g>)}</g>}
      </svg>
    </Panel>
  );
}
