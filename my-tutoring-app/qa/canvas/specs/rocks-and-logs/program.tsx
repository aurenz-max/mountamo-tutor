function Display({ params, lumina }) {
  // Preschool. Two dump trucks, each with one thing in its bed already, and a few things on the ground. The child drags
  // each thing to the truck that carries its kind. A thing beside its own kind lies flat; beside the other kind it will
  // not settle and rocks on top. It stays where the child put it and can be moved.
  // params.trucks: the two samples. params.things: what lies on the ground. Kinds: 'rock', 'pebble', 'log', 'stick',
  // 'red', 'yellow' (bricks), 'big', 'small' (the same rock in two sizes).
  // It stands in the kit's Art.Scene (a meadow by day, its ground dug to dirt); every thing let go lands with a squash
  // and a puff of dust, in a truck or on the ground.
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
  const W = 680, H = 440, G = 258, S = 1.06, BW = 160;
  const FAMILY = { rock: 'rock', pebble: 'rock', log: 'log', stick: 'log', red: 'red', yellow: 'yellow', big: 'big', small: 'small' };
  const NAMES = { rock: 'rock', pebble: 'little rock', log: 'log', stick: 'little log', red: 'red brick', yellow: 'yellow brick', big: 'big rock', small: 'small rock' };
  const trucks = (Array.isArray(params.trucks) && params.trucks.length === 2 ? params.trucks : ['rock', 'log']).map(k => (FAMILY[k] ? k : 'rock'));
  const things = (Array.isArray(params.things) && params.things.length ? params.things : ['rock', 'log']).filter(k => FAMILY[k]).slice(0, 4);
  const [beds, setBeds] = useState([[], []]);
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState({ n: 0, id: 0 });
  const svgRef = useRef(null);
  const where = id => beds.findIndex(b => b.includes(id));
  const fits = (id, j) => FAMILY[things[id]] === FAMILY[trucks[j]];

  useEffect(() => {
    lumina.goal(things.every((_, id) => { const j = where(id); return j >= 0 && fits(id, j); }));
    const list = j => [NAMES[trucks[j]], ...beds[j].map(id => NAMES[things[id]])];
    lumina.scene({ inTheBlueTruck: list(0), inTheRedTruck: list(1), onTheGround: things.filter((_, id) => where(id) < 0).map(k => NAMES[k]) });
  }, [beds]);

  const LEN = MA.truckLen(BW) * S, xs = [(W - 2 * LEN - 24) / 2, (W - 2 * LEN - 24) / 2 + LEN + 24];
  const SIZE = { rock: 30, pebble: 20, log: 17, stick: 13, red: 19, yellow: 19, big: 36, small: 17 }; // half the height
  const slot = (j, k, kind) => ({ x: xs[j] + (8 + [35, 95, 140, 64, 118][k]) * S, y: G + 14 + (-50 - SIZE[kind] - (k > 2 ? 40 : 0)) * S });
  const home = id => ({ x: W / 2 + (id - (things.length - 1) / 2) * 150, y: 372 + (id % 2) * 8 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), id = drag.id;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const j = p.y < G + 46 ? (p.x < (xs[0] + LEN + xs[1]) / 2 ? 0 : 1) : -1;
    if (j >= 0 && j === where(id)) return;
    setLands(q => ({ n: q.n + 1, id }));
    setBeds(bs => bs.map((b, i) => (i === j ? [...b, id] : b.filter(x => x !== id))));
  };

  const rock = r => <g transform={`scale(${r / 25})`}>
    <path d="M -29 14 L -25 -8 L -11 -22 L 9 -25 L 25 -11 L 30 9 L 21 23 L -19 25 Z" fill="#8b949e" stroke="#cbd5e1" strokeWidth="2" strokeLinejoin="round" />
    <path d="M -25 -8 L -11 -22 L 9 -25 L 3 -8 L -13 -1 Z" fill="#d1d5db" /><path d="M 9 -25 L 25 -11 L 30 9 L 14 6 L 3 -8 Z" fill="#9ca3af" /><path d="M -13 -1 L 3 -8 L 14 6 L 5 25 L -10 25 Z" fill="#7b8490" /><path d="M 14 6 L 30 9 L 21 23 L 5 25 Z" fill="#545d69" /><path d="M -29 14 L -25 -8 L -13 -1 L -10 25 L -19 25 Z" fill="#9aa3ad" />
    <path d="M -19 -10 L -8 -18" stroke="#fff" strokeWidth="2.5" opacity="0.6" strokeLinecap="round" /><circle cx="-2" cy="10" r="2" fill="#374151" opacity="0.5" /><circle cx="18" cy="14" r="1.6" fill="#1f2937" opacity="0.5" />
  </g>;
  const log = (h, len) => <g>
    <rect x={-len / 2} y={-h} width={len} height={h * 2} rx={h * 0.5} fill="#8a5227" /><rect x={-len / 2} y={-h} width={len} height={h * 2} rx={h * 0.5} fill="url(#rlBark)" stroke="#3f2110" strokeWidth="2" />
    {[-0.3, 0.05, 0.28].map((u, i) => <path key={i} d={`M ${u * len} ${-h * 0.55 + i * h * 0.5} q 9 -4 18 0`} stroke="#4a2812" strokeWidth="2" fill="none" />)}<ellipse cx={-len * 0.12} cy={h * 0.15} rx="5" ry="3.5" fill="#5c3417" stroke="#ffab6e" strokeWidth="1.5" />
    <ellipse cx={len / 2 - 2} rx={h * 0.6} ry={h} fill="#e6b877" stroke="#ffc36e" strokeWidth="2" /><ellipse cx={len / 2 - 2} rx={h * 0.36} ry={h * 0.62} fill="none" stroke="#a9713f" strokeWidth="1.5" /><ellipse cx={len / 2 - 2} rx={h * 0.14} ry={h * 0.26} fill="#a9713f" />
  </g>;
  const brick = c => <g transform="translate(-30 -13)">{MA.slab(0, 0, 56, 32, c, 2, 0.9)}{[9, 22, 35].map(x => <ellipse key={x} cx={x + 4} cy="-3" rx="4.2" ry="1.9" fill="#000" opacity="0.4" />)}<path d="M 4 9 H 46 M 4 18 H 46" stroke="#000" strokeOpacity="0.12" strokeWidth="2" /></g>;
  const draw = k => ({ rock: () => rock(29), pebble: () => rock(19), big: () => rock(35), small: () => rock(17), log: () => log(17, 72), stick: () => log(13, 50), red: () => brick('#dc2626'), yellow: () => brick('#facc15') })[k]();

  const restAt = id => { const j = where(id); return j >= 0 ? slot(j, 1 + beds[j].indexOf(id), things[id]) : home(id); };
  const thingEl = id => {
    const held = drag && drag.id === id, j = where(id), kind = things[id];
    const odd = j >= 0 && !held && !fits(id, j);
    const q = restAt(id), p = held ? drag : odd ? { x: q.x, y: q.y - (beds[j].indexOf(id) > 1 ? 4 : 16) } : q;
    return <g key={id} id={'thing-' + id} onPointerDown={e => grab(id, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}>
      <circle r="46" fill="transparent" />
      {!held && j < 0 && <ellipse cy={SIZE[kind] * S} rx="36" ry="7" fill="#000" opacity="0.28" />}
      <Art.Bounce play={lands.id === id ? lands.n : 0} kind="squash"><g className={odd ? 'rlRock' : ''}><g transform={`scale(${held ? S * 1.12 : S})`}>{draw(kind)}</g></g></Art.Bounce>
    </g>;
  };
  const look = j => ({ bw: BW, color: ['#2563eb', '#dc2626'][j] });
  const at = (j, body) => <g transform={`translate(${xs[j]} ${G + 14}) scale(${S})`}>{body}</g>;
  const ids = things.map((_, i) => i);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        {MA.defs()}
        <defs><linearGradient id="rlBark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.5" /></linearGradient><style>{`.rlRock{animation:rlRock .55s ease-in-out infinite alternate;transform-origin:0 24px}@keyframes rlRock{from{transform:rotate(-15deg)}to{transform:rotate(15deg)}}`}</style></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={G} decor={false} sun={{ x: 600, y: 60 }}>
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G} V ${H} H 0 Z`} fill="url(#maDirt)" />
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.6" />
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G}`} fill="none" stroke="#86efac" strokeWidth="6" opacity="0.8" />
          {Array.from({ length: 22 }, (_, i) => { const y = G + 18 + ((i * 53) % Math.max(20, H - G - 34)); return <ellipse key={i} cx={(i * 137) % W} cy={y} rx={3 + (i % 3) * 2} ry={2 + (i % 2)} fill={i % 2 ? '#8a5a30' : '#b98351'} opacity="0.8" />; })}
          {[0, 1].map(j => <Art.Shadow key={j} x={xs[j] + LEN / 2} y={G + 16} w={LEN * 0.95} h={9} />)}
        </g>
        {[0, 1].map(j => <g key={j} id={'truck-' + j} style={{ pointerEvents: 'none' }}>{at(j, <g>{MA.truckBase(look(j))}{MA.bedAt(0, MA.bedBack(look(j)))}</g>)}
          {(() => { const q = slot(j, 0, trucks[j]); return <g transform={`translate(${q.x} ${q.y}) scale(${S})`}>{draw(trucks[j])}</g>; })()}</g>)}
        {ids.filter(i => !(drag && drag.id === i)).map(thingEl)}
        {[0, 1].map(j => <g key={'f' + j} style={{ pointerEvents: 'none' }}>{at(j, MA.bedAt(0, MA.bedFront(look(j))))}</g>)}
        {drag && thingEl(drag.id)}
        {lands.n > 0 && <Art.Burst x={restAt(lands.id).x} y={restAt(lands.id).y + SIZE[things[lands.id]] * S} kind="dust" play={lands.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
