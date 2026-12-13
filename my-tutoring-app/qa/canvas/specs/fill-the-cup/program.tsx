function Display({ params, lumina }) {
  // Fill the Cup (preschool, age 4): a juice machine with a button over each cup. Hold a button and juice pours; let go
  // and it stops. Fill a cup to the top without spilling, to a line, and a big and a little cup (the little one fills
  // sooner). How much a cup holds, and stopping in time. The kit's useHold pours.
  // params.cups: one entry per cup, left to right: { size: 'big' | 'little' | 'tall', want: 'full' | 'line', line: 0-1 }.
  // params.drink: 'juice' | 'milk' | 'water'.
  const W = 680, H = 450, FLOW = 0.04, TOP = 120, FLOOR = 370;
  const SIZES = { big: { w: 150, h: 170, cap: 150 }, little: { w: 92, h: 96, cap: 50 }, tall: { w: 86, h: 200, cap: 110 } };
  const cups = (Array.isArray(params.cups) && params.cups.length ? params.cups : [{ size: 'big', want: 'full' }]).slice(0, 2)
    .map(c => ({ size: SIZES[c.size] ? c.size : 'big', want: c.want === 'line' ? 'line' : 'full', line: Math.max(0.2, Math.min(0.8, Number(c.line) || 0.5)) }));
  const COLOR = { juice: '#fb923c', milk: '#f8fafc', water: '#7dd3fc' }[params.drink] || '#fb923c';
  const n = cups.length, X = n === 1 ? [340] : [220, 460];
  const [vol, setVol] = useState(() => cups.map(() => 0));
  const hold = useHold({ max: 9000, onRelease: (id, ms) => { const i = Number(String(id).split('-')[1]); setVol(v => v.map((x, k) => (k === i ? x + ms * FLOW : x))); } });
  const heldI = hold.held ? Number(String(hold.held).split('-')[1]) : null;
  const live = cups.map((c, i) => vol[i] + (heldI === i ? hold.ms * FLOW : 0));
  const cap = i => SIZES[cups[i].size].cap;
  const spilt = i => live[i] > cap(i) + 25;
  const fits = i => { const f = vol[i] / cap(i); return vol[i] <= cap(i) + 25 && (cups[i].want === 'full' ? f >= 0.86 : Math.abs(f - cups[i].line) <= 0.12); };
  const word = i => { const f = vol[i] / cap(i); return vol[i] > cap(i) + 25 ? 'so full it spilt over' : f >= 0.86 ? 'full to the top' : f > 0.6 ? 'more than half full' : f > 0.4 ? 'about half full' : f > 0.05 ? 'a little in it' : 'empty'; };
  useEffect(() => {
    lumina.goal(cups.every((_, i) => fits(i)));
    lumina.scene({ cups: cups.map((c, i) => `the ${c.size} cup${c.want === 'line' ? ' with a line on it' : ''} is ${word(i)}`), pouring: heldI === null ? 'no' : 'yes' });
  }, [vol, heldI !== null]);

  const cup = i => {
    const s = SIZES[cups[i].size], x = X[i], top = FLOOR - s.h, f = Math.min(1, live[i] / s.cap), lvl = FLOOR - s.h * f;
    const shape = `M ${x - s.w / 2} ${top} L ${x - s.w / 2 + 10} ${FLOOR} H ${x + s.w / 2 - 10} L ${x + s.w / 2} ${top} Z`;
    return <g key={'c' + i} style={{ pointerEvents: 'none' }}>
      <clipPath id={'fc' + i}><path d={shape} /></clipPath>
      <path d={shape} fill="#e0f2fe" fillOpacity="0.35" />
      <rect x={x - s.w / 2} y={lvl} width={s.w} height={FLOOR - lvl} fill={COLOR} clipPath={`url(#fc${i})`} />
      {cups[i].want === 'line' && <path d={`M ${x - s.w / 2 + 4} ${FLOOR - s.h * cups[i].line} H ${x + s.w / 2 - 4}`} stroke="#0f172a" strokeWidth="4" strokeDasharray="10 6" />}
      <path d={shape} fill="none" stroke="#f8fafc" strokeWidth="5" strokeLinejoin="round" />
      {spilt(i) && <g><path d={`M ${x + s.w / 2} ${top} q 10 ${s.h / 2} 4 ${s.h}`} stroke={COLOR} strokeWidth="9" fill="none" strokeLinecap="round" /><ellipse cx={x + s.w / 2 + 26} cy={FLOOR + 8} rx="46" ry="10" fill={COLOR} /></g>}
      {heldI === i && <rect x={x - 6} y={TOP + 30} width="12" height={Math.max(0, lvl - TOP - 30)} fill={COLOR} />}
    </g>;
  };
  const button = i => {
    const x = X[i], down = heldI === i;
    return <g key={'t' + i} {...hold.bind('tap-' + i)} aria-label="juice button">
      <rect x={x - 60} y="20" width="120" height="110" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>
        <rect x={x - 14} y={TOP} width="28" height="30" fill="#64748b" />
        <circle cx={x} cy={down ? 74 : 68} r="40" fill="#a855f7" stroke="#3b0764" strokeWidth="5" />
        <circle cx={x - 12} cy={down ? 62 : 56} r="10" fill="#fff" opacity="0.35" />
      </g>
    </g>;
  };
  return (
    <Panel title="Juice Machine" caption="Hold a purple button to pour. Let go to stop.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect width={W} height={H} rx="14" fill="#fde68a" />
        <rect x="60" y="8" width={W - 120} height="124" rx="16" fill="#334155" />
        <rect x="0" y={FLOOR} width={W} height={H - FLOOR} fill="#a16207" />
        {cups.map((_, i) => button(i))}
        {cups.map((_, i) => cup(i))}
      </svg>
    </Panel>
  );
}
