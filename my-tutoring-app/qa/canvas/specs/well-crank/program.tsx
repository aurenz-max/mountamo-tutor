function Display({ params, lumina }) {
  // One or two wells. Each well: a roller (the axle) with a rope down to a bucket, and an animal on a step beside the
  // axle's end. The child drags a wheel from the tray onto the axle's end; the animal then pushes the peg on that
  // wheel's rim. Nothing moves when a wheel is placed. With params.testTurn the child can tap a placed wheel: the animal
  // pushes, and the bucket comes up only if the push is enough (the world reacting; the goal never reads it).
  // params.wells: [{ animal: 'mouse' | 'bear', bucket: 'water' | 'half' | 'rocks' }], 1-2 of them.
  // params.tray: wheel keys ('knob' | 'mid' | 'big' | 'metal'), 2-4 of them. params.testTurn: boolean.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;
  // One scoop of a loose material: a rough lump with its lit and its shaded side. r is about half its width.
  const clod = (x, y, r, color, key) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${r / 11})`} style={{ pointerEvents: 'none' }}>
      <path d="M -11 4 L -9 -5 L -3 -10 L 5 -9.5 L 10.5 -3 L 10 5 L 4 10 L -6 9.5 Z" fill={color} stroke={Art.line(color)} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M -9 -5 L -3 -10 L 5 -9.5 L 2 -3 L -4 -1 Z" fill="#fff" opacity="0.26" />
      <path d="M 10.5 -3 L 10 5 L 4 10 L -6 9.5 L 3 3 L 2 -3 Z" fill="#000" opacity="0.24" />
    </g>
  );
  // The place outdoors at night: sky, far hills, ground line at G. The parts below G are drawn over it.
  const night = (w, h, G, stars = 24) => (
    <g style={{ pointerEvents: 'none' }}>
      <Art.Sky w={w} h={h} time="night" />{stars ? <Art.Stars w={w} h={G - 50} n={stars} seed={5} dots /> : null}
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


  // The model. Strength is the animal, the load is the bucket, every axle has radius 1. A well's bucket comes up when
  // push x wheel radius >= load x axle radius.
  const ANIMALS = { mouse: { push: 1, name: 'a mouse' }, bear: { push: 4, name: 'a bear' } };
  const BUCKETS = {
    water: { load: 3, name: 'a bucket full of water' },
    half: { load: 2, name: 'a bucket half full of water' },
    rocks: { load: 4, name: 'a bucket full of rocks' },
  };
  const WHEELS = {
    knob: { r: 1, px: 18, name: 'small wooden knob' },
    mid: { r: 2, px: 36, name: 'middle-size wooden wheel' },
    big: { r: 4, px: 72, name: 'big thin wooden wheel' },
    metal: { r: 1.5, px: 27, name: 'small thick metal wheel' },
  };
  const AXLE_R = 1;

  const wells = (Array.isArray(params.wells) && params.wells.length ? params.wells : [{ animal: 'mouse', bucket: 'water' }])
    .slice(0, 2)
    .map(w => ({
      animal: w && ANIMALS[w.animal] ? w.animal : 'mouse',
      bucket: w && BUCKETS[w.bucket] ? w.bucket : 'water',
    }));
  const tray = (Array.isArray(params.tray) ? params.tray : ['knob', 'mid', 'big']).filter(k => WHEELS[k]).slice(0, 4);
  const testTurn = params.testTurn === true;

  const [onAxle, setOnAxle] = useState(() => wells.map(() => null));
  const [drag, setDrag] = useState(null); // { key, x, y }
  const dragRef = useRef(null); // { key, sx, sy, moved }
  const [tries, setTries] = useState(() => wells.map(() => null)); // { lifts, n } per well, test turn only
  const svgRef = useRef(null);

  const lifts = i => {
    const k = onAxle[i];
    if (!k) return false;
    return ANIMALS[wells[i].animal].push * WHEELS[k].r >= BUCKETS[wells[i].bucket].load * AXLE_R;
  };
  const goalMet = wells.every((_, i) => lifts(i));
  const wellName = i => (wells.length === 1 ? 'the well' : ['left well', 'right well'][i]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      wells: wells.map((w, i) => ({
        well: wellName(i),
        animal: ANIMALS[w.animal].name,
        bucket: BUCKETS[w.bucket].name,
        onAxle: onAxle[i] ? WHEELS[onAxle[i]].name : 'nothing',
      })),
      tray: tray.filter(k => !onAxle.includes(k)).map(k => WHEELS[k].name),
      tryTurn: testTurn ? 'tapping a wheel on a well lets the animal try to turn it' : 'no try turn',
    });
  }, [goalMet, onAxle]);

  // ---------- layout ----------
  // One well has the whole width to itself, so its lane is wide and its drawing (well, animal, wheels) is Z times as big.
  const one = wells.length === 1;
  const Z = one ? 1.3 : 1;
  const W = 680 / Z, LANE_W = one ? W : 340, LANE_H = 345, TRAY_Y = 345, TRAY_H = 160, H = TRAY_Y + TRAY_H;
  const GROUND = 232, OFF = one ? 78 : 0, HUB = { x: 175 + OFF, y: 110 };
  const laneX = i => i * LANE_W;
  const hubAt = i => ({ x: laneX(i) + HUB.x, y: HUB.y });
  const slot = i => ({ x: (W / (tray.length + 1)) * (i + 1), y: TRAY_Y + TRAY_H / 2 });

  const where = key => {
    if (drag && drag.key === key && drag.x !== undefined) return { x: drag.x, y: drag.y };
    const a = onAxle.indexOf(key);
    return a >= 0 ? hubAt(a) : slot(tray.indexOf(key));
  };

  const onDown = (key, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = svgRef.current ? svgPoint(svgRef.current, e) : { x: 0, y: 0 };
    dragRef.current = { key, sx: pt.x, sy: pt.y, moved: false };
    setDrag({ key });
  };
  const onMove = e => {
    const d = dragRef.current;
    if (!d || !svgRef.current) return;
    const pt = svgPoint(svgRef.current, e);
    if (Math.hypot(pt.x - d.sx, pt.y - d.sy) > 6) d.moved = true;
    if (d.moved) setDrag({ key: d.key, x: pt.x, y: pt.y });
  };
  const onUp = e => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || !svgRef.current) { setDrag(null); return; }
    if (!d.moved) {
      // A tap. On a wheel that sits on an axle, with a test turn allowed, the animal tries to turn it.
      const a = onAxle.indexOf(d.key);
      if (testTurn && a >= 0) {
        const up = lifts(a);
        setTries(prev => prev.map((t, i) => (i === a ? { lifts: up, n: (t ? t.n : 0) + 1 } : t)));
      }
      setDrag(null);
      return;
    }
    const pt = svgPoint(svgRef.current, e);
    let target = -1, best = 90;
    wells.forEach((_, i) => {
      const h = hubAt(i);
      const dist = Math.hypot(h.x - pt.x, h.y - pt.y);
      if (dist < best) { best = dist; target = i; }
    });
    const next = onAxle.map(k => (k === d.key ? null : k));
    if (target >= 0) next[target] = d.key;
    setOnAxle(next);
    // A well whose wheel changed goes back to its first state: bucket down, no try shown.
    setTries(prev => prev.map((t, i) => (next[i] === onAxle[i] ? t : null)));
    setDrag(null);
  };

  // ---------- pictures ----------
  const woodWheel = px => {
    if (px <= 20) return (
      <g>
        <circle r={px} fill="#8a4d1a" stroke="#f0b574" strokeWidth="3" /><circle r={px * 0.72} fill="none" stroke="#5b3010" strokeWidth="1.2" />
        <circle r={px * 0.45} fill="#4e270b" />
        <circle cx={px} cy="0" r="6" fill="#e8c090" stroke="#4e270b" strokeWidth="2" />
      </g>
    );
    const spokes = px > 50 ? 8 : 6;
    return (
      <g>
        <circle r={px} fill="rgba(251,191,36,0.06)" />
        {Array.from({ length: spokes }, (_, s) => {
          const a = (Math.PI * 2 * s) / spokes;
          return <line key={s} x1={Math.cos(a) * 8} y1={Math.sin(a) * 8} x2={Math.cos(a) * (px - 3)} y2={Math.sin(a) * (px - 3)} stroke="#c98d5c" strokeWidth="5" strokeLinecap="round" />;
        })}
        <circle r={px - 3} fill="none" stroke="#f0b574" strokeWidth="7.5" /><circle r={px - 3} fill="none" stroke="#8a4d1a" strokeWidth="5" />
        <circle r="10" fill="#5b3010" stroke="#f0b574" strokeWidth="2" /><circle r="3.6" fill={Art.fill.metal} />
        <circle cx={px} cy="0" r="7" fill="#e8c090" stroke="#4e270b" strokeWidth="2" />
      </g>
    );
  };
  const metalWheel = px => (
    <g>
      {[12, 9, 6, 3].map(o => <circle key={o} cx={o} cy={o} r={px} fill="#334155" stroke="#1e293b" strokeWidth="1" />)}
      <circle r={px} fill="url(#steel)" stroke="#e2e8f0" strokeWidth="2.5" />
      {[0, 1, 2, 3, 4].map(b => {
        const a = (Math.PI * 2 * b) / 5 - Math.PI / 2;
        return <circle key={b} cx={Math.cos(a) * px * 0.6} cy={Math.sin(a) * px * 0.6} r="3" fill="#f8fafc" />;
      })}
      <circle r="6" fill="#0f172a" stroke="#cbd5e1" strokeWidth="1.5" />
      <circle cx={px} cy="0" r="6" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
    </g>
  );
  const wheelPic = key => (key === 'metal' ? metalWheel(WHEELS[key].px) : woodWheel(WHEELS[key].px));

  // Animals are drawn with their feet at (0, 0), facing left; PAW is where their paws are, so they rest on the peg.
  const PAW = { mouse: { x: -30, y: -20 }, bear: { x: -40, y: -46 } };
  const mouse = () => (
    <g transform="scale(1.3)">
      <path d="M 16 -6 Q 28 -6 27 -18 Q 26 -27 32 -30" fill="none" stroke="#e79bb4" strokeWidth="2.5" strokeLinecap="round" />
      {paint('#7d8496', <ellipse cx="4" cy="-13" rx="16" ry="12" />, { width: 1.4 })}
      <ellipse cx="-4" cy="-1" rx="6" ry="2.5" fill="#d9809c" /><ellipse cx="10" cy="-1" rx="6" ry="2.5" fill="#d9809c" />
      <path d="M 10 -22 Q 17 -18 17 -10 M 5 -23 Q 9 -21 11 -17" stroke="#c3cad9" strokeOpacity="0.6" strokeWidth="1" fill="none" strokeLinecap="round" />
      {paint('#7d8496', <circle cx="-6" cy="-33" r="6.5" />, { width: 1.4 })}<circle cx="-6" cy="-33" r="3.6" fill="#d9809c" />
      {paint('#7d8496', <path d="M -20 -21 Q -18 -32 -10 -33 Q -1 -32 -1 -24 Q -2 -15 -10 -15 Q -17 -16 -20 -21 Z" />, { width: 1.4 })}
      <circle cx="-13" cy="-26" r="2" fill="#0b1224" /><circle cx="-13.6" cy="-26.7" r="0.7" fill="#fff" /><circle cx="-20" cy="-21.5" r="2.2" fill="#f0a3ba" />
      <path d="M -17 -20 L -27 -18 M -17 -21 L -27 -23" stroke="#e2e8f0" strokeOpacity="0.7" strokeWidth="0.7" />
      <line x1="-4" y1="-15" x2="-21" y2="-15" stroke="#c3cad9" strokeWidth="5" strokeLinecap="round" /><line x1="-4" y1="-15" x2="-21" y2="-15" stroke="#7d8496" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
  const bear = () => (
    <g>
      {[-8, 14].map(x => <g key={x}>{paint('#5b341a', <rect x={x} y="-14" width="16" height="14" rx="5" />)}</g>)}
      {paint('#7a4a26', <ellipse cx="8" cy="-42" rx="30" ry="34" />)}
      <ellipse cx="0" cy="-36" rx="16" ry="21" fill="#c1925f" opacity="0.8" />
      <path d="M 26 -58 l 5 4 M 30 -46 l 5 3 M 31 -34 l 4 2 M 20 -68 l 5 3" stroke="#d9a77a" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
      {[[-26, -102], [2, -104]].map(([x, y]) => <g key={x}>{paint('#7a4a26', <circle cx={x} cy={y} r="8" />)}<circle cx={x} cy={y} r="4" fill="#c1925f" /></g>)}
      {paint('#7a4a26', <circle cx="-12" cy="-86" r="21" />)}
      <ellipse cx="-27" cy="-80" rx="10.5" ry="8" fill="#c1925f" stroke="#e8c090" strokeWidth="1" />
      <ellipse cx="-34.5" cy="-83" rx="4" ry="3.2" fill="#0b1224" /><path d="M -33 -79 Q -28 -74 -22 -76" stroke="#3b2110" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="-18" cy="-92" r="2.8" fill="#0b1224" /><circle cx="-19" cy="-93" r="1" fill="#fff" />
      <line x1="-8" y1="-54" x2="-38" y2="-46" stroke="#d9a77a" strokeWidth="16" strokeLinecap="round" /><line x1="-8" y1="-54" x2="-38" y2="-46" stroke="#7a4a26" strokeWidth="13" strokeLinecap="round" />
    </g>
  );

  const bucketPic = kind => (
    <g>
      <path d="M -24 -4 Q 0 -76 24 -4" fill="none" stroke="#cbd5e1" strokeWidth="2.5" />
      {kind === 'rocks' && (
        <g>
          {[[-13, -10, 9], [3, -16, 10], [15, -8, 8], [-4, -4, 9], [10, -2, 8], [-17, -2, 7]].map(([x, y, r], s) =>
            <g key={s}>{clod(x, y, r, s % 2 ? '#6b7488' : '#8490a6')}</g>)}
        </g>
      )}
      <path d="M -24 -4 L 24 -4 L 19 36 L -19 36 Z" fill="#2a3650" stroke="#dbe5f5" strokeWidth="2.5" />
      {kind === 'water' && <g><path d="M -22 0 L 22 0 L 19 34 L -19 34 Z" fill={Art.fill.water} /><path d="M -22 0 H 22" stroke="#a5e3ff" strokeWidth="2" /></g>}
      {kind === 'half' && <g><path d="M -20.6 17 L 20.6 17 L 19 34 L -19 34 Z" fill={Art.fill.water} /><path d="M -20.6 17 H 20.6" stroke="#a5e3ff" strokeWidth="2" /></g>}
      {kind === 'rocks' && (
        <g>
          <path d="M -22 0 L 22 0 L 19 34 L -19 34 Z" fill="#2b3242" />
          {[[-10, 9], [8, 12], [-4, 24], [12, 26], [-14, 28]].map(([x, y], s) =>
            <g key={s}>{clod(x, y, 6.4, s % 2 ? '#6b7488' : '#8490a6')}</g>)}
        </g>
      )}
    </g>
  );

  const lane = (w, i) => {
    const x0 = laneX(i), AX = HUB.x - OFF;
    const t = tries[i];
    const BUCKET_REST = 270, BUCKET_UP = 160;
    const by = t && t.lifts ? BUCKET_UP : BUCKET_REST;
    return (
      <g key={i} transform={`translate(${x0}, 0)`}>
        <clipPath id={`lane-${i}`}><rect x="0" y="0" width={LANE_W - 6} height={LANE_H - 6} rx="12" /></clipPath>
        <g clipPath={`url(#lane-${i})`}>
          {night(LANE_W, LANE_H, GROUND, 18)}
          {/* the ground, cut away to show the well shaft */}
          {earth(0, GROUND, 52 + OFF, LANE_H - GROUND)}{earth(138 + OFF, GROUND, LANE_W - 138 - OFF, LANE_H - GROUND)}
          <g transform={`translate(${OFF}, 0)`}>
          <rect x="52" y={GROUND} width="86" height={LANE_H - GROUND} fill="#0b1120" /><path d={`M 52 ${GROUND} V ${LANE_H} M 138 ${GROUND} V ${LANE_H}`} stroke="#8490a6" strokeWidth="2" />
          <rect x="52" y="306" width="86" height="40" fill={Art.fill.water} /><path d="M 54 307 H 136" stroke="#a5e3ff" strokeWidth="2" /></g>
        </g>
        <g transform={`translate(${OFF}, 0)`}>
        {/* the well ring */}
        <rect x="44" y="198" width="102" height="34" rx="3" fill="#566078" stroke="#c3cde0" strokeWidth="2" /><rect x="44" y="198" width="102" height="34" rx="3" fill={Art.fill.shade} />
        <line x1="44" y1="215" x2="146" y2="215" stroke="#2b3242" strokeWidth="2" />
        {[70, 95, 120].map(x => <line key={x} x1={x} y1="198" x2={x} y2="215" stroke="#2b3242" strokeWidth="2" />)}
        {[58, 83, 108, 133].map(x => <line key={x} x1={x} y1="215" x2={x} y2="232" stroke="#2b3242" strokeWidth="2" />)}
        {/* posts */}
        <rect x="36" y="92" width="11" height="108" fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.5" />
        <rect x="143" y="92" width="11" height="108" fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.5" /><path d="M 40 98 V 194 M 147 98 V 194" stroke="#4e270b" strokeWidth="1.4" />
        {/* the bucket and its rope, below the roller */}
        <g clipPath={`url(#below-${i})`}>
          <g style={{ transform: `translateY(${by}px)`, transition: 'transform 1.2s ease-in-out' }}>
            <line x1="95" y1="-200" x2="95" y2="-40" stroke="#dcc7a0" strokeWidth="3" />
            <g transform="translate(95, 0)">{bucketPic(w.bucket)}</g>
          </g>
        </g>
        <clipPath id={`below-${i}`}><rect x="0" y={HUB.y} width={LANE_W} height={LANE_H} /></clipPath>
        {/* the roller (the axle), running out past the post to its end */}
        <rect x="32" y={HUB.y - 8} width={AX - 32} height="16" rx="8" fill="#8a4d1a" stroke="#f0b574" strokeWidth="1.8" /><path d={`M 40 ${HUB.y - 3} H ${AX - 14}`} stroke="#ffd9a8" strokeOpacity="0.45" strokeWidth="2" />
        <rect x="84" y={HUB.y - 9} width="22" height="18" rx="3" fill="#c9b186" stroke="#efdfbd" /><path d={[87, 91, 95, 99, 103].map(x => `M ${x} ${HUB.y - 8} v 16`).join(" ")} stroke="#7a643c" strokeWidth="1" />
        {!onAxle[i] && <circle cx={AX} cy={HUB.y} r="34" fill="none" stroke="#fbbf24" strokeWidth="2" strokeDasharray="6 5" />}
        <circle id={`axle-${i + 1}`} cx={AX} cy={HUB.y} r="10" fill={Art.fill.metal} stroke="#f1f5f9" strokeWidth="1.6" />
        </g>
      </g>
    );
  };

  const animalAt = (w, i) => {
    const h = hubAt(i);
    const k = onAxle[i];
    const R = k ? WHEELS[k].px : 26;
    const paw = PAW[w.animal];
    const ax = h.x + R + 2 - paw.x, ay = h.y - paw.y;
    return (
      <g key={`animal-${i}`} style={{ pointerEvents: 'none' }}>
        <rect x={ax - 22} y={ay} width="50" height={GROUND - ay} fill="#6f3d14" stroke="#f0b574" strokeWidth="1.5" /><rect x={ax - 22} y={ay} width="50" height={GROUND - ay} fill={Art.fill.shade} />
        <line x1={ax - 22} y1={ay + 12} x2={ax + 28} y2={ay + 12} stroke="#3b1f08" strokeWidth="1.5" />
        <g transform={`translate(${ax}, ${ay})`}>{w.animal === 'bear' ? bear() : mouse()}</g>
      </g>
    );
  };

  const item = key => {
    const at = where(key);
    const px = WHEELS[key].px;
    const a = onAxle.indexOf(key);
    const t = a >= 0 ? tries[a] : null;
    return (
      <g key={key} id={`wheel-${key}`} transform={`translate(${at.x}, ${at.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => onDown(key, e)} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}>
        <circle r={Math.max(px + 4, 26)} fill="transparent" />
        <g key={t ? t.n : 0}>
          {t && t.lifts && <animateTransform attributeName="transform" type="rotate" from="0" to="720" dur="1.2s" fill="freeze" />}
          {t && !t.lifts && <animateTransform attributeName="transform" type="rotate" values="0;14;0;14;0" dur="1s" fill="freeze" />}
          {wheelPic(key)}
        </g>
      </g>
    );
  };

  const dragging = drag && drag.x !== undefined ? drag.key : null;
  return (
    <Panel title="Well Crank" caption={testTurn ? 'Drag a wheel onto the end of a roller. Tap it there to let the animal try.' : 'Drag a wheel onto the end of a roller, or back to the tray.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs />
        <defs>
          <radialGradient id="steel" cx="0.35" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#e2e8f0" />
            <stop offset="0.5" stopColor="#94a3b8" />
            <stop offset="1" stopColor="#475569" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="#0b1224" />
        {wells.map(lane)}
        <rect x="0" y={TRAY_Y} width={W} height={TRAY_H - 6} rx="12" fill="rgba(30,41,59,0.6)" stroke="#334155" strokeDasharray="5 5" />
        {tray.map((k, i) => onAxle.includes(k) || dragging === k
          ? <circle key={`slot-${k}`} cx={slot(i).x} cy={slot(i).y} r={WHEELS[k].px} fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="5 5" />
          : null)}
        {wells.map(animalAt)}
        {tray.map(k => item(k))}
      </svg>
    </Panel>
  );
}
