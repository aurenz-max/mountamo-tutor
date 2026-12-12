function Display({ params, lumina }) {
  // Sock baskets (preschool, age 3): sort by colour. Two laundry baskets, each with one sock pegged on its front to show
  // what goes in. The child drags two or three socks from the mat into the baskets. A basket takes any sock, and a sock can
  // be taken out again. Size and pattern change from problem to problem; only the colour is sorted.
  // params.baskets: the two colours, left to right. params.socks: [{ colour, size: 'big' | 'small', mark: 'dots' | 'bands' }] (2-3).
  const W = 680, H = 450;
  const COL = { red: ['#ef4444', '#991b1b'], blue: ['#3b82f6', '#1e3a8a'], yellow: ['#facc15', '#a16207'], green: ['#22c55e', '#166534'], purple: ['#a855f7', '#6b21a8'], orange: ['#fb923c', '#9a3412'] };
  const baskets = Array.isArray(params.baskets) && params.baskets.length === 2 ? params.baskets : ['red', 'blue'];
  const socks = (Array.isArray(params.socks) && params.socks.length ? params.socks : [{ colour: 'blue' }, { colour: 'red' }]).slice(0, 3);
  const BX = [178, 502], RIM = 170;
  const home = i => ({ x: W / 2 + (i - (socks.length - 1) / 2) * 170, y: 376 });
  const [at, setAt] = useState(() => socks.map(() => -1));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(socks.every((s, i) => at[i] >= 0 && baskets[at[i]] === s.colour));
    const about = s => `${s.size === 'small' ? 'small ' : s.size === 'big' ? 'big ' : ''}${s.colour} sock${s.mark === 'dots' ? ' with dots' : s.mark === 'bands' ? ' with bands' : ''}`;
    lumina.scene({ sockPeggedOnEachBasket: baskets, onTheMat: socks.filter((s, i) => at[i] < 0).map(about), inTheBaskets: [0, 1].map(b => socks.filter((s, i) => at[i] === b).map(about)) });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const b = p.y > 318 ? -1 : p.x < W / 2 ? 0 : 1;
    setAt(a => a.map((x, j) => (j === i ? b : x)));
  };

  const SOCK = 'M -20 -46 H 16 V 2 Q 18 12 34 18 Q 50 26 44 40 Q 40 48 26 48 H 4 Q -18 46 -20 22 Z';
  const sock = (s, k) => {
    const [c, dark] = COL[s.colour] || COL.red;
    return <g transform={`scale(${k}) translate(-8 0)`}>
      <path d={SOCK} fill={c} stroke={dark} strokeWidth="3" strokeLinejoin="round" />
      {s.mark === 'dots' && <g fill="#fff">{[[-8, -18], [6, -6], [-8, 8], [8, 18], [24, 30], [2, 34]].map(([x, y]) => <circle key={x + '/' + y} cx={x} cy={y} r="4.5" />)}</g>}
      {s.mark === 'bands' && <g stroke="#fff" strokeWidth="6"><path d="M -18 -18 H 14 M -18 -2 H 14 M -17 14 H 18" /></g>}
      <rect x="-23" y="-50" width="42" height="15" rx="5" fill={dark} /><path d="M 30 22 Q 47 28 42 40 Q 38 46 28 46 Q 22 32 30 22 Z" fill={dark} opacity="0.5" /><path d="M -14 -28 V 18" stroke="#fff" strokeOpacity="0.4" strokeWidth="5" strokeLinecap="round" />
    </g>;
  };
  const size = s => (s.size === 'small' ? 0.72 : s.size === 'big' ? 1.2 : 1);
  const spot = i => { const same = at.map((x, j) => (x === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i); return { x: BX[at[i]] + (k - (same.length - 1) / 2) * 74, y: RIM - 16 }; };
  const one = i => {
    const held = drag && drag.i === i, inside = at[i] >= 0, p = held ? drag : inside ? spot(i) : home(i);
    return <g key={i} id={'sock-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.08 : 1})`, transition: held ? 'none' : 'transform .35s ease-out' }}>
      <rect x="-50" y="-60" width="100" height="120" fill="transparent" />
      {!held && !inside && <ellipse cy={52 * size(socks[i])} rx="40" ry="7" fill="#000" opacity="0.2" />}{sock(socks[i], size(socks[i]))}
    </g>;
  };
  const isHeld = i => !!drag && drag.i === i, all = socks.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="sbCane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0cf9b" /><stop offset="1" stopColor="#bf8a4e" /></linearGradient>
          <linearGradient id="sbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dbeafe" /><stop offset="1" stopColor="#eef2ff" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#sbWall)" />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${i * 62} 0 V 226`} stroke="#fff" strokeWidth="3" />)}{[46, 92, 138, 184].map(y => <path key={y} d={`M 0 ${y} H ${W}`} stroke="#fff" strokeWidth="3" />)}
          {/* a washing machine between the baskets */}
          <g transform="translate(340 100)"><rect x="-64" y="-84" width="128" height="206" rx="10" fill="#f8fafc" stroke="#94a3b8" strokeWidth="3" /><rect x="-64" y="-84" width="128" height="30" rx="8" fill="#cbd5e1" /><circle cx="-42" cy="-69" r="8" fill="#64748b" /><circle cy="16" r="46" fill="#94a3b8" /><circle cy="16" r="36" fill="#1e293b" /><path d="M -32 24 Q -14 12 4 24 T 34 22 Q 28 50 0 52 Q -26 48 -32 24 Z" fill="#64748b" /><path d="M -22 -2 Q -14 -16 2 -16" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" /></g>
          <path d={`M 0 226 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#c9b79c" />
          {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M ${i * 113} 226 L ${(i - 3) * 170 + 340} ${H}`} stroke="#a08c6c" strokeOpacity="0.5" strokeWidth="2" />)}
          <rect x="66" y="330" width="548" height="106" rx="24" fill="#000" opacity="0.14" /><rect x="66" y="324" width="548" height="106" rx="24" fill="#f8fafc" /><rect x="78" y="336" width="524" height="82" rx="16" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="12 9" />
          {BX.map(x => <g key={x}><ellipse cx={x} cy="300" rx="122" ry="15" fill="#000" opacity="0.25" /><ellipse cx={x} cy={RIM} rx="122" ry="24" fill="#7c5428" /></g>)}
        </g>
        {all.filter(i => at[i] >= 0 && !isHeld(i)).map(one)}
        {BX.map((x, b) => <g key={b} id={'basket-' + baskets[b]} style={{ pointerEvents: 'none' }} transform={`translate(${x} 0)`}>
          <path d={`M -122 ${RIM} Q 0 ${RIM + 46} 122 ${RIM} L 102 292 Q 0 316 -102 292 Z`} fill="url(#sbCane)" stroke="#8a5a2b" strokeWidth="3" />
          {[0.3, 0.55, 0.8].map(t => <path key={t} d={`M ${-122 + 20 * t} ${RIM + 122 * t} Q 0 ${RIM + 46 - 8 * t + 122 * t * 0.86} ${122 - 20 * t} ${RIM + 122 * t}`} fill="none" stroke="#8a5a2b" strokeOpacity="0.45" strokeWidth="3" />)}
          {[-84, -56, 56, 84].map(k => <path key={k} d={`M ${k * 1.02} ${RIM + 16} L ${k * 0.86} 300`} stroke="#8a5a2b" strokeOpacity="0.45" strokeWidth="3" />)}
          <path d={`M -122 ${RIM} Q 0 ${RIM + 46} 122 ${RIM}`} fill="none" stroke="#e8bd80" strokeWidth="13" strokeLinecap="round" />
          <g transform="translate(0 250)"><rect x="-40" y="-46" width="80" height="92" rx="10" fill="#fffdf5" stroke="#8a5a2b" strokeWidth="3" />{sock({ colour: baskets[b] }, 0.76)}<rect x="-6" y="-58" width="12" height="26" rx="3" fill="#d6a46c" stroke="#78350f" strokeWidth="2" /></g>
        </g>)}
        {all.filter(i => at[i] < 0 && !isHeld(i)).map(one)}
        {drag && one(drag.i)}
      </svg>
    </Panel>
  );
}
