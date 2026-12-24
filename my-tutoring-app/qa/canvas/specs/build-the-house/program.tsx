function Display({ params, lumina }) {
  // Build the house (ready for kindergarten): put shapes together to make a picture. A sign shows a finished picture in one
  // piece. On the plot lies its shadow, with no lines inside. Blocks lie on the grass, one more than needed. The child drags
  // blocks onto the shadow; a block settles on the nearest part of it, whether it fills that part or not, and can be moved.
  // params.picture: 'house' | 'icecream' | 'square' | 'rocket'. params.blocks: the blocks on the grass, left to right, by
  // SHAPE's names.
  const W = 680, H = 460;
  const SHAPE = {
    square: { d: 'M -52 -52 H 52 V 52 H -52 Z', c: '#3b82f6', say: 'square' }, roof: { d: 'M 0 -38 L 66 38 H -66 Z', c: '#ef4444', say: 'triangle' },
    ball: { d: 'M 0 -46 A 46 46 0 1 1 0 46 A 46 46 0 1 1 0 -46 Z', c: '#f472b6', say: 'circle' }, cone: { d: 'M -46 -50 H 46 L 0 58 Z', c: '#f59e0b', say: 'long triangle' },
    cornerA: { d: 'M -54 -54 V 54 H 54 Z', c: '#22c55e', say: 'triangle with a square corner' }, cornerB: { d: 'M -54 -54 H 54 V 54 Z', c: '#a855f7', say: 'triangle with a square corner' },
    body: { d: 'M -32 -58 H 32 V 58 H -32 Z', c: '#64748b', say: 'rectangle' }, nose: { d: 'M 0 -32 L 32 32 H -32 Z', c: '#ef4444', say: 'small triangle' }, fire: { d: 'M -32 -26 H 32 L 0 26 Z', c: '#fb923c', say: 'small triangle, point down' },
  };
  // Where each part of a picture goes, around the middle of the plot. Corner blocks are drawn on the same middle.
  const PICTURE = {
    house: { name: 'a house', parts: [['roof', 0, -70], ['square', 0, 20]] }, icecream: { name: 'an ice cream', parts: [['ball', 0, -58], ['cone', 0, 26]] },
    square: { name: 'one big square', parts: [['cornerA', 0, 0], ['cornerB', 0, 0]] }, rocket: { name: 'a rocket', parts: [['nose', 0, -88], ['body', 0, 2], ['fire', 0, 86]] },
  };
  const pic = PICTURE[params.picture] ? params.picture : 'house', parts = PICTURE[pic].parts;
  const blocks = (Array.isArray(params.blocks) && params.blocks.length ? params.blocks : ['square', 'ball', 'roof']).filter(b => SHAPE[b]).slice(0, 4);
  const PLOT = { x: 400, y: 158 }, SIZE = 1.22;
  // The point a finger aims at for a part: the two corner blocks have theirs in their own halves.
  const aim = k => { const [s, x, y] = parts[k], off = s === 'cornerA' ? [-18, 18] : s === 'cornerB' ? [18, -18] : [0, 0]; return { x: PLOT.x + (x + off[0]) * SIZE, y: PLOT.y + (y + off[1]) * SIZE }; };
  const home = i => ({ x: W / 2 + (i - (blocks.length - 1) / 2) * 158, y: 384 });
  const [at, setAt] = useState(() => blocks.map(() => -1));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(parts.every(([s], k) => at.filter(p => p === k).length === 1 && blocks[at.indexOf(k)] === s));
    lumina.scene({ picture: PICTURE[pic].name, blocksOnTheGrass: blocks.filter((b, i) => at[i] < 0).map(b => SHAPE[b].say), blocksOnThePlot: blocks.filter((b, i) => at[i] >= 0).map(b => SHAPE[b].say) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const far = k => { const a = aim(k); return Math.hypot(p.x - a.x, p.y - a.y); };
    // On the big square both parts share one middle, so a corner block goes to the half it can fill; there is no aiming at a half.
    const turned = parts.findIndex(([s]) => s === blocks[i]);
    const k = p.y > 318 || p.x < 240 ? -1 : pic === 'square' && turned >= 0 ? turned : parts.map((_, j) => j).reduce((a, j) => (far(j) < far(a) ? j : a), 0);
    setAt(a => a.map((x, j) => (j === i ? k : x === k ? -1 : x)));
  };

  const block = i => {
    const s = SHAPE[blocks[i]], held = drag && drag.i === i, k = at[i];
    const p = held ? drag : k >= 0 ? { x: PLOT.x + parts[k][1] * SIZE, y: PLOT.y + parts[k][2] * SIZE } : home(i);
    return <g key={i} id={'block-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held || k >= 0 ? SIZE : 1})`, transition: held ? 'none' : 'transform .3s ease-out' }}>
      {k < 0 && <rect x="-56" y="-56" width="112" height="112" fill="transparent" />}{k < 0 && <path d={s.d} fill="#000" opacity="0.25" transform="translate(5 7)" />}
      <path d={s.d} fill={s.c} stroke={Art.line(s.c)} strokeOpacity="0.6" strokeWidth="2.5" strokeLinejoin="round" /><path d={s.d} fill="url(#bhShade)" style={{ pointerEvents: 'none' }} />
    </g>;
  };
  const whole = (fill, line) => parts.map(([s, x, y], k) => <path key={k} d={SHAPE[s].d} transform={`translate(${x} ${y})`} fill={fill} stroke={Art.line(fill)} strokeWidth="3" strokeLinejoin="round" />);
  const list = blocks.map((_, i) => i), isHeld = i => !!drag && drag.i === i;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="bhShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.2" /></linearGradient>
          <linearGradient id="bhSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="bhGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#1a402c" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#bhSky)" />
          <path d="M 0 250 Q 150 210 330 240 T 680 232 V 320 H 0 Z" fill="#153423" /><path d={`M 0 300 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#bhGrass)" />
          {/* the sign with the finished picture, in one colour and one piece */}
          <rect x="106" y="200" width="14" height="116" fill="#92400e" /><rect x="24" y="30" width="182" height="184" rx="12" fill="#000" opacity="0.2" /><rect x="20" y="24" width="182" height="184" rx="12" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="6" /><g transform="translate(111 116) scale(.66)">{whole('#0f766e', '#0f766e')}</g>
          {/* the plot and the shadow */}
          <rect x="252" y="8" width="296" height="300" rx="16" fill="#17345c" stroke="#60a5fa" strokeWidth="4" strokeDasharray="14 10" /><g transform={`translate(${PLOT.x} ${PLOT.y}) scale(${SIZE})`}>{whole('#a8a29e', '#a8a29e')}</g>
          <g transform="translate(618 190)"><rect x="-9" y="46" width="18" height="70" fill="#92400e" /><circle cy="26" r="42" fill="#5fa052" /><circle cx="-24" cy="46" r="26" fill="#6cb05e" /><circle cx="26" cy="46" r="25" fill="#549547" /></g>
        </g>
        {parts.map((_, k) => { const a = aim(k); return <rect key={k} id={'part-' + k} x={a.x - 12} y={a.y - 12} width="24" height="24" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />; })}
        {list.filter(i => at[i] >= 0 && !isHeld(i)).map(block)}
        {list.filter(i => at[i] < 0 && !isHeld(i)).map(block)}
        {drag && block(drag.i)}
      </svg>
    </Panel>
  );
}
