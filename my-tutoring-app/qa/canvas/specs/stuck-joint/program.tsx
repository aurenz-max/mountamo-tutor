function Display({ params, lumina }) {
  // A digger with a two-part arm: the near joint (at the cab) swings the first part, the far joint (the elbow) bends
  // the second part, and the digger can drive along the ground. A ring hangs on a rope. More than one mix of the three
  // moves can bring the bucket to the same place, so when one joint is stuck the other moves can make up for it.
  // params.start: { tile, near, far }: the digger's tile (1-3) and each joint's position (1-5).
  // params.ring: { x, y }: where the ring hangs, in picture units.
  // params.stuck: 'near' | 'far' | 'none'. params.drive: the digger can drive. params.mud: tiles it cannot stand on.
  // params.tiles: how many spots the digger can stand on (3 or 4).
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
        <rect x={x} y={GROUND} width={TW} height={H - GROUND} fill={isMud ? '#3b2412' : '#7c5a34'} stroke="#0f172a" strokeWidth="3" />
        {isMud ? null : <rect x={x + 1.5} y={GROUND} width={TW - 3} height="7" fill="#16a34a" />}
        {isMud ? [[22, 14, 14, 6], [58, 20, 16, 7], [38, 32, 12, 5]].map(([cx, cy, rx, ry], k) =>
          <ellipse key={k} cx={x + cx} cy={GROUND + cy} rx={rx} ry={ry} fill="#6b4423" stroke="#1c1008" strokeWidth="1.5" />) : null}
        {drive && !isMud ? <rect x={x + 14} y={GROUND + 18} width={TW - 28} height="20" rx="6" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" /> : null}
      </g>
    );
  };

  const joint = (id, at, isStuck, onTap) => (
    <g id={id} onClick={isStuck ? undefined : onTap} style={{ cursor: isStuck ? 'default' : 'pointer' }}>
      <circle cx={at.x} cy={at.y} r="24" fill="transparent" />
      <circle cx={at.x} cy={at.y} r={isStuck ? 19 : 13} fill={isStuck ? '#fb7185' : '#475569'} stroke="#e2e8f0" strokeWidth="3" />
      {isStuck ? <text x={at.x} y={at.y + 1} fontSize="20" textAnchor="middle" dominantBaseline="middle" pointerEvents="none">🔒</text> : null}
    </g>
  );

  return (
    <Panel title="Stuck Joint" caption={drive ? 'Tap a joint to bend the arm there. Tap the ground to drive the digger to that spot.' : 'Tap a joint to bend the arm there.'}>
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x={X0 + TILES * TW} y={GROUND} width={W - X0 - TILES * TW} height={H - GROUND} fill="#44403c" />
        <rect x="0" y={GROUND} width={X0} height={H - GROUND} fill="#44403c" />
        {Array.from({ length: TILES }, (_, i) => tilePic(i + 1))}
        <g id="ring" style={{ pointerEvents: 'none' }}>
          <line x1={ring.x} y1="0" x2={ring.x} y2={ring.y - 11} stroke="#94a3b8" strokeWidth="2.5" />
          <circle cx={ring.x} cy={ring.y} r="11" fill="none" stroke="#e2e8f0" strokeWidth="4" />
        </g>
        <g style={{ pointerEvents: 'none' }}>
          <rect x={px - 34} y={GROUND - 20} width="68" height="20" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {[-21, -7, 7, 21].map(x => <circle key={x} cx={px + x} cy={GROUND - 10} r="5.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />)}
          <rect x={px - 28} y={GROUND - 58} width="56" height="38" rx="6" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <rect x={px - 14} y={GROUND - 50} width="28" height="17" rx="3" fill="#bae6fd" />
          <rect x={px - 7} y={PY} width="14" height={GROUND - 58 - PY} fill="#d97706" stroke="#92400e" strokeWidth="2" />
          <line x1={px} y1={PY} x2={elbow.x} y2={elbow.y} stroke="#b45309" strokeWidth="15" strokeLinecap="round" />
          <line x1={px} y1={PY} x2={elbow.x} y2={elbow.y} stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
          <line x1={elbow.x} y1={elbow.y} x2={tip.x} y2={tip.y} stroke="#b45309" strokeWidth="13" strokeLinecap="round" />
          <line x1={elbow.x} y1={elbow.y} x2={tip.x} y2={tip.y} stroke="#f59e0b" strokeWidth="7" strokeLinecap="round" />
          <circle id="bucket" cx={tip.x} cy={tip.y} r="7" fill="#fbbf24" stroke="#0f172a" strokeWidth="2" />
        </g>
        {joint('near-joint', { x: px, y: PY }, stuck === 'near', () => setNear(step))}
        {joint('far-joint', elbow, stuck === 'far', () => setFar(step))}
      </svg>
    </Panel>
  );
}
