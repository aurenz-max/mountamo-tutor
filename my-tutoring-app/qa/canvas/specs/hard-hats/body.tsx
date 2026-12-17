function Display({ params, lumina }) {
  // Preschool. Builders without hats on a work site, and a rack with more hats than builders. The child drags one hat to
  // each builder. A second hat on a head slides off and rolls back to the rack; a builder with no hat pats their head.
  // params.builders: [{ x, hat }] where each stands and whether they wear a hat already. params.hats: hats on the rack.
  // params.digger: x of an excavator parked behind them, or 0 for none.
  // It stands in the kit's Art.Scene (a meadow by day, its ground dug to dirt); every drop lands with a puff.
//ART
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
    <path d="M -36 4 C -38 -38 -20 -50 0 -50 C 20 -50 38 -38 36 4 Z" fill="#facc15" stroke="#854d0e" strokeWidth="2" /><path d="M -36 4 C -38 -38 -20 -50 0 -50 C 20 -50 38 -38 36 4 Z" fill="url(#hhDome)" />
    <path d="M -8 -51 Q 0 -56 8 -51 L 10 4 H -10 Z" fill="#fde047" stroke="#a16207" strokeWidth="1.5" /><path d="M -22 -40 Q -28 -22 -27 2 M 22 -40 Q 28 -22 27 2" stroke="#ca8a04" strokeWidth="2.5" fill="none" />
    <path d="M -46 6 Q -44 -2 -34 0 Q 0 8 34 0 Q 48 -2 50 7 Q 30 18 0 18 Q -30 18 -46 6 Z" fill="#eab308" stroke="#854d0e" strokeWidth="2" /><path d="M -40 5 Q 0 14 44 5" stroke="#fef9c3" strokeWidth="2.5" fill="none" opacity="0.8" />
    <circle cy="-16" r="8" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" /><circle cx="-2" cy="-18" r="2.5" fill="#bfdbfe" />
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
    const arm = side => <g transform={`scale(${side} 1)`}><path d="M 30 -76 Q 48 -62 46 -38" stroke={k.shirt} strokeWidth="17" fill="none" strokeLinecap="round" /><circle cx="46" cy="-32" r="9.5" fill={k.skin} stroke="#1c1917" strokeOpacity="0.4" /></g>;
    return <g key={i} id={'builder-' + i} transform={`translate(${b.x} ${FEET}) scale(${S})`} style={{ pointerEvents: 'none' }}>
      <ellipse cy="2" rx="54" ry="10" fill="url(#maShadow)" />
      {[-1, 1].map(s => <g key={s} transform={`scale(${s} 1)`}><path d="M 3 -42 H 27 L 25 -10 H 6 Z" fill="#1e3a5f" /><path d="M 2 -14 H 24 Q 36 -12 38 -2 V 2 H 2 Z" fill="#92400e" stroke="#451a03" strokeWidth="1.5" /><rect x="2" y="-1" width="37" height="5" rx="2" fill="#1c1917" /></g>)}
      {!bare && arm(-1)}{bare ? <g>{arm(1)}</g> : arm(1)}
      <path d="M -33 -40 V -72 Q -32 -90 -14 -92 H 14 Q 32 -90 33 -72 V -40 Q 0 -32 -33 -40 Z" fill={k.shirt} stroke="#1c1917" strokeOpacity="0.4" strokeWidth="1.5" />
      <path d="M -33 -40 V -72 Q -32 -90 -16 -92 L -7 -60 V -38 Q -20 -37 -33 -40 Z M 33 -40 V -72 Q 32 -90 16 -92 L 7 -60 V -38 Q 20 -37 33 -40 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.5" /><path d="M -33 -62 L -7 -58 V -50 L -33 -54 Z M 33 -62 L 7 -58 V -50 L 33 -54 Z" fill="#e7fbd0" />
      <rect x="-33" y="-42" width="66" height="8" rx="3" fill="#57534e" /><rect x="-7" y="-43" width="14" height="10" rx="2" fill="#fbbf24" />
      <rect x="-9" y="-104" width="18" height="18" fill={k.skin} />{[-35, 35].map(x => <circle key={x} cx={x} cy="-122" r="8" fill={k.skin} stroke="#1c1917" strokeOpacity="0.35" />)}
      <circle cy="-124" r="36" fill={k.skin} stroke="#1c1917" strokeOpacity="0.45" strokeWidth="1.5" /><circle cy="-124" r="36" fill="url(#hhDome)" opacity="0.55" />
      <path d={i === 1 ? 'M -36 -124 Q -40 -168 0 -166 Q 40 -168 36 -124 Q 30 -146 0 -146 Q -30 -146 -36 -124 Z' : i === 2 ? 'M -37 -118 Q -44 -166 0 -164 Q 44 -166 37 -118 Q 34 -138 14 -146 Q -10 -136 -28 -142 Q -34 -134 -37 -118 Z' : 'M -36 -126 Q -38 -164 -4 -162 Q 34 -164 36 -126 Q 26 -144 8 -144 Q -18 -140 -36 -126 Z'} fill={k.hair} />
      {i === 1 && [-28, -14, 0, 14, 28].map(x => <circle key={x} cx={x} cy={-160 + Math.abs(x) * 0.35} r="12" fill={k.hair} />)}
      {[-13, 13].map(x => <g key={x}><ellipse cx={x} cy="-122" rx="6" ry="7.5" fill="#fff" /><circle cx={x} cy="-121" r="4.2" fill="#1c1917" /><circle cx={x - 1.4} cy="-123" r="1.5" fill="#fff" /></g>)}
      <circle cx="0" cy="-112" r="4" fill="#000" opacity="0.12" />{[-22, 22].map(x => <circle key={x} cx={x} cy="-108" r="6" fill="#f87171" opacity="0.35" />)}
      {bare ? <ellipse cy="-101" rx="5" ry="4" fill="#7f1d1d" /> : <path d="M -11 -105 Q 0 -93 11 -105 Z" fill="#7f1d1d" stroke="#7f1d1d" strokeWidth="2" strokeLinejoin="round" />}
      {bare && <g className="hhPat" style={{ transformOrigin: '-30px -76px' }}><path d="M -30 -76 Q -62 -98 -46 -136" stroke={k.shirt} strokeWidth="17" fill="none" strokeLinecap="round" /><path d="M -46 -134 Q -42 -150 -30 -156" stroke={k.skin} strokeWidth="13" fill="none" strokeLinecap="round" /><ellipse cx="-24" cy="-160" rx="13" ry="9" fill={k.skin} stroke="#1c1917" strokeOpacity="0.4" transform="rotate(-18 -24 -160)" /></g>}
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
