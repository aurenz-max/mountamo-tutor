function Display({ params, lumina }) {
  // Preschool. One footprint pressed in the mud and two or three animals. The child drags the one that made it into the
  // mud. Whichever it is, it stamps beside the print and steps aside, so its own print lies next to the first one.
  // params.print: whose print is in the mud. params.animals: who can be dragged. Kinds: 'rex' (three long toes), 'baby'
  // (the same foot, small), 'neck' (a long-neck, big round foot), 'duck' (a small webbed foot).
  // It stands in the kit's Art.Scene (a meadow by day, a volcano behind); every stamp splashes mud, whoever stamps.
  const W = 680, H = 456, HZ = 112, MUD = 286;
  const NAMES = { rex: 'big T. rex', baby: 'baby T. rex', neck: 'long-neck dinosaur', duck: 'duck' };
  const MARK = { rex: 'a big print with three long toes', baby: 'a small print with three long toes', neck: 'a big round print', duck: 'a small webbed print' };
  const print = NAMES[params.print] ? params.print : 'rex';
  const animals = (Array.isArray(params.animals) ? params.animals : ['neck', 'rex']).filter((k, i, a) => NAMES[k] && a.indexOf(k) === i).slice(0, 3);
  const [on, setOn] = useState(null); // { k, t0 }
  const [now, setNow] = useState(0);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null), RUN = 1700;

  useEffect(() => {
    lumina.goal(!!on && on.k === print);
    lumina.scene({ printInTheMud: MARK[print], animalInTheMud: on ? NAMES[on.k] : 'none', ...(on ? { itsOwnPrintBesideIt: MARK[on.k] } : {}), animalsWaiting: animals.filter(k => !on || on.k !== k).map(k => NAMES[k]) });
  }, [on]);
  useEffect(() => {
    if (!on) return;
    let id;
    const tick = () => { const t = performance.now(); setNow(t); if (t - on.t0 < RUN) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (k, e) => { if (drag || (on && on.k === k)) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ k, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), k = drag.k;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    if (p.y < MUD + 6) { const t = performance.now(); setNow(t); setOn({ k, t0: t }); }
  };

  const dark = '#1c1917';
  // A three-toed foot seen from the front corner: three long pointed toes spread from one heel, each with a claw.
  const toes = (x, c, s = 1) => <g transform={`translate(${x} -4) scale(${s})`}>{[[-20, 34], [26, 30], [4, 40]].map(([r, len]) => <g key={r} transform={`rotate(${r})`}><path d={`M -8 -8 Q ${len * 0.5} -12 ${len} -3 L ${len + 1} 3 Q ${len * 0.5} 10 -8 8 Z`} fill={c} stroke={Art.line(c)} strokeOpacity="0.7" strokeWidth="1.6" /><path d={`M ${len - 4} -5 Q ${len + 8} -4 ${len + 14} 2 Q ${len + 4} 6 ${len - 4} 5 Z`} fill="#fef3c7" stroke={Art.line('#fef3c7')} strokeOpacity="0.6" /></g>)}<circle cx="-5" cy="-4" r="10" fill={c} /></g>;
  const rexArt = (c, dk, lt) => <g>
    <ellipse cx="76" cy="2" rx="86" ry="10" fill="#000" opacity="0.3" />
    <path d="M 62 -62 Q 30 -48 34 -30 L 14 -6 H 34 L 58 -30 Z" fill={dk} stroke={Art.line(dk)} strokeOpacity="0.5" />{toes(22, dk, 1)}
    <path d="M -34 -60 C 2 -62 24 -98 60 -106 C 82 -112 88 -128 94 -146 C 100 -172 130 -180 158 -172 C 180 -166 184 -150 178 -140 L 140 -132 C 138 -114 140 -84 122 -64 C 106 -46 66 -42 42 -50 C 16 -56 -8 -52 -34 -60 Z" fill={c} stroke={Art.line(c)} strokeOpacity="0.6" strokeWidth="2" />
    <path d="M 128 -134 C 130 -110 134 -86 118 -66 C 104 -52 84 -48 66 -50 C 92 -62 104 -88 108 -126 Z" fill={lt} opacity="0.85" />
    <path d="M -34 -60 C 2 -62 24 -98 60 -106 C 82 -112 88 -128 94 -146 C 100 -172 130 -180 158 -172 C 180 -166 184 -150 178 -140 L 140 -132 C 138 -114 140 -84 122 -64 C 106 -46 66 -42 42 -50 C 16 -56 -8 -52 -34 -60 Z" fill="url(#wfShade)" />
    {[[4, -70, 6], [28, -86, 8], [54, -98, 8], [78, -106, 7], [90, -128, 6], [98, -150, 5]].map(([x, y, r]) => <path key={x} d={`M ${x - r} ${y - 2} l ${r} ${r * 2.4} l ${r} ${-r * 2.4} Z`} fill={dk} opacity="0.8" />)}
    <path d="M 134 -134 L 174 -140 C 176 -126 158 -116 134 -118 Z" fill={dk} stroke={Art.line(dk)} strokeOpacity="0.5" /><path d="M 138 -133 l 4 8 l 4 -9 l 4 8 l 4 -9 l 4 8 l 4 -10 l 4 8 l 3 -9 Z" fill="#fff" stroke={dark} strokeOpacity="0.3" />
    <circle cx="136" cy="-157" r="10" fill="#fff" stroke={dark} strokeWidth="1.5" /><circle cx="139" cy="-156" r="5.500" fill="#111827" /><circle cx="137" cy="-159" r="2" fill="#fff" /><path d="M 125 -168 Q 136 -174 148 -166" stroke={dark} strokeWidth="3.5" fill="none" strokeLinecap="round" /><circle cx="172" cy="-158" r="2.500" fill={dark} opacity="0.7" />
    <path d="M 118 -94 Q 138 -96 138 -82 M 138 -82 l 9 -2 M 138 -82 l 5 8" stroke={dk} strokeWidth="7" fill="none" strokeLinecap="round" />
    <ellipse cx="80" cy="-62" rx="28" ry="33" fill={c} stroke={Art.line(c)} strokeOpacity="0.5" strokeWidth="1.5" /><ellipse cx="80" cy="-62" rx="28" ry="33" fill="url(#wfShade)" /><path d="M 64 -44 Q 78 -30 76 -10 H 100 Q 100 -28 96 -44 Z" fill={c} stroke={Art.line(c)} strokeOpacity="0.4" />{toes(92, c, 1.15)}
  </g>;
  const neckArt = () => { const c = '#0ea5a0', dk = '#0f766e', leg = (x, col) => <g key={x}><path d={`M ${x - 17} -62 L ${x - 16} -8 H ${x + 18} L ${x + 18} -62 Z`} fill={col} stroke={Art.line(col)} strokeOpacity="0.45" /><path d={`M ${x - 29} 3 Q ${x - 31} -24 ${x} -25 Q ${x + 33} -24 ${x + 31} 3 Z`} fill={col} stroke={Art.line(col)} strokeOpacity="0.55" strokeWidth="1.5" />{[-17, -5, 7, 19].map(d => <path key={d} d={`M ${x + d * 1.2 - 8} 3 Q ${x + d * 1.2} -12 ${x + d * 1.2 + 8} 3 Z`} fill="#fef3c7" stroke={Art.line('#fef3c7')} strokeOpacity="0.5" />)}</g>;
    return <g><ellipse cx="80" cy="2" rx="104" ry="11" fill="#000" opacity="0.3" />{leg(60, dk)}{leg(132, dk)}
      {(() => { const d = 'M -46 -36 C -8 -34 0 -92 50 -108 C 84 -118 112 -108 130 -118 C 150 -130 146 -166 152 -188 C 156 -210 188 -214 204 -200 C 212 -190 200 -180 182 -180 C 174 -152 178 -110 154 -76 C 138 -52 100 -42 64 -44 C 24 -44 -10 -28 -46 -36 Z'; return <g><path d={d} fill={c} stroke={Art.line(c)} strokeOpacity="0.6" strokeWidth="2" /><path d="M 178 -176 C 168 -140 172 -100 148 -76 C 128 -54 92 -46 60 -48 C 100 -58 136 -78 150 -112 C 160 -136 160 -160 166 -178 Z" fill="#ccfbf1" opacity="0.7" /><path d={d} fill="url(#wfShade)" /></g>; })()}
      {[[18, -78, 8], [44, -92, 10], [76, -98, 9], [108, -94, 8], [62, -74, 7], [96, -76, 7], [144, -140, 6]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.8} fill={dk} opacity="0.55" />)}
      <circle cx="176" cy="-196" r="8.500" fill="#fff" stroke={dark} strokeWidth="1.500" /><circle cx="178" cy="-195" r="4.600" fill="#111827" /><circle cx="176" cy="-197" r="1.700" fill="#fff" /><path d="M 186 -186 Q 196 -182 203 -190" stroke={dark} strokeWidth="2.500" fill="none" strokeLinecap="round" /><circle cx="201" cy="-197" r="2" fill={dark} opacity="0.6" />
      {leg(32, c)}{leg(104, c)}</g>; };
  const duckArt = () => <g><ellipse cx="40" cy="2" rx="46" ry="7" fill="#000" opacity="0.3" />
    {[28, 56].map(x => <g key={x}><path d={`M ${x} -24 V -8`} stroke="#ea580c" strokeWidth="6" /><path d={`M ${x - 14} 5 L ${x - 2} -20 L ${x + 34} -5 L ${x + 29} 1 L ${x + 20} 0 L ${x + 12} 7 L ${x} 3 Z`} fill="#f97316" stroke="#ffa96e" strokeWidth="1.500" strokeLinejoin="round" /></g>)}
    <path d="M -18 -52 C -4 -44 4 -62 28 -60 C 46 -58 50 -70 52 -78 C 46 -108 92 -112 92 -82 C 92 -68 84 -64 86 -48 C 88 -22 62 -14 36 -16 C 8 -18 -6 -32 -18 -52 Z" fill="#fde047" stroke="#ffe86e" strokeWidth="2" /><path d="M -18 -52 C -4 -44 4 -62 28 -60 C 46 -58 50 -70 52 -78 C 46 -108 92 -112 92 -82 C 92 -68 84 -64 86 -48 C 88 -22 62 -14 36 -16 C 8 -18 -6 -32 -18 -52 Z" fill="url(#wfShade)" /><path d="M 10 -48 C 30 -56 56 -50 60 -34 C 40 -24 18 -28 10 -48 Z" fill="#facc15" stroke="#ffe26e" strokeWidth="1.500" /><path d="M 88 -88 L 114 -82 Q 112 -72 88 -74 Z" fill="#f97316" stroke="#ffa96e" strokeWidth="1.500" /><circle cx="76" cy="-88" r="5.500" fill="#111827" /><circle cx="74.500" cy="-90" r="2" fill="#fff" /></g>;
  const ANIMAL = { rex: { art: () => rexArt('#5fa33a', '#3f7a26', '#e3f0b8'), s: 0.94, cx: 74, w: 218, h: 180 }, baby: { art: () => rexArt('#8bc34a', '#5c8f2a', '#f0f7d0'), s: 0.44, cx: 74, w: 218, h: 180 }, neck: { art: neckArt, s: 0.84, cx: 80, w: 256, h: 212 }, duck: { art: duckArt, s: 0.66, cx: 44, w: 136, h: 112 } };
  const body = k => { const a = ANIMAL[k]; return <g transform={`scale(${a.s}) translate(${-a.cx} 0)`}>{a.art()}</g>; };

  // The prints, from above, toes up.
  const toe = r => <path key={r} transform={`rotate(${r} 0 30)`} d="M -10 22 Q -15 -18 0 -56 Q 15 -18 10 22 Z" />;
  const SHAPE = { rex: <g>{[-36, 0, 36].map(toe)}<ellipse cy="30" rx="19" ry="22" /></g>, neck: <g><ellipse cy="2" rx="52" ry="50" />{[-30, -10, 10, 30].map(r => <ellipse key={r} cx="0" cy="-50" rx="9" ry="8" transform={`rotate(${r * 1.2})`} />)}</g>, duck: <path d="M 0 44 Q -14 34 -20 10 L -50 -36 Q -30 -26 -20 -30 Q -10 -34 0 -54 Q 10 -34 20 -30 Q 30 -26 50 -36 L 20 10 Q 14 34 0 44 Z" /> };
  const printAt = (k, x, y, o) => { const shape = SHAPE[k === 'baby' ? 'rex' : k], s = { rex: 1.14, baby: 0.5, neck: 1.02, duck: 0.64 }[k]; return <g transform={`translate(${x} ${y}) scale(${s} ${s * 0.86})`} opacity={o} style={{ pointerEvents: 'none' }}>
    <g transform="translate(0 5)" fill="#b98a58" stroke="#b98a58" strokeWidth="14" strokeLinejoin="round">{shape}</g><g fill="#2e1a0b" stroke="#2e1a0b" strokeWidth="5" strokeLinejoin="round">{shape}</g><g transform="translate(0 6) scale(.93)" fill="#4a2c14">{shape}</g></g>; };

  const t = on ? now - on.t0 : 0, ease = u => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
  const MX = on && on.k === 'neck' ? 560 : 572, OWN = 366, PY = 210;
  const ax = on ? OWN + (MX - OWN) * ease((t - 900) / 700) : 0, up = on ? (t < 420 ? -Math.sin(t / 420 * Math.PI) * 46 : t < 500 ? 0 : t < 900 ? -Math.sin((t - 500) / 400 * Math.PI) * 30 : -Math.abs(Math.sin((t - 900) / 175 * Math.PI)) * (t < 1600 ? 8 : 0)) : 0;
  const shake = on && ((t > 420 && t < 500) || (t > 880 && t < 960)) ? 3 : 0;

  const TW = animals.length === 3 ? 212 : 250, tx = i => W / 2 + (i - (animals.length - 1) / 2) * (TW + 10);
  const fern = (x, y, s, f) => <g key={x + ' ' + y} transform={`translate(${x} ${y}) scale(${s * f} ${s})`}>{[-70, -42, -14, 16, 46, 72].map((r, i) => <g key={r} transform={`rotate(${r})`}><path d="M 0 0 Q 6 -34 0 -66" stroke="#166534" strokeWidth="3" fill="none" />{[14, 24, 34, 44, 54].map(d => <path key={d} d={`M 2 ${-d} q 12 -10 ${17 - d * 0.18} -2 q -8 8 ${-17 + d * 0.18} 2 M 2 ${-d} q -12 -10 ${-17 + d * 0.18} -2 q 8 8 ${17 - d * 0.18} 2`} fill={i % 2 ? '#22a04f' : '#15803d'} />)}</g>)}</g>;
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="wfMud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#352414" /><stop offset="1" stopColor="#422e1b" /></linearGradient>
          <linearGradient id="wfShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.3" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.36" /></linearGradient>
<linearGradient id="wfRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8d9a6b" /><stop offset="1" stopColor="#55603f" /></linearGradient>
          <clipPath id="wfClip"><rect width={W} height={MUD + 4} rx="14" /></clipPath>
        </defs>
        <Art.Scene w={W} h={H} place="meadow" ground={HZ + 4} decor={false} life={false} sun={{ x: 150, y: 52 }} clouds={1}>
        <rect y={MUD} width={W} height={H - MUD} fill="#14532d" opacity="0.5" style={{ pointerEvents: 'none' }} />
        <g clipPath="url(#wfClip)" style={{ pointerEvents: 'none' }} transform={`translate(0 ${shake})`}>
          <path d="M 380 118 L 470 34 H 510 L 606 118 Z" fill="#7c5a56" /><path d="M 380 118 L 470 34 H 510 L 606 118 Z" fill={Art.fill.shade} /><path d="M 470 34 L 440 118 H 400 Z" fill="#000" opacity="0.12" /><path d="M 470 34 H 510 L 530 56 L 506 50 L 494 66 L 482 50 L 456 48 Z" fill="#dc2626" /><g fill="#6b6460" opacity="0.8"><circle cx="486" cy="20" r="14" /><circle cx="506" cy="8" r="18" /><circle cx="532" cy="4" r="14" /></g>
          <rect y={HZ} width={W} height={MUD - HZ + 10} fill="url(#wfMud)" /><rect y={HZ} width={W} height={MUD - HZ + 10} fill={Art.fill.soil} opacity="0.35" /><rect y={MUD + 4} width={W} height="8" fill="#000" opacity="0.18" filter={Art.filter.soft} /><path d={`M 0 ${HZ} Q 60 ${HZ - 12} 120 ${HZ} T 240 ${HZ} T 360 ${HZ} T 480 ${HZ} T 600 ${HZ} T 720 ${HZ} V ${HZ + 8} H 0 Z`} fill="#4d7a38" />
          {[[90, 250, 70, 10], [430, 150, 80, 9], [610, 262, 66, 9], [300, 270, 60, 7]].map(([x, y, rx, ry]) => <g key={x}><ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#6a4525" /><ellipse cx={x - 8} cy={y - 2} rx={rx * 0.6} ry={ry * 0.4} fill="#d8b98c" opacity="0.4" /></g>)}
          {[34, 640].map((x, i) => <g key={x}><path d={`M ${x - 9} ${HZ + 14} Q ${x - 2 + i * 6} 60 ${x - 4} 6 H ${x + 10} Q ${x + 6} 60 ${x + 13} ${HZ + 14} Z`} fill="#7a4f2a" stroke="#ffb16e" strokeWidth="1.500" />{[20, 44, 68, 92].map(y => <path key={y} d={`M ${x - 5} ${y} q 8 5 15 0`} stroke="#422a14" strokeWidth="2" fill="none" />)}{[-150, -115, -75, -35, 0].map(r => <path key={r} transform={`translate(${x + 3} 8) rotate(${r})`} d="M 0 0 Q 44 -24 78 6 Q 40 -8 0 0 Z" fill={r % 2 ? '#15803d' : '#22a04f'} />)}</g>)}
          {printAt(print, 168, PY, 1)}
          {on && t > 420 && printAt(on.k, OWN, PY, 1)}
          {on && <Art.Shadow x={ax} y={MUD - 24} w={110 - Math.min(60, -up)} />}
          {on && <g transform={`translate(${ax} ${MUD - 26 + up})`}>{body(on.k)}</g>}
          <Art.Burst x={OWN} y={PY + 10} kind="splash" color="#6a4525" play={on && t > 420 ? on.t0 : null} />
        </g>
        <rect id="mud" y={HZ} width={W} height={MUD - HZ} fill="transparent" style={{ pointerEvents: 'none' }} />
        {animals.map((k, i) => { const a = ANIMAL[k], away = (on && on.k === k) || (drag && drag.k === k), s = k === 'baby' ? 1 : Math.min(1, 150 / (a.w * a.s), 124 / (a.h * a.s)); return <g key={k} id={'animal-' + k} onPointerDown={e => grab(k, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
          <rect x={tx(i) - TW / 2} y={MUD + 8} width={TW} height={H - MUD - 14} fill="transparent" />
          <g style={{ pointerEvents: 'none' }}>{fern(tx(i) - TW / 2 + 30, H - 18, 0.8, 1)}{fern(tx(i) + TW / 2 - 30, H - 16, 0.8, -1)}<path d={`M ${tx(i) - TW / 2 + 12} ${H - 4} Q ${tx(i) - TW / 2 + 8} ${H - 34} ${tx(i) - TW / 2 + 46} ${H - 36} H ${tx(i) + TW / 2 - 46} Q ${tx(i) + TW / 2 - 8} ${H - 34} ${tx(i) + TW / 2 - 12} ${H - 4} Z`} fill="url(#wfRock)" stroke="#2c3520" strokeWidth="2" /><path d={`M ${tx(i) - TW / 2 + 34} ${H - 32} H ${tx(i) + TW / 2 - 34}`} stroke="#b9c78f" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
            {!away && <g transform={`translate(${tx(i)} ${H - 30}) scale(${s})`}>{body(k)}</g>}</g>
        </g>; })}
        {drag && <Art.Shadow x={drag.x} y={drag.y + ANIMAL[drag.k].h * ANIMAL[drag.k].s * 0.45 + 6} w={90} />}
        {drag && <g style={{ pointerEvents: 'none' }} transform={`translate(${drag.x} ${drag.y + ANIMAL[drag.k].h * ANIMAL[drag.k].s * 0.45}) scale(${ANIMAL[drag.k].s < 0.7 ? 1 : 0.8})`}>{body(drag.k)}</g>}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
