function Display({ params, lumina }) {
  // Quick look (preschool, age 3): see one, two or three at a glance. A lid stands over a plate. It lifts by itself for a
  // moment and drops back; a tap on it gives another look, as often as wanted. Below are three plates, with one, two and
  // three things. The child taps the plate that has the same many; it slides up beside the lid. Any plate slides alike.
  // params.n: 1-3 under the lid. params.spread: how those lie, 'row' | 'heap' | 'tall'. params.under / params.plates: what
  // lies under the lid and on the plates ('cookie' | 'berry' | 'grape'). params.order: the plates' counts, left to right.
  // params.said: true when the ask wants the number, which the child can say.
  // It stands in the kit's Art.Scene (a kitchen, its tiled wall behind a wooden table); the lid wobbles at each look and a
  // plate that slides up lands with a pop, whichever plate it is.
  const W = 680, H = 450;
  const PIC = { cookie: '🍪', berry: '🍓', grape: '🍋' };
  const n = Math.max(1, Math.min(3, Number(params.n) || 1));
  const under = PIC[params.under] ? params.under : 'cookie', plates = PIC[params.plates] ? params.plates : 'cookie';
  const order = (Array.isArray(params.order) && params.order.length === 3 ? params.order : [2, 1, 3]).map(Number);
  const spread = ['heap', 'tall'].includes(params.spread) ? params.spread : 'row';
  const [looks, setLooks] = useState(0);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(null);
  const [taps, setTaps] = useState(0);
  const timer = useRef(null);

  const look = () => { clearTimeout(timer.current); setOpen(true); setLooks(l => l + 1); timer.current = setTimeout(() => setOpen(false), 2000); };
  useEffect(() => { const t = setTimeout(look, 900); return () => { clearTimeout(t); clearTimeout(timer.current); }; }, []);
  useEffect(() => { if (params.said) lumina.answer(n, [{ says: n === 1 ? 2 : n - 1, because: 'did not see them all in one look' }]); }, []);
  useEffect(() => {
    lumina.goal(pick !== null && order[pick] === n);
    lumina.scene({ lid: open ? 'up, the child can look' : looks ? 'down again' : 'down', looksSoFar: looks, plateBesideTheLid: pick === null ? 'none yet' : `the plate with ${order[pick]}` });
  }, [open, looks, pick]);

  // Where the things lie, for a plate about 150 wide.
  const LIE = {
    row: { 1: [[0, 0]], 2: [[-27, 0], [27, 0]], 3: [[-46, 0], [0, 0], [46, 0]] },
    heap: { 1: [[12, 3]], 2: [[-24, 9], [26, -7]], 3: [[-30, 9], [30, 9], [0, -14]] },
    tall: { 1: [[-16, 0]], 2: [[-30, -9], [22, 9]], 3: [[-40, -10], [0, 12], [40, -10]] },
  };
  const plate = (count, what, how) => <g>
    <Art.Shadow x={0} y={26} w={168} h={14} /><ellipse cy="8" rx="84" ry="32" fill="#cbd5e1" /><ellipse rx="84" ry="32" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" /><ellipse rx="62" ry="22" fill="none" stroke="#bae6fd" strokeWidth="4" />
    {LIE[how][count].map(([x, y], i) => <Drawn key={i} x={x} y={y - 12} textAnchor="middle" dominantBaseline="central" fontSize="46">{PIC[what]}</Drawn>)}
  </g>;
  const LID = { x: 220, y: 172 }, BESIDE = { x: 470, y: 178 }, home = i => ({ x: 130 + i * 210, y: 372 });

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="qlLid" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#64748b" /><stop offset="0.3" stopColor="#f1f5f9" /><stop offset="0.6" stopColor="#cbd5e1" /><stop offset="1" stopColor="#475569" /></linearGradient>
          <linearGradient id="qlWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a411f" /><stop offset="1" stopColor="#412a16" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="kitchen" ground={116} window={false}>
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M 0 116 H ${W} V ${H} H 0 Z`} fill="url(#qlWood)" /><path d={`M 0 116 H ${W} V ${H} H 0 Z`} fill={Art.fill.woodLight} opacity="0.45" /><rect y="110" width={W} height="10" fill="#633c1d" /><rect y="118" width={W} height="10" fill="#000" opacity="0.12" />
          {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M 0 ${150 + i * 64} Q 340 ${140 + i * 64} ${W} ${156 + i * 64}`} fill="none" stroke="#7c4a1e" strokeOpacity="0.25" strokeWidth="2" />)}
          <Art.Shadow x={340} y={426} w={620} h={12} /><rect x="30" y="294" width="620" height="134" rx="26" fill="#fb7185" /><rect x="30" y="294" width="620" height="134" rx="26" fill={Art.fill.shade} /><rect x="42" y="306" width="596" height="110" rx="18" fill="none" stroke="#ffe4e6" strokeWidth="4" strokeDasharray="14 10" />
          <ellipse id="beside" cx={BESIDE.x} cy={BESIDE.y + 4} rx="94" ry="40" fill="#000" fillOpacity="0.08" stroke="#7c4a1e" strokeWidth="3" strokeDasharray="10 8" />
        </g>
        {/* the plate under the lid, drawn only while the lid is up */}
        <g style={{ pointerEvents: 'none' }} transform={`translate(${LID.x} ${LID.y + 6})`}>{open ? plate(n, under, spread) : <g><Art.Shadow x={0} y={26} w={188} h={15} /><ellipse cy="4" rx="92" ry="34" fill="#cbd5e1" /></g>}</g>
        <g id="lid" onClick={look} style={{ cursor: 'pointer', transform: `translate(${LID.x}px, ${open ? LID.y - 116 : LID.y}px) rotate(${open ? -10 : 0}deg)`, transition: 'transform .3s ease-out' }}><Art.Bounce play={looks} kind="wobble">
          <path d="M -90 6 Q -88 -86 0 -88 Q 88 -86 90 6 Q 0 44 -90 6 Z" fill="url(#qlLid)" stroke="#334155" strokeWidth="2.5" /><path d="M -90 6 Q 0 44 90 6" fill="none" stroke="#f8fafc" strokeWidth="5" /><path d="M -58 -14 Q -50 -60 -14 -70" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.8" />
          <circle cy="-98" r="13" fill="#fbbf24" stroke="#ffd76e" strokeWidth="2.5" /><circle cy="-98" r="13" fill={Art.fill.sheen} />
        </Art.Bounce></g>
        {order.map((c, i) => {
          const p = pick === i ? BESIDE : home(i);
          return <g key={i} id={'plate-' + c} onClick={() => { setPick(i); setTaps(t => t + 1); }} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .4s ease-out' }}>
            <rect x="-88" y="-48" width="176" height="96" fill="transparent" /><g style={{ pointerEvents: 'none' }}>{plate(c, plates, 'row')}</g>
          </g>;
        })}
        <Art.Burst x={BESIDE.x} y={BESIDE.y + 10} kind="dust" play={taps} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
