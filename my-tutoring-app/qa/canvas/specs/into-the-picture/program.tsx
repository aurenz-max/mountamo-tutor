function Display({ params, lumina }) {
  // Into the picture: one story picture holds several things with no labels (a meadow, a stream, a pond, a hollow log,
  // a burrow under tree roots, a thicket; or a dock, a buoy, a boat). A story sentence with a new word is printed above
  // (the tutor reads it). The child drags the story's character into the thing the word names.
  // params.things: [{ k, x, y }] what the picture holds and where (centre). params.sentences: [{ text, who, to }] who
  // goes where (read by the goal only). params.cast: { who: emoji }.
  // Nothing shows whether the character is in the right place: the lesson's Check does that.
  const SIZE = {
    meadow: [190, 80], stream: [120, 300], pond: [170, 74], log: [170, 64], burrow: [110, 70], thicket: [150, 90],
    cave: [150, 110], dock: [230, 90], buoy: [70, 90], boat: [180, 90], lighthouse: [80, 170], tree: [120, 150], barn: [80, 70],
  };
  const NAME = { meadow: 'grassy field', stream: 'moving water', pond: 'still water', log: 'hollow log', burrow: 'hole under tree roots', thicket: 'thick bushes', cave: 'rock with a dark opening', dock: 'wooden walkway over the water', buoy: 'red and white float in the water', boat: 'boat', lighthouse: 'tall tower with a light', tree: 'tree', barn: 'red barn' };
  // Scenery is drawn but is not a place a character can go.
  const DECOR = { tree: true, barn: true };
  // A character dropped on a small thing sits on top of it (drawn higher), so on looks like on.
  const SIT = { buoy: -62 };
  const things = (Array.isArray(params.things) && params.things.length ? params.things : [{ k: 'meadow', x: 180, y: 230 }, { k: 'burrow', x: 470, y: 250 }]).filter(t => SIZE[t.k]);
  const sentences = Array.isArray(params.sentences) && params.sentences.length ? params.sentences : [{ text: 'Rabbit ran into her burrow.', who: 'rabbit', to: 'burrow' }];
  const cast = params.cast && typeof params.cast === 'object' ? params.cast : { rabbit: '🐰' };
  const sea = params.setting === 'harbour';

  const W = 680, TEXT_Y = 14, TEXT_H = 34 * sentences.length + 18;
  const SY = TEXT_Y + TEXT_H + 12, SH = 330, H = SY + SH + 12;
  const who = Object.keys(cast);
  const startAt = i => ({ x: 70, y: SY + 60 + i * 80 });
  const [pos, setPos] = useState(() => Object.fromEntries(who.map((w, i) => [w, startAt(i)])));
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const svgRef = useRef(null);

  const zone = t => { const [w, h] = SIZE[t.k]; return { x: t.x - w / 2, y: SY + t.y - h / 2, w, h }; };
  // The stream is an S-shaped stroke: its drop area is the drawn water itself (two curves, stroke 44).
  const STREAM_W = 44;
  const streamCurves = t => { const z = zone(t), x0 = t.x - 30, y0 = z.y; return [[[x0, y0], [x0 + 60, y0 + 70], [x0, y0 + 150]], [[x0, y0 + 150], [x0 - 60, y0 + 230], [x0 + 10, y0 + 300]]]; };
  const streamD = t => { const [[a, b, c], [, e, f]] = streamCurves(t); return `M${a[0]} ${a[1]} Q${b[0]} ${b[1]} ${c[0]} ${c[1]} Q${e[0]} ${e[1]} ${f[0]} ${f[1]}`; };
  const nearStream = (p, t) => streamCurves(t).some(([a, b, c]) => { for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u; const x = v * v * a[0] + 2 * u * v * b[0] + u * u * c[0], y = v * v * a[1] + 2 * u * v * b[1] + u * u * c[1]; if (Math.hypot(p.x - x, p.y - y) <= STREAM_W / 2 + 6) return true; } return false; });
  // An under-thing (the dock with under: true) takes only the water below its deck.
  const dropZone = t => { const z = zone(t); if (t.k === 'dock' && t.under) { const cy = SY + t.y; return { x: z.x, y: cy - 2, w: z.w, h: 84 }; } if (t.k === 'buoy') return { x: z.x, y: z.y - 40, w: z.w, h: z.h + 40 }; return z; };
  const OVAL = { pond: true, meadow: true };
  const inside = (p, t) => {
    if (t.k === 'stream') return nearStream(p, t);
    const z = dropZone(t);
    if (OVAL[t.k]) { const rx = z.w / 2 + 6, ry = z.h / 2 + 6, dx = (p.x - (z.x + z.w / 2)) / rx, dy = (p.y - (z.y + z.h / 2)) / ry; return dx * dx + dy * dy <= 1; }
    return p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h;
  };
  const at = w => { const p = pos[w]; const hit = things.filter(t => !DECOR[t.k] && inside(p, t)); return hit.length ? hit[hit.length - 1] : null; };
  const goalMet = sentences.every(s => at(s.who)?.k === s.to);
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      story: sentences.map(s => s.text).join(' '),
      picture: things.filter(t => !DECOR[t.k]).map(t => NAME[t.k]).join(', '),
      alsoDrawn: things.filter(t => DECOR[t.k]).map(t => NAME[t.k]).join(', ') || 'nothing else',
      characters: who.map(w => `${w}: ${at(w) ? 'in the ' + NAME[at(w).k] : 'not in anything yet'}`).join('; '),
    });
  }, [pos, goalMet]);

  const down = (w, e) => { e.stopPropagation(); dragRef.current = w; const p = svgPoint(svgRef.current, e); setDrag({ w, x: p.x, y: p.y }); };
  const move = e => { if (!dragRef.current) return; const p = svgPoint(svgRef.current, e); setDrag({ w: dragRef.current, x: p.x, y: p.y }); };
  const up = e => {
    const w = dragRef.current; if (!w) return; dragRef.current = null;
    const p = svgPoint(svgRef.current, e);
    setPos(P => ({ ...P, [w]: { x: Math.max(40, Math.min(W - 40, p.x)), y: Math.max(SY + 30, Math.min(SY + SH - 30, p.y)) } }));
    setDrag(null);
  };

  const art = t => {
    const z = zone(t), cx = t.x, cy = SY + t.y;
    switch (t.k) {
      case 'meadow': return <g><ellipse cx={cx} cy={cy} rx={z.w / 2} ry={z.h / 2} fill="#3f7d3a" /><ellipse cx={cx} cy={cy} rx={z.w / 2} ry={z.h / 2} fill={Art.fill.shade} stroke="#a6ec8a" strokeWidth="2" />{Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = 0.25 + (i % 4) * 0.18, gx = cx + Math.cos(a) * z.w * 0.5 * r, gy = cy + Math.sin(a) * z.h * 0.5 * r; return <path key={'g' + i} d={`M ${gx} ${gy + 5} l -4 -10 M ${gx} ${gy + 5} l 0 -13 M ${gx} ${gy + 5} l 4 -10`} stroke="#b4f29a" strokeWidth="1.8" strokeLinecap="round" />; })}{[-60, -20, 25, 60].map((d, i) => <Art.Flower key={i} x={cx + d} y={cy + (i % 2 ? 22 : 6)} s={0.55} color="#ffffff" />)}</g>;
      case 'stream': { const [c0, c1] = streamCurves(t), flow = `M ${c0[0][0]} ${SY - 10} L ${c0[0][0]} ${c0[0][1]} ` + streamD(t).replace(/^M\S+ \S+ /, '') + ` L ${c1[2][0]} ${SY + SH + 10}`, on = (c, u) => c[0].map((_, k) => (1 - u) * (1 - u) * c[0][k] + 2 * u * (1 - u) * c[1][k] + u * u * c[2][k]); return <g fill="none" clipPath="url(#land)"><path d={flow} stroke="#7a5b3a" strokeWidth="54" /><path d={flow} stroke="#a9e2ff" strokeWidth="46" /><path d={flow} stroke="#1a75b8" strokeWidth="42" /><path d={flow} stroke="#2f97dc" strokeWidth="24" opacity="0.7" />{[-10, 2, 13].map((d, i) => <path key={'w' + i} d={flow} transform={`translate(${d} 0)`} stroke="#d8f3ff" strokeWidth="2.2" strokeOpacity="0.8" strokeDasharray={['26 30', '16 40', '34 26'][i]} strokeDashoffset={i * 17} strokeLinecap="round" />)}{[on(c0, 0.35), on(c0, 0.9), on(c1, 0.6)].map(([ax, ay], i) => <path key={i} d={`M${ax - 8} ${ay - 7} l8 14 l8 -14`} stroke="#eefaff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />)}</g>; }
      case 'pond': return <g><ellipse cx={cx} cy={cy + 2} rx={z.w / 2 + 7} ry={z.h / 2 + 6} fill="#7a5b3a" /><ellipse cx={cx} cy={cy} rx={z.w / 2} ry={z.h / 2} fill="#155a92" /><ellipse cx={cx} cy={cy} rx={z.w / 2} ry={z.h / 2} fill={Art.fill.water} opacity="0.7" stroke="#a9e2ff" strokeWidth="2" />{[[-34, 12], [30, -14], [44, 14]].map(([dx, dy], i) => <g key={i}><path d={`M ${cx + dx} ${cy + dy} l 15 -4 a 16 7 0 1 0 -2 8 z`} fill="#3f9a4c" stroke="#a6ec8a" strokeWidth="1.2" /></g>)}{[-8, 12].map((dy, i) => <path key={'r' + i} d={`M ${cx - 20 + i * 8} ${cy + dy} h 26`} stroke="#d8f3ff" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" />)}</g>;
      case 'log': { const x0 = z.x + 10, y0 = z.y + 8, w = z.w - 20, h = z.h - 16; return <g><Art.Shadow x={cx} y={y0 + h} w={w} h={7} /><rect x={x0} y={y0} width={w} height={h} rx="22" fill="#7b4b26" /><rect x={x0} y={y0} width={w} height={h} rx="22" fill={Art.fill.shade} stroke="#e0a563" strokeWidth="2" />{[0.24, 0.44, 0.66, 0.84].map((f, i) => <path key={i} d={`M ${x0 + 44 + (i % 2) * 14} ${y0 + h * f} h ${w - 76 - (i % 2) * 26}`} stroke="#4a2a12" strokeWidth="2.2" strokeLinecap="round" />)}<path d={`M ${x0 + w * 0.5} ${y0 + 2} q 18 10 44 0`} fill="#4f9a4a" stroke="#a6ec8a" strokeWidth="1.2" /><ellipse cx={z.x + 18} cy={cy} rx="16" ry={h / 2} fill="#c08a52" stroke="#ffd9a6" strokeWidth="2" /><ellipse cx={z.x + 18} cy={cy} rx="11" ry={h / 2 - 6} fill="#0c0a09" /></g>; }
      case 'burrow': return <g><path d={`M ${cx - 54} ${cy + 38} Q ${cx - 56} ${cy - 24} ${cx} ${cy - 26} Q ${cx + 56} ${cy - 24} ${cx + 54} ${cy + 38} Q ${cx} ${cy + 48} ${cx - 54} ${cy + 38} Z`} fill="#6b4425" /><path d={`M ${cx - 54} ${cy + 38} Q ${cx - 56} ${cy - 24} ${cx} ${cy - 26} Q ${cx + 56} ${cy - 24} ${cx + 54} ${cy + 38} Q ${cx} ${cy + 48} ${cx - 54} ${cy + 38} Z`} fill={Art.fill.shade} stroke="#d99a5c" strokeWidth="1.8" /><ellipse cx={cx} cy={cy + 10} rx="40" ry="24" fill="#0c0a09" stroke="#a8743f" strokeWidth="3" />{['M 0 -36 Q -20 -20 -44 6 Q -50 16 -47 36', 'M -2 -36 Q -14 -26 -22 -13', 'M 0 -36 Q 20 -20 44 6 Q 50 16 47 36', 'M 2 -36 Q 14 -26 24 -12', 'M 0 -34 V -14'].map((d, i) => <g key={i} transform={`translate(${cx} ${cy})`} fill="none" strokeLinecap="round"><path d={d} stroke="#5b371b" strokeWidth="7" /><path d={d} transform="translate(-1.5 -1)" stroke="#c98a4b" strokeWidth="1.8" /></g>)}</g>;
      case 'thicket': return <g>{[[-44, 22, 0.85], [44, 22, 0.85], [0, 14, 0.95], [-26, 42, 0.8], [27, 42, 0.8]].map(([dx, dy, s], i) => <Art.Bush key={i} x={cx + dx} y={cy + dy} s={s} berries={i > 1} />)}</g>;
      case 'cave': { const d = `M${z.x} ${z.y + z.h} q10 -${z.h} ${z.w / 2} -${z.h} q${z.w / 2 - 10} 0 ${z.w / 2} ${z.h} z`; return <g><path d={d} fill="#5d6a80" /><path d={d} fill={Art.fill.shade} stroke="#c3d0e8" strokeWidth="2" /><path d={`M${cx - 34} ${z.y + z.h} q0 -60 34 -60 q34 0 34 60 z`} fill="#0c0a09" stroke="#8a9ab5" strokeWidth="2" /></g>; }
      case 'tree': return <Art.Tree x={cx} y={cy + 77} s={0.86} sway={false} />;
      case 'dock': return <g>{[0, 1, 2, 3].map(i => <g key={i}><rect x={z.x + 14 + i * 60} y={cy - 6} width="12" height="56" rx="3" fill={Art.fill.wood} stroke="#e0a563" strokeWidth="1.2" /><ellipse cx={z.x + 20 + i * 60} cy={cy + 50} rx="15" ry="4" fill="none" stroke="#a9e2ff" strokeOpacity="0.8" strokeWidth="1.5" /></g>)}<rect x={z.x} y={cy - 22} width={z.w} height="20" rx="2" fill="#a56a35" /><rect x={z.x} y={cy - 22} width={z.w} height="20" rx="2" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="2" />{[1, 2, 3, 4, 5].map(i => <path key={'p' + i} d={`M${z.x + i * 38} ${cy - 21} v18`} stroke="#5e3817" strokeWidth="2" />)}</g>;
      case 'buoy': { const d = `M${cx - 22} ${cy + 20} l8 -46 h28 l8 46 z`; return <g><ellipse cx={cx} cy={cy + 22} rx="34" ry="7" fill="none" stroke="#a9e2ff" strokeOpacity="0.8" strokeWidth="1.8" /><path d={d} fill="#dc2626" /><path d={`M ${cx - 19.2} ${cy + 4} L ${cx - 17.5} ${cy - 6} H ${cx + 17.5} L ${cx + 19.2} ${cy + 4} Z`} fill="#f8fafc" /><path d={d} fill={Art.fill.cylinder} stroke="#ffb0a8" strokeWidth="1.8" strokeLinejoin="round" /><rect x={cx - 4} y={cy - 42} width="8" height="17" rx="2" fill={Art.fill.metal} stroke="#dbe6f7" strokeWidth="1" /><circle cx={cx} cy={cy - 44} r="5" fill="#ffd98a" stroke="#fff3c4" strokeWidth="1" /></g>; }
      case 'barn': return <g><Art.Shadow x={cx} y={cy + 34} w={72} h={5} /><path d={`M${cx - 32} ${cy + 34} V ${cy - 8} L ${cx - 24} ${cy - 26} L ${cx} ${cy - 38} L ${cx + 24} ${cy - 26} L ${cx + 32} ${cy - 8} V ${cy + 34} Z`} fill="#b3261e" /><path d={`M${cx - 32} ${cy + 34} V ${cy - 8} L ${cx - 24} ${cy - 26} L ${cx} ${cy - 38} L ${cx + 24} ${cy - 26} L ${cx + 32} ${cy - 8} V ${cy + 34} Z`} fill={Art.fill.shade} />{[-22, -12, 12, 22].map(d => <path key={d} d={`M ${cx + d} ${cy - 10} V ${cy + 33}`} stroke="#7a1510" strokeWidth="1.2" />)}<path d={`M${cx - 38} ${cy - 5} L ${cx - 28} ${cy - 28} L ${cx} ${cy - 42} L ${cx + 28} ${cy - 28} L ${cx + 38} ${cy - 5}`} fill="none" stroke="#5c6b86" strokeWidth="6" strokeLinejoin="round" /><path d={`M${cx - 38} ${cy - 7} L ${cx - 28} ${cy - 30} L ${cx} ${cy - 44} L ${cx + 28} ${cy - 30} L ${cx + 38} ${cy - 7}`} fill="none" stroke="#dbe6f7" strokeWidth="1.5" strokeLinejoin="round" /><rect x={cx - 12} y={cy + 10} width="24" height="24" fill="#8f1c16" stroke="#f8fafc" strokeWidth="2.5" /><path d={`M${cx - 12} ${cy + 10} l24 24 M${cx + 12} ${cy + 10} l-24 24`} stroke="#f8fafc" strokeWidth="2.5" /><rect x={cx - 6} y={cy - 22} width="12" height="12" fill="#ffd98a" stroke="#f8fafc" strokeWidth="2" /></g>;
      case 'boat': { const d = `M${z.x} ${cy - 10} h${z.w} q -8 34 -30 40 h${-(z.w - 60)} q -22 -6 -30 -40 z`; return <g><path d={`M ${cx + 4} ${cy - 80} Q ${cx + 50} ${cy - 40} ${cx + 58} ${cy - 18} H ${cx + 4} Z`} fill="#eef2fa" /><path d={`M ${cx + 4} ${cy - 80} Q ${cx + 50} ${cy - 40} ${cx + 58} ${cy - 18} H ${cx + 4} Z`} fill={Art.fill.shade} stroke="#fff" strokeWidth="1.5" /><path d={`M ${cx - 6} ${cy - 72} Q ${cx - 34} ${cy - 40} ${cx - 42} ${cy - 18} H ${cx - 6} Z`} fill="#e2574c" /><path d={`M ${cx - 6} ${cy - 72} Q ${cx - 34} ${cy - 40} ${cx - 42} ${cy - 18} H ${cx - 6} Z`} fill={Art.fill.shade} stroke="#ffb0a8" strokeWidth="1.5" /><rect x={cx - 3} y={cy - 84} width="5" height="76" rx="2" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1" /><path d={d} fill="#2456c9" /><path d={d} fill={Art.fill.shade} stroke="#a9c5ff" strokeWidth="2" /><path d={`M ${z.x + 3} ${cy - 2} H ${z.x + z.w - 3}`} stroke="#f1f5fd" strokeWidth="3" /><path d={`M ${z.x + 6} ${cy + 32} q 12 -6 24 0 t 24 0 t 24 0 t 24 0 t 24 0 t 24 0 t 24 0`} fill="none" stroke="#a9e2ff" strokeWidth="2" /></g>; }
      default: { const d = `M ${cx - 26} ${z.y + z.h} L ${cx - 17} ${z.y + 34} H ${cx + 17} L ${cx + 26} ${z.y + z.h} Z`; return <g><ellipse cx={cx} cy={z.y + z.h} rx="46" ry="11" fill="#5d6a80" stroke="#c3d0e8" strokeWidth="1.5" /><circle cx={cx} cy={z.y + 18} r="46" fill={Art.fill.glow} opacity="0.55" /><path d={d} fill="#eef2fa" />{[0.24, 0.62].map((f, i) => { const y = z.y + 34 + (z.h - 34) * f, a = 17 + 9 * f, b = 17 + 9 * (f + 0.17); return <path key={i} d={`M ${cx - a} ${y} H ${cx + a} L ${cx + b} ${y + (z.h - 34) * 0.17} H ${cx - b} Z`} fill="#d23a30" />; })}<path d={d} fill={Art.fill.cylinder} stroke="#fff" strokeWidth="1.5" /><rect x={cx - 23} y={z.y + 29} width="46" height="7" rx="2" fill="#3a4d70" stroke="#a9c0e8" strokeWidth="1.2" /><rect x={cx - 13} y={z.y + 9} width="26" height="20" fill="#fde68a" stroke="#fff8d8" strokeWidth="1.5" /><path d={`M ${cx - 5} ${z.y + 9} v 20 M ${cx + 5} ${z.y + 9} v 20`} stroke="#3a4d70" strokeWidth="1.8" /><path d={`M ${cx - 18} ${z.y + 10} Q ${cx} ${z.y - 14} ${cx + 18} ${z.y + 10} Z`} fill="#b3261e" stroke="#ffb0a8" strokeWidth="1.5" /></g>; }
    }
  };

  return (
    <Panel title="Into the Picture" caption="Drag each character into the picture to show the story.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerLeave={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="20" y={TEXT_Y} width={W - 40} height={TEXT_H} rx="12" fill="#1a2744" stroke="#8fb4e8" strokeWidth="1.5" />
        {sentences.map((s, i) => <text key={i} x={W / 2} y={TEXT_Y + 26 + i * 34} textAnchor="middle" dominantBaseline="central" fontSize="22" fill="#f1f5f9">{s.text}</text>)}
        {sea
          ? <g><Art.Defs /><clipPath id="harbour"><rect x="20" y={SY} width={W - 40} height={SH} rx="12" /></clipPath>
            <g clipPath="url(#harbour)"><rect x="20" y={SY} width={W - 40} height="92" fill="#10264a" />{[[60, 18], [130, 44], [210, 22], [300, 38], [360, 14], [520, 26], [630, 50]].map(([a, b]) => <circle key={a} cx={a} cy={SY + b} r="1.5" fill="#e8efff" />)}
              <path d={`M 20 ${SY + 92} V ${SY + 70} q 60 -24 130 -6 q 60 -20 120 8 q 80 -14 160 4 q 110 -26 230 -4 V ${SY + 92} Z`} fill="#152f55" stroke="#6f8ad8" strokeOpacity="0.7" strokeWidth="1.5" />
              <rect x="20" y={SY + 90} width={W - 40} height={SH - 90} fill="#0d4670" /><path d={`M 20 ${SY + 90} H ${W - 20}`} stroke="#8fd0ff" strokeWidth="2" />
              {Array.from({ length: 22 }, (_, k) => <path key={k} d={`M ${40 + (k * 137) % 590} ${SY + 112 + (k * 53) % 205} q 9 -6 18 0 t 18 0`} fill="none" stroke="#8fd0ff" strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />)}</g>
            <rect x="20" y={SY} width={W - 40} height={SH} rx="12" fill="none" stroke="#8fb4e8" strokeOpacity="0.7" strokeWidth="1.5" /></g>
          : <g><clipPath id="land"><rect x="20" y={SY} width={W - 40} height={SH} rx="12" /></clipPath><g transform={`translate(20 ${SY})`}><Art.Scene w={W - 40} h={SH} place="lawn" decor={false} life={false} /></g></g>}
        {things.map(t => {
          const z = dropZone(t), id = 'thing-' + t.k;
          const hitShape = t.k === 'stream'
            ? <path id={id} d={streamD(t)} stroke="transparent" strokeWidth={STREAM_W} fill="none" style={{ pointerEvents: 'none' }} />
            : OVAL[t.k]
              ? <ellipse id={id} cx={z.x + z.w / 2} cy={z.y + z.h / 2} rx={z.w / 2} ry={z.h / 2} fill="transparent" style={{ pointerEvents: 'none' }} />
              : <rect id={id} x={z.x} y={z.y} width={z.w} height={z.h} fill="transparent" style={{ pointerEvents: 'none' }} />;
          return <g key={t.k}>{art(t)}{hitShape}</g>;
        })}
        {who.map(w => {
          const on = !(drag && drag.w === w) && at(w);
          const p = drag && drag.w === w ? drag : on && SIT[on.k] ? { x: on.x, y: SY + on.y + SIT[on.k] } : pos[w];
          return <g key={w} onPointerDown={e => down(w, e)}>
            <circle style={{ cursor: 'grab' }} id={'who-' + w} cx={p.x} cy={p.y} r="30" fill="#0f172a" fillOpacity="0.55" stroke="#f8fafc" strokeWidth="2" />
            <Drawn lift x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="46" style={{ pointerEvents: 'none' }}>{cast[w]}</Drawn>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
