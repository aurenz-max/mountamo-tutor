function Display({ params, lumina }) {
  // Sandwich shop (ready for kindergarten): hear an order of two to four things and build it from the bottom up, first thing
  // first. A tap on a food puts it on top of the plate; a tap on the plate takes the top one off. The friend who ordered waits.
  // params.order: foods from the bottom up. params.foods: the four foods on the counter. params.friend: a Buddy.
  const W = 680, H = 470, ICON = { bread: '🍞', cheese: '🧀', tomato: '🍅', lettuce: '🥬', egg: '🍳' };
  const order = (Array.isArray(params.order) ? params.order : ['bread', 'cheese']).filter(f => ICON[f]), foods = (Array.isArray(params.foods) ? params.foods : ['cheese', 'bread', 'tomato', 'lettuce']).filter(f => ICON[f]).slice(0, 4), kind = params.friend || 'bunny';
  const [stack, setStack] = useState([]);
  const [off, setOff] = useState(0);
  useEffect(() => { lumina.goal(stack.length === order.length && stack.every((f, i) => f === order[i])); lumina.scene({ customer: kind, onThePlateFromTheBottomUp: stack.length ? stack : 'nothing yet', foodsOnTheCounter: foods }); }, [stack]);
  const add = f => { if (stack.length > 5) return; playSound('pop'); setStack(s => [...s, f]); };
  const takeOff = () => { if (!stack.length) return; playSound('whoosh'); setOff(n => n + 1); setStack(s => s.slice(0, -1)); };
  // Each layer is drawn from its own bottom edge, 0, upwards.
  const layer = f => ({
    bread: <g><path d="M -82 0 Q -92 -26 -70 -28 H 70 Q 92 -26 82 0 Z" fill="#e9b872" stroke="#ffc36e" strokeWidth="3.5" strokeLinejoin="round" /><path d="M -74 -21 Q 0 -27 74 -21" stroke="#fbe3b8" strokeWidth="7" fill="none" strokeLinecap="round" /></g>,
    cheese: <g><path d="M -88 -14 H 88 L 80 -2 L 58 -2 L 48 12 L 36 -2 H -30 L -44 10 L -58 -2 H -82 Z" fill="#fcd34d" stroke="#ffdd6e" strokeWidth="3" strokeLinejoin="round" /></g>,
    tomato: <g>{[-46, 0, 46].map(x => <g key={x}><rect x={x - 25} y="-15" width="50" height="15" rx="7" fill="#ef4444" stroke="#ff6e6e" strokeWidth="3" /><path d={`M ${x - 12} -8 h 24`} stroke="#fecaca" strokeWidth="3" strokeLinecap="round" /></g>)}</g>,
    lettuce: <path d="M -90 -2 Q -84 -18 -66 -13 Q -50 -22 -34 -13 Q -16 -22 0 -13 Q 16 -22 34 -13 Q 50 -22 66 -13 Q 84 -18 90 -2 Q 76 8 62 0 Q 46 10 30 0 Q 14 10 0 0 Q -14 10 -30 0 Q -46 10 -62 0 Q -76 8 -90 -2 Z" fill="#4ade80" stroke="#6effa3" strokeWidth="3" strokeLinejoin="round" />,
    egg: <g><path d="M -76 0 Q -80 -14 -40 -14 H 40 Q 80 -14 76 0 Z" fill="#fff" stroke="#94a3b8" strokeWidth="3" /><ellipse cy="-14" rx="26" ry="11" fill="#fbbf24" stroke="#d97706" strokeWidth="3" /></g>,
  }[f]);
  const TALL = { bread: 28, cheese: 14, tomato: 15, lettuce: 14, egg: 15 };
  let y = 312; const placed = stack.map(f => { const at = y; y -= TALL[f]; return at; });
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="ssWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401e" /><stop offset="1" stopColor="#4a2f19" /></linearGradient><clipPath id="ssView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#ssView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="#153423" />{Array.from({ length: 8 }, (_, r) => Array.from({ length: 9 }, (_, c) => <rect key={r + '-' + c} x={c * 80 - (r % 2) * 40 + 2} y={r * 34 + 2} width="76" height="30" rx="4" fill="#cde8da" opacity="0.12" />))}
            {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M ${i * 68} 0 h 68 V 44 q -34 28 -68 0 Z`} fill={i % 2 ? '#fff7ed' : '#ef4444'} stroke="#991b1b" strokeWidth="2" />)}
            <Buddy kind={kind} x={150} y={300} size={1.12} mood="calm" act={stack.length || off ? 'nod' : null} actKey={stack.length + off * 10} />
            <path d="M 0 288 H 680 V 470 H 0 Z" fill="url(#ssWood)" /><rect y="280" width="680" height="14" fill="#663e1e" stroke="#ffc06e" strokeWidth="2" />
            <ellipse cx="430" cy="322" rx="140" ry="20" fill="#000" opacity="0.16" />
          </g>
          <g id="plate" onClick={takeOff} style={{ cursor: 'pointer' }}><rect x="300" y="160" width="260" height="180" fill="#fff" fillOpacity="0.001" /><ellipse cx="430" cy="314" rx="136" ry="20" fill="#3a4c70" stroke="#94a3b8" strokeWidth="4" /><ellipse cx="430" cy="311" rx="96" ry="11" fill="none" stroke="#cbd5e1" strokeWidth="3" />{stack.map((f, i) => <g key={i} transform={`translate(430 ${placed[i]})`}>{layer(f)}</g>)}</g>
          {foods.map((f, i) => <g key={f} id={'food-' + f} onClick={() => add(f)} style={{ cursor: 'pointer' }} transform={`translate(${340 + (i - (foods.length - 1) / 2) * 158} 404)`}><rect x="-72" y="-44" width="144" height="96" rx="14" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="3" /><Drawn y="5" textAnchor="middle" dominantBaseline="central" fontSize="84" style={{ pointerEvents: 'none' }}>{ICON[f]}</Drawn></g>)}
        </g>
      </svg>
    </Panel>
  );
}
