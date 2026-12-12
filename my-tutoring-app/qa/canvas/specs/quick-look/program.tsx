function Display({ params, lumina }) {
  // Quick look (preschool, age 3): see one, two or three at a glance. A lid stands over a plate. It lifts by itself for a
  // moment and drops back; a tap on it gives another look, as often as wanted. Below are three plates, with one, two and
  // three things. The child taps the plate that has the same many; it slides up beside the lid. Any plate slides alike.
  // params.n: 1-3 under the lid. params.spread: how those lie, 'row' | 'heap' | 'tall'. params.under / params.plates: what
  // lies under the lid and on the plates ('cookie' | 'berry' | 'grape'). params.order: the plates' counts, left to right.
  // params.said: true when the ask wants the number, which the child can say.
  const W = 680, H = 450;
  const PIC = { cookie: '🍪', berry: '🍓', grape: '🍋' };
  const n = Math.max(1, Math.min(3, Number(params.n) || 1));
  const under = PIC[params.under] ? params.under : 'cookie', plates = PIC[params.plates] ? params.plates : 'cookie';
  const order = (Array.isArray(params.order) && params.order.length === 3 ? params.order : [2, 1, 3]).map(Number);
  const spread = ['heap', 'tall'].includes(params.spread) ? params.spread : 'row';
  const [looks, setLooks] = useState(0);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(null);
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
    <ellipse cy="26" rx="82" ry="14" fill="#000" opacity="0.28" /><ellipse cy="8" rx="84" ry="32" fill="#cbd5e1" /><ellipse rx="84" ry="32" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" /><ellipse rx="62" ry="22" fill="none" stroke="#bae6fd" strokeWidth="4" />
    {LIE[how][count].map(([x, y], i) => <text key={i} x={x} y={y - 12} textAnchor="middle" dominantBaseline="central" fontSize="46">{PIC[what]}</text>)}
  </g>;
  const LID = { x: 220, y: 172 }, BESIDE = { x: 470, y: 178 }, home = i => ({ x: 130 + i * 210, y: 372 });

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="qlLid" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#64748b" /><stop offset="0.3" stopColor="#f1f5f9" /><stop offset="0.6" stopColor="#cbd5e1" /><stop offset="1" stopColor="#475569" /></linearGradient>
          <linearGradient id="qlWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d6a46c" /><stop offset="1" stopColor="#9a6534" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="#fde9c8" />
          {Array.from({ length: 5 }, (_, r) => Array.from({ length: 12 }, (_, c) => <rect key={r + '-' + c} x={c * 60 - (r % 2) * 30} y={r * 24 - 6} width="58" height="22" rx="2" fill="#fff7ed" opacity="0.75" />))}
          <path d={`M 0 116 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#qlWood)" /><rect y="110" width={W} height="10" fill="#e8c08e" />
          {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M 0 ${150 + i * 64} Q 340 ${140 + i * 64} ${W} ${156 + i * 64}`} fill="none" stroke="#7c4a1e" strokeOpacity="0.25" strokeWidth="2" />)}
          <rect x="30" y="300" width="620" height="134" rx="26" fill="#000" opacity="0.16" /><rect x="30" y="294" width="620" height="134" rx="26" fill="#fb7185" /><rect x="42" y="306" width="596" height="110" rx="18" fill="none" stroke="#ffe4e6" strokeWidth="4" strokeDasharray="14 10" />
          <ellipse id="beside" cx={BESIDE.x} cy={BESIDE.y + 4} rx="94" ry="40" fill="#000" fillOpacity="0.08" stroke="#7c4a1e" strokeWidth="3" strokeDasharray="10 8" />
        </g>
        {/* the plate under the lid, drawn only while the lid is up */}
        <g style={{ pointerEvents: 'none' }} transform={`translate(${LID.x} ${LID.y + 6})`}>{open ? plate(n, under, spread) : <g><ellipse cy="26" rx="94" ry="15" fill="#000" opacity="0.28" /><ellipse cy="4" rx="92" ry="34" fill="#cbd5e1" /></g>}</g>
        <g id="lid" onClick={look} style={{ cursor: 'pointer', transform: `translate(${LID.x}px, ${open ? LID.y - 116 : LID.y}px) rotate(${open ? -10 : 0}deg)`, transition: 'transform .3s ease-out' }}>
          <path d="M -90 6 Q -88 -86 0 -88 Q 88 -86 90 6 Q 0 44 -90 6 Z" fill="url(#qlLid)" stroke="#334155" strokeWidth="2.5" /><path d="M -90 6 Q 0 44 90 6" fill="none" stroke="#f8fafc" strokeWidth="5" /><path d="M -58 -14 Q -50 -60 -14 -70" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity="0.8" />
          <circle cy="-98" r="13" fill="#fbbf24" stroke="#92400e" strokeWidth="2.5" />
        </g>
        {order.map((c, i) => {
          const p = pick === i ? BESIDE : home(i);
          return <g key={i} id={'plate-' + c} onClick={() => setPick(i)} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .4s ease-out' }}>
            <rect x="-88" y="-48" width="176" height="96" fill="transparent" /><g style={{ pointerEvents: 'none' }}>{plate(c, plates, 'row')}</g>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
