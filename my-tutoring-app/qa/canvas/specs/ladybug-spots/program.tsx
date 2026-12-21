function Display({ params, lumina }) {
  // Ladybug Spots (preschool, age 3): the first marks a finger makes on purpose are dots. Ladybugs on a leaf have lost
  // their spots; the child dabs spots on with a finger. The spots stay as dabbed. Dots on purpose, in a place, then on
  // each side: early pre-writing and the first idea of "each". The kit's useDraw keeps the marks and shapeOf reads a dot.
  // params.bugs: how many ladybugs (1 | 2). params.need: spots on each bug (1-4). params.eachWing: true wants a spot on
  // each wing. params.color: 'red' | 'yellow' | 'orange'. params.leafSpots: false means the leaf must stay clean (spots only on the bug).
  // It stands in the kit's Art.Scene (a lawn seen from above, with no flowers or butterfly to mistake for a place to dab);
  // every finished mark gives a small pop where it landed, wherever that is.
  const W = 680, H = 450;
  const bugs = Number(params.bugs) === 2 ? 2 : 1;
  const need = Math.max(1, Math.min(4, Number(params.need) || 3));
  const eachWing = params.eachWing === true;
  const leafClean = params.leafSpots === false;
  const shell = params.color === 'yellow' ? ['#facc15', '#a16207'] : params.color === 'orange' ? ['#fb923c', '#9a3412'] : ['#ef4444', '#7f1d1d'];
  const BUG = bugs === 1 ? [{ x: 250, y: 250 }] : [{ x: 200, y: 250 }, { x: 470, y: 250 }];
  const RX = 105, RY = 90, LEAF = { x: 560, y: 260, rx: 90, ry: 150 };
  const svgRef = useRef(null);
  const draw = useDraw({ svgRef, max: 24 });
  const done = draw.strokes.filter((s, i) => !(draw.drawing && i === draw.strokes.length - 1));
  const marks = done.map(shapeOf);
  const onBug = (p, b) => ((p.x - b.x) / RX) ** 2 + ((p.y - b.y) / RY) ** 2 < 1;
  const onLeaf = p => leafClean && bugs === 1 && ((p.x - LEAF.x) / LEAF.rx) ** 2 + ((p.y - LEAF.y) / LEAF.ry) ** 2 < 1;
  // A spot is a dab: a dot, or a mark a young finger smudged a little (smaller than a fingertip's wander), never a line.
  const dab = m => m.kind === 'dot' || (m.box.w < 40 && m.box.h < 40);
  const dots = marks.filter(dab);
  const perBug = BUG.map(b => dots.filter(d => onBug(d.center, b)));
  const lines = marks.filter(m => !dab(m)).length;
  const leafMarks = marks.filter(m => onLeaf(m.center)).length;
  const met = () => perBug.every((ds, i) => ds.length >= need && (!eachWing || (ds.some(d => d.center.x < BUG[i].x - 6) && ds.some(d => d.center.x > BUG[i].x + 6))))
    && (!leafClean || leafMarks === 0);
  useEffect(() => {
    lumina.goal(met());
    lumina.scene({
      ladybugs: BUG.map((b, i) => `ladybug ${bugs === 2 ? (i ? 'on the right' : 'on the left') : ''} has ${perBug[i].length} spots${eachWing ? ` (${perBug[i].filter(d => d.center.x < b.x).length} on the left wing, ${perBug[i].filter(d => d.center.x >= b.x).length} on the right)` : ''}`.replace('  ', ' ')),
      ...(leafClean && bugs === 1 ? { marksOnTheLeaf: leafMarks } : {}),
      linesAndScribbles: lines,
    });
  }, [done.length, draw.drawing]);

  const bug = (b, i) => <g key={i} style={{ pointerEvents: 'none' }}>
    <Art.Shadow x={b.x + 8} y={b.y + RY - 4} w={RX * 2} h={18} />
    {[-1, 1].map(s => [-40, 0, 40].map(dy => <path key={s + ':' + dy} d={`M ${b.x + s * 80} ${b.y + dy} l ${s * 40} ${dy / 3 + 10}`} stroke="#1c1917" strokeWidth="7" strokeLinecap="round" />))}
    <circle cx={b.x} cy={b.y - RY + 4} r="46" fill="#1c1917" />
    {[-1, 1].map(s => <path key={s} d={`M ${b.x + s * 16} ${b.y - RY - 34} q ${s * 10} -26 ${s * 30} -30`} stroke="#1c1917" strokeWidth="5" fill="none" strokeLinecap="round" />)}
    {[-1, 1].map(s => <circle key={'e' + s} cx={b.x + s * 18} cy={b.y - RY - 10} r="9" fill="#fff" />)}
    <ellipse cx={b.x} cy={b.y} rx={RX} ry={RY} fill={shell[0]} stroke={shell[1]} strokeWidth="5" />
    <ellipse cx={b.x} cy={b.y} rx={RX} ry={RY} fill={Art.fill.sheen} />
    <path d={`M ${b.x} ${b.y - RY} V ${b.y + RY}`} stroke="#1c1917" strokeWidth="6" />
    <ellipse cx={b.x - 50} cy={b.y - 40} rx="22" ry="12" fill="#fff" opacity="0.3" transform={`rotate(-30 ${b.x - 50} ${b.y - 40})`} />
  </g>;

  return (
    <Panel title="Ladybug Spots" caption="Tap with one finger to make a spot.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...draw.svg} style={{ ...draw.svg.style, width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="lawn" decor={false} life={false}>
        <rect id="board" width={W} height={H} rx="14" fill="transparent" />
        {leafClean && bugs === 1 && <g style={{ pointerEvents: 'none' }}><Art.Shadow x={LEAF.x + 8} y={LEAF.y + LEAF.ry - 8} w={LEAF.rx * 2} h={16} /><ellipse cx={LEAF.x} cy={LEAF.y} rx={LEAF.rx} ry={LEAF.ry} fill="#86efac" stroke="#15803d" strokeWidth="5" /><ellipse cx={LEAF.x} cy={LEAF.y} rx={LEAF.rx} ry={LEAF.ry} fill={Art.fill.shade} />
          <path d={`M ${LEAF.x} ${LEAF.y - LEAF.ry + 10} V ${LEAF.y + LEAF.ry + 30}`} stroke="#15803d" strokeWidth="6" /></g>}
        {BUG.map(bug)}
        <g style={{ pointerEvents: 'none' }} fill="none" stroke="#1c1917" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round">
          {draw.strokes.map((s, i) => <path key={i} d={draw.path(s)} />)}
        </g>
        {marks.length > 0 && <Art.Burst x={marks[marks.length - 1].center.x} y={marks[marks.length - 1].center.y} kind="pop" size={0.6} color="#fef9c3" play={done.length} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
