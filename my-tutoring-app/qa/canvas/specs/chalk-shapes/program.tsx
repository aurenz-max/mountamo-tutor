function Display({ params, lumina }) {
  // Chalk shapes (preschool, age 4): the pre-writing strokes in the order children learn them. A chalkboard picture
  // needs one thing drawn: rain falling down from a cloud, a road across to a house, a ball for a seal, a ribbon
  // down and across a present, a window on a house. The child draws with a finger in chalk; the chalk stays as drawn.
  // The kit's useDraw keeps the strokes and shapeOf and crossOf say what each one is.
  // The board hangs on a wall in the kit's Art.Scene (a room), with a chalk ledge; each stroke ends in a puff of chalk dust.
  // params.make: 'rain' | 'road' | 'ball' | 'ribbon' | 'window'. params.chalk: the chalk colour.
  const W = 680, H = 450;
  const make = ['rain', 'road', 'ball', 'ribbon', 'window'].includes(params.make) ? params.make : 'rain';
  const chalk = params.chalk || '#f8fafc';
  const svgRef = useRef(null);
  const draw = useDraw({ svgRef, max: 16 });
  const done = draw.strokes.filter((s, i) => !(draw.drawing && i === draw.strokes.length - 1));
  const shapes = done.map(shapeOf);
  const [ends, setEnds] = useState(0);
  useEffect(() => { if (!draw.drawing && draw.strokes.length) setEnds(n => n + 1); }, [draw.drawing]);
  const lastStroke = draw.strokes[draw.strokes.length - 1], tip = lastStroke ? lastStroke[lastStroke.length - 1] : { x: 0, y: 0 };

  const BOX = { x: 240, y: 170, w: 200, h: 150 }, WALL = { x: 220, y: 180, w: 240, h: 200 };
  const inside = (p, r) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
  const met = () => {
    if (make === 'rain') return shapes.filter(s => s.kind === 'line' && s.dir === 'down' && s.from.y > 100 && s.from.y < 220 && s.center.x > 220 && s.center.x < 460).length >= 2;
    if (make === 'road') return shapes.some(s => s.kind === 'line' && s.dir === 'across' && s.box.w >= 250 && s.center.y > 250 && s.center.y < 420);
    if (make === 'ball') return shapes.some(s => s.kind === 'circle' && s.box.w >= 50 && s.center.y < 270 && s.center.x > 220 && s.center.x < 460);
    if (make === 'ribbon') { for (let i = 0; i < done.length; i++) for (let j = i + 1; j < done.length; j++) { const c = crossOf(done[i], done[j]); if (c && inside(c, BOX)) return true; } return false; }
    return shapes.some(s => s.kind === 'square' && s.box.w >= 45 && s.box.h >= 45 && inside(s.center, WALL) && s.box.w < WALL.w);
  };
  useEffect(() => {
    lumina.goal(met());
    lumina.scene({ picture: { rain: 'a cloud over a field', road: 'a car on the left, a house on the right', ball: 'a seal with its nose up', ribbon: 'a present with no ribbon', window: 'a house with no window' }[make],
      chalkMarks: shapes.length ? shapes.map(s => (s.kind === 'line' ? `a line going ${s.dir}` : `a ${s.kind}`)) : 'none yet' });
  }, [done.length, draw.drawing]);

  return (
    <Panel title="The Chalkboard" caption="Draw with your finger.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...draw.svg} style={{ ...draw.svg.style, width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="room" ground={424} window={false} wall="#fcd9a8">
        <rect x="20" y="24" width={W - 32} height={H - 34} rx="12" fill="#000" opacity="0.3" filter={Art.filter.soft} style={{ pointerEvents: 'none' }} />
        <rect id="board" x="10" y="10" width={W - 20} height={H - 20} rx="14" fill="#1f3b2d" stroke="#92400e" strokeWidth="12" />
        <g style={{ pointerEvents: 'none' }}>
          <rect x="10" y="10" width={W - 20} height={H - 20} rx="14" fill="none" stroke={Art.fill.wood} strokeWidth="12" />
          <rect x="16" y="16" width={W - 32} height={H - 32} rx="9" fill={Art.fill.shade} opacity="0.35" />
          <rect x="70" y={H - 22} width={W - 140} height="14" rx="4" fill="#b45309" /><rect x="70" y={H - 22} width={W - 140} height="14" rx="4" fill={Art.fill.wood} opacity="0.6" />
          {[['#f8fafc', 110], ['#fde68a', 140], ['#f9a8d4', 168]].map(([c, x]) => <rect key={x} x={x} y={H - 30} width="22" height="9" rx="4" fill={c} />)}
          <rect x="520" y={H - 36} width="58" height="18" rx="5" fill="#475569" /><rect x="520" y={H - 26} width="58" height="8" rx="3" fill="#cbd5e1" />
        </g>
        <g style={{ pointerEvents: 'none' }} fill="none" stroke="#cbd5e1" strokeOpacity="0.75" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          {make === 'rain' && <g><path d="M 250 120 Q 230 80 270 72 Q 290 34 340 48 Q 380 28 410 62 Q 450 66 440 104 Q 450 124 420 124 H 270 Q 248 126 250 120 Z" />
            <path d="M 40 400 Q 200 380 340 396 T 640 392" /><path d="M 120 400 v -22 M 128 400 l 8 -18 M 560 396 v -24 M 568 396 l 8 -16" /></g>}
          {make === 'road' && <g><Drawn x="110" y="330" fontSize="64" textAnchor="middle" fill="#fff" stroke="none">🚗</Drawn>
            <path d="M 520 330 V 250 L 580 206 L 640 250 V 330 Z" /><path d="M 568 330 V 296 H 594 V 330" /></g>}
          {make === 'ball' && <g><Drawn x="340" y="400" fontSize="110" textAnchor="middle" fill="#fff" stroke="none">🦭</Drawn></g>}
          {make === 'ribbon' && <g><rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx="6" /><path d={`M ${BOX.x - 10} ${BOX.y} H ${BOX.x + BOX.w + 10}`} /></g>}
          {make === 'window' && <g><path d={`M ${WALL.x} ${WALL.y + WALL.h} V ${WALL.y} H ${WALL.x + WALL.w} V ${WALL.y + WALL.h}`} /><path d={`M ${WALL.x - 30} ${WALL.y + 4} L 340 80 L ${WALL.x + WALL.w + 30} ${WALL.y + 4}`} />
            <path d={`M 370 ${WALL.y + WALL.h} V 300 H 420 V ${WALL.y + WALL.h}`} /><path d={`M 180 ${WALL.y + WALL.h} H 500`} /></g>}
        </g>
        <g style={{ pointerEvents: 'none' }} fill="none" stroke={chalk} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
          {draw.strokes.map((s, i) => <path key={i} d={draw.path(s)} />)}
        </g>
        <Art.Burst x={tip.x} y={tip.y} kind="dust" color={chalk} play={ends || null} size={0.8} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
