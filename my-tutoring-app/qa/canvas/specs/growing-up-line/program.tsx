function Display({ params, lumina }) {
  // A line of photo places from long ago to now. Photos show one child, Sam, at different ages, each beside the same
  // height stick. The child drags photos onto the line in the order Sam grew. In an events problem the photos are
  // already on the line and the child hangs each event card under the photo from the time it happened.
  // params.photos: [{ id, h (how tall Sam is drawn, 40 to 120), prop (a picture beside Sam), helmet, name,
  //   at (a place number from 0 where this photo is fixed at the start) }]
  // params.events: [{ id, pic, name, with: <photo id> }] (with is never drawn or put in the scene).
  const photos = (Array.isArray(params.photos) ? params.photos : [{ id: 'a', h: 46, prop: '🍼', name: 'Sam as a baby' }, { id: 'b', h: 110, prop: '🎒', name: 'Sam with a school bag' }]).slice(0, 4);
  const events = (Array.isArray(params.events) ? params.events : []).slice(0, 4);
  const n = photos.length;
  const fixed = {}; photos.forEach(p => { if (Number.isInteger(p.at) && p.at >= 0 && p.at < n) fixed[p.at] = p.id; });

  const [photoAt, setPhotoAt] = useState(fixed); // place number -> photo id
  const [eventAt, setEventAt] = useState({});     // place number -> event id
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const byAge = [...photos].sort((a, b) => a.h - b.h).map(p => p.id);
  const goalMet = byAge.every((id, i) => photoAt[i] === id) && events.every(ev => { const i = Object.keys(eventAt).find(k => eventAt[k] === ev.id); return i !== undefined && photoAt[i] === ev.with; });
  const photoOf = id => photos.find(p => p.id === id), eventOf = id => events.find(e => e.id === id);
  const placeOf = (map, id) => { const k = Object.keys(map).find(i => map[i] === id); return k === undefined ? -1 : Number(k); };

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      line: Array.from({ length: n }, (_, i) => 'place ' + (i + 1) + ': ' + (photoAt[i] ? photoOf(photoAt[i]).name : 'empty') + (events.length ? '; card under it: ' + (eventAt[i] ? eventOf(eventAt[i]).name : 'none') : '')),
      onTray: [...photos.filter(p => placeOf(photoAt, p.id) < 0).map(p => p.name), ...events.filter(e => placeOf(eventAt, e.id) < 0).map(e => e.name)],
    });
  }, [photoAt, eventAt, goalMet]);

  const W = 680, PW = 140, PH = 150, GAP = 158, PY = 12, EY = PY + PH + 30, EH = 64, anyLoose = photos.some(p => fixed[p.at] !== p.id);
  const TY = events.length ? EY + EH + 18 : PY + PH + 40, TH = anyLoose ? PH + 20 : 88, H = TY + TH + 6;
  const sx = i => W / 2 + (i - (n - 1) / 2) * GAP;
  const loosePhotos = photos.filter(p => fixed[p.at] !== p.id);
  const trayX = (k, m) => W / 2 + (k - (m - 1) / 2) * (anyLoose ? GAP : 150);

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const i = Array.from({ length: n }, (_, k) => k).find(k => Math.abs(p.x - sx(k)) <= GAP / 2 && p.y >= PY - 8 && p.y <= (events.length ? EY + EH + 8 : PY + PH + 24));
    const move = (m, lock) => { const next = {}; Object.keys(m).forEach(k => { if (m[k] !== d.id) next[k] = m[k]; }); if (i !== undefined && !(lock && lock[i])) next[i] = d.id; return next; };
    if (d.kind === 'photo') setPhotoAt(m => move(m, fixed)); else setEventAt(m => move(m));
  };

  const sam = p => {
    const h = Math.max(40, Math.min(120, Number(p.h) || 60)), floor = PH / 2 - 14, top = floor - h, bw = 22 + h * 0.1, leg = Math.max(0, (h - 40) * 0.5); // a baby sits; a taller child has longer legs
    return <g style={{ pointerEvents: 'none' }}>
      <path d={`M -67 ${floor} H 67 V ${floor + 10} H -67 Z`} fill="#6b4425" /><path d={`M -67 ${floor} H 67`} stroke="#ffcf96" strokeWidth="1.5" />
      <rect x="-56" y={floor - 126} width="12" height="126" rx="2" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1.2" />
      {Array.from({ length: 9 }, (_, k) => <line key={k} x1="-56" y1={floor - k * 15.5} x2="-48" y2={floor - k * 15.5} stroke="#fff1d0" strokeWidth="2" />)}
      <ellipse cx="4" cy={floor + 1} rx={bw * 0.8} ry="3" fill="#000" opacity="0.45" />
      {leg < 12
        ? <g><path d={`M ${4 - bw / 2} ${floor - 3} Q ${4 - bw / 2 - 1} ${top + 26} 4 ${top + 25} Q ${4 + bw / 2 + 1} ${top + 26} ${4 + bw / 2} ${floor - 3} Q 4 ${floor + 2} ${4 - bw / 2} ${floor - 3} Z`} fill="#38a3e0" /><path d={`M ${4 - bw / 2} ${floor - 3} Q ${4 - bw / 2 - 1} ${top + 26} 4 ${top + 25} Q ${4 + bw / 2 + 1} ${top + 26} ${4 + bw / 2} ${floor - 3} Q 4 ${floor + 2} ${4 - bw / 2} ${floor - 3} Z`} fill={Art.fill.shade} stroke="#a5dcff" strokeWidth="1.2" />
          {[-1, 1].map(s => <g key={s}><ellipse cx={4 + s * 8} cy={floor - 4} rx="7" ry="4.5" fill="#f0b98d" stroke="#ffdcbc" strokeWidth="1" /><circle cx={4 + s * (bw / 2 + 1)} cy={top + 33} r="4" fill="#f0b98d" /></g>)}</g>
        : <g>
          {[-1, 1].map(s => <g key={s}><path d={`M ${4 + s * bw * 0.22} ${floor - leg - 2} V ${floor - 5}`} stroke="#33538f" strokeWidth={bw * 0.36} /><path d={`M ${4 + s * bw * 0.22 - bw * 0.1} ${floor - leg} V ${floor - 6}`} stroke="#86a8ea" strokeWidth="1.5" /><path d={`M ${4 + s * bw * 0.22 - bw * 0.2 - (s < 0 ? 4 : 0)} ${floor} v -3 q 0 -5 6 -5 h ${bw * 0.4 - 6} q 4 1 4 5 v 3 z`} fill="#e8edf6" stroke="#fff" strokeWidth="0.8" /></g>)}
          {[-1, 1].map(s => <g key={'a' + s}><path d={`M ${4 + s * bw * 0.4} ${top + 32} L ${4 + s * (bw * 0.62)} ${top + 26 + (h - 26 - leg) * 0.85}`} stroke="#2f8fc9" strokeWidth={bw * 0.24} strokeLinecap="round" /><circle cx={4 + s * (bw * 0.64)} cy={top + 29 + (h - 26 - leg) * 0.9} r={bw * 0.13} fill="#f0b98d" /></g>)}
          <rect x={4 - bw * 0.42} y={top + 26} width={bw * 0.84} height={h - 26 - leg + 3} rx="6" fill="#38a3e0" /><rect x={4 - bw * 0.42} y={top + 26} width={bw * 0.84} height={h - 26 - leg + 3} rx="6" fill={Art.fill.shade} stroke="#a5dcff" strokeWidth="1.2" /></g>}
      <circle cx="-10.5" cy={top + 16} r="3" fill="#e0a477" /><circle cx="18.5" cy={top + 16} r="3" fill="#e0a477" />
      <circle cx="4" cy={top + 15} r="14.5" fill="#f0b98d" /><circle cx="4" cy={top + 15} r="14.5" fill={Art.fill.shade} stroke="#ffdcbc" strokeWidth="1" />
      {p.helmet
        ? <g><path d={`M -13 ${top + 11} Q -12 ${top - 3} 4 ${top - 3} Q 20 ${top - 3} 21 ${top + 11} Q 4 ${top + 5} -13 ${top + 11} Z`} fill="#dc2626" /><path d={`M -13 ${top + 11} Q -12 ${top - 3} 4 ${top - 3} Q 20 ${top - 3} 21 ${top + 11} Q 4 ${top + 5} -13 ${top + 11} Z`} fill={Art.fill.sheen} stroke="#ffb0a8" strokeWidth="1.2" /><path d={`M 0 ${top - 1} v 6 M 8 ${top - 1} v 6`} stroke="#7f1212" strokeWidth="2.5" strokeLinecap="round" /><path d={`M -10 ${top + 11} L 1 ${top + 29} M 18 ${top + 11} L 7 ${top + 29}`} stroke="#334155" strokeWidth="1.3" /></g>
        : leg < 12
          ? <path d={`M 2 ${top + 4} q -3 -5 2 -5 q 5 1 2 5`} fill="none" stroke="#7a4522" strokeWidth="2.2" strokeLinecap="round" />
          : <path d={`M -11 ${top + 13} Q -12 ${top - 1} 4 ${top - 1} Q 20 ${top - 1} 19 ${top + 13} Q 15 ${top + 6} 8 ${top + 7} Q -4 ${top + 9} -11 ${top + 13} Z`} fill="#7a4522" stroke="#c98a55" strokeWidth="1.2" />}
      <circle cx="-1" cy={top + 15} r="2" fill="#23150c" /><circle cx="9" cy={top + 15} r="2" fill="#23150c" /><circle cx="-0.4" cy={top + 14.3} r="0.7" fill="#fff" /><circle cx="9.6" cy={top + 14.3} r="0.7" fill="#fff" />
      <path d={`M -1 ${top + 21} q 5 4 10 0`} fill="none" stroke="#8a3b2a" strokeWidth="1.8" strokeLinecap="round" />
      {p.prop && <Drawn lift x="43" y={floor - 18} textAnchor="middle" dominantBaseline="middle" fontSize="36">{p.prop}</Drawn>}
    </g>;
  };
  const place = i => <g key={i}>
    <rect id={'pslot-' + (i + 1)} x={sx(i) - PW / 2} y={PY} width={PW} height={PH} rx="14" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2.5" strokeDasharray="8 6" />
    {events.length > 0 && <rect id={'eslot-' + (i + 1)} x={sx(i) - PW / 2} y={EY} width={PW} height={EH} rx="12" fill="#0f172a" stroke="#fde68a" strokeWidth="2.5" strokeDasharray="7 6" />}
  </g>;
  const photo = (p, k) => {
    const held = drag && drag.kind === 'photo' && drag.id === p.id, at = placeOf(photoAt, p.id), lock = fixed[p.at] === p.id;
    const c = held ? drag : at >= 0 ? { x: sx(at), y: PY + PH / 2 } : { x: trayX(k, loosePhotos.length), y: TY + 10 + PH / 2 };
    return <g key={p.id} id={'photo-' + p.id} transform={`translate(${c.x}, ${c.y})`} style={lock ? undefined : { cursor: 'grab', touchAction: 'none' }}
      onPointerDown={lock ? undefined : e => grab({ kind: 'photo', id: p.id }, e)} onPointerUp={lock ? undefined : onUp} onPointerCancel={() => setDrag(null)}>
      <rect x={-PW / 2} y={-PH / 2} width={PW} height={PH} rx="14" fill="#142b52" stroke={lock ? '#475569' : '#94a3b8'} strokeWidth="2.5" />
      {sam(p)}
    </g>;
  };
  const eventCard = (ev, k) => {
    const held = drag && drag.kind === 'event' && drag.id === ev.id, at = placeOf(eventAt, ev.id);
    const c = held ? drag : at >= 0 ? { x: sx(at), y: EY + EH / 2 } : { x: trayX(k, events.length), y: TY + TH / 2 };
    return <g key={ev.id} id={'event-' + ev.id} transform={`translate(${c.x}, ${c.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab({ kind: 'event', id: ev.id }, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x="-56" y="-28" width="112" height="56" rx="12" fill="#1e293b" stroke="#ca8a04" strokeWidth="2" />
      <Drawn y="2" textAnchor="middle" dominantBaseline="middle" lift fontSize="46">{ev.pic}</Drawn>
    </g>;
  };
  const top = (list, key) => list.map((x, k) => [x, k]).sort((a, b) => (drag && drag.kind === key && drag.id === a[0].id ? 1 : drag && drag.kind === key && drag.id === b[0].id ? -1 : 0));
  const AY = PY + PH + 14;

  return (
    <Panel title="Growing Up" caption={events.length ? 'Drag a card under a photo. Drag it back to the tray to take it off.' : 'Drag a photo onto the line. Drag it back to the tray to take it off.'}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" /><Art.Defs />
        <path d={`M ${sx(0) - PW / 2} ${AY} H ${sx(n - 1) + PW / 2} m -9 -7 l 9 7 l -9 7`} fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <rect x="16" y={TY} width={W - 32} height={TH} rx="14" fill="#111c33" stroke="#475569" strokeWidth="2" />
        {Array.from({ length: n }, (_, i) => place(i))}
        {photos.filter(p => fixed[p.at] === p.id).map(p => photo(p, 0))}
        {top(loosePhotos, 'photo').map(([p, k]) => photo(p, k))}
        {top(events, 'event').map(([ev, k]) => eventCard(ev, k))}
      </svg>
    </Panel>
  );
}
