function Display({ params, lumina }) {
  // Tower to the nest (preschool, age 4): which shapes stack. A baby bird has fallen out of its nest; the child builds a
  // tower of blocks up to the nest so Bear can climb up and put it back. Blocks stand or fall like real ones: a block
  // lands on what is under it, falls off when its middle hangs over the edge, and nothing stays on a ball or a cone.
  // The kit's settleStack (where each block ends up), useDragDrop (drag or tap, with onDrop) and Buddy (Bear).
  // It stands in the kit's Art.Scene (a meadow by day); every block that lands on the grass or the tower lands in dust.
  // params.blocks: shapes in the toy box, 'box' | 'ball' | 'cone'. params.nest: how many box-heights up the nest is.
  const W = 680, H = 450, FLOOR = 404, UNIT = 62;
  const shapes = (Array.isArray(params.blocks) && params.blocks.length ? params.blocks : ['box', 'box', 'box']).slice(0, 4);
  const need = Number(params.nest) || 3;
  const SIZE = { box: [104, UNIT], ball: [UNIT, UNIT], cone: [86, UNIT] };
  const COLOR = ['#ef4444', '#3b82f6', '#f59e0b', '#22c55e'];
  const ids = shapes.map((_, i) => 'block-' + i);
  const svgRef = useRef(null);
  const [drops, setDrops] = useState([]);
  const [landed, setLanded] = useState({ n: 0, id: null });
  const YARD = { x: 190, y: 60, w: 330, h: FLOOR - 60 };
  const dnd = useDragDrop({ svgRef, zones: { yard: YARD }, reach: 30, onDrop: (id, zone, p) => {
    setDrops(ds => {
      const rest = ds.filter(d => d.id !== id);
      if (zone !== 'yard') return rest;
      setLanded(q => ({ n: q.n + 1, id }));
      const i = ids.indexOf(id), [w, h] = SIZE[shapes[i]];
      return [...rest, { id, x: Math.max(YARD.x + w / 2, Math.min(YARD.x + YARD.w - w / 2, p.x)), w, h, shape: shapes[i] }];
    });
  } });
  const stack = settleStack(drops, FLOOR);
  const nestY = FLOOR - need * UNIT;
  const reached = stack.height >= need * UNIT - 1;

  useEffect(() => {
    lumina.goal(reached);
    lumina.scene({ inTheToyBox: shapes.filter((s, i) => !drops.some(d => d.id === ids[i])), towerIs: `${stack.filter(b => !b.fell).length} blocks standing`,
      fellOff: stack.filter(b => b.fell).map(b => b.shape), standingOrderFromTheBottom: stack.filter(b => !b.fell).sort((a, b) => b.y - a.y).map(b => b.shape) });
  }, [drops]);

  const home = i => ({ x: 60 + (i % 2) * 70, y: 368 - Math.floor(i / 2) * 84 });
  const look = (shape, c, w, h) => shape === 'ball'
    ? <g><circle r={h / 2} fill={c} stroke={Art.line(c)} strokeWidth="3" /><path d={`M ${-h / 2 + 6} 0 Q 0 ${-h / 3} ${h / 2 - 6} 0`} fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="4" /></g>
    : shape === 'cone'
      ? <g><path d={`M ${-w / 2} ${h / 2} L 0 ${-h / 2} L ${w / 2} ${h / 2} Z`} fill={c} stroke={Art.line(c)} strokeWidth="3" strokeLinejoin="round" /><path d={`M ${-w / 4} ${h / 6} H ${w / 4}`} stroke="#fff" strokeWidth="6" /></g>
      : <g><rect x={-w / 2} y={-h / 2} width={w} height={h} rx="6" fill={c} stroke={Art.line(c)} strokeWidth="3" /><rect x={-w / 2 + 10} y={-h / 2 + 10} width={w - 20} height={h - 20} rx="4" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="3" /></g>;

  return (
    <Panel title="The Nest" caption="Drag a block to the grass, or tap a block and then the grass.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={FLOOR} decor={false} sun={{ x: 96, y: 72 }} clouds={0}>
        <Art.Cloud x={300} y={58} s={0.8} />
        <rect {...dnd.zone('yard')} x={YARD.x} y={YARD.y} width={YARD.w} height={YARD.h} fill="transparent" />
        {/* the tree and its nest */}
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={615} y={FLOOR + 4} w={110} />
          <path d={`M 590 ${FLOOR} Q 600 240 586 40 L 624 36 Q 632 240 640 ${FLOOR} Z`} fill="#92400e" /><path d={`M 590 ${FLOOR} Q 600 240 586 40 L 624 36 Q 632 240 640 ${FLOOR} Z`} fill={Art.fill.cylinder} />
          <path d={`M 600 ${nestY + 8} Q 560 ${nestY + 2} 520 ${nestY + 10}`} stroke="#92400e" strokeWidth="12" fill="none" strokeLinecap="round" />
          <circle cx="640" cy="40" r="60" fill="#4d9a3a" /><circle cx="640" cy="40" r="60" fill={Art.fill.sheen} /><circle cx="590" cy="20" r="40" fill="#63b04f" /><circle cx="590" cy="20" r="40" fill={Art.fill.sheen} />
          <path d={`M 504 ${nestY + 4} Q 530 ${nestY + 26} 560 ${nestY + 4} Z`} fill="#a16207" stroke="#ffc46e" strokeWidth="3" />
          <path d={`M 190 ${nestY} H 520`} stroke="#1e293b" strokeOpacity="0.25" strokeWidth="3" strokeDasharray="8 8" />
          <text x="520" y={FLOOR + 32} fontSize="34">🐣</text>
          <Buddy kind="bear" x={556} y={FLOOR + 2} size={0.5} mood="sad" />
          <Art.Shadow x={95} y={FLOOR + 4} w={170} /><rect x="20" y="230" width="150" height={FLOOR - 230} rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" opacity="0.92" /><rect x="20" y="230" width="150" height={FLOOR - 230} rx="10" fill={Art.fill.shade} />
        </g>
        {shapes.map((shape, i) => {
          const id = ids[i], [w, h] = SIZE[shape], b = stack.find(s => s.id === id);
          const spot = b ? { x: b.x, y: b.fell ? FLOOR - w / 2 + (shape === 'ball' ? w / 2 - h / 2 : 0) : b.y - h / 2 } : home(i);
          const p = dnd.pos(id, b ? spot : home(i)), held = dnd.held === id, small = !b && !held ? 0.62 : 1;
          const tilt = b && b.fell && !held && shape !== 'ball' ? 90 * (b.side || 1) : 0;
          return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${p.x}px, ${p.y}px) rotate(${tilt}deg) scale(${small * (held ? 1.08 : 1)})`, transition: dnd.dragging && held ? 'none' : 'transform .35s ease-in' }}>
            <rect x={-w / 2 - 10} y={-h / 2 - 10} width={w + 20} height={h + 20} fill="transparent" />
            {held && !dnd.dragging && <rect x={-w / 2 - 8} y={-h / 2 - 8} width={w + 16} height={h + 16} rx="10" fill="none" stroke="#22d3ee" strokeWidth="4" strokeDasharray="6 5" />}
            {look(shape, COLOR[i % 4], w, h)}
            {shape === 'ball' ? <circle r={h / 2} fill={Art.fill.sheen} /> : shape === 'box' ? <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="6" fill={Art.fill.shade} /> : null}
          </g>;
        })}
        {(() => { const b = stack.find(q => q.id === landed.id); return b ? <Art.Burst x={b.x} y={b.fell ? FLOOR : b.y} kind="dust" play={landed.n || null} /> : null; })()}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
