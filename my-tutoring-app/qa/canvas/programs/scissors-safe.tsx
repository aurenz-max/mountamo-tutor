// Scissors safe (K engineering). A pair of scissors, and one safe habit at a time that the child does with them: shut the blades before
// walking, turn the handles to a friend, point the blades down at the side of someone walking, put them back in their cup, blades first.
// A round dial turns the scissors (its orange ring is the handles, its grey end the blades), the blue button opens and shuts them, and in the last round the child drags them home.
// params.job: 'hand' | 'walk' | 'away'. params.open: 0 to 1, how open they are at first. params.turn: 0 to 7, which way the blades point at
// first in eighths of a turn: 0 up, 2 right, 4 down, 6 left. params.title: the Panel's title. params.say: { choices }; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, H = 500, JOBS = ['hand', 'walk', 'away'], job = JOBS.includes(params.job) ? params.job : 'hand', num = (v, d) => (Number.isFinite(Number(v)) && v != null ? Number(v) : d);
  const [open, setOpen] = useState(num(params.open, 0) > 0.3), [turn, setTurn] = useState(((Math.round(num(params.turn, 0)) % 8) + 8) % 8), [drop, setDrop] = useState(null), spin = 0, [pull, setPull] = useState(null), svgRef = useRef(null);
  const WAY = ['up', 'up and right', 'right', 'down and right', 'down', 'down and left', 'left', 'up and left'], AT = { hand: [330, 170], walk: [344, 198], away: [210, 170] }[job], away = job === 'away';
  const home = drop === 'cup', pos = pull || (home ? [510, 176] : AT);
  const near = t => Math.abs(turn - t) <= 1, met = { hand: !open && near(2), walk: !open && near(4), away: !open && near(4) && home }[job], now = [open, turn, drop].join();
  useEffect(() => { lumina.goal(met); lumina.scene({ blades: open ? 'open' : 'shut', bladesPoint: WAY[turn], handlesPoint: WAY[(turn + 4) % 8], picture: { hand: 'Bear holds the scissors on the right; a friend on the left waits for them', walk: 'someone walking with the scissors at their side', away: `a cup for the scissors; they are ${home ? 'in the cup' : 'out on the table'}` }[job] }); }, [now]);
  useEffect(() => { const q = params.say; if (q && Array.isArray(q.choices)) lumina.answer({ hand: 'handles', walk: 'down', away: 'blades' }[job], Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  const rot = (home && near(4) ? 4 : turn + spin) * 45, a = open ? 24 : 3, k = job === 'walk' ? 0.72 : 1;
  const half = s => <g transform={`rotate(${s * a})`}><path d={`M ${s * -9} 6 L ${s * -7} -92 Q ${s * -2} -108 ${s * 5} -92 L ${s * 9} 6 Z`} fill="#cbd5e1" stroke="#f8fafc" strokeWidth="2" strokeLinejoin="round" /><path d={`M ${s * 6} 2 L ${s * -6} 2 L ${s * -20} 40 L ${s * -8} 44 Z`} fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.5" /><ellipse cx={s * -24} cy="66" rx="20" ry="27" fill="none" stroke="#7c2d12" strokeWidth="15" /><ellipse cx={s * -24} cy="66" rx="20" ry="27" fill="none" stroke="#f97316" strokeWidth="11" /></g>;
  const snip = <g transform={`rotate(${rot}) scale(${k})${job === 'walk' ? ' translate(0 -66)' : ''}`} style={{ transition: spin ? 'none' : 'transform .25s' }}>{half(1)}{half(-1)}<circle r="6.5" fill="#475569" stroke="#f8fafc" strokeWidth="2" /></g>;
  const pic = (name, x, y, s, flip) => <g transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : ''}><Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g>;
  const DX = away ? 210 : 470, DY = 430, da = ((turn + spin) * 45 + 90) * Math.PI / 180, hx = DX + 40 * Math.cos(da), hy = DY + 40 * Math.sin(da);
  const start = e => { if (!away) return; const p0 = svgPoint(svgRef.current, e); e.currentTarget.setPointerCapture?.(e.pointerId); setPull([...pos]); e.currentTarget.__d = [p0.x - pos[0], p0.y - pos[1]]; };
  const move = e => { if (!pull) return; const p = svgPoint(svgRef.current, e), d = e.currentTarget.__d || [0, 0]; setPull([p.x - d[0], p.y - d[1]]); };
  const stop = () => { if (!pull) return; const inCup = Math.abs(pull[0] - 510) < 90 && pull[1] > 60 && pull[1] < 340; setDrop(inCup ? 'cup' : null); setPull(null); playSound('pop', { loud: 0.35 }); };
  return (
    <Panel title={params.title || 'Scissors Safe'} caption="Tap the blue button to open or shut the scissors. Drag the orange ring to turn the handles.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><clipPath id="sfClip"><rect x="8" y="8" width={W - 16} height="350" rx="16" /></clipPath>
        <g clipPath="url(#sfClip)" style={{ pointerEvents: 'none' }}><rect width={W} height="360" fill={job === 'walk' ? '#3b6ea5' : '#33507f'} /><rect y={job === 'walk' ? 312 : 270} width={W} height="100" fill={job === 'walk' ? '#8a6a48' : '#a86a30'} /><rect y={job === 'walk' ? 312 : 270} width={W} height="8" fill="#f0b574" opacity="0.6" />
          {job === 'hand' && <g><Buddy kind="bunny" x={96} y={326} size={1.25} mood="happy" /><Buddy kind="bear" x={586} y={326} size={1.25} mood="calm" /></g>}
          {job === 'walk' && pic('girl-walking', 300, 206, 236)}
          {away && <g><path d="M 456 196 L 466 312 H 554 L 564 196" fill="#1d8fd0" fillOpacity="0.35" stroke="#7cc4f2" strokeWidth="5" strokeLinejoin="round" /></g>}</g>
        <g id="scissors" onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} transform={`translate(${pos[0]} ${pos[1]})`} style={{ cursor: away ? 'grab' : 'default' }}><circle r={job === 'walk' ? 70 : 100} fill="transparent" />{snip}</g>
        {away && <path d="M 456 196 L 466 312 H 554 L 564 196 Z" fill="#1d8fd0" fillOpacity={home ? 0.55 : 0} stroke="#7cc4f2" strokeWidth="5" strokeLinejoin="round" style={{ pointerEvents: 'none' }} />}<g id="cup" style={{ pointerEvents: 'none' }}><rect x="470" y="150" width="80" height="60" fill="transparent" /></g>
        <rect x="8" y="366" width={W - 16} height="126" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        <g id="blades" role="button" aria-label={open ? 'shut' : 'open'} onClick={() => { setOpen(o => !o); lumina.say(open ? 'shut' : 'open'); playSound('pop', { loud: 0.3 }); }} style={{ cursor: 'pointer' }}><rect x={away ? 410 : 130} y="380" width="150" height="98" rx="18" fill="#2563eb" stroke="#bfdbfe" strokeWidth="3" /><g transform={`translate(${away ? 485 : 205} 436) scale(.36)`} style={{ pointerEvents: 'none' }}><g transform="rotate(26)"><rect x="-6" y="-100" width="12" height="104" rx="5" fill="#fff" /><circle cx="-22" cy="46" r="22" fill="none" stroke="#fff" strokeWidth="12" /></g><g transform="rotate(-26)"><rect x="-6" y="-100" width="12" height="104" rx="5" fill="#fff" /><circle cx="22" cy="46" r="22" fill="none" stroke="#fff" strokeWidth="12" /></g></g></g>
        <circle cx={DX} cy={DY} r="40" fill="none" stroke="#8fb4e8" strokeWidth="8" /><path d={`M ${DX} ${DY} L ${hx} ${hy}`} stroke="#f97316" strokeWidth="6" strokeLinecap="round" /><path d={`M ${DX} ${DY} L ${DX - 30 * Math.cos(da)} ${DY - 30 * Math.sin(da)}`} stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
        <Handle id="turn" x={hx} y={hy} r={20} onDrag={p => { const t = ((Math.atan2(p.y - DY, p.x - DX) * 180 / Math.PI + 270 + 360) % 360) / 45; setTurn(Math.round(t) % 8); }}><circle r="20" fill="#f97316" stroke="#fff" strokeWidth="3" /><circle r="8" fill="#22365e" /></Handle>
      </svg>
    </Panel>
  );
}
