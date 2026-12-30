// Lead a class out of the school in a fire drill (K safety). Rooms are pictures joined by halls. A tap on the next room walks
// the class there and leaves footsteps; a tap on a room they came through takes them back to it.
// params.spots: 4 to 8 of { id, x, y, say, pics, bg, exit, smoke, bad }: x, y the middle of a 124 by 100 room in a 680 by 430
//   picture; pics as [[emoji or ':drawing', x, y, size], ...] in the room; exit hangs an EXIT sign on it; smoke fills it with
//   smoke; bad is a room a class must not go through in a fire.
// params.halls: pairs of spot ids. params.start, params.end: spot ids.
// Goal: the class is at the end, and never went through a bad room. Nothing marks a wrong way.
function Display({ params, lumina }) {
  const spots = (Array.isArray(params.spots) ? params.spots : [{ id: 'a', x: 120, y: 200, say: 'the classroom', pics: [] }, { id: 'b', x: 520, y: 200, say: 'the tree', pics: [] }]).slice(0, 8);
  const halls = Array.isArray(params.halls) ? params.halls : [['a', 'b']], start = params.start || spots[0].id, end = params.end || spots[spots.length - 1].id;
  const by = id => spots.find(s => s.id === id) || spots[0], joined = (a, b) => halls.some(h => (h[0] === a && h[1] === b) || (h[0] === b && h[1] === a));
  const W = 680, H = 430, RW = 124, RH = 100, [path, setPath] = useState([start]), here = path[path.length - 1];
  const met = here === end && !path.some(id => by(id).bad);
  useEffect(() => { lumina.goal(met); lumina.scene({ alarm: 'the smoke alarm is beeping', classIsAt: by(here).say, wayWalked: path.map(id => by(id).say), rooms: spots.map(s => s.say + (s.exit ? ', with an EXIT sign' : '') + (s.smoke ? ', full of smoke' : '')) }); }, [path, met]);
  const tap = s => { lumina.say(s.say); const k = path.indexOf(s.id); if (k >= 0) { if (k < path.length - 1) { playSound('pop'); setPath(path.slice(0, k + 1)); } } else if (joined(here, s.id)) { playSound('pop'); setPath([...path, s.id]); } };
  const pic = ([e, x, y, s], k) => (String(e)[0] === ':' ? <Drawn key={k} lift thing={e.slice(1)} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s} /> : <Drawn key={k} lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s}>{e}</Drawn>);
  const G = { room: ['#334e7a', '#8a5a34'], grass: ['#2b86d1', '#3f8f4a'], street: ['#2b86d1', '#4b5563'], hall: ['#3b4f74', '#5b6b86'] };
  const steps = path.slice(1).flatMap((id, i) => { const a = by(path[i]), b = by(id), n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 22)); return Array.from({ length: n - 1 }, (_, k) => { const t = (k + 1) / n, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, o = k % 2 ? 6 : -6; return { x: a.x + dx * t - (dy / L) * o, y: a.y + dy * t + (dx / L) * o, r: (Math.atan2(dy, dx) * 180) / Math.PI }; }); });
  const me = by(here);
  return (
    <Panel title="Fire Drill" caption="Tap the next room to walk there. Tap a room you came from to go back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {halls.map((h, k) => { const a = by(h[0]), b = by(h[1]); return <g key={k}><path d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} stroke="#64748b" strokeWidth="42" /><path d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} stroke="#334155" strokeWidth="37" /></g>; })}
        {steps.map((s, k) => <ellipse key={k} cx={s.x} cy={s.y} rx="6" ry="3.6" transform={`rotate(${s.r} ${s.x} ${s.y})`} fill="#fde68a" />)}
        {spots.map(s => { const g = G[s.bg] || G.hall, on = here === s.id; return <g key={s.id} id={'go-' + s.id} onClick={() => tap(s)} transform={`translate(${s.x - RW / 2}, ${s.y - RH / 2})`} style={{ cursor: 'pointer' }}>
          <clipPath id={'rc-' + s.id}><rect width={RW} height={RH} rx="12" /></clipPath>
          <g clipPath={`url(#rc-${s.id})`}><rect width={RW} height={RH} fill={g[0]} /><rect y={RH * 0.66} width={RW} height={RH * 0.34} fill={g[1]} /><rect width={RW} height={RH} fill={Art.fill.shade} opacity="0.5" />{(s.pics || []).map(pic)}
            {s.smoke && <g>{[['#6b7280', 0, 0], ['#9ca3af', -4, -7]].map(([c, dx, dy], j) => <g key={j} fill={c} opacity={j ? 0.75 : 0.95}>{[[10, 70, 22], [34, 58, 24], [62, 64, 26], [92, 56, 26], [118, 68, 22], [22, 34, 22], [52, 26, 26], [86, 24, 26], [112, 34, 20], [60, 44, 24]].map(([x, y, r], k) => <circle key={k} cx={x + dx} cy={y + dy} r={r - j * 7} />)}</g>)}</g>}</g>
          <rect width={RW} height={RH} rx="12" fill="none" stroke={on ? '#f8fafc' : '#94a3b8'} strokeWidth={on ? 4 : 2} />
          {s.exit && <Drawn lift thing="exit-sign" x={RW / 2} y={-6} textAnchor="middle" dominantBaseline="middle" fontSize="50" />}
        </g>; })}
        <g transform={`translate(${me.x}, ${me.y + 18})`} style={{ pointerEvents: 'none' }}>{[[':girl-standing', -34], [':boy-standing', 0], [':child-standing', 34]].map(([t, x], k) => <Drawn key={k} lift thing={t.slice(1)} x={x} y={k === 1 ? 6 : 0} textAnchor="middle" dominantBaseline="middle" fontSize="54" />)}</g>
      </svg>
    </Panel>
  );
}
