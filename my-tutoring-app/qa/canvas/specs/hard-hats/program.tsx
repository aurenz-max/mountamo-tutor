function Display({ params, lumina }) {
  // Preschool. Builders without hats on a work site, and a rack with more hats than builders. The child drags one hat to
  // each builder. A second hat on a head slides off and rolls back to the rack; a builder with no hat pats their head.
  // params.builders: [{ x, hat }] where each stands and whether they wear a hat already. params.hats: hats on the rack.
  // params.digger: x of an excavator parked behind them, or 0 for none.
  // It stands in the kit's Art.Scene (a meadow by day, its ground dug to dirt); every drop lands with a puff.
  // ---- machine art: written in qa/canvas/specs/digger-scoops/machine-art.tsx and copied into each PK program; edit it there ----
  // Every machine faces right and is drawn in its own units: x from 0 at its back, y = 0 is the ground, up is negative.
  const MA = (() => {
    const dark = '#1c1917', np = { pointerEvents: 'none' };
    const defs = () => <defs>
      <linearGradient id="maShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.04" /><stop offset="0.7" stopColor="#000" stopOpacity="0.08" /><stop offset="1" stopColor="#000" stopOpacity="0.38" /></linearGradient>
      <linearGradient id="maGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0f9ff" /><stop offset="0.5" stopColor="#7dd3fc" /><stop offset="1" stopColor="#0369a1" /></linearGradient>
      <linearGradient id="maSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
      <linearGradient id="maDirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#48301b" /><stop offset="1" stopColor="#2d1d0f" /></linearGradient>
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
    const tyre = (cx, r, rot = 0) => <g transform={`translate(${cx} ${-r})`}>
      <circle r={r} fill="#1f2937" stroke="#0b0f19" strokeWidth="2" />
      <g transform={`rotate(${rot})`}>{Array.from({ length: 16 }, (_, i) => <rect key={i} x="-2" y={-r - 1} width="4" height="5" fill="#0b0f19" transform={`rotate(${i * 22.5})`} />)}
        <circle r={r * 0.58} fill="#d4d4d8" /><circle r={r * 0.58} fill="url(#maShade)" />
        {[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cx={Math.cos(a * Math.PI / 180) * r * 0.38} cy={Math.sin(a * Math.PI / 180) * r * 0.38} r={r * 0.08} fill="#52525b" />)}
        <circle r={r * 0.2} fill="#52525b" /></g>
      <path d={`M ${-r * 0.84} ${-r * 0.26} A ${r * 0.88} ${r * 0.88} 0 0 1 ${-r * 0.2} ${-r * 0.86}`} fill="none" stroke="#9ca3af" strokeWidth="2" opacity="0.6" />
    </g>;
    const driver = (x, y, s) => <Drawn x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">👷</Drawn>;
    // A hydraulic ram: a dark sleeve and a bright rod.
    const ram = (a, b) => { const m = { x: a.x + (b.x - a.x) * 0.55, y: a.y + (b.y - a.y) * 0.55 }; return <g strokeLinecap="round"><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e5e7eb" strokeWidth="4" /><line x1={a.x} y1={a.y} x2={m.x} y2={m.y} stroke="#3f3f46" strokeWidth="8" /><line x1={a.x} y1={a.y - 1.5} x2={m.x} y2={m.y - 1.5} stroke="#71717a" strokeWidth="2" /></g>; };
    const pin = (p, r) => <g><circle cx={p.x} cy={p.y} r={r} fill="#3f3f46" stroke={Art.line('#3f3f46')} strokeWidth="1" /><circle cx={p.x - r * 0.2} cy={p.y - r * 0.2} r={r * 0.42} fill="#d4d4d8" /></g>;
    // One lump of dirt.
    const lump = (r, rot = 0) => <g transform={`rotate(${rot})`}>
      <path d={`M ${-r} ${r * 0.1} Q ${-r} ${-r * 0.7} ${-r * 0.42} ${-r * 0.86} Q ${r * 0.05} ${-r * 1.08} ${r * 0.5} ${-r * 0.82} Q ${r * 1.02} ${-r * 0.5} ${r} ${r * 0.12} Q ${r * 0.98} ${r * 0.74} ${r * 0.4} ${r * 0.9} Q ${-r * 0.1} ${r * 1.04} ${-r * 0.55} ${r * 0.86} Q ${-r * 0.98} ${r * 0.66} ${-r} ${r * 0.1} Z`} fill="url(#maLump)" stroke="#3f2611" strokeWidth="2" />
      <ellipse cx={-r * 0.3} cy={-r * 0.48} rx={r * 0.26} ry={r * 0.13} fill="#dcae7c" opacity="0.65" />
      <circle cx={r * 0.38} cy={-r * 0.12} r={r * 0.12} fill="#a8a29e" /><circle cx={-r * 0.36} cy={r * 0.34} r={r * 0.1} fill="#78716c" /><circle cx={r * 0.14} cy={r * 0.5} r={r * 0.08} fill="#4a2c12" />
    </g>;
    const pile = (w, h, fill) => <g><path d={`M ${-w / 2} 4 C ${-w * 0.46} ${-h * 0.3} ${-w * 0.36} ${-h * 0.34} ${-w * 0.3} ${-h * 0.56} C ${-w * 0.24} ${-h * 0.86} ${-w * 0.12} ${-h * 0.8} ${-w * 0.04} ${-h} C ${w * 0.08} ${-h * 1.08} ${w * 0.16} ${-h * 0.72} ${w * 0.26} ${-h * 0.66} C ${w * 0.36} ${-h * 0.56} ${w * 0.38} ${-h * 0.3} ${w / 2} 4 Z`} fill={fill || "url(#maLump)"} stroke="#3f2611" strokeWidth="2" strokeLinejoin="round" />
      {[[-0.24, 0.3, 4], [0.02, 0.72, 4], [0.2, 0.4, 5], [-0.06, 0.4, 3], [0.3, 0.12, 4], [-0.12, 0.14, 4]].map(([x, y, r], i) => <circle key={i} cx={x * w} cy={-y * h} r={Math.min(r, h * 0.1)} fill={i % 2 ? '#a8a29e' : '#5b3a1c'} />)}</g>;

    // The excavator. Its bucket hangs from the wrist (wx, wy); two-bone arm, elbow up. ba: bucket turn in degrees
    // (0 mouth facing the machine, 80 curled up to carry, -50 open to drop). load: dirt in the bucket.
    const excavator = o => {
      const Y = '#fbbf24', B = { x: 122, y: -68 }, L1 = 140, L2 = 112;
      const wx = o.wx ?? 246, wy = o.wy ?? -84, ba = o.ba ?? 30, rot = o.rot || 0;
      const d = Math.min(L1 + L2 - 2, Math.max(50, Math.hypot(wx - B.x, wy - B.y))), a = Math.atan2(wy - B.y, wx - B.x);
      const t1 = a - Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
      const E = { x: B.x + L1 * Math.cos(t1), y: B.y + L1 * Math.sin(t1) }, Wp = { x: B.x + d * Math.cos(a), y: B.y + d * Math.sin(a) };
      const t2 = Math.atan2(Wp.y - E.y, Wp.x - E.x), deg = r => r * 180 / Math.PI;
      const at = (p, t, x, y) => ({ x: p.x + x * Math.cos(t) - y * Math.sin(t), y: p.y + x * Math.sin(t) + y * Math.cos(t) });
      return <g>
        {shadow(76, 100)}
        <rect x="8" y="-40" width="150" height="36" rx="18" fill="#18181b" />
        <rect x="0" y="-36" width="150" height="36" rx="18" fill="#27272a" stroke="#0b0f19" strokeWidth="2" />
        {Array.from({ length: 13 }, (_, i) => { const x = 10 + ((i * 10 + rot * 0.3) % 130 + 130) % 130; return <g key={i}><rect x={x} y="-38" width="6" height="5" fill="#52525b" /><rect x={x} y="-3" width="6" height="5" fill="#52525b" /></g>; })}
        <rect x="14" y="-27" width="122" height="18" rx="9" fill="#52525b" /><rect x="14" y="-27" width="122" height="18" rx="9" fill="url(#maShade)" />
        {[[18, 12], [132, 12], [46, 8], [75, 8], [104, 8]].map(([x, r]) => <g key={x}><circle cx={x} cy="-18" r={r} fill="#3f3f46" stroke="#cbd5e1" /><circle cx={x} cy="-18" r={r * 0.4} fill="#a1a1aa" /></g>)}
        {slab(46, -48, 60, 12, '#3f3f46', 2, 0)}
        {slab(-10, -90, 36, 42, '#57534e', 10)}
        {slab(10, -90, 124, 42, Y, 7)}
        {[0, 1, 2, 3].map(i => <rect key={i} x="20" y={-82 + i * 6} width="28" height="3" rx="1.5" fill="#78350f" opacity="0.8" />)}
        <path d="M 10 -56 H 134 V -51 H 10 Z" fill="#1c1917" opacity="0.75" />
        {ram({ x: 112, y: -54 }, at(B, t1, 64, -8))}
        {slab(54, -148, 56, 60, Y, 7)}
        <path d="M 62 -140 H 95 Q 104 -140 104 -130 V -100 H 62 Z" fill="url(#maGlass)" stroke={dark} strokeWidth="2" />
        {driver(82, -116, 30)}
        <path d="M 67 -138 l 10 0 l -8 18 l -2 0 Z" fill="#fff" opacity="0.5" />
        <rect x="76" y="-160" width="14" height="7" rx="3" fill="#f97316" />
        <path transform={`translate(${B.x} ${B.y}) rotate(${deg(t1)})`} d={`M -8 8 C 26 -8 48 -42 76 -44 C 104 -44 124 -16 ${L1} -9 L ${L1} 9 C 122 3 100 -20 78 -20 C 56 -20 38 6 6 14 Z`} fill={Y} stroke={Art.line(Y)} strokeWidth="2" strokeLinejoin="round" />
        <path transform={`translate(${B.x} ${B.y}) rotate(${deg(t1)})`} d={`M -4 2 C 28 -14 50 -42 76 -42 C 104 -41 122 -14 ${L1} -7`} fill="none" stroke="#fef3c7" strokeWidth="3" opacity="0.75" />
        {ram(at(B, t1, 70, -44), at(E, t2, -24, -6))}
        <path transform={`translate(${E.x} ${E.y}) rotate(${deg(t2)})`} d={`M -30 -8 L 4 -15 L ${L2} -7 V 7 L 4 12 Z`} fill={Y} stroke={Art.line(Y)} strokeWidth="2" strokeLinejoin="round" />
        <path transform={`translate(${E.x} ${E.y}) rotate(${deg(t2)})`} d={`M -26 -6 L 4 -13 L ${L2} -5`} fill="none" stroke="#fef3c7" strokeWidth="3" opacity="0.75" />
        {ram(at(E, t2, 14, -16), at(E, t2, L2 - 14, -12))}
        {pin(B, 8)}{pin(E, 8)}
        <g transform={`translate(${Wp.x} ${Wp.y}) rotate(${ba})`}>
          {o.load && <g transform="translate(-13 26)">{lump(o.loadR || 22, 20)}</g>}
          <path d="M -7 -9 L 13 -10 C 46 -4 56 30 38 50 C 24 62 0 62 -22 55 L -16 44 C 4 46 18 42 22 30 C 24 18 12 6 -7 2 Z" fill="#57534e" stroke={Art.line('#57534e')} strokeWidth="2" strokeLinejoin="round" />
          <path d="M -7 2 C 12 6 24 18 22 30 C 18 42 4 46 -16 44 L -12 30 Z" fill="#78716c" opacity={o.load ? 0.25 : 0.95} />
          <path d="M 13 -8 C 42 -2 52 28 36 47" fill="none" stroke="#d6d3d1" strokeWidth="2.5" opacity="0.7" />
          {[0, 1, 2].map(i => <path key={i} d={`M ${-14 + i * 8} ${52 + i} l -13 5 l 9 5 Z`} fill="#d6d3d1" stroke={Art.line('#d6d3d1')} strokeWidth="1" />)}
        </g>
        {pin(Wp, 6)}
      </g>;
    };

    // The dump truck, in layers so dirt can be drawn inside the bed. Bed: hinge at (8, -50); in bed units x runs
    // 0..bw and y = 0 is the floor. The near side is cut low, so everything in the bed shows.
    const truckLen = bw => bw + 124;
    const truckBase = o => {
      const bw = o.bw, c = o.color || '#2563eb', X = bw + 24, rot = o.rot || 0;
      const axles = [34, 82, ...(bw > 230 ? [130] : [])];
      const cab = `M ${X} -36 V -112 Q ${X} -118 ${X + 6} -118 H ${X + 48} Q ${X + 58} -118 ${X + 64} -84 L ${X + 84} -78 Q ${X + 90} -76 ${X + 90} -68 V -36 Z`;
      return <g>
        {shadow(truckLen(bw) / 2, truckLen(bw) * 0.56)}
        {slab(10, -48, bw + 98, 13, '#3f3f46', 2, 0)}
        {slab(X - 12, -100, 8, 60, '#a1a1aa', 3, 0)}
        <path d={cab} fill={c} stroke={Art.line(c)} strokeOpacity="0.6" strokeWidth="1.5" /><path d={cab} fill="url(#maShade)" />
        <path d={`M ${X + 10} -108 H ${X + 46} Q ${X + 51} -106 ${X + 57} -82 H ${X + 10} Z`} fill="url(#maGlass)" stroke={dark} strokeWidth="2" />
        {driver(X + 30, -92, 26)}
        <path d={`M ${X + 13} -106 h 9 l -7 16 h -2 Z`} fill="#fff" opacity="0.5" />
        <path d={`M ${X + 8} -74 V -42 H ${X + 52} V -74`} fill="none" stroke={dark} strokeOpacity="0.45" strokeWidth="1.5" /><rect x={X + 40} y="-66" width="9" height="3" rx="1.5" fill="#e5e7eb" />
        <rect x={X + 60} y="-70" width="22" height="3" fill={dark} opacity="0.4" /><rect x={X + 60} y="-63" width="22" height="3" fill={dark} opacity="0.4" />
        <circle cx={X + 88} cy="-54" r="16" fill="url(#maGlow)" /><circle cx={X + 85} cy="-54" r="6" fill="#fef9c3" stroke="#78716c" strokeWidth="1.5" />
        {slab(X + 70, -42, 24, 10, '#d4d4d8', 3, 0)}
        {axles.map(x => <g key={x}>{tyre(x, 22, rot)}</g>)}{tyre(X + 46, 22, rot)}
        <path d={`M ${X + 18} -24 A 28 28 0 0 1 ${X + 74} -24`} fill="none" stroke={c} strokeWidth="6" />
      </g>;
    };
    const bedAt = (tilt, body) => <g transform={`translate(8 -50) rotate(${tilt || 0})`}>{body}</g>;
    const bedBack = o => { const { bw } = o, bh = o.bh || 56, c = o.bed || '#f59e0b', d = `M 0 0 L -10 ${-bh} L -2 ${-bh - 7} H ${bw + 8} V 0 Z`; return <g>
      <path d={d} fill={c} /><path d={d} fill="#000" opacity="0.5" />
      <path d={`M -10 ${-bh} L -2 ${-bh - 7} H ${bw + 8} L ${bw} ${-bh} Z`} fill="#fff" opacity="0.16" />
    </g>; };
    const bedFront = o => { const { bw } = o, bh = o.bh || 56, lip = o.lip ?? 18, c = o.bed || '#f59e0b'; return <g style={np}>
      {slab(bw, -bh - 12, 9, bh + 12, c, 2)}
      {slab(bw, -bh - 22, 88, 9, c, 3)}
      <path d={`M -14 ${-bh - 2} H -5 L 7 0 H -1 Z`} fill={c} stroke={Art.line(c)} strokeOpacity="0.6" strokeWidth="1.2" />
      <rect x="0" y={-lip} width={bw} height={lip} fill={c} /><rect x="0" y={-lip} width={bw} height={lip} fill="url(#maShade)" stroke={dark} strokeOpacity="0.55" strokeWidth="1.2" />
      <rect x="0" y={-lip - 4} width={bw} height="5" rx="2" fill="#fde68a" opacity="0.9" />
      <rect x="-2" y="0" width={bw + 12} height="6" rx="2" fill="#57534e" />
    </g>; };
    const dumpTruck = o => <g>{truckBase(o)}{bedAt(o.tilt, <g>{bedBack(o)}{o.inside}{bedFront(o)}</g>)}</g>;

    // The crane truck: a telescoping boom from (54, -74) to the tip, then a rope and a hook.
    const crane = o => {
      const c = '#dc2626', P = { x: 54, y: -74 }, tip = { x: o.tx ?? 178, y: o.ty ?? -150 }, rope = o.rope ?? 40, rot = o.rot || 0;
      const L = Math.hypot(tip.x - P.x, tip.y - P.y), t = Math.atan2(tip.y - P.y, tip.x - P.x) * 180 / Math.PI;
      return <g>
        {shadow(92, 112)}
        {slab(4, -50, 178, 18, '#52525b', 3)}
        {slab(134, -100, 48, 62, c, 8)}
        <path d="M 144 -93 H 170 Q 176 -92 177 -70 H 144 Z" fill="url(#maGlass)" stroke={dark} strokeWidth="2" />{driver(160, -80, 24)}
        <circle cx="182" cy="-48" r="15" fill="url(#maGlow)" /><circle cx="180" cy="-48" r="5.5" fill="#fef9c3" />
        {slab(24, -80, 62, 32, c, 5)}{slab(8, -74, 22, 26, '#57534e', 4)}
        <path d="M 34 -56 H 84" stroke="#fef2f2" strokeWidth="4" opacity="0.7" />
        {[30, 70, 152].map(x => <g key={x}>{tyre(x, 21, rot)}</g>)}
        <g transform={`translate(${P.x} ${P.y}) rotate(${t})`}>
          {[[0, 9], [L * 0.38, 7], [L * 0.7, 5]].map(([x, h], i) => <g key={i}><rect x={x - 6} y={-h} width={i === 2 ? L * 0.3 + 6 : L * 0.4} height={h * 2} rx="3" fill={i === 1 ? '#fbbf24' : '#f59e0b'} stroke="#92400e" strokeWidth="1.5" /><rect x={x - 6} y={-h} width={i === 2 ? L * 0.3 + 6 : L * 0.4} height={h * 2} rx="3" fill="url(#maShade)" /></g>)}
        </g>
        {ram({ x: 80, y: -70 }, { x: P.x + (tip.x - P.x) * 0.32, y: P.y + (tip.y - P.y) * 0.32 + 6 })}
        {pin(P, 8)}{pin(tip, 6)}
        <line x1={tip.x} y1={tip.y} x2={tip.x} y2={tip.y + rope} stroke="#1f2937" strokeWidth="2.5" />
        <g transform={`translate(${tip.x} ${tip.y + rope})`}><rect x="-7" y="-8" width="14" height="14" rx="3" fill="#fbbf24" stroke={Art.line('#fbbf24')} strokeWidth="1.5" /><path d="M 0 6 V 12 A 8 8 0 1 1 -8 18" fill="none" stroke="#1f2937" strokeWidth="4" strokeLinecap="round" /></g>
      </g>;
    };

    // The road roller: a steel drum in front, a tyre behind.
    const roller = o => { const c = '#f97316', rot = o.rot || 0; return <g>
      {shadow(82, 100)}
      {slab(34, -138, 78, 9, c, 4)}<rect x="40" y="-130" width="6" height="60" fill="#d6d3d1" /><rect x="100" y="-130" width="6" height="60" fill="#d6d3d1" />
      {driver(72, -100, 32)}<path d="M 96 -72 L 88 -94" stroke="#1f2937" strokeWidth="5" strokeLinecap="round" />
      {slab(8, -78, 104, 40, c, 9)}{[0, 1, 2].map(i => <rect key={i} x="18" y={-68 + i * 8} width="26" height="3.5" rx="1.5" fill="#7c2d12" />)}
      {tyre(38, 30, rot)}
      <g transform="translate(134 -38)"><circle r="38" fill="#9ca3af" stroke="#cbd5e1" strokeWidth="2.5" /><circle r="38" fill="url(#maShade)" /><circle r="30" fill="none" stroke="#6b7280" strokeWidth="2" />
        <g transform={`rotate(${rot})`}>{[0, 90].map(a => <path key={a} d="M -27 0 H 27" stroke="#8b93a0" strokeWidth="2.5" transform={`rotate(${a})`} />)}</g>
        <circle r="9" fill="#374151" /><circle r="4" fill="#d1d5db" /><path d="M -33 -13 A 35 35 0 0 1 -8 -34" fill="none" stroke="#f3f4f6" strokeWidth="3" opacity="0.8" /></g>
      <path d="M 104 -82 H 176 V -38 H 140" fill="none" stroke="#f97316" strokeWidth="9" strokeLinejoin="round" />
    </g>; };

    // Keyframes: [[time, a, b, ...], ...] read at time t with a soft start and stop.
    const keys = (k, t) => { if (t <= k[0][0]) return k[0].slice(1); for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]), s = u * u * (3 - 2 * u); return k[i].slice(1).map((v, j) => k[i - 1][j + 1] + (v - k[i - 1][j + 1]) * s); } return k[k.length - 1].slice(1); };
    const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    return { defs, site, shadow, slab, lump, pile, excavator, truckLen, truckBase, bedAt, bedBack, bedFront, dumpTruck, crane, roller, keys, ramp };
  })();
  // ---- end machine art ----
  const W = 680, H = 452, G = 300;
  const crew = (Array.isArray(params.builders) && params.builders.length ? params.builders : [{ x: 240 }, { x: 420 }]).slice(0, 3);
  const onRack = Math.max(1, Math.min(5, Number(params.hats) || 3)), digger = Number(params.digger) || 0;
  const total = onRack + crew.filter(b => b.hat).length;
  // head[h]: the builder wearing hat h, or -1 on the rack.
  const [head, setHead] = useState(() => { const a = Array(onRack).fill(-1); crew.forEach((b, i) => { if (b.hat) a.push(i); }); return a; });
  const [drag, setDrag] = useState(null), [slide, setSlide] = useState(null), [now, setNow] = useState(0), [slid, setSlid] = useState(0);
  const [land, setLand] = useState({ n: 0, x: 0, y: 0, head: false });
  const svgRef = useRef(null);
  const wears = i => head.indexOf(i);

  useEffect(() => {
    lumina.goal(crew.every((_, i) => head.includes(i)));
    lumina.scene({ builders: crew.map((_, i) => (head.includes(i) ? 'wearing a hat' : 'no hat')), hatsOnTheRack: head.filter(b => b < 0).length, hatsThatSlidOff: slid });
  }, [head, slid]);
  useEffect(() => {
    if (!slide) return;
    let id;
    const tick = () => { const t = performance.now(); setNow(t); if (t - slide.t0 < 1300) id = requestAnimationFrame(tick); else setSlide(null); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [slide]);

  const S = 1.08, FEET = G + 30, HEAD = FEET - 150 * S; // the hat's place over a head
  const rackX = h => W / 2 + (h - (total - 1) / 2) * 112;
  const home = h => ({ x: rackX(h), y: 404 });
  const place = h => (head[h] >= 0 ? { x: crew[head[h]].x, y: HEAD } : home(h));
  const point = e => svgPoint(svgRef.current, e);
  const grab = (h, e) => { if (drag) return; if (slide && slide.h === h) setSlide(null); e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ h, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), h = drag.h;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    let i = -1, best = 84;
    if (p.y < FEET + 10) crew.forEach((b, k) => { const d = Math.abs(p.x - b.x); if (d < best) { best = d; i = k; } });
    setLand(l => (i >= 0 ? { n: l.n + 1, x: crew[i].x, y: HEAD - 10, head: true } : { n: l.n + 1, x: home(h).x, y: home(h).y + 16, head: false }));
    if (i >= 0 && head.some((b, k) => b === i && k !== h)) {
      setHead(a => a.map((b, k) => (k === h ? -1 : b)));
      const t = performance.now(); setNow(t); setSlide({ h, i, t0: t }); setSlid(n => n + 1);
      return;
    }
    setHead(a => a.map((b, k) => (k === h ? i : b)));
  };
  const sliding = h => {
    const x = crew[slide.i].x, q = home(h), side = q.x >= x ? 1 : -1;
    const [px, py, r] = MA.keys([[0, x, HEAD - 34, 0], [250, x + 8 * side, HEAD - 30, 14 * side], [600, x + 74 * side, HEAD + 30, 90 * side], [900, x + 92 * side, FEET + 8, 190 * side], [1300, q.x, q.y, 360 * side]], now - slide.t0);
    return { x: px, y: py, r };
  };
  const hatArt = <g>
    <path d="M -36 4 C -38 -38 -20 -50 0 -50 C 20 -50 38 -38 36 4 Z" fill="#facc15" stroke="#ffe26e" strokeWidth="2" /><path d="M -36 4 C -38 -38 -20 -50 0 -50 C 20 -50 38 -38 36 4 Z" fill="url(#hhDome)" />
    <path d="M -8 -51 Q 0 -56 8 -51 L 10 4 H -10 Z" fill="#fde047" stroke="#ffe86e" strokeWidth="1.5" /><path d="M -22 -40 Q -28 -22 -27 2 M 22 -40 Q 28 -22 27 2" stroke="#ca8a04" strokeWidth="2.5" fill="none" />
    <path d="M -46 6 Q -44 -2 -34 0 Q 0 8 34 0 Q 48 -2 50 7 Q 30 18 0 18 Q -30 18 -46 6 Z" fill="#eab308" stroke="#ffdc6e" strokeWidth="2" /><path d="M -40 5 Q 0 14 44 5" stroke="#fef9c3" strokeWidth="2.5" fill="none" opacity="0.8" />
    <circle cy="-16" r="8" fill="#2563eb" stroke="#6e9bff" strokeWidth="1.5" /><circle cx="-2" cy="-18" r="2.5" fill="#bfdbfe" />
  </g>;
  const hatEl = h => {
    const held = drag && drag.h === h, mv = slide && slide.h === h ? sliding(h) : null, p = mv || (held ? drag : place(h));
    return <g key={h} id={'hat-' + h} onPointerDown={e => grab(h, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held || mv ? 'none' : 'transform .3s cubic-bezier(.4,1.4,.6,1)' }}>
      <rect x="-52" y="-60" width="104" height="86" fill="transparent" />
      {!held && !mv && head[h] < 0 && <ellipse cy="20" rx="46" ry="7" fill="#000" opacity="0.3" />}
      <g transform={`rotate(${mv ? mv.r : 0}) scale(${held ? 1.1 : 1})`}>{hatArt}</g>
    </g>;
  };
  const LOOK = [{ skin: '#f2c7a5', hair: '#7c2d12', shirt: '#2563eb' }, { skin: '#8d5524', hair: '#1c1917', shirt: '#16a34a' }, { skin: '#d9a066', hair: '#3f2611', shirt: '#9333ea' }];
  const builder = (b, i) => {
    const k = LOOK[i % 3], bare = !head.includes(i);
    const arm = side => <g transform={`scale(${side} 1)`}><path d="M 30 -76 Q 48 -62 46 -38" stroke={k.shirt} strokeWidth="17" fill="none" strokeLinecap="round" /><circle cx="46" cy="-32" r="9.5" fill={k.skin} stroke={Art.line(k.skin)} strokeOpacity="0.4" /></g>;
    return <g key={i} id={'builder-' + i} transform={`translate(${b.x} ${FEET}) scale(${S})`} style={{ pointerEvents: 'none' }}>
      <ellipse cy="2" rx="54" ry="10" fill="url(#maShadow)" />
      {[-1, 1].map(s => <g key={s} transform={`scale(${s} 1)`}><path d="M 3 -42 H 27 L 25 -10 H 6 Z" fill="#1e3a5f" /><path d="M 2 -14 H 24 Q 36 -12 38 -2 V 2 H 2 Z" fill="#92400e" stroke="#ffa56e" strokeWidth="1.5" /><rect x="2" y="-1" width="37" height="5" rx="2" fill="#1c1917" /></g>)}
      {!bare && arm(-1)}{bare ? <g>{arm(1)}</g> : arm(1)}
      <path d="M -33 -40 V -72 Q -32 -90 -14 -92 H 14 Q 32 -90 33 -72 V -40 Q 0 -32 -33 -40 Z" fill={k.shirt} stroke={Art.line(k.shirt)} strokeOpacity="0.4" strokeWidth="1.5" />
      <path d="M -33 -40 V -72 Q -32 -90 -16 -92 L -7 -60 V -38 Q -20 -37 -33 -40 Z M 33 -40 V -72 Q 32 -90 16 -92 L 7 -60 V -38 Q 20 -37 33 -40 Z" fill="#f97316" stroke="#ffa96e" strokeWidth="1.5" /><path d="M -33 -62 L -7 -58 V -50 L -33 -54 Z M 33 -62 L 7 -58 V -50 L 33 -54 Z" fill="#e7fbd0" />
      <rect x="-33" y="-42" width="66" height="8" rx="3" fill="#57534e" /><rect x="-7" y="-43" width="14" height="10" rx="2" fill="#fbbf24" />
      <rect x="-9" y="-104" width="18" height="18" fill={k.skin} />{[-35, 35].map(x => <circle key={x} cx={x} cy="-122" r="8" fill={k.skin} stroke={Art.line(k.skin)} strokeOpacity="0.35" />)}
      <circle cy="-124" r="36" fill={k.skin} stroke={Art.line(k.skin)} strokeOpacity="0.45" strokeWidth="1.5" /><circle cy="-124" r="36" fill="url(#hhDome)" opacity="0.55" />
      <path d={i === 1 ? 'M -36 -124 Q -40 -168 0 -166 Q 40 -168 36 -124 Q 30 -146 0 -146 Q -30 -146 -36 -124 Z' : i === 2 ? 'M -37 -118 Q -44 -166 0 -164 Q 44 -166 37 -118 Q 34 -138 14 -146 Q -10 -136 -28 -142 Q -34 -134 -37 -118 Z' : 'M -36 -126 Q -38 -164 -4 -162 Q 34 -164 36 -126 Q 26 -144 8 -144 Q -18 -140 -36 -126 Z'} fill={k.hair} />
      {i === 1 && [-28, -14, 0, 14, 28].map(x => <circle key={x} cx={x} cy={-160 + Math.abs(x) * 0.35} r="12" fill={k.hair} />)}
      {[-13, 13].map(x => <g key={x}><ellipse cx={x} cy="-122" rx="6" ry="7.5" fill="#fff" /><circle cx={x} cy="-121" r="4.2" fill="#1c1917" /><circle cx={x - 1.4} cy="-123" r="1.5" fill="#fff" /></g>)}
      <circle cx="0" cy="-112" r="4" fill="#000" opacity="0.12" />{[-22, 22].map(x => <circle key={x} cx={x} cy="-108" r="6" fill="#f87171" opacity="0.35" />)}
      {bare ? <ellipse cy="-101" rx="5" ry="4" fill="#7f1d1d" /> : <path d="M -11 -105 Q 0 -93 11 -105 Z" fill="#7f1d1d" stroke="#ff6e6e" strokeWidth="2" strokeLinejoin="round" />}
      {bare && <g className="hhPat" style={{ transformOrigin: '-30px -76px' }}><path d="M -30 -76 Q -62 -98 -46 -136" stroke={k.shirt} strokeWidth="17" fill="none" strokeLinecap="round" /><path d="M -46 -134 Q -42 -150 -30 -156" stroke={k.skin} strokeWidth="13" fill="none" strokeLinecap="round" /><ellipse cx="-24" cy="-160" rx="13" ry="9" fill={k.skin} stroke={Art.line(k.skin)} strokeOpacity="0.4" transform="rotate(-18 -24 -160)" /></g>}
    </g>;
  };
  const ids = head.map((_, h) => h);
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        {MA.defs()}
        <defs><radialGradient id="hhDome" cx="0.36" cy="0.25" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.55" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></radialGradient><style>{`.hhPat{animation:hhPat .8s ease-in-out infinite alternate}@keyframes hhPat{from{transform:rotate(-7deg)}to{transform:rotate(4deg)}}`}</style></defs>
        <Art.Scene w={W} h={H} place="meadow" ground={G} decor={false} sun={{ x: 600, y: 62 }}>
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G} V ${H} H 0 Z`} fill="url(#maDirt)" />
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G} V ${H} H 0 Z`} fill={Art.fill.shade} opacity="0.6" />
          <path d={`M 0 ${G} Q ${W * 0.25} ${G - 8} ${W * 0.5} ${G} T ${W} ${G}`} fill="none" stroke="#86efac" strokeWidth="6" opacity="0.8" />
          {Array.from({ length: 22 }, (_, i) => { const y = G + 18 + ((i * 53) % Math.max(20, H - G - 34)); return <ellipse key={i} cx={(i * 137) % W} cy={y} rx={3 + (i % 3) * 2} ry={2 + (i % 2)} fill={i % 2 ? '#8a5a30' : '#b98351'} opacity="0.8" />; })}
          {[[300, G + 8, 0.5], [W - 30, G + 14, 0.6]].map(([x, y, sc]) => <Art.Rock key={x} x={x} y={y} s={sc} />)}
        </g>
        <g style={{ pointerEvents: 'none' }}>
          {!digger && <g>{[40, 150].map(x => <g key={x}>{MA.slab(x, 120, 10, 184, '#94a3b8', 2, 0.6)}</g>)}{[150, 220].map(y => <g key={y}>{MA.slab(22, y, 152, 10, '#d9a066', 2)}</g>)}<path d="M 48 156 L 148 218 M 148 156 L 48 218" stroke="#94a3b8" strokeWidth="5" />{[[40, 132], [76, 132], [112, 132], [58, 114], [94, 114]].map(([x, y]) => <g key={x + ' ' + y}>{MA.slab(x, y, 32, 16, '#b4532a', 1, 0.7)}</g>)}</g>}
          {digger > 0 && <g transform={`translate(${digger} ${G + 8}) scale(.92)`}>{MA.excavator({ wx: 232, wy: -96, ba: 40 })}</g>}
        </g>
        {crew.map(builder)}
        <Art.Burst x={land.x} y={land.y} kind={land.head ? 'pop' : 'dust'} play={land.n || null} color={land.head ? '#fde047' : undefined} />
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx={W / 2} cy="444" rx={Math.min(320, total * 62 + 26)} ry="9" fill="#000" opacity="0.35" />
          <g transform={`translate(${W / 2 - Math.min(310, total * 58 + 14)} 0)`}>{MA.slab(0, 416, Math.min(620, total * 116 + 28), 24, '#a9713f', 4)}{[0.12, 0.5, 0.88].map(u => <path key={u} d={`M ${u * Math.min(620, total * 116 + 28) - 30} 428 q 30 -6 60 0`} stroke="#6b4423" strokeWidth="2" fill="none" />)}</g>
        </g>
        {ids.filter(h => !(drag && drag.h === h) && !(slide && slide.h === h)).map(hatEl)}
        {slide && !(drag && drag.h === slide.h) && hatEl(slide.h)}
        {drag && hatEl(drag.h)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
