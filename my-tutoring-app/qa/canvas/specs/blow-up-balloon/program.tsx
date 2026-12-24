function Display({ params, lumina }) {
  // Blow Up the Balloon (preschool, age 3): press and hold the pump and the balloon grows; let go and it stays that big.
  // Hold too long and it pops, and a new flat balloon goes on. Big and little, and stopping in time, with one hand action.
  // When any balloon will do ('any'), a pop is a balloon blown all the way up: the scraps stay on the pump and it is done.
  // The kit's useHold turns the time held into the balloon; Buddy is the friend each balloon is for.
  // params.want: one entry per pump, left to right: 'any' | 'big' | 'little'. params.friends: who each balloon is for
  // ('bear' | 'bunny' | 'none'), same order. params.colors: balloon colours, same order.
  const W = 680, H = 450, FLAT = 16, POP = 120, RATE = 0.02;
  const want = (Array.isArray(params.want) && params.want.length ? params.want : ['any']).slice(0, 2);
  const friends = Array.isArray(params.friends) ? params.friends : [];
  const colors = Array.isArray(params.colors) && params.colors.length ? params.colors : ['#ef4444', '#3b82f6'];
  const n = want.length;
  const X = n === 1 ? [300] : [190, 470];
  // A little balloon is a hold of 1 to 2.6 seconds: a three-year-old's shortest hold on Bunny's was 2.4 (2026-12-22).
  const LITTLE = [36, 68];
  const word = r => (r < LITTLE[0] ? 'flat' : r <= LITTLE[1] ? 'little' : r < 88 ? 'middle-sized' : 'big');
  const whose = i => (friends[i] && friends[i] !== 'none' ? friends[i] + "'s balloon" : 'the balloon');
  const [base, setBase] = useState(() => want.map(() => FLAT));
  const [pops, setPops] = useState(0);
  const [burst, setBurst] = useState(null);
  const [popped, setPopped] = useState(() => want.map(() => false));
  const [lastHold, setLastHold] = useState('none yet');
  const spent = useRef(null);
  const hold = useHold({
    max: 8000,
    onRelease: (id, ms) => {
      const i = Number(String(id).split('-')[1]);
      if (spent.current === i) { spent.current = null; return; }
      if (popped[i]) return;
      const r = Math.min(POP, base[i] + ms * RATE);
      setLastHold(`let go before it popped, and ${whose(i)} is now ${word(r)}${r > LITTLE[1] ? '. It cannot shrink: more pumping pops it, and then a new flat one goes on' : ''}`);
      setBase(b => b.map((r, k) => (k === i ? Math.min(POP, r + ms * RATE) : r)));
    },
  });
  const heldI = hold.held ? Number(String(hold.held).split('-')[1]) : null;
  const size = i => (heldI === i && spent.current !== i && !popped[i] ? base[i] + hold.ms * RATE : base[i]);
  useEffect(() => {
    if (heldI === null || spent.current === heldI || popped[heldI]) return;
    if (size(heldI) >= POP) {
      spent.current = heldI;
      playSound('pop');
      setPops(p => p + 1);
      setLastHold(`held so long that ${whose(heldI)} popped${want[heldI] === 'any' ? '' : '; a new flat one is on the pump, and a shorter hold makes a smaller balloon'}`);
      setBurst({ i: heldI, k: Date.now() });
      setBase(b => b.map((r, k) => (k === heldI ? FLAT : r)));
      if (want[heldI] === 'any') setPopped(p => p.map((x, k) => x || k === heldI));
    }
  }, [hold.ms]);
  useEffect(() => { if (!burst) return; const t = setTimeout(() => setBurst(null), 700); return () => clearTimeout(t); }, [burst]);

  const fits = (w, r) => (w === 'big' ? r >= 88 : w === 'little' ? r >= LITTLE[0] && r <= LITTLE[1] : r >= 55);
  useEffect(() => {
    lumina.goal(base.every((r, i) => popped[i] || fits(want[i], r)));
    lumina.scene({
      balloons: base.map((r, i) => `${whose(i)} ${popped[i] ? 'got as big as it could and popped, which is fine here' : 'is ' + word(r)}`),
      someoneIsPumping: heldI !== null ? 'yes' : 'no',
      balloonsThatPopped: pops,
      lastHold,
    });
  }, [base, heldI !== null, pops, popped, lastHold]);

  const balloon = (i) => {
    const r = size(i), x = X[i], knotY = 300, cy = knotY - r * 1.15, c = colors[i % colors.length];
    return <g key={'b' + i} style={{ pointerEvents: 'none' }}>
      <path d={`M ${x} ${knotY} Q ${x - 10} ${knotY + 20} ${x} ${knotY + 38}`} fill="none" stroke="#e2e8f0" strokeWidth="3" />
      {popped[i] ? <path d={`M ${x - 6} ${knotY} Q ${x - 34} ${knotY - 16} ${x - 40} ${knotY + 14} L ${x - 24} ${knotY + 6} L ${x - 20} ${knotY + 26} Q ${x - 8} ${knotY + 16} ${x} ${knotY + 6} Q ${x + 10} ${knotY + 20} ${x + 24} ${knotY + 24} L ${x + 24} ${knotY + 6} L ${x + 42} ${knotY + 8} Q ${x + 30} ${knotY - 18} ${x + 6} ${knotY} Z`} fill={c} stroke={Art.line(c)} strokeOpacity="0.35" strokeWidth="3" strokeLinejoin="round" /> : <g>
        <ellipse cx={x} cy={cy} rx={r} ry={r * 1.15} fill={c} stroke={Art.line(c)} strokeOpacity="0.35" strokeWidth="3" />
        <ellipse cx={x} cy={cy} rx={r} ry={r * 1.15} fill={Art.fill.sheen} />
        <ellipse cx={x - r * 0.35} cy={cy - r * 0.45} rx={r * 0.18} ry={r * 0.3} fill="#fff" opacity="0.45" transform={`rotate(-25 ${x - r * 0.35} ${cy - r * 0.45})`} />
      </g>}
      <path d={`M ${x - 7} ${knotY + 4} L ${x} ${knotY - 4} L ${x + 7} ${knotY + 4} Z`} fill={c} />
      {burst && burst.i === i && <g key={burst.k}>{Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4; return <path key={k} d={`M ${x + Math.cos(a) * 40} ${150 + Math.sin(a) * 40} L ${x + Math.cos(a) * 90} ${150 + Math.sin(a) * 90}`} stroke="#fde047" strokeWidth="6" strokeLinecap="round" />; })}</g>}
      <Art.Burst x={x} y={150} kind="pop" play={burst && burst.i === i ? burst.k : 0} color={c} size={1.6} />
    </g>;
  };
  const pump = (i) => {
    const x = X[i], down = heldI === i;
    return <g key={'p' + i} {...hold.bind('pump-' + i)} aria-label="pump">
      <rect x={x - 70} y="330" width="140" height="112" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>
        <Art.Shadow x={x} y={438} w={100} />
        <rect x={x - 14} y={down ? 352 : 340} width="28" height="40" fill={Art.fill.metal} />
        <rect x={x - 62} y={down ? 336 : 322} width="124" height="30" rx="15" fill="#f97316" stroke="#ffa96e" strokeWidth="4" />
        <rect x={x - 62} y={down ? 336 : 322} width="124" height="30" rx="15" fill={Art.fill.shade} />
        <rect x={x - 34} y="384" width="68" height="56" rx="8" fill="#64748b" stroke="#6ea9ff" strokeWidth="4" />
        <rect x={x - 34} y="384" width="68" height="56" rx="8" fill={Art.fill.cylinder} />
        {down && <Art.Burst x={x} y={390} kind="dust" play={1} size={0.7} />}
      </g>
    </g>;
  };
  const friend = (i) => {
    const f = friends[i];
    if (!f || f === 'none') return null;
    const fx = n === 1 ? 500 : X[i] + (i === 0 ? -120 : 120);
    return <Buddy key={'f' + i} id={'friend-' + i} kind={f} x={Math.max(60, Math.min(620, fx))} y={440} size={f === 'bunny' ? 0.62 : 0.95} mood="calm" />;
  };

  return (
    <Panel title="Balloon Day" caption="Hold the orange pump. Let go to stop.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <Art.Scene w={W} h={H} place="park" ground={392} sun={{ x: 610, y: 64 }}>
        {want.map((_, i) => friend(i))}
        {want.map((_, i) => balloon(i))}
        {want.map((_, i) => pump(i))}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
