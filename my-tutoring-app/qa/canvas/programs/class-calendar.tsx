// The class calendar (K math, time). One month, or some weeks of it, with the days of the week over the columns.
// params.first: the weekday of the 1st (0 Sunday to 6 Saturday). params.days: days in the month.
// params.from, params.to: the first and last date drawn (whole weeks look best). params.mode:
//   'today': the days that are over are crossed out up to params.over; the child puts the sun on
//     today, the next one, and the star on the name of that day.
//   'ahead': the frog stands on params.start; the child puts the lily pad params.count days ahead,
//     and the frog hops to the pad one day at a time, wherever the pad is, so the child can count the hops.
//   'mark': params.events [{ id, pic, name, day }] go on their dates. params.marks: dates that already hold a picture.
//   'sleeps': two marked days (params.marks); every day has its night, a moon between it and the next day; the child
//     taps each night they sleep between the two and puts how many (from params.cards) in the box.
// Goal: the sun and star, the pad, every picture, or the right moons and number are in place. Never shown.
function Display({ params, lumina }) {
  const first = Number(params.first) || 0, days = Number(params.days) || 30, mode = params.mode || 'today';
  const from = Number(params.from) || 1, to = Number(params.to) || days, over = Number(params.over) || 0;
  const start = Number(params.start) || 0, count = Number(params.count) || 0;
  const events = (Array.isArray(params.events) ? params.events : []).slice(0, 4), marks = Array.isArray(params.marks) ? params.marks : [];
  const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const colOf = d => (first + d - 1) % 7, rowRaw = d => Math.floor((first + d - 1) / 7), top = rowRaw(from), rowOf = d => rowRaw(d) - top, rowsN = rowOf(to) + 1;
  const tray = true, cards = (Array.isArray(params.cards) ? params.cards : []).map(Number).slice(0, 5);
  const W = 680, CW = 92, CH = rowsN > 3 ? 74 : 92, GX = 18, GY = 48, H = GY + rowsN * CH + (tray ? 108 : 16);
  const list = Array.from({ length: to - from + 1 }, (_, k) => from + k);
  const svgRef = useRef(null);
  const zones = {};
  if (mode !== 'sleeps') list.forEach(d => { zones['day-' + d] = { x: GX + colOf(d) * CW, y: GY + rowOf(d) * CH, w: CW, h: CH }; });
  if (mode === 'today') NAMES.forEach((_, k) => { zones['name-' + (k + 1)] = { x: GX + k * CW, y: 0, w: CW, h: 48 }; });
  if (mode === 'sleeps') zones['how-many'] = { x: W - 146, y: H - 96, w: 112, h: 86 };
  const dd = useDragDrop({ svgRef, zones, reach: 14, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const [frog, setFrog] = useState(start), [trail, setTrail] = useState([]), [hops, setHops] = useState(0);
  const [moons, setMoons] = useState([]);
  const things = mode === 'today' ? [{ id: 'sun', pic: '🌞', name: 'the today sun', day: over + 1 }, { id: 'star', pic: '⭐', name: 'the star', day: over + 1 }] : mode === 'ahead' ? [{ id: 'pad', pic: '🪷', name: 'the lily pad', day: start + count }] : mode === 'mark' ? events : [];
  const [a, b] = marks.map(m => m.day);
  const name = d => NAMES[colOf(d)] + ' the ' + d;
  const onDay = id => (dd.at[id] && dd.at[id].startsWith('day-') ? Number(dd.at[id].slice(4)) : null), pad = onDay('pad');
  const card = mode === 'sleeps' ? dd.inZone('how-many').map(x => cards[Number(x.slice(5)) - 1])[0] : null;
  const met = mode === 'ahead' ? pad === start + count
    : mode === 'sleeps' ? moons.length === b - a && moons.every(d => d >= a && d < b) && card === b - a
      : things.every(t => dd.at[t.id] === (t.id === 'star' ? 'name-' + (colOf(t.day) + 1) : 'day-' + t.day));
  // The frog goes home when the pad moves, then hops to it one day at a time and leaves a green dot on each day it lands on.
  useEffect(() => { if (mode !== 'ahead') return undefined; setFrog(start); setTrail([]); if (pad == null || pad === start) return undefined;
    const step = pad > start ? 1 : -1; let at = start; const t = setInterval(() => { at += step; const here = at; playSound('boing', { loud: 0.35 }); setFrog(here); setTrail(l => [...l, here]); setHops(h => h + 1); if (here === pad) clearInterval(t); }, 400);
    return () => clearInterval(t); }, [pad]);
  useEffect(() => {
    lumina.goal(met);
    const put = t => t.name + ': ' + (onDay(t.id) != null ? 'on ' + name(onDay(t.id)) : dd.at[t.id] ? 'on the name ' + NAMES[Number(dd.at[t.id].slice(5)) - 1] : 'not on the calendar yet');
    lumina.scene(mode === 'ahead' ? { calendarShows: name(from) + ' to ' + name(to), frogStarted: name(start), frogIsOn: name(frog), lilyPad: pad == null ? 'not on the calendar yet' : 'on ' + name(pad) }
      : mode === 'sleeps' ? { marked: marks.map(m => m.name + ' on ' + name(m.day)), nightsTapped: moons.length ? [...moons].sort((x, y) => x - y).map(d => 'the night after ' + name(d)) : 'none yet', numberInTheBox: card ?? 'none yet' }
        : { calendarShows: name(from) + ' to ' + name(to), ...(mode === 'today' ? { crossedOut: 'the days that are over' } : {}), ...(marks.length ? { alreadyMarked: marks.map(m => m.name + ' on ' + name(m.day)) } : {}), pictures: things.map(put) });
  }, [dd.at, frog, moons, met]);
  const inHand = dd.held || dd.picked;
  useEffect(() => { const t = things.find(x => x.id === inHand); if (t) lumina.say(t.name); }, [inHand]);
  useEffect(() => { if (dd.at.star && dd.at.star.startsWith('name-')) lumina.say(NAMES[Number(dd.at.star.slice(5)) - 1]); }, [dd.at.star]);
  const cx = d => GX + (colOf(d) + 0.5) * CW, cy = d => GY + (rowOf(d) + 0.5) * CH;
  const night = d => { playSound('chime', { loud: 0.3 }); setMoons(m => (m.includes(d) ? m.filter(x => x !== d) : [...m, d])); };
  const pic = (e, x, y, s) => <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s} style={{ pointerEvents: 'none' }}>{e}</Drawn>;
  const caption = mode === 'ahead' ? 'Drag the lily pad onto a day and the frog hops to it.' : mode === 'sleeps' ? 'Tap a moon to light it. Drag a number to the box.' : 'Drag a picture onto a day. Tap a day name to hear it.';
  return (
    <Panel title="Our Calendar" caption={caption}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {NAMES.map((d, k) => <g key={d} {...(mode === 'today' ? dd.zone('name-' + (k + 1)) : { id: 'name-' + (k + 1) })} onClick={e => { const z = mode === 'today' ? dd.zone('name-' + (k + 1)) : {}; if (dd.picked && z.onClick) z.onClick(e); else lumina.say(d); }} style={{ cursor: 'pointer' }}><rect x={GX + k * CW + 2} y="2" width={CW - 4} height="44" rx="8" fill={dd.hover === 'name-' + (k + 1) ? '#2f5a8f' : '#1e3a5f'} /><text x={GX + (k + (mode === 'today' ? 0.36 : 0.5)) * CW} y="30" textAnchor="middle" fontSize="20" fontWeight="700" fill="#e2e8f0">{d.slice(0, 3)}</text></g>)}
        {list.map(d => { const x = GX + colOf(d) * CW, y = GY + rowOf(d) * CH, m = marks.find(e => e.day === d); return (
          <g key={d}>
            <g {...(mode !== 'sleeps' ? dd.zone('day-' + d) : { id: 'day-' + d })}>
              <rect x={x + 2} y={y + 2} width={CW - 4} height={CH - 4} rx="8" fill={dd.hover === 'day-' + d ? '#334155' : '#1e293b'} stroke={mode === 'ahead' && d === start ? '#fbbf24' : '#475569'} strokeWidth={mode === 'ahead' && d === start ? 3 : 1.5} />
              <text x={x + 10} y={y + 24} fontSize="19" fontWeight="700" fill="#cbd5e1">{d}</text>
            </g>
            {m && pic(m.pic, x + CW / 2 + (mode === 'sleeps' ? 8 : 10), y + CH / 2 + (mode === 'sleeps' ? -8 : 9), mode === 'sleeps' ? (CH > 80 ? 40 : 34) : CH > 80 ? 52 : 46)}
            {mode === 'today' && d <= over && <path d={`M ${x + 38} ${y + 26} L ${x + CW - 14} ${y + CH - 12} M ${x + CW - 14} ${y + 26} L ${x + 38} ${y + CH - 12}`} stroke="#fb7185" strokeWidth="5" strokeLinecap="round" opacity="0.85" style={{ pointerEvents: 'none' }} />}
            {trail.includes(d) && d !== frog && <circle cx={cx(d) + 10} cy={cy(d) + 10} r="9" fill="#34d399" style={{ pointerEvents: 'none' }} />}
          </g>); })}
        {mode === 'sleeps' && list.filter(d => d < to).map(d => { const on = moons.includes(d), x = GX + (colOf(d) + 1) * CW - 22, y = GY + (rowOf(d) + 1) * CH - 24; return (
          <g key={'m' + d} id={'night-' + d} onClick={() => night(d)} style={{ cursor: 'pointer' }}><circle cx={x} cy={y} r="23" fill="transparent" /><circle cx={x} cy={y} r="17" fill={on ? '#312e81' : '#0f172a'} stroke={on ? '#fde68a' : '#64748b'} strokeWidth="2" /><path d={`M ${x + 5} ${y - 10} A 11 11 0 1 0 ${x + 9} ${y + 6} A 9 9 0 0 1 ${x + 5} ${y - 10} Z`} fill={on ? '#fde68a' : '#475569'} /></g>); })}
        {tray && <rect x="18" y={H - 98} width={W - 36} height="90" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />}
        {mode === 'sleeps' && <g><rect {...dd.zone('how-many')} x={W - 146} y={H - 92} width="112" height="78" rx="12" fill={dd.hover === 'how-many' ? '#24344f' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" /><g transform={`translate(${W - 172}, ${H - 53})`}><path d="M 5 -14 A 15 15 0 1 0 12 9 A 12 12 0 0 1 5 -14 Z" fill="#fde68a" /></g></g>}
        {mode === 'sleeps' && cards.map((v, k) => { const id = 'card-' + (k + 1), z = zones[dd.at[id]], p = dd.pos(id, z ? { x: z.x + 56, y: z.y + 43 } : { x: 78 + k * 94, y: H - 53 }); return <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-36" y="-34" width="72" height="68" rx="12" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize="38" fontWeight="800" fill="#e2e8f0">{v}</text></g>; })}
        {tray && things.map((t, k) => { const z = zones[dd.at[t.id]], named = String(dd.at[t.id]).startsWith('name-'), sz = z ? (named ? 0.62 : CH > 80 ? 0.95 : 0.8) : 1, home = z ? (named ? { x: z.x + z.w - 22, y: z.y + 24 } : { x: z.x + z.w / 2 + 10, y: z.y + z.h / 2 + (t.id === 'pad' ? 14 : 8) }) : { x: W / 2 + (k - (things.length - 1) / 2) * 120, y: H - 53 }, p = dd.pos(t.id, home); return (
          <g key={t.id} {...dd.item(t.id)} transform={`translate(${p.x}, ${p.y})`}><circle r="36" fill={dd.picked === t.id ? '#475569' : 'transparent'} /><g transform={`scale(${dd.dragging && dd.held === t.id ? 1 : sz})`}>{pic(t.pic, 0, 0, 56)}</g></g>); })}
        {mode === 'ahead' && <g transform={`translate(${cx(frog) + 10}, ${cy(frog) + 4})`} style={{ pointerEvents: 'none' }}><Art.Bounce play={hops || null} kind="hop">{pic('🐸', 0, 0, CH > 80 ? 48 : 40)}</Art.Bounce></g>}
      </svg>
    </Panel>
  );
}
