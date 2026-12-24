function Display({ params, lumina }) {
  // A digger with a two-part arm: the near joint (at the cab) swings the first part, the far joint (the elbow) bends
  // the second part, and the digger can drive along the ground. A ring hangs on a rope. More than one mix of the three
  // moves can bring the bucket to the same place, so when one joint is stuck the other moves can make up for it.
  // params.start: { tile, near, far }: the digger's tile (1-3) and each joint's position (1-5).
  // params.ring: { x, y }: where the ring hangs, in picture units.
  // params.stuck: 'near' | 'far' | 'none'. params.drive: the digger can drive. params.mud: tiles it cannot stand on.
  // params.tiles: how many spots the digger can stand on (3 or 4).
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // A steel box beam of a digger's arm along a path.
  const beam = (d, w, key) => (
    <g key={key} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
      <path d={d} stroke="#ffd766" strokeOpacity="0.14" strokeWidth={w + 11} /><path d={d} stroke="#ffdf87" strokeWidth={w + 3.4} />
      <path d={d} stroke="#b87409" strokeWidth={w} /><path d={d} stroke="#e9a920" strokeWidth={w * 0.62} transform={`translate(0 ${-w * 0.14})`} />
      <path d={d} stroke="#ffe08a" strokeOpacity="0.75" strokeWidth={Math.max(1, w * 0.13)} transform={`translate(0 ${-w * 0.27})`} />
    </g>
  );
  // An oil ram: a dark barrel and a bright rod.
  const ram = (x1, y1, x2, y2, w = 6) => {
    const mx = x1 + (x2 - x1) * 0.55, my = y1 + (y2 - y1) * 0.55;
    return <g strokeLinecap="round" style={{ pointerEvents: 'none' }}><line x1={mx} y1={my} x2={x2} y2={y2} stroke="#e2e8f0" strokeWidth={w * 0.45} /><line x1={x1} y1={y1} x2={mx} y2={my} stroke="#a9b8d0" strokeWidth={w + 1.6} /><line x1={x1} y1={y1} x2={mx} y2={my} stroke="#3b4a66" strokeWidth={w} /></g>;
  };
  const pin = (x, y, r) => <g style={{ pointerEvents: 'none' }}><circle cx={x} cy={y} r={r} fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth={Math.max(1.4, r * 0.18)} /><circle cx={x} cy={y} r={r * 0.42} fill="#1e293b" /></g>;
  // A digger's body facing right, standing on y = G with its middle at x: steel tracks, engine house, cab. s scales it.
  const digger = (x, G, s = 1) => (
    <g transform={`translate(${x} ${G}) scale(${s})`}>
      <rect x="-37" y="-20" width="74" height="20" rx="10" fill="#141b2b" stroke="#8ea3c7" strokeWidth="1.8" />
      <rect x="-37" y="-20" width="74" height="20" rx="10" fill="none" stroke="#475a7d" strokeWidth="3.4" strokeDasharray="4 3" />
      {[-26, 26].map(k => <g key={k}><circle cx={k} cy="-10" r="6.6" fill={Art.fill.metal} stroke="#cbd5e1" strokeWidth="1" /><circle cx={k} cy="-10" r="2.4" fill="#1e293b" /></g>)}
      {[-13, 0, 13].map(k => <circle key={k} cx={k} cy="-7" r="3.6" fill="#64748b" stroke="#cbd5e1" strokeWidth="0.8" />)}
      <rect x="-13" y="-25" width="26" height="6" rx="2" fill="#33415c" stroke="#8ea3c7" strokeWidth="1" />
      {paint('#d98a10', <path d="M -40 -28 V -44 Q -40 -51 -32 -51 H 2 V -24 H -34 Q -40 -24 -40 -28 Z" />)}
      <path d="M -40 -31 V -42 H -33 V -24 H -35 Q -40 -25 -40 -31 Z" fill="#33415c" stroke="#8ea3c7" strokeWidth="1" />
      {[0, 1, 2, 3].map(k => <path key={k} d={`M -26 ${-44 + k * 4} H -10`} stroke="#5b3706" strokeWidth="1.8" strokeLinecap="round" />)}
      {paint('#e9a21a', <path d="M 0 -24 V -56 Q 0 -61 5 -61 H 20 Q 24 -61 25.5 -57 L 33 -38 V -24 Z" />)}
      <path d="M 5 -38 V -56 H 19 Q 21 -56 22 -54 L 28 -38 Z" fill="#17466b" stroke="#a5dcff" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M 7 -40 L 13 -55 H 17 L 11 -40 Z" fill="#e0f2fe" opacity="0.45" />
      <path d="M 14 -36 V -26" stroke="#5b3706" strokeWidth="1.4" /><circle cx="30" cy="-32" r="2.4" fill="#fff3b0" />
    </g>
  );
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" /><Art.Stars w={w} h={G - 50} n={24} seed={5} dots />
      <Art.Hills y={G - 50} w={w} h={h} color="#152247" amp={26} n={3} /><Art.Hills y={G - 22} w={w} h={h} color="#102a3c" amp={20} n={4} />
      <rect y={G - 1} width={w} height={h - G + 1} fill="#0c2320" />
    </g>
  );
  // Ground cut open: dark earth with stones in it, and grass along the top.
  const earth = (x, y, w, h, o = {}) => (
    <g style={{ pointerEvents: 'none' }}>
      <rect x={x} y={y} width={w} height={h} fill={o.color || '#3c281b'} /><rect x={x} y={y} width={w} height={h} fill={Art.fill.shade} opacity="0.7" />
      {Array.from({ length: Math.floor((w * h) / 2600) }, (_, i) => { const hash = k => { const v = Math.sin((i + 1) * k + x) * 43758.5; return v - Math.floor(v); }, px = x + 9 + hash(12.98) * (w - 20), py = y + 15 + hash(78.23) * Math.max(1, h - 22), r = 2 + hash(37.7) * 3; return <path key={i} d={`M ${px - r} ${py} l ${r * 0.7} ${-r * 0.8} h ${r * 0.8} l ${r * 0.8} ${r * 0.8} l ${-r * 0.6} ${r * 0.7} h ${-r} Z`} fill={o.stone || '#6b5a4c'} stroke={Art.line(o.stone || '#6b5a4c')} strokeOpacity="0.45" strokeWidth="0.8" />; })}
      {o.grass === false ? null : <g><path d={`M ${x} ${y} H ${x + w} V ${y + 6} ${Array.from({ length: Math.floor(w / 9) }, (_, i) => `L ${x + w - i * 9 - 4.5} ${y + (i % 3 ? 9 : 12)} L ${x + w - i * 9 - 9} ${y + 6}`).join(' ')} L ${x} ${y + 6} Z`} fill="#22733f" /><path d={`M ${x} ${y} H ${x + w}`} stroke="#7be38f" strokeWidth="2" /></g>}
    </g>
  );

  const NEAR = [70, 50, 30, 10, -10], FAR = [40, 70, 100, 130, 160], L1 = 130, L2 = 110;
  const W = 560, H = 300, GROUND = 250, PY = 150, TW = 90, X0 = 30;
  const pos = (n, d) => Math.max(1, Math.min(5, Number(n) || d));
  const s0 = params.start || {};
  const stuck = params.stuck === 'near' || params.stuck === 'far' ? params.stuck : 'none';
  const drive = params.drive ?? false;
  const TILES = params.tiles === 4 ? 4 : 3;
  const mud = (Array.isArray(params.mud) ? params.mud : []).map(Number).filter(n => n >= 1 && n <= TILES);
  const ring = { x: Number(params.ring && params.ring.x) || 225, y: Number(params.ring && params.ring.y) || 188 };

  const [tile, setTile] = useState(Math.max(1, Math.min(TILES, Number(s0.tile) || 1)));
  const [near, setNear] = useState({ at: pos(s0.near, 3), dir: 1 });
  const [far, setFar] = useState({ at: pos(s0.far, 1), dir: 1 });

  const rad = d => (d * Math.PI) / 180;
  const px = X0 + TW * (tile - 0.5);
  const a = NEAR[near.at - 1], b = a - FAR[far.at - 1];
  const elbow = { x: px + L1 * Math.cos(rad(a)), y: PY - L1 * Math.sin(rad(a)) };
  const tip = { x: elbow.x + L2 * Math.cos(rad(b)), y: elbow.y - L2 * Math.sin(rad(b)) };
  const goalMet = Math.hypot(tip.x - ring.x, tip.y - ring.y) <= 12;

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      digger: { onTile: tile, ofTiles: TILES, canDrive: drive, mudOnTiles: mud },
      nearJoint: { position: near.at, of: 5, stuck: stuck === 'near' },
      farJoint: { position: far.at, of: 5, stuck: stuck === 'far' },
      bucket: { x: Math.round(tip.x), y: Math.round(tip.y) },
      ring: { x: Math.round(ring.x), y: Math.round(ring.y) },
    });
  }, [tile, near.at, far.at]);

  // A tap moves a joint one step; at the end of its travel it turns back.
  const step = j => {
    const dir = (j.at === 5 && j.dir === 1) || (j.at === 1 && j.dir === -1) ? -j.dir : j.dir;
    return { at: j.at + dir, dir };
  };
  const canPark = n => drive && n !== tile && !mud.includes(n);

  const tilePic = n => {
    const x = X0 + TW * (n - 1), isMud = mud.includes(n);
    return (
      <g key={'tile' + n} id={'tile-' + n} onClick={() => { if (canPark(n)) setTile(n); }} style={{ cursor: canPark(n) ? 'pointer' : 'default' }}>
        {isMud ? <g><rect x={x} y={GROUND} width={TW} height={H - GROUND} fill="#2a190d" /><rect x={x} y={GROUND} width={TW} height={H - GROUND} fill={Art.fill.shade} /></g> : earth(x, GROUND, TW, H - GROUND)}
        <rect x={x} y={GROUND} width={TW} height={H - GROUND} fill="transparent" stroke="#0b1224" strokeWidth="3" />
        {isMud ? [[22, 14, 14, 6], [58, 20, 16, 7], [38, 32, 12, 5]].map(([cx, cy, rx, ry], k) =>
          <ellipse key={k} cx={x + cx} cy={GROUND + cy} rx={rx} ry={ry} fill="#4d3019" stroke="#a8754a" strokeWidth="1.5" />) : null}
        {drive && !isMud ? <rect x={x + 14} y={GROUND + 18} width={TW - 28} height="20" rx="6" fill="none" stroke="#cbd5e1" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="6 5" /> : null}
      </g>
    );
  };

  const joint = (id, at, isStuck, onTap) => (
    <g id={id} onClick={isStuck ? undefined : onTap} style={{ cursor: isStuck ? 'default' : 'pointer' }}>
      <circle cx={at.x} cy={at.y} r="24" fill="transparent" />
      {isStuck ? <circle cx={at.x} cy={at.y} r="19" fill="#7f1d3a" stroke="#fda4af" strokeWidth="3" /> : pin(at.x, at.y, 13)}
      {isStuck ? <Drawn x={at.x} y={at.y} fontSize="26" textAnchor="middle" dominantBaseline="middle" pointerEvents="none">🔒</Drawn> : null}
    </g>
  );

  return (
    <Panel title="Stuck Joint" caption={drive ? 'Tap a joint to bend the arm there. Tap the ground to drive the digger to that spot.' : 'Tap a joint to bend the arm there.'}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0b1224" />
        {night(W, H, GROUND)}
        {earth(X0 + TILES * TW, GROUND, W - X0 - TILES * TW, H - GROUND, { color: '#2b3448', stone: '#4a5670' })}
        {earth(0, GROUND, X0, H - GROUND, { color: '#2b3448', stone: '#4a5670' })}
        {Array.from({ length: TILES }, (_, i) => tilePic(i + 1))}
        <g id="ring" style={{ pointerEvents: 'none' }}>
          <line x1={ring.x} y1="0" x2={ring.x} y2={ring.y - 11} stroke="#d9b98a" strokeWidth="3.4" /><line x1={ring.x} y1="0" x2={ring.x} y2={ring.y - 11} stroke="#6b4a24" strokeWidth="1.4" strokeDasharray="3 4" />
          <circle cx={ring.x} cy={ring.y} r="11" fill="none" stroke="#f1f5f9" strokeWidth="5.4" /><circle cx={ring.x} cy={ring.y} r="11" fill="none" stroke="#94a3b8" strokeWidth="2.4" />
        </g>
        <g style={{ pointerEvents: 'none' }}>
          {beam(`M ${px} ${GROUND - 48} V ${PY}`, 12)}
          {digger(px, GROUND, 1)}
          {ram(px + 14, PY + 34, px + (elbow.x - px) * 0.45, PY + (elbow.y - PY) * 0.45 + 6, 6)}
          {beam(`M ${px} ${PY} L ${elbow.x} ${elbow.y}`, 12)}
          {beam(`M ${elbow.x} ${elbow.y} L ${tip.x} ${tip.y}`, 9)}
          <circle id="bucket" cx={tip.x} cy={tip.y} r="7" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
        </g>
        {joint('near-joint', { x: px, y: PY }, stuck === 'near', () => setNear(step))}
        {joint('far-joint', elbow, stuck === 'far', () => setFar(step))}
      </svg>
    </Panel>
  );
}
