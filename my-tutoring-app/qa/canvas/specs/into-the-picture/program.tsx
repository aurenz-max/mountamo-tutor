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
      case 'meadow': return <g>{<ellipse cx={cx} cy={cy} rx={z.w / 2} ry={z.h / 2} fill="#4d7c0f" />}{[-60, -20, 25, 60].map((d, i) => <text key={i} x={cx + d} y={cy + (i % 2 ? 10 : -8)} textAnchor="middle" fontSize="18">🌼</text>)}</g>;
      case 'stream': return <g><path d={streamD(t)} stroke="#0ea5e9" strokeWidth="44" fill="none" opacity="0.85" />{[0, 1, 2].map(i => <path key={i} d={`M${cx - 6 + (i % 2 ? 14 : -6)} ${z.y + 50 + i * 90} l8 14 l8 -14`} stroke="#e0f2fe" strokeWidth="3" fill="none" />)}</g>;
      case 'pond': return <g><ellipse cx={cx} cy={cy} rx={z.w / 2} ry={z.h / 2} fill="#0369a1" stroke="#7dd3fc" strokeWidth="2" /><ellipse cx={cx - 30} cy={cy - 6} rx="18" ry="5" fill="#16a34a" /></g>;
      case 'log': return <g><rect x={z.x + 10} y={z.y + 8} width={z.w - 20} height={z.h - 16} rx="24" fill="#92400e" stroke="#451a03" strokeWidth="2" /><ellipse cx={z.x + 18} cy={cy} rx="16" ry={z.h / 2 - 8} fill="#451a03" /><ellipse cx={z.x + 18} cy={cy} rx="10" ry={z.h / 2 - 14} fill="#0c0a09" /></g>;
      case 'burrow': return <g><path d={`M${cx - 50} ${z.y + 6} q20 -10 50 -6 q30 -4 50 6`} stroke="#78350f" strokeWidth="7" fill="none" /><path d={`M${cx - 30} ${z.y} q-6 20 -24 30 M${cx + 30} ${z.y} q6 20 24 30`} stroke="#78350f" strokeWidth="5" fill="none" /><ellipse cx={cx} cy={cy + 10} rx="40" ry="24" fill="#0c0a09" stroke="#78350f" strokeWidth="3" /></g>;
      case 'thicket': return <g>{[[-45, 10], [0, -15], [45, 10], [-20, 25], [25, 25]].map(([dx, dy], i) => <circle key={i} cx={cx + dx} cy={cy + dy} r="34" fill={i % 2 ? '#166534' : '#14532d'} stroke="#052e16" strokeWidth="2" />)}{[[-30, 0], [20, -10], [10, 25]].map(([dx, dy], i) => <circle key={'b' + i} cx={cx + dx} cy={cy + dy} r="4" fill="#dc2626" />)}</g>;
      case 'cave': return <g><path d={`M${z.x} ${z.y + z.h} q10 -${z.h} ${z.w / 2} -${z.h} q${z.w / 2 - 10} 0 ${z.w / 2} ${z.h} z`} fill="#57534e" stroke="#292524" strokeWidth="2" /><path d={`M${cx - 34} ${z.y + z.h} q0 -60 34 -60 q34 0 34 60 z`} fill="#0c0a09" /></g>;
      case 'tree': return <g><rect x={cx - 14} y={cy - 10} width="28" height="85" fill="#78350f" /><circle cx={cx} cy={cy - 40} r="56" fill="#15803d" stroke="#14532d" strokeWidth="2" /></g>;
      case 'dock': return <g>{[0, 1, 2, 3].map(i => <rect key={i} x={z.x + 14 + i * 60} y={cy - 6} width="10" height="50" fill="#57534e" />)}<rect x={z.x} y={cy - 22} width={z.w} height="20" fill="#a16207" stroke="#713f12" strokeWidth="2" />{[1, 2, 3, 4, 5].map(i => <path key={'p' + i} d={`M${z.x + i * 38} ${cy - 22} v20`} stroke="#713f12" strokeWidth="2" />)}</g>;
      case 'buoy': return <g><path d={`M${cx - 22} ${cy + 20} l8 -46 h28 l8 46 z`} fill="#dc2626" /><rect x={cx - 17} y={cy - 6} width="34" height="10" fill="#f8fafc" /><rect x={cx - 4} y={cy - 42} width="8" height="16" fill="#334155" /></g>;
      case 'barn': return <g><path d={`M${cx - 38} ${cy - 8} L${cx} ${cy - 40} L${cx + 38} ${cy - 8} z`} fill="#7f1d1d" stroke="#450a0a" strokeWidth="2" /><rect x={cx - 32} y={cy - 8} width="64" height="42" fill="#b91c1c" stroke="#450a0a" strokeWidth="2" /><rect x={cx - 12} y={cy + 10} width="24" height="24" fill="#f8fafc" /><path d={`M${cx - 12} ${cy + 10} l24 24 M${cx + 12} ${cy + 10} l-24 24`} stroke="#b91c1c" strokeWidth="3" /></g>;
      case 'boat': return <g><path d={`M${z.x} ${cy - 10} h${z.w} l-24 40 h${-(z.w - 48)} z`} fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="2" /><rect x={cx - 3} y={cy - 80} width="6" height="70" fill="#e2e8f0" /><path d={`M${cx + 4} ${cy - 78} l50 62 h-50 z`} fill="#f8fafc" /></g>;
      default: return <g><rect x={cx - 22} y={z.y + 30} width="44" height={z.h - 30} fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" /><rect x={cx - 22} y={z.y + 70} width="44" height="16" fill="#dc2626" /><path d={`M${cx - 28} ${z.y + 30} h56 l-8 -24 h-40 z`} fill="#334155" /><circle cx={cx} cy={z.y + 16} r="8" fill="#fde047" /></g>;
    }
  };

  return (
    <Panel title="Into the Picture" caption="Drag each character into the picture to show the story.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerLeave={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="20" y={TEXT_Y} width={W - 40} height={TEXT_H} rx="12" fill="#f8fafc" />
        {sentences.map((s, i) => <text key={i} x={W / 2} y={TEXT_Y + 26 + i * 34} textAnchor="middle" dominantBaseline="central" fontSize="22" fill="#0f172a">{s.text}</text>)}
        <rect x="20" y={SY} width={W - 40} height={SH} rx="12" fill={sea ? '#0c4a6e' : '#365314'} />
        {sea && <rect x="20" y={SY} width={W - 40} height="90" rx="12" fill="#7dd3fc" opacity="0.35" />}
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
            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="38" style={{ pointerEvents: 'none' }}>{cast[w]}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
