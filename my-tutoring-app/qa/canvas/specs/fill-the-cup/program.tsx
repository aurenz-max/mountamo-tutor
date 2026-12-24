function Display({ params, lumina }) {
  // Fill the Cup (preschool, age 4): a juice machine with a button over each cup. Hold a button and juice pours; let go
  // and it stops. Fill a cup to the top without spilling, to a line, and a big and a little cup (the little one fills
  // sooner). How much a cup holds, and stopping in time. The kit's useHold pours.
  // params.cups: one entry per cup, left to right: { size: 'big' | 'little' | 'tall', want: 'full' | 'line', line: 0-1 }.
  // params.spillOk: true when the ask is only to fill the cup, so a child who keeps pouring is done as soon as it is full,
  // finger still down, spilt or not. Without it a spilt cup is wrong and full counts when the pour stops.
  // params.drink: 'juice' | 'milk' | 'water'. It stands in the kit's Art.Scene (a room with the same yellow wall); a cup
  // splashes each time a pour stops.
  // ---------- drawn parts (the night look) ----------
  // One plain shape in its own colour, lit from above, with a bright line of its own hue.
  const paint = (color, shape, o = {}) => <g key={o.key}><Art.Lit color={color} width={o.width || 1.8} glow={o.glow}>{shape}</Art.Lit>{React.cloneElement(shape, { fill: o.over || Art.fill.shade, style: { pointerEvents: 'none' } })}</g>;

  const W = 680, H = 450, FLOW = 0.04, TOP = 120, FLOOR = 370;
  const SIZES = { big: { w: 150, h: 170, cap: 150 }, little: { w: 92, h: 96, cap: 50 }, tall: { w: 86, h: 200, cap: 110 } };
  const cups = (Array.isArray(params.cups) && params.cups.length ? params.cups : [{ size: 'big', want: 'full' }]).slice(0, 2)
    .map(c => ({ size: SIZES[c.size] ? c.size : 'big', want: c.want === 'line' ? 'line' : 'full', line: Math.max(0.2, Math.min(0.8, Number(c.line) || 0.5)) }));
  const COLOR = { juice: '#fb923c', milk: '#f8fafc', water: '#7dd3fc' }[params.drink] || '#fb923c';
  const n = cups.length, X = n === 1 ? [340] : [220, 460];
  const [vol, setVol] = useState(() => cups.map(() => 0));
  const [pour, setPour] = useState({ n: 0, i: 0 });
  const hold = useHold({ max: 9000, onRelease: (id, ms) => { const i = Number(String(id).split('-')[1]); setPour(q => ({ n: q.n + 1, i })); setVol(v => v.map((x, k) => (k === i ? x + ms * FLOW : x))); } });
  const heldI = hold.held ? Number(String(hold.held).split('-')[1]) : null;
  const live = cups.map((c, i) => vol[i] + (heldI === i ? hold.ms * FLOW : 0));
  const cap = i => SIZES[cups[i].size].cap;
  const spilt = i => live[i] > cap(i) + 25;
  const spillOk = params.spillOk === true;
  const fits = i => { if (spillOk && cups[i].want === 'full') return live[i] / cap(i) >= 0.86; const f = vol[i] / cap(i); return vol[i] <= cap(i) + 25 && (cups[i].want === 'full' ? f >= 0.86 : Math.abs(f - cups[i].line) <= 0.12); };
  const word = i => { const f = vol[i] / cap(i); return vol[i] > cap(i) + 25 ? 'so full it spilt over' : f >= 0.86 ? 'full to the top' : f > 0.6 ? 'more than half full' : f > 0.4 ? 'about half full' : f > 0.05 ? 'a little in it' : 'empty'; };
  useEffect(() => {
    lumina.goal(cups.every((_, i) => fits(i)));
    lumina.scene({ cups: cups.map((c, i) => `the ${c.size} cup${c.want === 'line' ? ' with a line on it' : ''} is ${word(i)}`), pouring: heldI === null ? 'no' : 'yes' });
  }, [vol, heldI !== null, spillOk && cups.map((_, i) => fits(i)).join()]);

  const cup = i => {
    const s = SIZES[cups[i].size], x = X[i], top = FLOOR - s.h, f = Math.min(1, live[i] / s.cap), lvl = FLOOR - s.h * f;
    const shape = `M ${x - s.w / 2} ${top} L ${x - s.w / 2 + 10} ${FLOOR} H ${x + s.w / 2 - 10} L ${x + s.w / 2} ${top} Z`;
    return <g key={'c' + i} style={{ pointerEvents: 'none' }}>
      <clipPath id={'fc' + i}><path d={shape} /></clipPath>
      <Art.Shadow x={x} y={FLOOR + 4} w={s.w + 30} />
      <path d={shape} fill="#0b1630" fillOpacity="0.55" />
      <path d={shape} fill="#a5d8ff" fillOpacity="0.14" />
      <rect x={x - s.w / 2} y={lvl} width={s.w} height={FLOOR - lvl} fill={COLOR} clipPath={`url(#fc${i})`} />
      {f > 0.01 && <g clipPath={`url(#fc${i})`}><rect x={x - s.w / 2} y={lvl} width={s.w} height={FLOOR - lvl} fill="url(#fcRound)" /><rect x={x - s.w / 2} y={lvl} width={s.w} height="5" fill="#fff" opacity="0.45" /></g>}
      {cups[i].want === 'line' && <path d={`M ${x - s.w / 2 + 4} ${FLOOR - s.h * cups[i].line} H ${x + s.w / 2 - 4}`} stroke="#0b1224" strokeWidth="8" />}
      {cups[i].want === 'line' && <path d={`M ${x - s.w / 2 + 6} ${FLOOR - s.h * cups[i].line} H ${x + s.w / 2 - 6}`} stroke="#fde047" strokeWidth="4" strokeDasharray="10 6" />}
      <path d={shape} fill={Art.fill.glass} opacity="0.22" />
      <path d={`M ${x - s.w / 2 + 14} ${top + 14} L ${x - s.w / 2 + 20} ${FLOOR - 18}`} stroke="#fff" strokeOpacity="0.55" strokeWidth="5" strokeLinecap="round" /><path d={`M ${x + s.w / 2 - 12} ${top + 14} L ${x + s.w / 2 - 17} ${top + s.h * 0.55}`} stroke="#fff" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
      <path d={`M ${x - s.w / 2 + 10} ${FLOOR - 3} H ${x + s.w / 2 - 10}`} stroke="#dbeafe" strokeWidth="7" strokeLinecap="round" opacity="0.85" />
      <path d={shape} fill="none" stroke="#dbeafe" strokeWidth="3.5" strokeLinejoin="round" /><path d={`M ${x - s.w / 2} ${top} H ${x + s.w / 2}`} stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      {spilt(i) && <g><path d={`M ${x + s.w / 2} ${top} q 10 ${s.h / 2} 4 ${s.h}`} stroke={COLOR} strokeWidth="9" fill="none" strokeLinecap="round" /><ellipse cx={x + s.w / 2 + 26} cy={FLOOR + 8} rx="46" ry="10" fill={COLOR} /></g>}
      {heldI === i && <rect x={x - 6} y={TOP + 30} width="12" height={Math.max(0, lvl - TOP - 30)} fill={COLOR} />}{heldI === i && <rect x={x - 3} y={TOP + 30} width="3" height={Math.max(0, lvl - TOP - 30)} fill="#fff" opacity="0.5" />}
    </g>;
  };
  const button = i => {
    const x = X[i], down = heldI === i;
    return <g key={'t' + i} {...hold.bind('tap-' + i)} aria-label="juice button">
      <rect x={x - 60} y="20" width="120" height="110" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>
        <path d={`M ${x - 20} ${TOP + 6} H ${x + 20} V ${TOP + 14} L ${x + 11} ${TOP + 20} V ${TOP + 30} H ${x - 11} V ${TOP + 20} L ${x - 20} ${TOP + 14} Z`} fill="url(#fcSteel)" stroke="#e2e8f0" strokeWidth="1.5" strokeLinejoin="round" /><circle cx={x} cy="68" r="50" fill="#141c2f" stroke="#a9b8d0" strokeWidth="2" />
        <circle cx={x} cy={down ? 74 : 68} r="40" fill="#a855f7" stroke="#b86eff" strokeWidth="5" />
        <circle cx={x} cy={down ? 74 : 68} r="40" fill={Art.fill.sheen} />
        <circle cx={x - 12} cy={down ? 62 : 56} r="10" fill="#fff" opacity="0.35" />
      </g>
    </g>;
  };
  return (
    <Panel title="Juice Machine" caption="Hold a purple button to pour. Let go to stop.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Scene w={W} h={H} place="kitchen" ground={FLOOR - 6} window={false}>
        <defs><linearGradient id="fcRound" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.2" /><stop offset="0.3" stopColor="#fff" stopOpacity="0.2" /><stop offset="0.6" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient><linearGradient id="fcSteel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#64748b" /><stop offset="0.35" stopColor="#f8fafc" /><stop offset="1" stopColor="#475569" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect x="66" y="14" width={W - 120} height="124" rx="16" fill="#000" opacity="0.25" filter={Art.filter.soft} />
          {paint('#4a5b7a', <rect x="60" y="8" width={W - 120} height="124" rx="14" />)}<rect x="72" y="20" width={W - 144} height="100" rx="8" fill="none" stroke="#0b1224" strokeOpacity="0.5" strokeWidth="2" />{[80, W - 80].flatMap(x => [28, 112].map(y => <g key={x + '-' + y}><circle cx={x} cy={y} r="4.5" fill={Art.fill.metal} stroke="#e2e8f0" strokeWidth="0.8" /><path d={`M ${x - 3} ${y - 2} l 6 4`} stroke="#334155" strokeWidth="1.4" /></g>))}
          <rect y={FLOOR - 14} width={W} height={H - FLOOR + 14} fill={Art.fill.wood} /><rect y={FLOOR - 14} width={W} height={H - FLOOR + 14} fill="#0b0705" opacity="0.45" /><path d={`M 0 ${FLOOR - 14} H ${W} V ${FLOOR + 22} H 0 Z`} fill={Art.fill.woodLight} opacity="0.55" /><path d={`M 0 ${FLOOR - 14} H ${W}`} stroke="#ffd9a8" strokeWidth="2" /><path d={`M 0 ${FLOOR + 23} H ${W}`} stroke="#2a1507" strokeWidth="5" />
        </g>
        {cups.map((_, i) => button(i))}
        {cups.map((_, i) => cup(i))}
        <Art.Burst x={X[pour.i]} y={FLOOR - SIZES[cups[pour.i].size].h * Math.min(1, vol[pour.i] / cap(pour.i))} kind="splash" color={COLOR === '#f8fafc' ? '#e2e8f0' : COLOR} play={pour.n || null} size={0.8} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
