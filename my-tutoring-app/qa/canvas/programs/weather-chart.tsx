// Weather chart (K science). A row of days, each with a window showing that day's sky, and a chart under it. Flat weather symbols
// wait below: sun, cloud, rain, snow, wind. The child reads each window and puts that day's symbol on the chart. With the journal
// row on, each day also gets a hot or cold face. A symbol can be used on as many days as it fits, so the tray never runs out.
// params.days: 3 to 5 windows, keys of SKIES. params.feel: true adds the hot or cold row. params.ready: days already on the chart
// (their numbers, from 1). params.title: the Panel's title. params.most: { choices } asks which weather came most; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  // the symbol that records it, hot or cold (or neither), what is seen
  const SKIES = { sunny: ['sunny', 'hot', 'a bright sun, a tulip and sunglasses'], cloudy: ['cloudy', '', 'grey clouds all over the sky and dry ground'], rainy: ['rainy', '', 'rain falling and puddles'], snowy: ['snowy', 'cold', 'snow falling on white ground'], windy: ['windy', '', 'a tree bending and leaves blowing past'], coldsun: ['sunny', 'cold', 'a bright sun over snow on the ground and a snowman'], hotcloud: ['cloudy', 'hot', 'clouds, a swimsuit and a fan'] };
  const SYMS = ['sunny', 'cloudy', 'rainy', 'snowy', 'windy'], FEEL = ['hot', 'cold'];
  const given = (Array.isArray(params.days) ? params.days : []).filter(d => SKIES[d]).slice(0, 5), days = given.length >= 3 ? given : ['sunny', 'rainy', 'cloudy'];
  const feel = params.feel === true, ready = Array.isArray(params.ready) ? params.ready : [];
  const rows = feel ? ['sky', 'feel'] : ['sky'], right = (i, r) => SKIES[days[i]][r === 'sky' ? 0 : 1];
  const CW = (W - 24) / days.length, WIN = 142, ROW = 78, TOP = 40, CH = TOP + WIN + 10, TRAY = CH + rows.length * ROW + 62, H = TRAY + 52;
  const cell = (i, r) => `${r}-${i + 1}`, box = (i, r) => ({ x: 12 + CW * i + 5, y: CH + rows.indexOf(r) * ROW, w: CW - 10, h: ROW - 8 });
  const [put, setPut] = useState(() => Object.fromEntries(ready.filter(d => days[d - 1]).flatMap(d => rows.map(r => [cell(d - 1, r), right(d - 1, r)]))));
  const svgRef = useRef(null);
  const ZONES = Object.fromEntries(days.flatMap((_, i) => rows.map(r => [cell(i, r), box(i, r)])));
  const tray = feel ? [...SYMS, ...FEEL] : SYMS;
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 26, onDrop: (t, z) => { dnd.move(t, null); if (z && (FEEL.includes(t) ? 'feel' : 'sky') === z.split('-')[0]) { setPut(p => ({ ...p, [z]: t })); playSound('pop', { loud: 0.35 }); } } });
  useEffect(() => { if (dnd.lifted) lumina.say(dnd.lifted); }, [dnd.lifted]);
  const now = JSON.stringify(put);
  useEffect(() => {
    lumina.goal(days.every((_, i) => rows.every(r => put[cell(i, r)] === right(i, r))));
    lumina.scene({ windows: days.map((d, i) => `${NAMES[i]}: ${SKIES[d][2]}`), chart: days.map((_, i) => `${NAMES[i]}: ${rows.map(r => put[cell(i, r)] || 'nothing yet').join(', ')}`), symbols: tray });
  }, [now]);
  useEffect(() => {
    const q = params.most;
    if (!q || !Array.isArray(q.choices)) return;
    const count = s => days.filter(d => SKIES[d][0] === s).length, best = [...q.choices].sort((a, b) => count(b) - count(a))[0];
    lumina.answer(best, Array.isArray(params.wrong) ? params.wrong : [], q.choices);
  }, []);

  const pic = (name, x, y, s, more) => <Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle" {...more}>⬜</Drawn>;
  const cloudy = (x, y, s, c = '#cbd5e1') => <path transform={`translate(${x} ${y}) scale(${s})`} d="M -30 14 Q -44 12 -42 0 Q -40 -11 -28 -10 Q -24 -26 -7 -25 Q 8 -26 13 -14 Q 30 -18 34 -3 Q 42 10 28 14 Z" fill={c} stroke="#f1f5f9" strokeWidth="2" />;
  const symbol = s => ({
    sunny: <g stroke="#fde047" strokeWidth="5" strokeLinecap="round"><circle r="13" fill="#fde047" />{Array.from({ length: 8 }, (_, k) => <path key={k} d={`M ${Math.cos(k * 0.785) * 20} ${Math.sin(k * 0.785) * 20} L ${Math.cos(k * 0.785) * 28} ${Math.sin(k * 0.785) * 28}`} />)}</g>,
    cloudy: cloudy(2, 5, 0.78), rainy: <g>{cloudy(2, -6, 0.68)}<path d="M -14 12 l -4 13 M 2 12 l -4 13 M 18 12 l -4 13" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" /></g>,
    snowy: <g stroke="#e0f2fe" strokeWidth="5" strokeLinecap="round">{[0, 60, 120].map(a => <g key={a} transform={`rotate(${a})`}><path d="M 0 -26 V 26" /><path d="M -7 -20 L 0 -13 L 7 -20 M -7 20 L 0 13 L 7 20" fill="none" strokeWidth="3.5" /></g>)}</g>,
    windy: <g stroke="#7dd3fc" strokeWidth="5" fill="none" strokeLinecap="round"><path d="M -28 -6 H 10 q 13 -1 11 -12 q -4 -9 -13 -4" /><path d="M -28 6 H 20 q 12 2 9 13 q -5 8 -13 2" /><path d="M -20 18 H 2" /></g>,
    hot: <g>{pic('hot-face', 0, 0, 48)}</g>, cold: <g>{pic('cold-face', 0, 0, 48)}</g>,
  })[s];
  const sky = (d, w) => { const g = 108, snow = d === 'snowy' || d === 'coldsun', grey = ['cloudy', 'rainy'].includes(d) || (d === 'snowy' && !feel);
    return <g><rect width={w} height={WIN} fill={grey ? '#566a88' : d === 'snowy' ? '#7f93b3' : d === 'windy' ? '#3b7fae' : '#1c86d8'} />
      {(d === 'sunny' || d === 'coldsun') && <Art.Sun x={w * 0.72} y={34} r={16} />}{(grey || d === 'hotcloud') && <g>{cloudy(w * 0.3, 32, 0.62, d === 'hotcloud' ? '#e2e8f0' : '#94a3b8')}{cloudy(w * 0.72, 26, 0.6, d === 'hotcloud' ? '#f1f5f9' : '#a8b5c8')}{d !== 'hotcloud' && cloudy(w * 0.5, 44, 0.66, '#b6c2d3')}</g>}
      <path d={`M 0 ${g} Q ${w / 2} ${g - 10} ${w} ${g} V ${WIN} H 0 Z`} fill={snow ? '#f1f5f9' : '#3f9a4f'} />
      {d === 'rainy' && <g>{Array.from({ length: 16 }, (_, k) => <path key={k} className="wcRain" d={`M ${(k * 31) % w} 46 l -4 13`} stroke="#bfdbfe" strokeWidth="2.5" strokeLinecap="round" style={{ animationDelay: `-${(k * 0.17) % 0.9}s` }} />)}<ellipse cx={w * 0.4} cy="126" rx="26" ry="6" fill="#7dd3fc" /></g>}
      {d === 'snowy' && <g>{Array.from({ length: 16 }, (_, k) => <circle key={k} className="wcSnow" cx={(k * 29) % w} cy={feel ? 14 : 48} r={2 + (k % 2)} fill="#fff" style={{ animationDelay: `-${(k * 0.4) % 3}s` }} />)}{pic('pine-tree', w * 0.3, 90, 48)}</g>}
      {d === 'windy' && <g><g transform={`translate(${w * 0.3} 118) skewX(-24)`}><path d="M -4 0 L -3 -34 H 3 L 4 0 Z" fill="#8a5226" /><ellipse cy="-46" rx="23" ry="20" fill="#37b24d" stroke="#8ce99a" strokeWidth="1.5" /></g>{[0, 1, 2, 3].map(k => <g key={k} className="wcLeaf" style={{ animationDelay: `-${k * 0.5}s` }}><path d={`M 0 ${40 + k * 18} q 6 -9 13 0 q -7 7 -13 0 Z`} fill="#fbbf24" /></g>)}<path d={`M ${w * 0.4} 30 h 34 q 9 -1 7 -9 M ${w * 0.45} 58 h 42 q 9 2 6 10`} stroke="#e0f2fe" strokeWidth="3.5" fill="none" strokeLinecap="round" /></g>}
      {d === 'sunny' && <g>{pic('tulip', w * 0.24, 106, 38)}{pic('sunglasses', w * 0.62, 118, 34)}</g>}{d === 'coldsun' && pic('snowman', w * 0.32, 96, 54)}{d === 'cloudy' && pic('tree', w * 0.32, 92, 52)}{d === 'hotcloud' && <g>{pic('swimsuit', w * 0.3, 96, 42)}{pic('fan', w * 0.7, 96, 46)}</g>}</g>; };
  const gap = Math.min(112, (W - 30) / tray.length);
  const token = (t, i) => { const held = dnd.held === t, q = dnd.pos(t, { x: W / 2 + (i - (tray.length - 1) / 2) * gap, y: TRAY });
    return <g key={t} {...dnd.item(t)} aria-label={t} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)` }}><circle r="38" fill="#1b2a4c" stroke={held ? '#fff' : '#8fb4e8'} strokeWidth={held ? 4 : 2} /><g style={{ pointerEvents: 'none' }}>{symbol(t)}</g></g>; };
  return (
    <Panel title={params.title || 'Weather Chart'} caption="Drag a symbol to a day on the chart. Tap a symbol to hear it.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`.wcRain{animation:wcRain .8s linear infinite}@keyframes wcRain{to{transform:translate(-16px,62px)}}.wcSnow{animation:wcSnow 3s linear infinite}@keyframes wcSnow{to{transform:translate(8px,${feel ? 98 : 64}px)}}.wcLeaf{animation:wcLeaf 2s linear infinite}@keyframes wcLeaf{from{transform:translate(-20px,0)}to{transform:translate(${CW}px,16px)}}`}</style>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" />
        {days.map((d, i) => { const x = 12 + CW * i + 5, w = CW - 10; return <g key={i}><text x={x + w / 2} y="26" fontSize="17" fontWeight="700" fill="#e2e8f0" textAnchor="middle">{NAMES[i]}</text>
          <g transform={`translate(${x} ${TOP})`}><clipPath id={'wc' + i}><rect width={w} height={WIN} rx="10" /></clipPath><g clipPath={`url(#wc${i})`}>{sky(d, w)}</g><path d={`M ${w / 2} 0 V ${WIN} M 0 ${WIN * 0.5} H ${w}`} stroke="#c58a4e" strokeWidth="0" /><rect width={w} height={WIN} rx="10" fill="none" stroke="#c58a4e" strokeWidth="6" /></g>
          {rows.map(r => { const b = box(i, r), z = cell(i, r), over = dnd.hover === z; return <g key={r}><rect {...dnd.zone(z)} x={b.x} y={b.y} width={b.w} height={b.h} rx="12" fill="#1b2a4c" stroke={over ? '#fff' : '#8fb4e8'} strokeWidth={over ? 4 : 2} strokeDasharray={put[z] ? 'none' : '8 6'} />{put[z] && <g transform={`translate(${b.x + b.w / 2} ${b.y + b.h / 2})`} style={{ pointerEvents: 'none' }}>{symbol(put[z])}</g>}</g>; })}</g>; })}
        <rect x="12" y={TRAY - 48} width={W - 24} height="96" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {tray.map((t, i) => (dnd.held === t ? null : token(t, i)))}{tray.map((t, i) => (dnd.held === t ? token(t, i) : null))}
      </svg>
    </Panel>
  );
}
