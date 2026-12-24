function Display({ params, lumina }) {
  // A room with places (animals, cups, a box, a basket) and a shelf of things. The child hears the steps once (the
  // lesson speaks the ask) and does them: drag a thing onto a place, tap the box to open or close it. A closed box
  // will not take a thing: it slides back to the shelf. Nothing on the page repeats or numbers the steps.
  // params.places: [{ id, kind: animal|cup|box|spot, pic, name, x, head, color, size }] (cup: color + size small|big;
  //   animal: head = [dx, dy] where a thing sits on its head).
  // params.items: [{ id, pic, name }] on the shelf in this order.
  // params.steps: the actions in order, as 'put:<item>:<place>' or 'open:<box>' (the key, for code only).
  const places = (Array.isArray(params.places) ? params.places : [
    { id: 'dog', kind: 'animal', pic: '🐕', name: 'dog', x: 220 },
    { id: 'cat', kind: 'animal', pic: '🐈', name: 'cat', x: 460 },
  ]).slice(0, 5);
  const items = (Array.isArray(params.items) ? params.items : [{ id: 'hat', pic: '🎩', name: 'hat' }]).slice(0, 5);
  const steps = Array.isArray(params.steps) ? params.steps : ['put:hat:dog'];
  const W = 680, H = 460, FLOOR = 260, SHELF_Y = 380;

  const [at, setAt] = useState(() => ({}));       // item id -> place id
  const [open, setOpen] = useState(() => ({}));   // box id -> true when open
  const [log, setLog] = useState(() => []);       // every change the child made, in order
  const [drag, setDrag] = useState(null);
  const [bump, setBump] = useState(null);         // a box that refused a thing, for a short shake
  const svgRef = useRef(null);
  const byPlace = id => places.find(p => p.id === id);
  const byItem = id => items.find(i => i.id === id);
  const goalMet = log.length === steps.length && log.every((a, i) => a === steps[i]);
  // Back at the start (every thing on the shelf, every box closed): the child starts the steps again, so the log clears.
  useEffect(() => {
    if (log.length && !Object.keys(at).length && !Object.values(open).some(Boolean)) setLog([]);
  }, [at, open, log]);

  const placeName = p => p.kind === 'cup' ? (p.size === 'big' ? 'big ' : 'small ') + (p.colorName || '') + ' cup' : p.name;
  const say = a => {
    const [verb, x, y] = a.split(':');
    if (verb === 'put') return 'put the ' + byItem(x).name + ' ' + (byPlace(y).kind === 'animal' ? 'on the ' : 'in the ') + placeName(byPlace(y));
    if (verb === 'take') return 'took the ' + byItem(x).name + ' back to the shelf';
    return (verb === 'open' ? 'opened the ' : 'closed the ') + placeName(byPlace(x));
  };

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      places: places.map(p => placeName(p) + (p.kind === 'box' ? (open[p.id] ? ' (open)' : ' (closed)') : '') + ': ' +
        (items.filter(i => at[i.id] === p.id).map(i => i.name).join(', ') || 'nothing')),
      onShelf: items.filter(i => !at[i.id]).map(i => i.name),
      doneSoFar: log.map(say),
    });
  }, [at, open, log, goalMet]);

  const slotW = 600 / places.length;
  const px = (p, i) => (typeof p.x === 'number' ? p.x : 40 + slotW * i + slotW / 2);
  const placeXY = p => ({ x: px(p, places.indexOf(p)), y: FLOOR });
  const shelfW = Math.min(110, 560 / items.length), sx0 = (W - items.length * shelfW) / 2;
  const itemXY = it => {
    const pid = at[it.id];
    if (!pid) { const k = items.indexOf(it); return { x: sx0 + k * shelfW + shelfW / 2, y: SHELF_Y }; }
    const p = byPlace(pid), c = placeXY(p);
    const here = items.filter(i => at[i.id] === pid), k = here.indexOf(it), off = (k - (here.length - 1) / 2) * 34;
    if (p.kind === 'animal') { const hd = Array.isArray(p.head) ? p.head : [-24, -110]; return { x: c.x + hd[0] + off, y: c.y + hd[1] }; }
    if (p.kind === 'cup') return { x: c.x + off, y: c.y - (p.size === 'big' ? 96 : 62) };
    if (p.kind === 'box') return { x: c.x + off, y: c.y - 70 };
    return { x: c.x + off, y: c.y - 70 };
  };

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const redo = (l, id) => l.length > 0 && l[l.length - 1].startsWith('put:' + id + ':');
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const pt = pointOf(e), id = drag.id;
    setDrag(null);
    if (drag.x === undefined) return;
    let best = null, bestD = 95;
    places.forEach(p => { const c = placeXY(p), d = Math.hypot(pt.x - c.x, pt.y - (c.y - 50)); if (d < bestD) { best = p; bestD = d; } });
    const from = at[id];
    if (best && best.kind === 'box' && !open[best.id]) { setBump(best.id); setTimeout(() => setBump(null), 400); return; }
    if (best) {
      if (from === best.id) return;
      setAt(a => ({ ...a, [id]: best.id }));
      // Moving the thing just put down again replaces that put (a misdrop or a change of mind), so the right picture counts.
      setLog(l => [...(redo(l, id) ? l.slice(0, -1) : l), 'put:' + id + ':' + best.id]);
    } else if (from && pt.y > SHELF_Y - 70) {
      setAt(a => { const n = { ...a }; delete n[id]; return n; });
      setLog(l => (redo(l, id) ? l.slice(0, -1) : [...l, 'take:' + id]));
    }
  };
  const toggleBox = p => {
    const now = !open[p.id];
    setOpen(o => ({ ...o, [p.id]: now }));
    setLog(l => [...l, (now ? 'open:' : 'close:') + p.id]);
  };

  // The front of a cup or an open chest, drawn again over what was put in it, so the thing sits inside.
  const front = p => {
    if (!items.some(i => at[i.id] === p.id && !(drag && drag.id === i.id))) return null;
    const c = placeXY(p), big = p.size === 'big', w = p.kind === 'box' ? 124 : big ? 96 : 62, h = p.kind === 'box' ? 80 : big ? 104 : 66;
    if (p.kind === 'cup') { const d = `M ${c.x - w / 2} ${c.y - h} Q ${c.x} ${c.y - h + 17} ${c.x + w / 2} ${c.y - h} L ${c.x + w * 0.36} ${c.y} L ${c.x - w * 0.36} ${c.y} Z`; return <g key={'f' + p.id} style={{ pointerEvents: 'none' }}><path d={d} fill={p.color || '#ef4444'} /><path d={d} fill={Art.fill.cylinder} stroke={Art.line(p.color || '#ef4444')} strokeWidth="2" strokeLinejoin="round" /></g>; }
    return p.kind === 'box' ? <g key={'f' + p.id} style={{ pointerEvents: 'none' }}>{chest(c)}</g> : null;
  };
  const chest = c => <g>
    <rect x={c.x - 62} y={c.y - 80} width="124" height="80" rx="5" fill="#9a6232" />
    {[1, 2, 3].map(k => <path key={k} d={`M ${c.x - 60} ${c.y - 80 + k * 20} h 120`} stroke="#5e3817" strokeWidth="2" />)}
    <rect x={c.x - 62} y={c.y - 80} width="124" height="80" rx="5" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="2" />
    {[-54, 44].map(d => <rect key={d} x={c.x + d} y={c.y - 80} width="10" height="80" fill="#7b4b22" stroke="#d99a5c" strokeWidth="1" />)}
  </g>;
  const place = (p, i) => {
    const c = placeXY(p);
    if (p.kind === 'cup') {
      const big = p.size === 'big', w = big ? 96 : 62, h = big ? 104 : 66;
      return <g key={p.id} id={'place-' + p.id}>
        <path d={`M ${c.x - w / 2} ${c.y - h} L ${c.x + w / 2} ${c.y - h} L ${c.x + w * 0.36} ${c.y} L ${c.x - w * 0.36} ${c.y} Z`}
          fill={p.color || '#ef4444'} />
        <path d={`M ${c.x - w / 2} ${c.y - h} L ${c.x + w / 2} ${c.y - h} L ${c.x + w * 0.36} ${c.y} L ${c.x - w * 0.36} ${c.y} Z`} fill={Art.fill.cylinder} stroke={Art.line(p.color || '#ef4444')} strokeWidth="2" strokeLinejoin="round" />
        <ellipse cx={c.x} cy={c.y - h} rx={w / 2} ry="8" fill={p.color || '#ef4444'} stroke={Art.line(p.color || '#ef4444')} strokeWidth="2" /><ellipse cx={c.x} cy={c.y - h + 1} rx={w / 2 - 5} ry="5" fill="#0b1224" opacity="0.7" />
      </g>;
    }
    if (p.kind === 'box') {
      const isOpen = !!open[p.id], shake = bump === p.id ? 6 : 0;
      return <g key={p.id} id={'place-' + p.id} onClick={() => toggleBox(p)} style={{ cursor: 'pointer' }} transform={`translate(${shake}, 0)`}>
        {isOpen && <g><path d={`M ${c.x - 62} ${c.y - 80} L ${c.x - 54} ${c.y - 140} H ${c.x + 54} L ${c.x + 62} ${c.y - 80} Z`} fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="2" strokeLinejoin="round" /><path d={`M ${c.x - 48} ${c.y - 132} H ${c.x + 48} L ${c.x + 53} ${c.y - 88} H ${c.x - 53} Z`} fill="#2a180b" opacity="0.55" />
          <ellipse cx={c.x} cy={c.y - 80} rx="60" ry="9" fill="#1c0f06" /></g>}
        {chest(c)}
        {!isOpen && <g><rect x={c.x - 68} y={c.y - 98} width="136" height="22" rx="6" fill="#b97a3f" /><rect x={c.x - 68} y={c.y - 98} width="136" height="22" rx="6" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="2" /><rect x={c.x - 9} y={c.y - 84} width="18" height="20" rx="4" fill={Art.fill.gold} stroke="#ffe59a" strokeWidth="1.5" /></g>}
      </g>;
    }
    return <g key={p.id} id={'place-' + p.id}>
      <Drawn x={c.x} y={c.y - 44} textAnchor="middle" dominantBaseline="middle" lift fontSize={p.kind === 'animal' ? 112 : 104}>{p.pic}</Drawn>
    </g>;
  };

  const thing = it => {
    const held = drag && drag.id === it.id && drag.x !== undefined;
    const p = held ? { x: drag.x, y: drag.y } : itemXY(it);
    const onShelf = !at[it.id] && !held, on = !onShelf && !held ? byPlace(at[it.id]) : null;
    // Where the drawing sits on its place: on the drawn animal's head, or out of the mouth of a cup or chest.
    const sit = !on ? [0, 0] : on.kind === 'box' ? [0, -24] : on.kind === 'cup' ? [0, -8] : on.kind === 'animal' ? ({ '🐈': [-14, 4], '🐕': [-28, 5], '🐖': [-32, 16], '🧸': [24, -34] }[on.pic] || [0, 0]) : [0, 0];
    return <g key={it.id} id={'item-' + it.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(it.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      {onShelf ? <rect x="-42" y="-42" width="84" height="84" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="2" /> : <circle r="30" fill="transparent" />}
      <Drawn x={sit[0]} y={3 + sit[1]} textAnchor="middle" dominantBaseline="middle" lift fontSize="56">{it.pic}</Drawn>
    </g>;
  };

  return (
    <Panel title="Listen and Do" caption={'Drag a thing onto a place.' + (places.some(p => p.kind === 'box') ? ' Tap the box to open it.' : '')}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="room" ground={218} window={{ x: 340, y: 20, w: 120, h: 78 }} decor={false} />
        {places.map((p, i) => <Art.Shadow key={'sh' + p.id} x={px(p, i)} y={FLOOR + 2} w={p.kind === 'cup' && p.size !== 'big' ? 74 : 124} h={7} />)}
        {places.map(place)}
        <rect x="16" y={SHELF_Y - 56} width={W - 32} height="112" rx="18" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {items.filter(i => !(drag && drag.id === i.id)).map(thing)}
        {places.map(front)}
        {drag ? thing(byItem(drag.id)) : null}
      </svg>
    </Panel>
  );
}
