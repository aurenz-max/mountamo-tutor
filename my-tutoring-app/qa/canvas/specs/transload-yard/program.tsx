function Display({ params, lumina }) {
  // ---- train art: written in qa/canvas/train-art.tsx and copied in by qa/canvas/train-art-inline.mjs; edit it there ----
  // Every piece is drawn in its own units: x runs from 0 (the rear coupler) to its length, y = 0 is the top of the
  // rail and up is negative. The caller places it with translate / scale / rotate. Bodies have a front face and a
  // lighter top face offset by (DX, DY); one shared overlay gradient shades every face, so a colour stays a colour.
  const TA = (() => {
    const DX = 7, DY = -6;
    const defs = () => (
      <defs>
        <linearGradient id="taShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.3" />
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="0.75" stopColor="#000000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="taCyl" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity="0.4" />
          <stop offset="0.2" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="0.36" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="0.78" stopColor="#000000" stopOpacity="0.25" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id="taGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e0f2fe" />
          <stop offset="0.42" stopColor="#38bdf8" />
          <stop offset="0.5" stopColor="#0c4a6e" />
          <stop offset="1" stopColor="#082f49" />
        </linearGradient>
        <linearGradient id="taChrome" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#52525b" />
          <stop offset="0.35" stopColor="#f4f4f5" />
          <stop offset="0.6" stopColor="#a1a1aa" />
          <stop offset="1" stopColor="#3f3f46" />
        </linearGradient>
        <radialGradient id="taGlow">
          <stop offset="0" stopColor="#fefce8" stopOpacity="1" />
          <stop offset="0.3" stopColor="#fde047" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="taShadow">
          <stop offset="0" stopColor="#000000" stopOpacity="0.6" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="taSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1120" />
          <stop offset="0.55" stopColor="#172554" />
          <stop offset="0.85" stopColor="#3b2f5c" />
          <stop offset="1" stopColor="#7c3f3f" />
        </linearGradient>
        <linearGradient id="taHaze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#94a3b8" stopOpacity="0.05" />
          <stop offset="1" stopColor="#94a3b8" stopOpacity="0.28" />
        </linearGradient>
        <filter id="taSoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
        <style>{`.taPuff{animation:taPuff 2.4s ease-out infinite;transform-box:fill-box;transform-origin:center}.taPuff2{animation-delay:.8s}.taPuff3{animation-delay:1.6s}@keyframes taPuff{0%{transform:translate(0,0) scale(.5);opacity:.7}100%{transform:translate(-26px,-46px) scale(2.2);opacity:0}}`}</style>
      </defs>
    );

    const dark = '#0b0f19';
    const shadeRect = (x, y, w, h, rx) => <rect x={x} y={y} width={w} height={h} rx={rx || 0} fill="url(#taShade)" style={{ pointerEvents: 'none' }} />;
    // A solid block: front face, lighter top face, darker end face, shading and a thin dark outline.
    const slab = (x, y, w, h, fill, o) => {
      const d = (o && o.d) ?? 1, rx = (o && o.rx) || 0, ex = DX * d, ey = DY * d;
      return <g>
        {d > 0 && <path d={`M ${x} ${y} L ${x + ex} ${y + ey} L ${x + w + ex} ${y + ey} L ${x + w} ${y} Z`} fill={fill} />}
        {d > 0 && <path d={`M ${x} ${y} L ${x + ex} ${y + ey} L ${x + w + ex} ${y + ey} L ${x + w} ${y} Z`} fill="#ffffff" opacity="0.2" />}
        {d > 0 && <path d={`M ${x + w} ${y} L ${x + w + ex} ${y + ey} L ${x + w + ex} ${y + h + ey} L ${x + w} ${y + h} Z`} fill={fill} />}
        {d > 0 && <path d={`M ${x + w} ${y} L ${x + w + ex} ${y + ey} L ${x + w + ex} ${y + h + ey} L ${x + w} ${y + h} Z`} fill="#000000" opacity="0.32" />}
        <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} />
        {shadeRect(x, y, w, h, rx)}
        <rect x={x} y={y} width={w} height={h} rx={rx} fill="none" stroke={dark} strokeOpacity="0.55" strokeWidth="1" />
      </g>;
    };
    const cyl = (x, y, w, h, fill) => <g>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} />
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="url(#taCyl)" />
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="none" stroke={dark} strokeOpacity="0.55" strokeWidth="1" />
    </g>;
    const shadow = (len, at) => <ellipse cx={len / 2} cy={(at || 0) + 3} rx={len * 0.54} ry="7" fill="url(#taShadow)" />;

    // A steel wheel: flange, tread, a dished face, a hub and three bolts that turn with `rot` (degrees).
    const wheel = (cx, r, rot) => <g transform={`translate(${cx} ${-r})`}>
      <circle r={r + 1.6} fill="#18181b" />
      <circle r={r} fill="#3f3f46" />
      <circle r={r * 0.8} fill="#27272a" />
      <g transform={`rotate(${rot || 0})`}>
        {[0, 120, 240].map(a => <circle key={a} cx={Math.cos(a * Math.PI / 180) * r * 0.52} cy={Math.sin(a * Math.PI / 180) * r * 0.52} r={r * 0.1} fill="#71717a" />)}
        <rect x={-r * 0.08} y={-r * 0.8} width={r * 0.16} height={r * 0.3} fill="#52525b" />
      </g>
      <circle r={r * 0.28} fill="#71717a" />
      <circle r={r * 0.12} fill="#d4d4d8" />
      <path d={`M ${-r * 0.92} ${-r * 0.3} A ${r * 0.98} ${r * 0.98} 0 0 1 ${-r * 0.2} ${-r * 0.95}`} fill="none" stroke="#d4d4d8" strokeOpacity="0.7" strokeWidth={Math.max(0.8, r * 0.12)} />
    </g>;
    // A bogie: its wheels, a cast side frame over them, axle boxes and a spring nest in the middle.
    const truck = (cx, n, sp, r, rot) => {
      const xs = Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * sp);
      const a = xs[0] - r * 0.9, b = xs[n - 1] + r * 0.9, top = -r * 1.75, low = -r * 0.7;
      return <g>
        {xs.map((x, i) => <g key={x}>{wheel(x, r, Array.isArray(rot) ? rot[i] : rot)}</g>)}
        <path d={`M ${a} ${top + 3} Q ${a} ${top} ${a + 4} ${top} H ${b - 4} Q ${b} ${top} ${b} ${top + 3} V ${low - 2} L ${b - 5} ${low} H ${cx + sp * 0.35} L ${cx + sp * 0.25} ${low + 3} H ${cx - sp * 0.25} L ${cx - sp * 0.35} ${low} H ${a + 5} L ${a} ${low - 2} Z`} fill="#3f3f46" stroke={dark} strokeOpacity="0.6" strokeWidth="1" />
        <path d={`M ${a} ${top + 3} Q ${a} ${top} ${a + 4} ${top} H ${b - 4} Q ${b} ${top} ${b} ${top + 3} V ${low - 2} L ${b - 5} ${low} H ${a + 5} L ${a} ${low - 2} Z`} fill="url(#taShade)" />
        {xs.map(x => <g key={'box' + x}>
          <rect x={x - r * 0.42} y={-r * 1.32} width={r * 0.84} height={r * 0.62} rx="1.5" fill="#52525b" stroke={dark} strokeOpacity="0.5" strokeWidth="0.8" />
          <rect x={x - r * 0.42} y={-r * 1.32} width={r * 0.84} height={r * 0.16} fill="#a1a1aa" opacity="0.7" />
        </g>)}
        {[-1, 0, 1].map(k => <g key={'sp' + k}>
          <rect x={cx + k * r * 0.42 - r * 0.16} y={top - r * 0.55} width={r * 0.32} height={r * 0.6} rx="1" fill="#a1a1aa" />
          {[0.15, 0.32, 0.49].map(u => <line key={u} x1={cx + k * r * 0.42 - r * 0.16} x2={cx + k * r * 0.42 + r * 0.16} y1={top - r * 0.55 + r * u} y2={top - r * 0.55 + r * u} stroke="#3f3f46" strokeWidth="0.8" />)}
        </g>)}
        <rect x={cx - r * 0.95} y={top - r * 0.85} width={r * 1.9} height={r * 0.4} rx="1.5" fill="#27272a" />
      </g>;
    };
    const coupler = x => <g><rect x={x - 5} y="-27" width="10" height="5" fill="#52525b" /><rect x={x - 3} y="-30" width="6" height="11" rx="2" fill="#3f3f46" stroke={dark} strokeOpacity="0.5" strokeWidth="0.8" /></g>;
    const ladder = (x, y1, y2) => <g stroke="#d4d4d8" strokeWidth="1.1" opacity="0.85">
      <line x1={x} y1={y1} x2={x} y2={y2} /><line x1={x + 5} y1={y1} x2={x + 5} y2={y2} />
      {Array.from({ length: Math.floor((y2 - y1) / 6) }, (_, k) => <line key={k} x1={x} x2={x + 5} y1={y1 + 4 + k * 6} y2={y1 + 4 + k * 6} />)}
    </g>;
    // Reporting marks drawn as stencil strokes, not words: decoration a child does not need to read.
    const marks = (x, y, text) => <g opacity="0.75">{String(text).split('').map((ch, i) => ch === ' ' ? null : <rect key={i} x={x + i * 5} y={y - 6} width={/[0-9]/.test(ch) ? 3 : 3.6} height="6" rx="0.6" fill="#f8fafc" />)}</g>;

    // ---- the diesel freight locomotive (length 200, facing right) ----
    const loco = o => {
      const body = (o && o.body) || '#1e3a8a', stripe = (o && o.stripe) || '#f59e0b', nose = (o && o.nose) || '#facc15', rot = (o && o.rot) || 0;
      return <g>
        {shadow(200)}
        {truck(44, 3, 21, 9.5, rot)}
        {truck(156, 3, 21, 9.5, rot)}
        {cyl(74, -27, 52, 15, '#27272a')}
        {cyl(130, -24, 18, 8, '#3f3f46')}
        {slab(2, -35, 196, 8, '#18181b', { d: 0.6 })}
        <rect x="2" y="-30" width="196" height="2.5" fill={stripe} />
        {coupler(0)}{coupler(200)}
        {slab(14, -76, 128, 41, body)}
        {Array.from({ length: 8 }, (_, k) => <g key={k}>
          <line x1={22 + k * 16} y1="-74" x2={22 + k * 16} y2="-37" stroke="#000" strokeOpacity="0.3" strokeWidth="1" />
          <line x1={23 + k * 16} y1="-74" x2={23 + k * 16} y2="-37" stroke="#fff" strokeOpacity="0.12" strokeWidth="1" />
          <rect x={18 + k * 16} y="-58" width="2" height="5" rx="1" fill="#d4d4d8" opacity="0.7" />
        </g>)}
        {[24, 104].map(gx => <g key={gx}>{Array.from({ length: 6 }, (_, k) => <line key={k} x1={gx} x2={gx + 20} y1={-70 + k * 2.4} y2={-70 + k * 2.4} stroke="#000" strokeOpacity="0.45" strokeWidth="1.2" />)}</g>)}
        {[34, 56, 78].map(fx => <g key={fx}><ellipse cx={fx + DX / 2} cy={-76 + DY / 2} rx="9" ry="2.6" fill="#111827" stroke="#52525b" strokeWidth="0.8" /><line x1={fx - 6 + DX / 2} x2={fx + 6 + DX / 2} y1={-76 + DY / 2} y2={-76 + DY / 2} stroke="#52525b" strokeWidth="0.6" /></g>)}
        {slab(96, -84, 9, 8, '#27272a', { d: 0.6 })}
        {o && o.smoke && <g style={{ pointerEvents: 'none' }}>
          {['', ' taPuff2', ' taPuff3'].map(c => <circle key={c} className={'taPuff' + c} cx="102" cy="-92" r="6" fill="#94a3b8" filter="url(#taSoft)" />)}
        </g>}
        <rect x="14" y="-48" width="168" height="4" fill={stripe} />
        {marks(58, -38, 'LUMINA')}
        {slab(142, -94, 40, 59, body)}
        <rect x="140" y="-97" width="45" height="4" rx="1.5" fill="#27272a" />
        <rect x="150" y="-88" width="24" height="18" rx="2" fill="url(#taGlass)" stroke={dark} strokeWidth="1" />
        <line x1="162" y1="-88" x2="162" y2="-70" stroke={dark} strokeWidth="1.2" />
        <rect x="160" y="-104" width="4" height="7" fill="url(#taChrome)" /><rect x="157" y="-106" width="12" height="3" rx="1.5" fill="url(#taChrome)" />
        <rect x="152" y="-63" width="20" height="7" rx="1" fill="#0b1120" /><rect x="155" y="-61" width="14" height="3" fill="#fde68a" opacity="0.8" />
        {slab(182, -66, 15, 31, nose, { d: 0.8 })}
        <rect x="182" y="-60" width="15" height="4" fill={stripe} />
        <circle cx="199" cy="-52" r="16" fill="url(#taGlow)" style={{ pointerEvents: 'none' }} />
        <circle cx="197" cy="-52" r="2.6" fill="#fefce8" />
        <circle cx="197" cy="-38" r="1.8" fill="#fde68a" />
        <g stroke="#facc15" strokeWidth="1.3">
          <line x1="6" y1="-56" x2="140" y2="-56" />
          {Array.from({ length: 9 }, (_, k) => <line key={k} x1={8 + k * 16.5} y1="-56" x2={8 + k * 16.5} y2="-35" />)}
          <line x1="184" y1="-70" x2="198" y2="-70" /><line x1="198" y1="-70" x2="198" y2="-35" />
        </g>
        {ladder(186, -35, -20)}
      </g>;
    };

    // ---- a streamlined passenger locomotive (length 200, facing right) ----
    const paxLoco = o => {
      const rot = (o && o.rot) || 0;
      return <g>
        {shadow(200)}
        {truck(42, 2, 24, 9.5, rot)}{truck(156, 2, 24, 9.5, rot)}
        {slab(2, -32, 190, 6, '#18181b', { d: 0.5 })}
        {coupler(0)}
        <path d={`M 4 -96 H 150 Q 192 -94 200 -50 L 200 -32 H 4 Z`} fill="#d4d4d8" />
        <path d={`M 4 -96 H 150 Q 192 -94 200 -50 L 200 -32 H 4 Z`} fill="url(#taShade)" />
        <path d={`M 4 -96 L ${4 + DX} ${-96 + DY} H ${150 + DX} Q ${190 + DX} ${-94 + DY} ${196} -62 Q 190 -94 150 -96 Z`} fill="#f4f4f5" />
        <path d={`M 4 -96 H 150 Q 192 -94 200 -50 L 200 -32 H 4 Z`} fill="none" stroke={dark} strokeOpacity="0.5" />
        <path d="M 4 -54 H 199 L 200 -46 H 4 Z" fill="#dc2626" /><path d="M 4 -44 H 200 V -41 H 4 Z" fill="#1d4ed8" />
        <path d="M 160 -90 Q 186 -88 192 -66 H 164 Z" fill="url(#taGlass)" stroke={dark} strokeWidth="1" />
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={16 + k * 22} y="-84" width="14" height="12" rx="2" fill="url(#taGlass)" opacity="0.8" />)}
        {Array.from({ length: 10 }, (_, k) => <line key={k} x1={20 + k * 13} x2={20 + k * 13} y1="-66" y2="-58" stroke="#52525b" strokeWidth="1.4" />)}
        <rect x="60" y="-40" width="40" height="4" rx="1" fill="#1e3a8a" />
        <circle cx="201" cy="-44" r="16" fill="url(#taGlow)" style={{ pointerEvents: 'none' }} />
        <circle cx="199" cy="-44" r="2.6" fill="#fefce8" />
      </g>;
    };

    const carBase = (len, rot, axles) => <g>
      {shadow(len)}
      {truck(len * 0.17, axles || 2, 18, 8.5, rot)}
      {truck(len * 0.83, axles || 2, 18, 8.5, rot)}
      {slab(3, -30, len - 6, 5, '#1f2937', { d: 0.5 })}
      {coupler(0)}{coupler(len)}
    </g>;

    // ---- open hopper; load: 'coal' | 'corn' | null ----
    const hopper = o => {
      const len = 160, c = (o && o.colour) || '#15803d', load = o && o.load;
      return <g>
        {carBase(len, o && o.rot)}
        {[24, 64, 104].map(bx => <g key={bx}>
          <path d={`M ${bx} -40 H ${bx + 34} L ${bx + 26} -26 H ${bx + 8} Z`} fill={c} />
          <path d={`M ${bx} -40 H ${bx + 34} L ${bx + 26} -26 H ${bx + 8} Z`} fill="#000" opacity="0.35" />
          <rect x={bx + 9} y="-28" width="16" height="3" fill="#18181b" />
        </g>)}
        {slab(8, -86, 144, 46, c)}
        <path d={`M 8 -86 L ${8 + DX} ${-86 + DY} L ${152 + DX} ${-86 + DY} L 152 -86 Z`} fill="#0b0f19" />
        {load && <g>
          <path d={`M 9 -86 Q 82 -112 151 -86 L ${151 + DX} ${-86 + DY} Q ${82 + DX} ${-116 + DY} ${9 + DX} ${-86 + DY} Z`} fill={load === 'coal' ? '#1c1917' : '#ca8a04'} />
          <path d={`M 9 -86 Q 82 -112 151 -86 Z`} fill={load === 'coal' ? '#292524' : '#eab308'} stroke={load === 'coal' ? '#57534e' : '#a16207'} strokeWidth="1" />
          {Array.from({ length: 22 }, (_, k) => <circle key={k} cx={18 + ((k * 37) % 124)} cy={-88 - ((k * 13) % 14) * Math.sin(Math.PI * ((18 + ((k * 37) % 124)) - 9) / 142)} r={load === 'coal' ? 1.8 : 1.4} fill={load === 'coal' ? '#78716c' : '#fde68a'} />)}
        </g>}
        {Array.from({ length: 9 }, (_, k) => <g key={k}>
          <rect x={14 + k * 16} y="-86" width="3.5" height="46" fill={c} />
          <rect x={14 + k * 16} y="-86" width="3.5" height="46" fill="#fff" opacity="0.18" />
          <rect x={17.5 + k * 16} y="-86" width="1.2" height="46" fill="#000" opacity="0.35" />
        </g>)}
        <rect x="8" y="-89" width="144" height="4" fill={c} /><rect x="8" y="-89" width="144" height="1.5" fill="#fff" opacity="0.35" />
        {ladder(142, -84, -32)}
        {marks(20, -46, (o && o.marks) || 'LMNX 4410')}
      </g>;
    };

    // ---- tank car; liquid: 'oil' | 'milk' | null shows a placard once filled ----
    const tank = o => {
      const len = 160, c = (o && o.colour) || '#3f3f46';
      return <g>
        {carBase(len, o && o.rot)}
        {slab(30, -38, 100, 6, '#27272a', { d: 0.4 })}
        {cyl(8, -82, 144, 48, c)}
        {[40, 80, 120].map(x => <rect key={x} x={x} y="-82" width="2.5" height="48" fill="#000" opacity="0.25" />)}
        {cyl(70, -91, 20, 12, c)}
        {slab(62, -92, 36, 3, '#52525b', { d: 0.6 })}
        <g stroke="#d4d4d8" strokeWidth="1"><line x1="62" y1="-100" x2="98" y2="-100" /><line x1="62" y1="-100" x2="62" y2="-92" /><line x1="98" y1="-100" x2="98" y2="-92" /></g>
        {ladder(100, -90, -36)}
        <rect x="22" y="-64" width="96" height="12" rx="6" fill={o && o.liquid ? (o.liquid === 'milk' ? '#f8fafc' : '#0c0a09') : '#94a3b8'} stroke="#e4e4e7" strokeWidth="1.5" />
        <rect x="24" y="-62" width="92" height="3" rx="1.5" fill="#ffffff" opacity="0.35" />
        {marks(16, -44, (o && o.marks) || 'LMNX 2271')}
      </g>;
    };

    // ---- box car; full shows the door slid open and crates inside ----
    const boxcar = o => {
      const len = 160, c = (o && o.colour) || '#9a3412', open = o && o.full;
      return <g>
        {carBase(len, o && o.rot)}
        {slab(6, -94, 148, 64, c)}
        {Array.from({ length: 12 }, (_, k) => <g key={k}>
          <line x1={14 + k * 12} y1="-93" x2={14 + k * 12} y2="-31" stroke="#000" strokeOpacity="0.3" strokeWidth="1.2" />
          <line x1={15.2 + k * 12} y1="-93" x2={15.2 + k * 12} y2="-31" stroke="#fff" strokeOpacity="0.12" strokeWidth="1" />
        </g>)}
        <rect x="50" y="-90" width={open ? 70 : 52} height="2" fill="#27272a" /><rect x="50" y="-33" width={open ? 70 : 52} height="2" fill="#27272a" />
        {open && <g>
          <rect x="54" y="-88" width="44" height="56" fill="#1c1917" />
          {[[58, -46], [76, -46], [66, -62], [58, -78]].map(([bx, by], k) => <g key={k}>{slab(bx, by, 16, 14, '#d6a35c', { d: 0.5 })}</g>)}
        </g>}
        <g transform={`translate(${open ? 46 : 0} 0)`}>
          {slab(52, -90, 46, 59, c, { d: 0.35 })}
          {[0, 1, 2].map(k => <line key={k} x1="52" x2="98" y1={-76 + k * 18} y2={-76 + k * 18} stroke="#000" strokeOpacity="0.3" />)}
          <rect x="88" y="-64" width="3" height="10" rx="1" fill="#d4d4d8" />
        </g>
        {ladder(10, -88, -32)}{ladder(144, -88, -32)}
        <circle cx="150" cy="-98" r="5" fill="none" stroke="#a1a1aa" strokeWidth="1.5" />
        {marks(108, -40, (o && o.marks) || 'LMNX 5532')}
      </g>;
    };

    // ---- flat car with bulkheads; load: 'logs' | 'pipes' | null ----
    const flat = o => {
      const len = 160, load = o && o.load;
      const rod = (y, k, pipe) => <g key={k}>
        <rect x="14" y={y} width="132" height="13" rx="6.5" fill={pipe ? '#94a3b8' : '#78350f'} />
        <rect x="14" y={y} width="132" height="13" rx="6.5" fill="url(#taCyl)" />
        {!pipe && Array.from({ length: 6 }, (_, j) => <line key={j} x1={22 + j * 21} x2={34 + j * 21} y1={y + 4 + (j % 2) * 4} y2={y + 4 + (j % 2) * 4} stroke="#451a03" strokeWidth="1" />)}
        <ellipse cx={146 + DX * 0.4} cy={y + 6.5 + DY * 0.4} rx="4.5" ry="6.5" fill={pipe ? '#cbd5e1' : '#d6a35c'} stroke={pipe ? '#475569' : '#78350f'} strokeWidth="1" />
        {pipe ? <ellipse cx={146 + DX * 0.4} cy={y + 6.5 + DY * 0.4} rx="2.6" ry="4" fill="#0f172a" /> : <ellipse cx={146 + DX * 0.4} cy={y + 6.5 + DY * 0.4} rx="2" ry="3.4" fill="none" stroke="#92400e" strokeWidth="0.8" />}
      </g>;
      return <g>
        {carBase(len, o && o.rot)}
        <path d="M 20 -30 H 140 L 128 -22 H 32 Z" fill="#27272a" />
        {slab(3, -38, 154, 8, '#57534e')}
        {slab(4, -82, 7, 44, '#3f3f46', { d: 0.8 })}{slab(149, -82, 7, 44, '#3f3f46', { d: 0.8 })}
        {load && <g>{rod(-51, 'a', load === 'pipes')}{rod(-64, 'b', load === 'pipes')}{rod(-77, 'c', load === 'pipes')}</g>}
        {Array.from({ length: 7 }, (_, k) => <rect key={k} x={16 + k * 21} y="-36" width="3" height="5" fill="#18181b" />)}
        {marks(22, -24, (o && o.marks) || 'LMNX 8807')}
      </g>;
    };

    // ---- auto rack: a tall car with screened sides; full shows new cars on two decks ----
    const rack = o => {
      const len = 160, full = o && o.full;
      const auto = (x, y, col) => <g key={x + ' ' + y}>
        <path d={`M ${x} ${y} h 30 l -3 -8 h -6 l -4 -6 h -9 l -5 6 h -3 Z`} fill={col} />
        <circle cx={x + 7} cy={y} r="3" fill="#18181b" /><circle cx={x + 24} cy={y} r="3" fill="#18181b" />
      </g>;
      return <g>
        {carBase(len, o && o.rot)}
        {slab(4, -110, 152, 80, '#d4d4d8', { d: 1 })}
        <rect x="4" y="-110" width="152" height="80" fill="#0f172a" opacity="0.6" />
        {full && <g>{[[14, -38, '#dc2626'], [56, -38, '#2563eb'], [98, -38, '#f8fafc'], [24, -76, '#f59e0b'], [68, -76, '#eab308'], [110, -76, '#7c3aed']].map(([x, y, col]) => <g key={x + ' ' + y} transform={`translate(${x} ${y}) scale(1.25) translate(${-x} ${-y})`}>{auto(x, y, col)}</g>)}</g>}
        {Array.from({ length: 22 }, (_, k) => <rect key={k} x={8 + k * 6.8} y="-108" width="1.6" height="76" fill="#e4e4e7" opacity="0.75" />)}
        <rect x="4" y="-73" width="152" height="3" fill="#a1a1aa" />
        <rect x="4" y="-114" width="152" height="5" rx="2" fill="#a1a1aa" />
        {marks(10, -34, (o && o.marks) || 'LMNX 9100')}
      </g>;
    };

    // ---- passenger coach; full shows riders at the windows ----
    const coach = o => {
      const len = 160, full = o && o.full;
      const heads = ['#f2c7a5', '#8d5524', '#e0ac69', '#c68642', '#f1c27d', '#5c3a1e', '#ffdbac'];
      return <g>
        {carBase(len, o && o.rot)}
        <rect x="4" y="-36" width="152" height="8" fill="#27272a" />
        <path d={`M 4 -96 L ${4 + DX} ${-96 + DY} H ${156 + DX} L 156 -96 Z`} fill="#a1a1aa" />
        <rect x="4" y="-98" width="152" height="64" rx="9" fill="#e4e4e7" />
        <rect x="4" y="-98" width="152" height="64" rx="9" fill="url(#taShade)" />
        <rect x="4" y="-98" width="152" height="64" rx="9" fill="none" stroke={dark} strokeOpacity="0.5" />
        <rect x="14" y="-84" width="132" height="22" rx="3" fill="#0b1120" />
        {Array.from({ length: 7 }, (_, k) => <g key={k}>
          {full && <g><circle cx={25 + k * 18.5} cy="-72" r="4" fill={heads[k]} /><path d={`M ${19 + k * 18.5} -62 q 6 -8 12 0 Z`} fill={['#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#ea580c', '#0d9488', '#be185d'][k]} /></g>}
          <rect x={17 + k * 18.5} y="-82" width="15" height="18" rx="2" fill="url(#taGlass)" opacity={full ? 0.45 : 0.85} />
        </g>)}
        <rect x="4" y="-58" width="152" height="3" fill="#dc2626" /><rect x="4" y="-53" width="152" height="2" fill="#1d4ed8" />
        <rect x="6" y="-88" width="7" height="50" rx="1" fill="none" stroke="#71717a" /><rect x="147" y="-88" width="7" height="50" rx="1" fill="none" stroke="#71717a" />
        <rect x="60" y="-45" width="36" height="4" rx="1" fill="#1e3a8a" />
      </g>;
    };

    // ---- a shipping container (w x h) with a destination tag ----
    const container = (w, h, colour, pic) => <g>
      {slab(0, 0, w, h, colour, { d: 0.9 })}
      {Array.from({ length: Math.floor(w / 6) - 1 }, (_, k) => <rect key={k} x={4 + k * 6} y="3" width="2.4" height={h - 6} fill={k % 2 ? '#000' : '#fff'} opacity={k % 2 ? 0.22 : 0.12} />)}
      {[[0, 0], [w - 5, 0], [0, h - 5], [w - 5, h - 5]].map(([cx, cy], k) => <rect key={k} x={cx} y={cy} width="5" height="5" fill="#18181b" opacity="0.7" />)}
      {pic && <g><rect x={w / 2 - 24} y="4" width="48" height={h - 8} rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" /><Drawn x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(38, h - 10)}>{pic}</Drawn></g>}
    </g>;

    // ---- a low well car for containers (length 160) ----
    const wellCar = o => <g>
      {carBase(160, o && o.rot)}
      <path d="M 12 -38 H 148 V -26 H 12 Z" fill="#27272a" />
      {slab(6, -40, 148, 6, '#44403c', { d: 0.7 })}
      {slab(4, -64, 10, 30, '#3f3f46', { d: 0.6 })}{slab(146, -64, 10, 30, '#3f3f46', { d: 0.6 })}
    </g>;

    // ---- a semi truck (length 210, facing right): a container chassis behind a sleeper tractor ----
    const semi = o => {
      const cab = (o && o.cab) || '#e11d48', rot = (o && o.rot) || 0;
      const tyre = cx => <g key={cx}>{wheel(cx, 10, rot)}</g>;
      return <g>
        {shadow(210)}
        {[18, 40].map(tyre)}
        {slab(2, -30, 132, 6, '#27272a', { d: 0.5 })}
        <rect x="106" y="-24" width="4" height="18" fill="#52525b" /><rect x="102" y="-8" width="12" height="3" fill="#3f3f46" />
        <rect x="2" y="-26" width="4" height="10" fill="#dc2626" />
        {[150, 172, 196].map(tyre)}
        {slab(132, -34, 74, 8, '#18181b', { d: 0.5 })}
        {cyl(150, -34, 26, 11, '#a1a1aa')}
        {slab(138, -92, 26, 58, cab)}
        {slab(164, -96, 26, 62, cab)}
        <rect x="171" y="-90" width="16" height="20" rx="2" fill="url(#taGlass)" stroke={dark} />
        {slab(190, -66, 18, 32, cab, { d: 0.6 })}
        <rect x="203" y="-62" width="5" height="22" fill="url(#taChrome)" />
        <rect x="134" y="-118" width="5" height="84" rx="2" fill="url(#taChrome)" />
        <circle cx="209" cy="-40" r="12" fill="url(#taGlow)" style={{ pointerEvents: 'none' }} />
        <rect x="140" y="-62" width="20" height="2" fill="#fff" opacity="0.35" />
      </g>;
    };

    // Straight track: ballast, ties with a top face, and the rail with its head lit.
    const track = (x1, x2, y) => <g>
      <path d={`M ${x1} ${y + 14} L ${x1 + 6} ${y + 4} H ${x2 - 6} L ${x2} ${y + 14} Z`} fill="#44403c" />
      {Array.from({ length: Math.floor((x2 - x1) / 9) }, (_, k) => <circle key={'b' + k} cx={x1 + 4 + k * 9 + (k % 3) * 2} cy={y + 9 + (k % 2) * 3} r="1.3" fill="#78716c" />)}
      {Array.from({ length: Math.floor((x2 - x1) / 16) }, (_, k) => <g key={'t' + k}>
        <path d={`M ${x1 + 4 + k * 16} ${y + 6} l 3 -3 h 9 l -3 3 Z`} fill="#6b4f3a" />
        <rect x={x1 + 4 + k * 16} y={y + 6} width="9" height="3.5" fill="#3f2a1d" />
      </g>)}
      <rect x={x1} y={y - 1} width={x2 - x1} height="5" fill="#52525b" />
      <rect x={x1} y={y - 1} width={x2 - x1} height="1.6" fill="#e4e4e7" />
    </g>;
    // Track along any path (for hills): the same layers as strokes.
    const trackOn = d => <g>
      <path d={d} fill="none" stroke="#44403c" strokeWidth="16" transform="translate(0 9)" />
      <path d={d} fill="none" stroke="#3f2a1d" strokeWidth="7" strokeDasharray="5 11" transform="translate(0 6)" />
      <path d={d} fill="none" stroke="#52525b" strokeWidth="5" transform="translate(0 1.5)" />
      <path d={d} fill="none" stroke="#e4e4e7" strokeWidth="1.6" />
    </g>;

    return { DX, DY, defs, slab, cyl, wheel, truck, shadow, loco, paxLoco, hopper, tank, boxcar, flat, rack, coach, container, wellCar, semi, track, trackOn, ladder };
  })();
  // ---- end train art ----



  // A freight train has brought containers to a transload yard. Each container has a tag with the picture of the town
  // it is going to; its colour is the shipping company's and says nothing about the town. Below the train are truck
  // bays; each semi truck has a sign with its town's picture and carries one container. A crane spans the yard: the
  // child drags a container (its hook follows) from the train onto a truck. On a double-stack car only the top
  // container can be lifted. Drive ▶ sends the loaded trucks out, and each container arrives in the town its truck
  // goes to (the towns are drawn along the bottom). Check judges the trucks as loaded, Drive pressed or not.
  // params.cars: one list per rail car, bottom container first; each container is a town name (store, school, farm, hospital).
  // params.trucks: the town of the truck in each bay at the start ('' for an empty bay).
  // params.lot: true gives a truck lot with one truck per town in params.towns; the child drags trucks into empty bays.
  // params.towns: the towns drawn along the bottom.
  const TOWN = {
    store: { pic: '🏪', name: 'the store' },
    school: { pic: '🏫', name: 'the school' },
    farm: { pic: '🚜', name: 'the farm' },
    hospital: { pic: '🏥', name: 'the hospital' },
  };
  const BOX_COLOURS = ['#dc2626', '#2563eb', '#ea580c', '#0d9488', '#7c3aed', '#ca8a04', '#be185d', '#475569'];
  const cars = (Array.isArray(params.cars) && params.cars.length ? params.cars : [['store'], ['school']]).slice(0, 4)
    .map(c => (Array.isArray(c) ? c : [c]).filter(t => TOWN[t]).slice(0, 2));
  const towns = (Array.isArray(params.towns) && params.towns.length ? params.towns : ['store', 'school']).filter(t => TOWN[t]);
  const lot = params.lot === true;
  const startTrucks = (Array.isArray(params.trucks) ? params.trucks : ['school', 'store']).slice(0, 5).map(t => (TOWN[t] ? t : ''));
  const BAYS = Math.max(startTrucks.length, lot ? 5 : 0) || 2;

  // Every container: its town, its colour, where it started.
  const boxes = [];
  cars.forEach((stack, c) => stack.forEach((town, level) => boxes.push({ id: 'box-' + c + '-' + level, town, colour: BOX_COLOURS[(c * 3 + level * 5 + 1) % BOX_COLOURS.length], car: c, level })));

  const [onTruck, setOnTruck] = useState({}); // box id -> bay number
  const [trucks, setTrucks] = useState(() => Array.from({ length: BAYS }, (_, k) => startTrucks[k] || ''));
  const [drag, setDrag] = useState(null);
  const [nudge, setNudge] = useState(null); // the car whose top container wobbles
  const [run, setRun] = useState(null);
  const [now, setNow] = useState(0);
  const svgRef = useRef(null);
  const T = 1800;

  useEffect(() => {
    if (!run) return;
    let id = 0;
    const tick = () => { const t = performance.now(); setNow(t); if (t < run.t0 + T + 50) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run]);
  const f = run ? Math.min(1, (now - run.t0) / T) : 0;
  const done = run && f >= 1;

  // What is still on the train: per car, the boxes not on a truck, bottom first.
  const stackOf = c => boxes.filter(b => b.car === c && onTruck[b.id] === undefined).sort((a, b) => a.level - b.level);
  const boxOnBay = k => boxes.find(b => onTruck[b.id] === k);
  const goalMet = boxes.length > 0 && boxes.every(b => onTruck[b.id] !== undefined && trucks[onTruck[b.id]] === b.town);

  const facts = JSON.stringify({ onTruck, trucks, done: !!done, goalMet });
  useEffect(() => {
    lumina.goal(goalMet);
    const scene = {
      onTheTrain: cars.map((_, c) => stackOf(c).map(b => 'container for ' + TOWN[b.town].name).join(' under ') || 'empty car'),
      truckBays: trucks.map((t, k) => (t ? 'truck to ' + TOWN[t].name + (boxOnBay(k) ? ', carrying a container for ' + TOWN[boxOnBay(k).town].name : ', empty') : 'empty bay')),
      oneTruckCarries: 'one container',
    };
    if (lot) scene.truckLot = towns.map(t => 'trucks to ' + TOWN[t].name);
    if (done) scene.delivered = towns.map(t => TOWN[t].name + ' got ' + boxes.filter(b => onTruck[b.id] !== undefined && trucks[onTruck[b.id]] === t).length + ' container(s)');
    lumina.scene(scene);
  }, [facts]);

  // ---------- layout ----------
  const W = 680, H = lot ? 538 : 500;
  const RAIL = 196, CAR_W = 108, BOX_W = 124, BOX_H = 48, CK = CAR_W / 160, SK = 0.6;
  const carX = c => 40 + c * (CAR_W + 12);
  const boxHome = (c, level) => ({ x: carX(c) + (CAR_W - BOX_W * BK) / 2 - 2, y: RAIL - 40 * CK - BOX_H * BK * (level + 1) - level * 5 });
  const LANE = 366, BAY_W = 132, BK = 0.68;
  const bayX = k => 4 + k * (BAY_W + 3);
  const onBay = k => ({ x: bayX(k) + 1, y: LANE - 30 * SK - BOX_H * BK });
  const TOWN_Y = lot ? 502 : 452;
  const townX = i => W / 2 + (i - (towns.length - 1) / 2) * 160;

  // ---------- drag ----------
  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y, sx: p.x, sy: p.y, gx: p.x - what.ox, gy: p.y - what.oy }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const bayAt = p => Array.from({ length: BAYS }, (_, k) => k).find(k => p.x >= bayX(k) && p.x <= bayX(k) + BAY_W && p.y > LANE - 120 && p.y < LANE + 40);
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    setRun(null);
    const k = bayAt(p);
    if (d.kind === 'box') {
      setOnTruck(m => {
        const n = { ...m };
        delete n[d.id];
        if (k !== undefined && trucks[k] && !boxes.some(b => b.id !== d.id && m[b.id] === k)) n[d.id] = k;
        return n;
      });
    } else if (d.kind === 'lot') {
      const tap = Math.hypot(p.x - d.sx, p.y - d.sy) < 8;
      if (tap) setTrucks(ts => { const j = ts.indexOf(''); return j < 0 ? ts : ts.map((t, i) => (i === j ? d.town : t)); });
      else if (k !== undefined && !trucks[k]) setTrucks(ts => ts.map((t, j) => (j === k ? d.town : t)));
    } else if (d.kind === 'truck') {
      if (k === undefined) setTrucks(ts => ts.map((t, j) => (j === d.bay ? '' : t)));
    }
  };
  const drive = () => {
    if (run && !done) return;
    const t = performance.now();
    setRun({ t0: t });
    setNow(t);
  };

  // ---------- drawing ----------
  const container = (b, x, y, scale) => <g transform={`translate(${x} ${y}) scale(${scale || 1})`}>{TA.container(BOX_W, BOX_H, b.colour, TOWN[b.town].pic)}</g>;
  // A semi truck with its town on a sign board over the cab; the container chassis is empty until loaded.
  const truckArt = (town, x, y, dx) => <g transform={`translate(${x + (dx || 0)} ${y})`}>
    <g transform={`scale(${SK})`}>{TA.semi({ cab: town === 'school' ? '#ca8a04' : town === 'farm' ? '#15803d' : town === 'hospital' ? '#f8fafc' : '#e11d48', rot: run ? f * 900 : 0 })}</g>
    <rect x={SK * 168 - 1} y={SK * -96 - 12} width="3" height="12" fill="#a1a1aa" />
    <rect x={SK * 168 - 18} y={SK * -96 - 44} width="36" height="34" rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.5" />
    <Drawn x={SK * 168} y={SK * -96 - 16} textAnchor="middle" fontSize="28">{TOWN[town].pic}</Drawn>
  </g>;

  const truckDx = k => (run && !done && trucks[k] && boxOnBay(k) ? Math.min(W - bayX(k) - BAY_W, Math.pow(f, 1.6) * 760) : 0);

  const showDrive = !(run && !done) && boxes.some(b => onTruck[b.id] !== undefined);

  return (
    <Panel title="Transload Yard" caption={lot ? 'Tap a truck in the lot to call it. Drag a container onto a truck.' : 'Drag a container from the train onto a truck. Press Drive to send the trucks out.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {TA.defs()}
        <style>{`.wobble{animation:wob .15s linear 4;transform-box:fill-box;transform-origin:center bottom}@keyframes wob{0%{transform:rotate(0)}25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}100%{transform:rotate(0)}}`}</style>
        <rect x="0" y="0" width={W} height={RAIL + 10} fill="url(#taSky)" />
        {[[40, 30], [140, 60], [300, 20], [430, 52], [590, 28], [520, 70]].map(([sx, sy], k) => <circle key={k} cx={sx} cy={sy} r="1.4" fill="#e2e8f0" opacity="0.7" />)}
        {[[30, 70, 60], [96, 54, 76], [160, 80, 50], [420, 60, 70], [490, 88, 42], [560, 66, 64]].map(([bx, bw, bh], k) => <g key={k} opacity="0.55">{TA.slab(bx, RAIL - 40 - bh, bw, bh, '#1e293b', { d: 1.2 })}</g>)}
        <rect x="0" y={RAIL - 60} width={W} height="70" fill="url(#taHaze)" />
        <rect x="0" y={RAIL + 12} width={W} height={LANE - RAIL + 40} fill="#27272a" />
        <rect x="0" y={RAIL + 12} width={W} height={LANE - RAIL + 40} fill="url(#taShade)" opacity="0.6" />
        {/* the gantry crane over the whole yard */}
        {[10, W - 26].map(lx => <g key={lx}>
          {TA.slab(lx, 30, 14, LANE + 10 - 30, '#f59e0b', { d: 0.8 })}
          {Array.from({ length: 9 }, (_, k) => <line key={k} x1={lx + 2} x2={lx + 12} y1={44 + k * 38} y2={62 + k * 38} stroke="#92400e" strokeWidth="1.5" />)}
          <rect x={lx - 4} y={LANE + 6} width="24" height="10" rx="3" fill="#3f3f46" />
        </g>)}
        {TA.slab(4, 18, W - 14, 16, '#f59e0b', { d: 1 })}
        {Array.from({ length: 22 }, (_, k) => <line key={k} x1={14 + k * 30} x2={28 + k * 30} y1="20" y2="32" stroke="#92400e" strokeWidth="1.5" />)}
        {drag && drag.kind === 'box' && <g style={{ pointerEvents: 'none' }}>
          {TA.slab(drag.x - 26, 30, 52, 16, '#3f3f46', { d: 0.6 })}
          <line x1={drag.x - 10} y1="46" x2={drag.x - 22} y2={drag.y - drag.gy - 2} stroke="#d4d4d8" strokeWidth="1.6" />
          <line x1={drag.x + 10} y1="46" x2={drag.x + 22} y2={drag.y - drag.gy - 2} stroke="#d4d4d8" strokeWidth="1.6" />
          {TA.slab(drag.x - 44, drag.y - drag.gy - 8, 88, 6, '#f59e0b', { d: 0.4 })}
        </g>}
        {/* rail cars */}
        {TA.track(0, W, RAIL)}
        {cars.map((stack, c) => <g key={'car' + c} id={'car-' + c} transform={`translate(${carX(c)} ${RAIL}) scale(${CK})`}>{TA.wellCar()}</g>)}
        <g transform={`translate(${carX(cars.length) - 4} ${RAIL}) scale(0.62)`}>{TA.loco({ smoke: true })}</g>
        {cars.map((_, c) => {
          const st = stackOf(c);
          return st.map((b, i) => {
            const top = i === st.length - 1;
            const home = boxHome(c, i);
            return <g key={b.id} id={b.id} className={top && nudge === c ? 'wobble' : undefined} opacity={drag && drag.id === b.id ? 0 : 1} style={{ cursor: top ? 'grab' : 'default', touchAction: 'none' }}
              onPointerDown={top ? e => grab({ kind: 'box', id: b.id, ox: home.x, oy: home.y }, e) : () => { setNudge(c); setTimeout(() => setNudge(null), 600); }} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
              <rect x={home.x - 4} y={home.y - 8} width={BOX_W * BK + 8} height={BOX_H * BK + 12} fill="transparent" />
              {container(b, home.x, home.y, BK)}
            </g>;
          });
        })}
        {/* truck bays */}
        <rect x="0" y={LANE - 2} width={W} height="30" fill="#18181b" />
        {Array.from({ length: 16 }, (_, k) => <rect key={k} x={k * 44 + 6} y={LANE + 12} width="24" height="3" fill="#facc15" opacity="0.7" />)}
        {trucks.map((t, k) => {
          const b = boxOnBay(k), dx = truckDx(k);
          return <g key={'bay' + k}>
            <rect id={'bay-' + k} x={bayX(k)} y={LANE - 104} width={BAY_W} height="104" rx="8" fill="rgba(15,23,42,0.01)" stroke={t ? 'none' : '#475569'} strokeWidth="2" strokeDasharray="6 5" />
            {t && !(done && b) && <g id={'truck-' + k} style={{ cursor: !b ? 'grab' : 'default', touchAction: 'none' }}
              onPointerDown={lot && !b ? e => grab({ kind: 'truck', bay: k, ox: bayX(k), oy: LANE }, e) : undefined} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
              {truckArt(t, bayX(k), LANE, dx)}
            </g>}
            {b && !done && <g id={b.id} opacity={drag && drag.id === b.id ? 0 : 1} style={{ cursor: 'grab', touchAction: 'none' }}
              onPointerDown={!run ? e => grab({ kind: 'box', id: b.id, ox: onBay(k).x, oy: onBay(k).y }, e) : undefined} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
              <rect x={onBay(k).x - 4} y={onBay(k).y - 8} width={BOX_W * BK + 8} height={BOX_H * BK + 12} fill="transparent" />
              {container(b, onBay(k).x + dx, onBay(k).y, BK)}
            </g>}
          </g>;
        })}
        {/* the truck lot */}
        {lot && <g>
          <rect x="8" y={LANE + 30} width={W - 16} height="56" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <text x="22" y={LANE + 68} fontSize="15" fill="#cbd5e1" fontWeight="700">Truck lot</text>
          {towns.map((t, i) => <g key={t} id={'lot-' + t} style={{ cursor: 'grab', touchAction: 'none' }}
            onPointerDown={e => grab({ kind: 'lot', town: t, ox: 0, oy: 0 }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
            <rect x={130 + i * 170} y={LANE + 36} width="150" height="56" fill="transparent" />
            <g transform={`translate(${150 + i * 170} ${LANE + 86}) scale(0.8)`}>{truckArt(t, 0, 0, 0)}</g>
          </g>)}
        </g>}
        {/* towns */}
        {towns.map((t, i) => {
          const got = boxes.filter(b => done && onTruck[b.id] !== undefined && trucks[onTruck[b.id]] === t);
          return <g key={'town' + t}>
            <rect x={townX(i) - 70} y={TOWN_Y - 44} width="140" height="74" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <Drawn x={townX(i) - 40} y={TOWN_Y + 2} textAnchor="middle" fontSize="44">{TOWN[t].pic}</Drawn>
            {boxes.filter(b => done && onTruck[b.id] !== undefined && trucks[onTruck[b.id]] === t).map((b, j) => <g key={b.id} transform={`translate(${townX(i) - 8} ${TOWN_Y - 38 + j * 23}) scale(0.58 0.42)`}>{TA.container(BOX_W, BOX_H, b.colour, TOWN[b.town].pic)}</g>)}
          </g>;
        })}
        {done && <g id="back" onClick={() => setRun(null)} style={{ cursor: 'pointer' }}>
          <rect x={W - 190} y="214" width="170" height="44" rx="14" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.5" />
          <text x={W - 105} y="243" textAnchor="middle" fontSize="18" fontWeight="800" fill="#f8fafc">↺ Trucks back</text>
        </g>}
        {showDrive && !done && <g id="drive" onClick={drive} style={{ cursor: 'pointer' }}>
          <rect x={W - 150} y="214" width="130" height="44" rx="14" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.5" />
          <text x={W - 85} y="243" textAnchor="middle" fontSize="22" fontWeight="800" fill="#f8fafc">Drive ▶</text>
        </g>}
        {drag && drag.kind === 'box' && <g style={{ pointerEvents: 'none' }} opacity="0.95">{container(boxes.find(b => b.id === drag.id), drag.x - drag.gx, drag.y - drag.gy, BK)}</g>}
        {drag && (drag.kind === 'lot' || drag.kind === 'truck') && <g style={{ pointerEvents: 'none' }} opacity="0.9">{truckArt(drag.kind === 'lot' ? drag.town : trucks[drag.bay], drag.x - 64, drag.y + 30, 0)}</g>}
      </svg>
    </Panel>
  );
}
