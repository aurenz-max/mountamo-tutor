// The numbers round a clock (K math, time). A clock face with some of its numbers off.
// params.mode 'tap': all the numbers are off and the places are bells; the child taps the places in clock order, and each
//   tap writes the next number there, counting up from 1. params.start: numbers already written in tap mode (from 1 up). params.top: true leaves the 12 on.
// params.mode 'place' (default): params.off lists the numbers that fell off; the child drags them back. params.spare:
//   extra numbers that are not on a clock (13, 0).
// Goal: every number 1 to 12 is in its place. A tap on a wrong place writes the number there all the same.
function Display({ params, lumina }) {
  const tap = params.mode === 'tap', start = Number(params.start) || 0, given = params.top === true ? 12 : 0;
  const off = tap ? [] : (Array.isArray(params.off) ? params.off : [3, 6, 9]).map(Number), spare = Array.isArray(params.spare) ? params.spare.map(Number) : [];
  const loose = tap ? [] : (Array.isArray(params.tray) ? params.tray.map(Number) : [...off, ...spare]);
  const W = 680, H = 460, CX = tap ? 340 : 236, CY = 230, R = 212, svgRef = useRef(null);
  const at = h => ({ x: CX + 166 * Math.sin((h * Math.PI) / 6), y: CY - 166 * Math.cos((h * Math.PI) / 6) });
  const zones = {};
  off.forEach(h => { const p = at(h); zones['hour-' + h] = { x: p.x - 30, y: p.y - 30, w: 60, h: 60 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 16, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const [order, setOrder] = useState(() => Array.from({ length: start }, (_, k) => k + 1)); // tap mode: the places tapped, in order
  const written = h => { if (h === given) return h; if (tap) { const k = order.indexOf(h); return k < 0 ? null : k + 1; } if (!off.includes(h)) return h; const l = dd.inZone('hour-' + h); return l.length === 1 ? loose[Number(l[0].split('-')[1]) - 1] : null; };
  const all = Array.from({ length: 12 }, (_, k) => k + 1), met = all.every(h => written(h) === h);
  const wrote = all.map(h => written(h));
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ roundTheClockFromTheTop: [12, ...all.slice(0, 11)].map(h => (written(h) == null ? 'empty' : written(h))), ...(tap ? { nextNumber: order.length < (given ? 11 : 12) ? order.length + 1 : 'all written' } : { looseNumbers: loose.filter((_, k) => !dd.at['num-' + (k + 1)]) }) });
  }, [wrote.join(), met]);
  const press = h => { if (!tap || h === given) return; const k = order.indexOf(h); if (k >= 0) { if (k >= start && k === order.length - 1) setOrder(o => o.slice(0, -1)); return; } playNote(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'][Math.min(11, order.length)]); setOrder(o => [...o, h]); lumina.say(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][Math.min(11, order.length)]); };
  const num = (v, x, y) => <text x={x} y={y + 2} textAnchor="middle" dominantBaseline="central" fontSize="36" fontWeight="800" fill="#e2e8f0">{v}</text>;
  return (
    <Panel title="Fix the Clock" caption={tap ? 'Tap a place to write the next number. Tap the last one again to take it off.' : 'Drag a number to an empty place on the clock.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <circle cx={CX} cy={CY} r={R + 10} fill="#7c4a1e" /><circle cx={CX} cy={CY} r={R + 10} fill={Art.fill.wood} opacity="0.8" stroke="#ffcf96" strokeWidth="1.5" /><circle cx={CX} cy={CY} r={R} fill="#16223a" />
        {Array.from({ length: 60 }, (_, k) => { const a = (k * Math.PI) / 30, r1 = k % 5 ? 204 : 197; return <path key={k} d={`M ${CX + 209 * Math.sin(a)} ${CY - 209 * Math.cos(a)} L ${CX + r1 * Math.sin(a)} ${CY - r1 * Math.cos(a)}`} stroke="#94a3b8" strokeWidth={k % 5 ? 1.5 : 3} />; })}
        {!tap && <g strokeLinecap="round"><path d={`M ${CX} ${CY} L ${CX + 58} ${CY - 34}`} stroke="#e2e8f0" strokeWidth="9" /><path d={`M ${CX} ${CY} V ${CY - 104}`} stroke="#22d3ee" strokeWidth="5" /></g>}<circle cx={CX} cy={CY} r="9" fill="#e2e8f0" />
        {[...all].sort((a, b) => ((a * 5) % 13) - ((b * 5) % 13)).map(h => { const p = at(h), v = written(h), empty = tap || off.includes(h); return <g key={h} {...(off.includes(h) ? dd.zone('hour-' + h) : { id: 'hour-' + h, onClick: () => press(h) })} style={{ cursor: tap ? 'pointer' : 'default' }}>
          {empty && <circle cx={p.x} cy={p.y} r="29" fill={dd.hover === 'hour-' + h ? '#334155' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray={v ? undefined : '6 5'} strokeOpacity={h === given ? 0 : 1} />}{v != null && !off.includes(h) && num(v, p.x, p.y)}</g>; })}
        {!tap && <rect x="486" y="18" width="180" height={H - 36} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />}
        {loose.map((v, k) => { const id = 'num-' + (k + 1), z = zones[dd.at[id]], rows = Math.ceil(loose.length / 2), home = z ? { x: z.x + 30, y: z.y + 30 } : { x: 576 + (loose.length > 4 ? (k % 2 ? 42 : -42) : 0), y: loose.length > 4 ? 230 + (Math.floor(k / 2) - (rows - 1) / 2) * 78 : 230 + (k - (loose.length - 1) / 2) * 90 }, p = dd.pos(id, home); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><circle r="31" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" />{num(v, 0, 0)}</g>); })}
      </svg>
    </Panel>
  );
}
