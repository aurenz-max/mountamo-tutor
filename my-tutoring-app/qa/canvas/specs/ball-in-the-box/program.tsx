function Display({ params, lumina }) {
  // Preschool starter: the drag itself. A playroom, a big toy box and one or two toys on the floor. The child drags each
  // toy into the box. A tap makes the toy hop towards the box and back, which shows the way; let go half way and it stays.
  // It stands in the kit's Art.Scene playroom; every toy let go lands in a puff of dust, in the box or on the floor.
  // params.toys: [{ kind: 'ball' | 'car' | 'bear', x, y }] where each toy starts. params.box: 'left' or 'right'.
  // A library drawing w wide, its middle at cx and its foot on y = foot; flip turns it to face right.
  const PIC = { 'teddy-bear': [0.998, 1.213], 'car': [1.300, 0.592], 'potted-plant': [1.042, 1.161] };
  const pic = (thing, emoji, cx, foot, w, flip) => { const F = w / PIC[thing][0], h = PIC[thing][1] * F; return <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`} style={{ pointerEvents: 'none' }}><Drawn thing={thing} y={foot - h / 2 - Math.min(0.55 * F - h / 2, 0.15 * F)} fontSize={F} textAnchor="middle" dominantBaseline="central">{emoji}</Drawn></g>; };
  const W = 680, H = 430, FLOOR = 236;
  const toys = (Array.isArray(params.toys) && params.toys.length ? params.toys : [{ kind: 'ball', x: 250, y: 350 }]).slice(0, 3);
  const left = params.box === 'left', BX = left ? 24 : 416, BW = 240, BT = 244, BB = 396; // the box: left edge, width, rim, foot
  const NAMES = { ball: 'ball', car: 'toy car', bear: 'teddy bear' };
  const [at, setAt] = useState(() => toys.map(t => ({ x: Number(t.x) || 250, y: Number(t.y) || 350, in: false })));
  const [drag, setDrag] = useState(null); // { i, finger, x, y, x0, y0 }
  const [hop, setHop] = useState(null);   // { i, n }
  const [thump, setThump] = useState(0);
  const [land, setLand] = useState(null); // { x, y, n }: where the last toy was let go, for its puff of dust
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(at.every(a => a.in));
    lumina.scene({ toysOnTheFloor: toys.filter((t, i) => !at[i].in).map(t => NAMES[t.kind]), toysInTheBox: toys.filter((t, i) => at[i].in).map(t => NAMES[t.kind]) });
  }, [at]);

  const spot = i => ({ x: BX + BW / 2 + (i - (toys.length - 1) / 2) * 92, y: BT - 2 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { if (!at[i].in) setHop(h => ({ i, n: (h ? h.n : 0) + 1 })); return; }
    setHop(null);
    const inside = p.x > BX - 30 && p.x < BX + BW + 30 && p.y > 90;
    if (inside) setThump(n => n + 1);
    setLand(l => ({ ...(inside ? spot(i) : { x: Math.max(50, Math.min(W - 50, p.x)), y: Math.max(300, Math.min(376, p.y)) + 40 }), n: (l ? l.n : 0) + 1 }));
    setAt(a => a.map((o, k) => (k === i ? (inside ? { ...o, in: true } : { x: Math.max(50, Math.min(W - 50, p.x)), y: Math.max(300, Math.min(376, p.y)), in: false }) : o)));
  };

  const KIND = {
    ball: () => <g>
      <circle r="46" fill="#f8fafc" />
      {['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'].map((c, k) => <path key={c} d="M 0 -8 C 22 -14 36 -22 43 -16 A 46 46 0 0 1 43 16 C 30 14 14 6 0 -8 Z" fill={c} transform={`rotate(${k * 90} 0 0)`} />)}
      <circle r="9" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" /><circle r="46" fill="url(#bbBall)" stroke="#1e293b" strokeOpacity="0.5" strokeWidth="2" />
      <ellipse cx="-17" cy="-22" rx="12" ry="7" fill="#fff" opacity="0.7" transform="rotate(-38 -17 -22)" />
    </g>,
    car: inBox => pic('car', '🚗', 0, inBox ? 8 : 44, 128, true),
    bear: () => pic('teddy-bear', '🧸', 0, 50, 104),
  };
  const toyEl = i => {
    const held = drag && drag.i === i, a = at[i], p = held ? drag : a.in ? spot(i) : a, hopping = hop && hop.i === i && !held;
    return <g key={i} id={'toy-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s cubic-bezier(.4,1.5,.6,1)' }}>
      <circle r="58" fill="transparent" />
      {!held && !a.in && <ellipse cy="46" rx="46" ry="9" fill="#000" opacity="0.28" />}
      <g key={hopping ? hop.n : 'still'} className={hopping ? 'bbHop' : ''} style={{ '--go': `${left ? -70 : 70}px` }}><g transform={held ? 'scale(1.08)' : ''}>{(KIND[toys[i].kind] || KIND.ball)(a.in && !held)}</g></g>
    </g>;
  };
  const order = toys.map((_, i) => i).sort((a, b) => (drag && drag.i === a ? 1 : 0) - (drag && drag.i === b ? 1 : 0));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="bbBall" cx="0.35" cy="0.28" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.42" /></radialGradient>
          <linearGradient id="bbShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></linearGradient>
          <style>{`.bbHop{animation:bbHop .9s ease-in-out}@keyframes bbHop{0%{transform:translate(0,0)}25%{transform:translate(calc(var(--go)*.5),-44px)}50%{transform:translate(var(--go),0)}75%{transform:translate(calc(var(--go)*.5),-30px)}100%{transform:translate(0,0)}}.bbThump{animation:bbThump .4s ease-out;transform-box:fill-box;transform-origin:50% 100%}@keyframes bbThump{35%{transform:scale(1.05,.93)}70%{transform:scale(.98,1.04)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="room" ground={FLOOR} window={324}>
        <g style={{ pointerEvents: 'none' }}>
          <g transform={`translate(${left ? 470 : 40} 96)`}><rect x="4" y="10" width="160" height="12" rx="2" fill="#000" opacity="0.16" /><path d="M 0 0 l 8 -6 h 152 l -8 6 Z" fill={Art.fill.woodLight} /><rect width="152" height="12" rx="2" fill={Art.fill.wood} stroke="#f0b574" strokeWidth="1" />
            {[[14, 40, '#ef4444'], [30, 48, '#3b82f6'], [46, 36, '#f59e0b'], [60, 44, '#10b981']].map(([x, h, c]) => <g key={x}><rect x={x} y={-h} width="13" height={h} rx="2" fill={c} /><rect x={x} y={-h} width="13" height={h} rx="2" fill="url(#bbShade)" /><rect x={x + 2} y={-h + 7} width="9" height="3" fill="#fff" opacity="0.7" /></g>)}
            {pic('potted-plant', '🪴', 120, 1, 50)}</g>
          <Art.Rug x={330} y={348} rx={296} ry={58} color="#2dd4bf" />
        </g>
        {/* the toy box: lid and back, then the toys inside, then the front */}
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx={BX + BW / 2} cy={BB + 4} rx={BW * 0.56} ry="14" fill="#000" opacity="0.35" />
          <path d={`M ${BX + 10} ${BT - 26} L ${BX + 2} ${BT - 104} Q ${BX + 2} ${BT - 112} ${BX + 12} ${BT - 112} H ${BX + BW - 12} Q ${BX + BW - 2} ${BT - 112} ${BX + BW - 2} ${BT - 104} L ${BX + BW - 10} ${BT - 26} Z`} fill={Art.fill.wood} stroke="#f0b574" strokeWidth="2.5" />
          <path d={`M ${BX + 10} ${BT - 26} L ${BX + 2} ${BT - 104} Q ${BX + 2} ${BT - 112} ${BX + 12} ${BT - 112} H ${BX + BW - 12} Q ${BX + BW - 2} ${BT - 112} ${BX + BW - 2} ${BT - 104} L ${BX + BW - 10} ${BT - 26} Z`} fill={Art.fill.shade} />
          <path d={`M ${BX + 24} ${BT - 34} L ${BX + 18} ${BT - 98} H ${BX + BW - 18} L ${BX + BW - 24} ${BT - 34} Z`} fill="#4a2409" />{[1, 2].map(k => <path key={k} d={`M ${BX + 24} ${BT - 98 + k * 21} H ${BX + BW - 24}`} stroke="#8a4d1a" strokeWidth="2" />)}
          <path d={`M ${BX} ${BT} L ${BX + 10} ${BT - 28} H ${BX + BW - 10} L ${BX + BW} ${BT} Z`} fill="#3b1d06" />
          <path d={`M ${BX + 10} ${BT - 28} H ${BX + BW - 10}`} stroke="#d97706" strokeWidth="4" />
        </g>
        {order.filter(i => at[i].in && !(drag && drag.i === i)).map(toyEl)}
        <g id="box" key={'t' + thump} className={thump ? 'bbThump' : ''} style={{ pointerEvents: 'none' }}>
          <rect x={BX} y={BT} width={BW} height={BB - BT} rx="6" fill={Art.fill.woodLight} stroke="#ffd9a8" strokeWidth="2" /><rect x={BX} y={BT} width={BW} height={BB - BT} rx="6" fill="#c9701a" opacity="0.38" /><rect x={BX} y={BT} width={BW} height={BB - BT} rx="8" fill="url(#bbShade)" />
          {[1, 2, 3].map(k => <path key={k} d={`M ${BX + 4} ${BT + k * 38} H ${BX + BW - 4}`} stroke="#5b2c0a" strokeWidth="2.5" />)}{[1, 2, 3].map(k => <path key={k} d={`M ${BX + 4} ${BT + k * 38 + 2} H ${BX + BW - 4}`} stroke="#ffe0b0" strokeWidth="1.2" opacity="0.5" />)}{[[54, 18, 70], [120, 58, 60], [44, 96, 90], [150, 130, 50]].map(([x, y, w]) => <path key={x} d={`M ${BX + x} ${BT + y} q ${w / 2} -5 ${w} 0`} stroke="#7a3f12" strokeWidth="1.4" fill="none" opacity="0.55" />)}
          {[0, 1].map(k => <g key={k}><rect x={BX + (k ? BW - 26 : 0)} y={BT} width="26" height={BB - BT} rx="4" fill={Art.fill.wood} stroke="#f0b574" strokeWidth="1.4" /><circle cx={BX + (k ? BW - 13 : 13)} cy={BT + 18} r="4" fill={Art.fill.gold} stroke="#fff3c4" strokeWidth="0.8" /><circle cx={BX + (k ? BW - 13 : 13)} cy={BB - 18} r="4" fill={Art.fill.gold} stroke="#fff3c4" strokeWidth="0.8" /></g>)}
          <path transform={`translate(${BX + BW / 2} ${(BT + BB) / 2 + 4}) scale(1.9)`} d="M 0 -24 L 7 -8 L 24 -7 L 11 4 L 15 21 L 0 12 L -15 21 L -11 4 L -24 -7 L -7 -8 Z" fill={Art.fill.gold} stroke="#fff3c4" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x={BX - 5} y={BT - 6} width={BW + 10} height="13" rx="4" fill={Art.fill.woodLight} stroke="#ffd9a8" strokeWidth="1.6" /><rect x={BX} y={BT - 4} width={BW} height="3" rx="1.5" fill="#fef3c7" opacity="0.8" />
        </g>
        {order.filter(i => !at[i].in || (drag && drag.i === i)).map(toyEl)}
        {land && <Art.Burst x={land.x} y={land.y} kind="dust" play={land.n} size={1.3} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
