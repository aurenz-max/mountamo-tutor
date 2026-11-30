function Display({ params, lumina }) {
  // Read it, make it: a printed sentence above a room. The room holds things that stay put (a mat, a map, a tub, a box).
  // A tray holds things whose names are spelled almost alike (cat, cap, bat). The child reads the sentence and drags
  // things into the room to make it true; where a thing is dropped decides how it sits: inside a tub or box is in, above
  // a thing is on, just beside it on the floor is by. Dragging a thing back to the tray takes it out.
  // params.sentences: [{ thing, rel: 'in'|'on'|'by', target }] the printed sentences say (read by the goal only).
  // params.text: the printed sentences. params.targets: [{ k, kind: 'flat'|'box', x, w, name }] the room's things.
  // params.things: [{ k, e, name, size }] the tray. Nothing shows whether the room matches: the lesson's Check does that.
  const text = String(params.text || 'The cat is on the mat.');
  const sentences = Array.isArray(params.sentences) && params.sentences.length ? params.sentences : [{ thing: 'cat', rel: 'on', target: 'mat' }];
  const targets = Array.isArray(params.targets) && params.targets.length ? params.targets : [{ k: 'mat', kind: 'flat', x: 260, w: 160, name: 'mat' }];
  const things = (Array.isArray(params.things) && params.things.length ? params.things : [{ k: 'cat', e: '🐱', name: 'cat' }, { k: 'bat', e: '🦇', name: 'bat' }]).slice(0, 5);

  const W = 680, TEXT_Y = 16, TEXT_H = 64;
  const ROOM_Y = TEXT_Y + TEXT_H + 14, ROOM_H = 250, FLOOR = ROOM_Y + ROOM_H - 30;
  const TRAY_Y = ROOM_Y + ROOM_H + 18, TRAY_H = 110;
  const H = TRAY_Y + TRAY_H + 14;
  // Flat things lie on the floor: a map is an unfolded paper sheet (tall), a mat is a low rug. The whole drawn shape is the 'on' area.
  const flatH = t => (t.k === 'map' ? 46 : 24);
  const box = t => (t.kind === 'box' ? { x: t.x, y: FLOOR - 90, w: t.w, h: 90 } : { x: t.x, y: FLOOR - flatH(t), w: t.w, h: flatH(t) });
  const BOX_TOP = 22; // the top band of a box or tub face counts as on; lower down is in

  const [placed, setPlaced] = useState({}); // thing -> { x, y } centre in the room
  const [drag, setDrag] = useState(null); // { k, x, y }
  const svgRef = useRef(null);
  const dragRef = useRef(null);

  const sizeOf = t => Number(t.size) || 1;
  const relTo = (p, t) => {
    if (!p) return null;
    const b = box(t);
    const inX = p.x >= b.x - 6 && p.x <= b.x + b.w + 6;
    if (t.kind === 'box' && inX && p.y >= b.y + BOX_TOP && p.y <= b.y + b.h) return 'in';
    if (inX && p.y < b.y + (t.kind === 'flat' ? b.h : BOX_TOP) && p.y > b.y - 80) return 'on';
    const side = Math.min(Math.abs(p.x - b.x), Math.abs(p.x - (b.x + b.w)));
    if (!inX && side < 80 && p.y > b.y - 40) return 'by';
    return null;
  };
  const relations = k => targets.map(t => ({ t, rel: relTo(placed[k], t) })).filter(r => r.rel);
  const named = new Set(sentences.map(s => s.thing));
  const goalMet = sentences.every(s => relTo(placed[s.thing], targets.find(t => t.k === s.target) || targets[0]) === s.rel)
    && things.every(t => named.has(t.k) || !placed[t.k]);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      sentence: text,
      room: targets.map(t => t.name).join(', '),
      placed: things.filter(t => placed[t.k]).map(t => { const r = relations(t.k); return `${t.name}${r.length ? ' ' + r.map(x => `${x.rel} the ${x.t.name}`).join(' and ') : ' on the floor'}`; }).join('; ') || 'nothing yet',
      inTheTray: things.filter(t => !placed[t.k]).map(t => t.name).join(', ') || 'nothing',
    });
  }, [placed, goalMet]);

  // Where a dropped thing comes to rest: in sits low inside, on sits on top, by sits on the floor beside.
  const settle = (k, p) => {
    if (p.y > ROOM_Y + ROOM_H) return null;
    for (const t of targets) {
      const r = relTo(p, t), b = box(t);
      if (r === 'in') return { x: Math.max(b.x + 30, Math.min(b.x + b.w - 30, p.x)), y: b.y + b.h - 34 };
      if (r === 'on') return { x: Math.max(b.x + 20, Math.min(b.x + b.w - 20, p.x)), y: b.y - 28 * sizeOf(things.find(x => x.k === k) || {}) + 2 };
    }
    return { x: Math.max(40, Math.min(W - 40, p.x)), y: FLOOR - 28 };
  };
  const down = (k, e) => { e.stopPropagation(); const p = svgPoint(svgRef.current, e); dragRef.current = { k }; setDrag({ k, x: p.x, y: p.y }); };
  const move = e => { if (!dragRef.current) return; const p = svgPoint(svgRef.current, e); setDrag({ k: dragRef.current.k, x: p.x, y: p.y }); };
  const up = e => {
    const d = dragRef.current; if (!d) return; dragRef.current = null;
    const p = svgPoint(svgRef.current, e);
    const at = settle(d.k, p);
    setPlaced(P => { const Q = { ...P }; if (at) Q[d.k] = at; else delete Q[d.k]; return Q; });
    setDrag(null);
  };

  const tray = things.filter(t => !placed[t.k] && !(drag && drag.k === t.k));
  const trayX = j => W / 2 + (j - (tray.length - 1) / 2) * 116;
  const glyph = (t, x, y, id) => <g key={t.k + (id ? '' : '-d')} onPointerDown={id ? e => down(t.k, e) : undefined}>
    <circle cx={x} cy={y} r={32 * sizeOf(t)} fill="#e2e8f0" opacity="0.45" style={{ pointerEvents: 'none' }} />
    {id && <rect style={{ cursor: 'grab' }} id={id} x={x - 44} y={y - 44} width="88" height="88" rx="12" fill="transparent" />}
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={50 * sizeOf(t)} style={{ pointerEvents: 'none' }}>{t.e}</text>
  </g>;
  const drawTarget = t => {
    const b = box(t);
    if (t.kind === 'box' && t.k === 'tub') return <g key={t.k}>
      <path d={`M${b.x} ${b.y} h${b.w} v${b.h - 20} q0 20 -20 20 h${-(b.w - 40)} q-20 0 -20 -20 z`} fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
      <rect x={b.x + 8} y={b.y + 8} width={b.w - 16} height={b.h - 26} rx="10" fill="#7dd3fc" opacity="0.35" />
      <rect id={'tgt-' + t.k} x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />
    </g>;
    if (t.kind === 'box') return <g key={t.k}>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#a16207" stroke="#fbbf24" strokeWidth="2" />
      <rect x={b.x + 8} y={b.y + 8} width={b.w - 16} height={b.h - 16} fill="#713f12" />
      <path d={`M${b.x} ${b.y} l-14 -18 M${b.x + b.w} ${b.y} l14 -18`} stroke="#fbbf24" strokeWidth="3" />
      <rect id={'tgt-' + t.k} x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />
    </g>;
    if (t.k === 'map') {
      // An unfolded paper map: three panels with fold lines, a winding road and a big red X.
      const f1 = b.x + b.w / 3, f2 = b.x + 2 * b.w / 3;
      return <g key={t.k}>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
        <rect x={f1} y={b.y + 1} width={b.w / 3} height={b.h - 2} fill="#fde68a" opacity="0.6" />
        <path d={`M${f1} ${b.y} v${b.h} M${f2} ${b.y} v${b.h}`} stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={`M${b.x + 8} ${b.y + b.h - 10} C${b.x + 40} ${b.y + 8} ${b.x + 80} ${b.y + b.h - 4} ${b.x + 110} ${b.y + 20} S${b.x + b.w - 40} ${b.y + 10} ${b.x + b.w - 34} ${b.y + 22}`} stroke="#78716c" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d={`M${b.x + 14} ${b.y + 8} l10 0 M${b.x + 22} ${b.y + 14} l8 0`} stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
        <path d={`M${b.x + b.w - 30} ${b.y + 12} l16 16 m0 -16 l-16 16`} stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
        <rect id={'tgt-' + t.k} x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />
      </g>;
    }
    // A rug: a red mat with a stripe border and fringe at both ends.
    const fringe = [];
    for (let i = 0; i < 6; i++) { const fy = b.y + 3 + i * (b.h - 6) / 5; fringe.push(`M${b.x} ${fy} h-9 M${b.x + b.w} ${fy} h9`); }
    return <g key={t.k}>
      <path d={fringe.join(' ')} stroke="#fda4af" strokeWidth="2" strokeLinecap="round" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="3" fill="#be123c" stroke="#fda4af" strokeWidth="2" />
      <rect x={b.x + 6} y={b.y + 5} width={b.w - 12} height={b.h - 10} rx="2" fill="none" stroke="#fda4af" strokeWidth="2" strokeDasharray="8 5" />
      <rect id={'tgt-' + t.k} x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" />
    </g>;
  };

  return (
    <Panel title="Read It, Make It" caption="Drag things into the room. Drag a thing back to the tray to take it out.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerLeave={up} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="20" y={TEXT_Y} width={W - 40} height={TEXT_H} rx="12" fill="#f8fafc" />
        <text x={W / 2} y={TEXT_Y + TEXT_H / 2 + 2} textAnchor="middle" dominantBaseline="central" fontSize={text.length > 34 ? 26 : 34} fill="#0f172a" fontFamily="Arial, sans-serif">{text}</text>
        <rect x="20" y={ROOM_Y} width={W - 40} height={ROOM_H} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <rect x="20" y={FLOOR} width={W - 40} height={ROOM_Y + ROOM_H - FLOOR} fill="#334155" />
        {targets.map(drawTarget)}
        {things.filter(t => placed[t.k] && !(drag && drag.k === t.k)).map(t => glyph(t, placed[t.k].x, placed[t.k].y, 'thing-' + t.k))}
        <rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {tray.map((t, j) => glyph(t, trayX(j), TRAY_Y + TRAY_H / 2, 'thing-' + t.k))}
        {drag && (() => { const t = things.find(x => x.k === drag.k); return t ? glyph(t, drag.x, drag.y, null) : null; })()}
      </svg>
    </Panel>
  );
}
