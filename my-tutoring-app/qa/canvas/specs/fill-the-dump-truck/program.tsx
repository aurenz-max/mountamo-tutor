function Display({ params, lumina }) {
  // Preschool. Dump trucks with long or short beds, and lumps of dirt on the ground. The child drags lumps into a bed
  // until no more fit. A lump too many sits on top, rolls off the back and goes home; nothing is lost and nothing says wrong.
  // params.trucks: [{ size, has }] size = how many lumps the bed holds (2-5), has = lumps already in it. One or two trucks.
  // params.dirt: lumps on the ground.
  // It stands in the kit's Art.Scene (a meadow by day, a patch of dug earth under the trucks); every drop puffs dust.
  // ---- machine art ----
  // Every machine faces right and is drawn in its own units: x from 0 at its back, y = 0 is the ground, up is negative.
  const MA = (() => {
    const dark = '#1c1917', np = { pointerEvents: 'none' };
    const defs = () => <defs>
      <linearGradient id="maShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.04" /><stop offset="0.7" stopColor="#000" stopOpacity="0.08" /><stop offset="1" stopColor="#000" stopOpacity="0.38" /></linearGradient>
      <linearGradient id="maSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4ea8de" /><stop offset="1" stopColor="#d8f0fb" /></linearGradient>
      <linearGradient id="maDirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a9713f" /><stop offset="1" stopColor="#6b4423" /></linearGradient>
      <radialGradient id="maLump" cx="0.36" cy="0.28" r="0.8"><stop offset="0" stopColor="#b98351" /><stop offset="0.55" stopColor="#8a5a30" /><stop offset="1" stopColor="#55341a" /></radialGradient>
      <radialGradient id="maShadow"><stop offset="0" stopColor="#000" stopOpacity="0.5" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      <radialGradient id="maGlow"><stop offset="0" stopColor="#fef9c3" /><stop offset="0.4" stopColor="#fde047" stopOpacity="0.5" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
      <style>{`@keyframes maBeat{0%,100%{opacity:0;transform:scale(.96)}50%{opacity:.95;transform:scale(1.05)}}.maLit path{stroke:#fff3b0;stroke-width:9px}.maLit circle{display:none}.maPop{animation:maPop .25s ease-out;transform-box:fill-box;transform-origin:center}@keyframes maPop{from{transform:scale(.2)}70%{transform:scale(1.2)}to{transform:scale(1)}}.maBeat{animation:maBeat 1.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes maDrift{from{transform:translateX(-14px)}to{transform:translateX(18px)}}.maDrift{animation:maDrift 14s ease-in-out infinite alternate}`}</style>
    </defs>;
    // Daylight work site: sky, sun, clouds, far hills, then the ground from y = G down. The first rect is the stage colour.
    const site = (W, H, G) => <g style={np}>
      <rect width={W} height={H} fill="#0f172a" />
      <rect width={W} height={H} rx="14" fill="url(#maSky)" />
      <circle cx="52" cy="46" r="46" fill="url(#maGlow)" /><circle cx="52" cy="46" r="21" fill="#fde68a" />
      <g className="maDrift" fill="#fff" opacity="0.85">{[[170, 40, 1], [400, 62, 0.8]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><ellipse rx="34" ry="13" /><ellipse cx="-18" cy="-9" rx="17" ry="13" /><ellipse cx="11" cy="-13" rx="21" ry="17" /></g>)}</g>
      <path d={`M 0 ${G} V ${G - 60} Q ${W * 0.16} ${G - 112} ${W * 0.36} ${G - 58} Q ${W * 0.6} ${G - 124} ${W * 0.8} ${G - 64} Q ${W * 0.92} ${G - 92} ${W} ${G - 74} V ${G} Z`} fill="#9cc7b6" />
      <path d={`M 0 ${G} V ${G - 26} Q ${W * 0.25} ${G - 62} ${W * 0.5} ${G - 26} T ${W} ${G - 32} V ${G} Z`} fill="#7aa765" />
      <path d={`M 0 ${G - 2} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#maDirt)" />
      <rect y={G - 4} width={W} height="8" fill="#442c19" />
      {Array.from({ length: 26 }, (_, i) => { const y = G + 16 + ((i * 53) % Math.max(20, H - G - 30)); return <ellipse key={i} cx={(i * 137) % W} cy={y} rx={3 + (i % 3) * 2} ry={2 + (i % 2)} fill={i % 2 ? '#8a5a30' : '#b98351'} opacity="0.8" />; })}
    </g>;
    const shadow = (cx, rx) => <ellipse cx={cx} cy="2" rx={rx} ry="8" fill="url(#maShadow)" style={np} />;
    // A solid block: front face, lighter top, darker end, shading and an outline.
    const slab = (x, y, w, h, fill, rx = 0, d = 1) => { const ex = 8 * d, ey = -6 * d; return <g>
      {d > 0 && <path d={`M ${x + rx / 2} ${y} l ${ex} ${ey} h ${w - rx / 2} l ${-ex} ${-ey} Z`} fill={fill} />}
      {d > 0 && <path d={`M ${x + rx / 2} ${y} l ${ex} ${ey} h ${w - rx / 2} l ${-ex} ${-ey} Z`} fill="#fff" opacity="0.35" />}
      {d > 0 && <path d={`M ${x + w} ${y} l ${ex} ${ey} v ${h - rx / 2} l ${-ex} ${-ey} Z`} fill={fill} />}
      {d > 0 && <path d={`M ${x + w} ${y} l ${ex} ${ey} v ${h - rx / 2} l ${-ex} ${-ey} Z`} fill="#000" opacity="0.35" />}
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} /><rect x={x} y={y} width={w} height={h} rx={rx} fill="url(#maShade)" stroke={dark} strokeOpacity="0.55" strokeWidth="1.2" />
    </g>; };
    // One lump of dirt.
    const lump = (r, rot = 0) => <g transform={`rotate(${rot})`}>
      <path d={`M ${-r} ${r * 0.1} Q ${-r} ${-r * 0.7} ${-r * 0.42} ${-r * 0.86} Q ${r * 0.05} ${-r * 1.08} ${r * 0.5} ${-r * 0.82} Q ${r * 1.02} ${-r * 0.5} ${r} ${r * 0.12} Q ${r * 0.98} ${r * 0.74} ${r * 0.4} ${r * 0.9} Q ${-r * 0.1} ${r * 1.04} ${-r * 0.55} ${r * 0.86} Q ${-r * 0.98} ${r * 0.66} ${-r} ${r * 0.1} Z`} fill="url(#maLump)" stroke="#3f2611" strokeWidth="2" />
      <ellipse cx={-r * 0.3} cy={-r * 0.48} rx={r * 0.26} ry={r * 0.13} fill="#dcae7c" opacity="0.65" />
      <circle cx={r * 0.38} cy={-r * 0.12} r={r * 0.12} fill="#a8a29e" /><circle cx={-r * 0.36} cy={r * 0.34} r={r * 0.1} fill="#78716c" /><circle cx={r * 0.14} cy={r * 0.5} r={r * 0.08} fill="#4a2c12" />
    </g>;
    const pile = (w, h, fill) => <g><path d={`M ${-w / 2} 4 C ${-w * 0.46} ${-h * 0.3} ${-w * 0.36} ${-h * 0.34} ${-w * 0.3} ${-h * 0.56} C ${-w * 0.24} ${-h * 0.86} ${-w * 0.12} ${-h * 0.8} ${-w * 0.04} ${-h} C ${w * 0.08} ${-h * 1.08} ${w * 0.16} ${-h * 0.72} ${w * 0.26} ${-h * 0.66} C ${w * 0.36} ${-h * 0.56} ${w * 0.38} ${-h * 0.3} ${w / 2} 4 Z`} fill={fill || "url(#maLump)"} stroke="#3f2611" strokeWidth="2" strokeLinejoin="round" />
      {[[-0.24, 0.3, 4], [0.02, 0.72, 4], [0.2, 0.4, 5], [-0.06, 0.4, 3], [0.3, 0.12, 4], [-0.12, 0.14, 4]].map(([x, y, r], i) => <circle key={i} cx={x * w} cy={-y * h} r={Math.min(r, h * 0.1)} fill={i % 2 ? '#a8a29e' : '#5b3a1c'} />)}</g>;

    // The machines are the library's own, in the kit's pieces (qa/drawings/machines): Digger bends, Machine is one piece.
    // The dump truck, in layers so dirt can be drawn inside the bed. Bed: hinge at (8, -50); in bed units x runs
    // 0..bw and y = 0 is the floor. The near side is cut low, so everything in the bed shows.
    const U = 34, BEDS = [3.5, 3.9, 4.8, 5.2, 6.8, 8.5];
    const truckLen = bw => bw + 144;
    const wheel = (x, rot, far) => <Machine part={far ? 'truck/far-wheel' : 'truck/wheel'} pin="hub" x={far ? x + 17 : x} y={far ? -27 : -17} s={U} turn={far ? 0 : rot} />;
    const truckBase = o => {
      const bw = o.bw, X = bw + 28, rot = o.rot || 0, axles = [34, 82, ...(bw > 230 ? [130] : [])], front = X + 64;
      return <g>
        {shadow(truckLen(bw) / 2, truckLen(bw) * 0.54)}
        {[...axles, front].map(x => <g key={x}>{wheel(x, 0, true)}</g>)}
        <Machine part="truck/rail" x={12} y={-44} w={bw + 60} h={18} />
        <Machine part={o.color === '#dc2626' ? 'truck/cab-red' : 'truck/cab-blue'} x={X} y={-5} s={28} />
        {[...axles, front].map(x => <g key={x}>{wheel(x, rot)}</g>)}
      </g>;
    };
    const bedAt = (tilt, body) => <g transform={`translate(8 -50) rotate(${tilt || 0})`}>{body}</g>;
    const bed = (bw, side) => { const m = bw / U, L = BEDS.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a)); return <g transform={`scale(${m / L} 1)`}><Machine part={`truck/bed-${L}-${side}`} x={9} y={0} s={U} /></g>; };
    const bedBack = o => bed(o.bw, 'back');
    const bedFront = o => bed(o.bw, 'front');

    // Keyframes: [[time, a, b, ...], ...] read at time t with a soft start and stop.
    const keys = (k, t) => { if (t <= k[0][0]) return k[0].slice(1); for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), s = u * u * (3 - 2 * u); return k[i].slice(1).map((v, j) => k[i - 1][j + 1] + (v - k[i - 1][j + 1]) * s); } return k[k.length - 1].slice(1); };
    const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    return { defs, site, shadow, slab, lump, pile, truckLen, truckBase, bedAt, bedBack, bedFront, keys, ramp };
  })();
  // ---- end machine art ----
  const trucks = (Array.isArray(params.trucks) && params.trucks.length ? params.trucks : [{ size: 3, has: 0 }]).slice(0, 2)
    .map(k => ({ size: Math.max(2, Math.min(5, Number(k.size) || 3)), has: Math.max(0, Math.min(5, Number(k.has) || 0)) }));
  const dirt = Math.max(1, Math.min(7, Number(params.dirt) || 4));
  const W = 680, H = 430, G = 264, R = 28;
  const total = dirt + trucks.reduce((a, k) => a + k.has, 0);
  const COLORS = ['#2563eb', '#dc2626'];

  // at[i]: the beds in order of arrival hold lump ids; a lump in no bed is on the ground.
  const [beds, setBeds] = useState(() => { let id = dirt; return trucks.map(k => Array.from({ length: k.has }, () => id++)); });
  const [drag, setDrag] = useState(null); // { id, x, y }
  const [roll, setRoll] = useState(null); // { id, truck, t0 }: a lump rolling off a full bed
  const [now, setNow] = useState(0);
  const [rolledOff, setRolledOff] = useState(0);
  const [puff, setPuff] = useState({ n: 0, x: 0, y: 0 }); // juice: every drop, in a bed, on top or on the ground
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(trucks.every((k, j) => beds[j].length === k.size));
    const one = j => `${trucks[j].size <= 2 ? 'short' : trucks[j].size >= 4 ? 'long' : 'middle-sized'} bed with ${beds[j].length} lumps of dirt in it`;
    lumina.scene({ ...(trucks.length > 1 ? { blueTruck: one(0), redTruck: one(1) } : { truck: one(0) }), lumpsOnTheGround: total - beds.flat().length, lumpsThatRolledOff: rolledOff });
  }, [beds, rolledOff]);

  useEffect(() => {
    if (!roll) return;
    let id;
    const tick = () => { const t = performance.now(); setNow(t); if (t - roll.t0 < 1200) id = requestAnimationFrame(tick); else setRoll(null); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [roll]);

  // ---------- places ----------
  const PITCH = 56, GAP = 30, s0 = trucks.length > 1 ? 1 : 1.3;
  const bedW = k => k.size * PITCH + 6;
  const full = trucks.reduce((a, k) => a + MA.truckLen(bedW(k)), 0) * s0 + GAP * (trucks.length - 1);
  const S = full > W - 40 ? s0 * (W - 40) / full : s0;
  const xs = []; { let x = (W - Math.min(full, W - 40)) / 2; for (const k of trucks) { xs.push(x); x += MA.truckLen(bedW(k)) * S + GAP; } }
  const r = R * S; // a lump is as big on the ground as in the bed
  const inBed = (j, k) => ({ x: xs[j] + (8 + 3 + PITCH * (k + 0.5)) * S, y: G + 14 + (-50 - 27) * S });
  // Homes on the ground: the lumps that start there are centred, the ones that start in a bed go outside them.
  const HP = Math.min(92, 600 / (dirt + 2 * Math.ceil((total - dirt) / 2)));
  const home = id => {
    const k = id - dirt, off = k < 0 ? id - (dirt - 1) / 2 : (k % 2 ? -1 : 1) * ((dirt - 1) / 2 + 1 + Math.floor(k / 2));
    return { x: W / 2 + off * HP, y: 366 + (id % 2) * 8 };
  };
  const where = id => { for (let j = 0; j < beds.length; j++) { const k = beds[j].indexOf(id); if (k >= 0) return inBed(j, k); } return home(id); };

  // ---------- hands ----------
  const point = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { if (drag) return; if (roll && roll.id === id) setRoll(null); e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id, finger: e.pointerId, x: p.x, y: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return; // another finger or a palm
    const p = point(e), id = drag.id;
    setDrag(null);
    setPuff(f => ({ n: f.n + 1, x: p.x, y: p.y + r * 0.6 }));
    let j = -1;
    if (p.y < G + 34) trucks.forEach((k, i) => { const x0 = xs[i] - 24, x1 = xs[i] + MA.truckLen(bedW(k)) * S + 24; if (p.x >= x0 && p.x <= x1) j = i; });
    const cur = beds.findIndex(b => b.includes(id));
    if (j === cur && j >= 0) return;
    if (j >= 0 && beds[j].length >= trucks[j].size) {
      setBeds(bs => bs.map(b => b.filter(x => x !== id)));
      const t = performance.now();
      setNow(t); setRoll({ id, truck: j, t0: t, x: p.x, y: p.y }); setRolledOff(n => n + 1);
      return;
    }
    setBeds(bs => bs.map((b, i) => (i === j ? [...b, id] : b.filter(x => x !== id))));
  };

  const rolling = id => {
    const j = roll.truck, top = inBed(j, 0), h = home(id), t = now - roll.t0, x0 = xs[j];
    const [x, y, a] = MA.keys([[0, roll.x, roll.y, 0], [300, Math.min(roll.x, top.x + 60 * S), top.y - r * 1.7, 10], [450, top.x + 18 * S, top.y - r * 1.7, -10], [800, x0 - 16, top.y - r, -160], [960, x0 - 22, G + 26, -260], [1200, h.x, h.y, -360]], t);
    return { x: Math.max(r, x), y, a };
  };
  const lumpEl = id => {
    const mv = roll && roll.id === id ? rolling(id) : null, held = drag && drag.id === id;
    const p = mv || (held ? { x: drag.x, y: drag.y } : where(id));
    return <g key={id} id={'lump-' + id} onPointerDown={e => grab(id, e)}
      style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: mv || held ? 'none' : 'transform 0.28s ease-out' }}>
      <circle r={Math.max(r + 6, 38)} fill="transparent" />
      {!held && !mv && !beds.some(b => b.includes(id)) && <Art.Shadow x={0} y={r * 0.9} w={r * 2.2} />}
      <g transform={`rotate(${mv ? mv.a : 0})`}>{MA.lump(held ? r * 1.1 : r, id * 47)}</g>
    </g>;
  };
  const ids = Array.from({ length: total }, (_, i) => i);
  const place = (j, body) => <g transform={`translate(${xs[j]} ${G + 14}) scale(${S})`}>{body}</g>;
  const look = j => ({ bw: bedW(trucks[j]), color: COLORS[j] });

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={G} decor={false}>
        {MA.defs()}
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 0 ${G + 12} Q ${W * 0.3} ${G - 6} ${W * 0.55} ${G + 6} T ${W} ${G + 4} V ${H} H 0 Z`} fill="url(#maDirt)" />
          <path d={`M 0 ${G + 12} Q ${W * 0.3} ${G - 6} ${W * 0.55} ${G + 6} T ${W} ${G + 4} V ${H} H 0 Z`} fill={Art.fill.soil} opacity="0.5" />
          <path d={`M 0 ${G + 12} Q ${W * 0.3} ${G - 6} ${W * 0.55} ${G + 6} T ${W} ${G + 4}`} fill="none" stroke="#c08a52" strokeWidth="5" />
          {Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={(i * 137) % W} cy={G + 30 + ((i * 53) % Math.max(20, H - G - 44))} rx={3 + (i % 3) * 2} ry={2 + (i % 2)} fill={i % 2 ? '#8a5a30' : '#b98351'} opacity="0.8" />)}
        </g>
        {trucks.map((k, j) => <g key={j} id={'truck-' + j} style={{ pointerEvents: 'none' }}>{place(j, <g>{MA.truckBase(look(j))}{MA.bedAt(0, MA.bedBack(look(j)))}</g>)}</g>)}
        {ids.map(lumpEl)}
        {trucks.map((k, j) => <g key={'f' + j} style={{ pointerEvents: 'none' }}>{place(j, MA.bedAt(0, MA.bedFront(look(j))))}</g>)}
        {drag && <g style={{ pointerEvents: 'none' }} transform={`translate(${drag.x} ${drag.y})`}>{MA.lump(r * 1.1, drag.id * 47)}</g>}
        {puff.n > 0 && <Art.Burst x={puff.x} y={puff.y} kind="dust" play={puff.n} size={0.8} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
