function Display({ params, lumina }) {
  // Preschool starter: the drag itself. A playroom, a big toy box and one or two toys on the floor. The child drags each
  // toy into the box. A tap makes the toy hop towards the box and back, which shows the way; let go half way and it stays.
  // params.toys: [{ kind: 'ball' | 'car' | 'bear', x, y }] where each toy starts. params.box: 'left' or 'right'.
  const W = 680, H = 430, FLOOR = 236;
  const toys = (Array.isArray(params.toys) && params.toys.length ? params.toys : [{ kind: 'ball', x: 250, y: 350 }]).slice(0, 3);
  const left = params.box === 'left', BX = left ? 24 : 416, BW = 240, BT = 244, BB = 396; // the box: left edge, width, rim, foot
  const NAMES = { ball: 'ball', car: 'toy car', bear: 'teddy bear' };
  const [at, setAt] = useState(() => toys.map(t => ({ x: Number(t.x) || 250, y: Number(t.y) || 350, in: false })));
  const [drag, setDrag] = useState(null); // { i, finger, x, y, x0, y0 }
  const [hop, setHop] = useState(null);   // { i, n }
  const [thump, setThump] = useState(0);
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
    setAt(a => a.map((o, k) => (k === i ? (inside ? { ...o, in: true } : { x: Math.max(50, Math.min(W - 50, p.x)), y: Math.max(300, Math.min(376, p.y)), in: false }) : o)));
  };

  const KIND = {
    ball: () => <g>
      <circle r="46" fill="#f8fafc" />
      {['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'].map((c, k) => <path key={c} d="M 0 -8 C 22 -14 36 -22 43 -16 A 46 46 0 0 1 43 16 C 30 14 14 6 0 -8 Z" fill={c} transform={`rotate(${k * 90} 0 0)`} />)}
      <circle r="9" fill="#fff" stroke="#cbd5e1" strokeWidth="1.5" /><circle r="46" fill="url(#bbBall)" stroke="#1e293b" strokeOpacity="0.5" strokeWidth="2" />
      <ellipse cx="-17" cy="-22" rx="12" ry="7" fill="#fff" opacity="0.7" transform="rotate(-38 -17 -22)" />
    </g>,
    car: () => <g transform="translate(0 4)">
      <path d="M -56 22 V -2 Q -56 -10 -46 -12 L -30 -14 L -18 -36 Q -15 -41 -8 -41 H 18 Q 24 -41 28 -36 L 40 -14 L 50 -10 Q 57 -7 57 2 V 22 Z" fill="#8b5cf6" stroke="#3b0764" strokeWidth="2" />
      <path d="M -56 22 V -2 Q -56 -10 -46 -12 L -30 -14 L -18 -36 Q -15 -41 -8 -41 H 18 Q 24 -41 28 -36 L 40 -14 L 50 -10 Q 57 -7 57 2 V 22 Z" fill="url(#bbShade)" />
      <path d="M -24 -14 L -13 -34 H 2 V -14 Z M 7 -34 H 20 L 31 -14 H 7 Z" fill="url(#bbGlass)" stroke="#3b0764" strokeWidth="2" />
      <rect x="-56" y="4" width="113" height="5" fill="#fde047" /><circle cx="53" cy="-2" r="5" fill="#fef9c3" /><rect x="-60" y="16" width="120" height="8" rx="4" fill="#4c1d95" />
      {[-32, 34].map(x => <g key={x}><circle cx={x} cy="24" r="17" fill="#1f2937" /><circle cx={x} cy="24" r="9" fill="#f1f5f9" /><circle cx={x} cy="24" r="4" fill="#f59e0b" /><path d={`M ${x - 12} 15 A 15 15 0 0 1 ${x + 2} 10`} fill="none" stroke="#9ca3af" strokeWidth="2" /></g>)}
    </g>,
    bear: () => <g>
      {[[-26, 34], [26, 34]].map(([x, y]) => <g key={x}><ellipse cx={x} cy={y} rx="19" ry="16" fill="#a16207" stroke="#713f12" strokeWidth="2" /><ellipse cx={x} cy={y + 2} rx="10" ry="8" fill="#e7c78f" /></g>)}
      <ellipse cy="18" rx="34" ry="32" fill="#b7791f" stroke="#713f12" strokeWidth="2" /><ellipse cy="22" rx="20" ry="20" fill="#e7c78f" />
      {[-1, 1].map(s => <ellipse key={s} cx={s * 38} cy="10" rx="12" ry="20" fill="#a16207" stroke="#713f12" strokeWidth="2" transform={`rotate(${s * -28} ${s * 38} 10)`} />)}
      {[-26, 26].map(x => <g key={x}><circle cx={x} cy="-46" r="14" fill="#a16207" stroke="#713f12" strokeWidth="2" /><circle cx={x} cy="-45" r="7" fill="#e7c78f" /></g>)}
      <circle cy="-26" r="33" fill="#b7791f" stroke="#713f12" strokeWidth="2" /><circle cy="-26" r="33" fill="url(#bbBall)" opacity="0.6" />
      <ellipse cy="-15" rx="16" ry="13" fill="#f3dcae" /><circle cx="-12" cy="-32" r="4.5" fill="#1c1917" /><circle cx="12" cy="-32" r="4.5" fill="#1c1917" /><circle cx="-10.5" cy="-33.5" r="1.5" fill="#fff" /><circle cx="13.5" cy="-33.5" r="1.5" fill="#fff" />
      <ellipse cy="-20" rx="6" ry="4.5" fill="#1c1917" /><path d="M 0 -16 V -11 M -7 -9 Q 0 -4 7 -9" fill="none" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M -16 4 L 0 9 L -16 15 Z M 16 4 L 0 9 L 16 15 Z" fill="#dc2626" /><circle cy="9" r="4.5" fill="#b91c1c" />
    </g>,
  };
  const toyEl = i => {
    const held = drag && drag.i === i, a = at[i], p = held ? drag : a.in ? spot(i) : a, hopping = hop && hop.i === i && !held;
    return <g key={i} id={'toy-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s cubic-bezier(.4,1.5,.6,1)' }}>
      <circle r="58" fill="transparent" />
      {!held && !a.in && <ellipse cy="46" rx="46" ry="9" fill="#000" opacity="0.28" />}
      <g key={hopping ? hop.n : 'still'} className={hopping ? 'bbHop' : ''} style={{ '--go': `${left ? -70 : 70}px` }}><g transform={held ? 'scale(1.08)' : ''}>{(KIND[toys[i].kind] || KIND.ball)()}</g></g>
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
          <linearGradient id="bbGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0f9ff" /><stop offset="1" stopColor="#38bdf8" /></linearGradient>
          <linearGradient id="bbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fde9c8" /><stop offset="1" stopColor="#f9d9a6" /></linearGradient>
          <linearGradient id="bbFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9783f" /><stop offset="1" stopColor="#8a5426" /></linearGradient>
          <linearGradient id="bbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#dbeafe" /></linearGradient>
          <linearGradient id="bbSun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff7d6" stopOpacity="0.5" /><stop offset="1" stopColor="#fff7d6" stopOpacity="0" /></linearGradient>
          <style>{`.bbHop{animation:bbHop .9s ease-in-out}@keyframes bbHop{0%{transform:translate(0,0)}25%{transform:translate(calc(var(--go)*.5),-44px)}50%{transform:translate(var(--go),0)}75%{transform:translate(calc(var(--go)*.5),-30px)}100%{transform:translate(0,0)}}.bbThump{animation:bbThump .4s ease-out;transform-box:fill-box;transform-origin:50% 100%}@keyframes bbThump{35%{transform:scale(1.05,.93)}70%{transform:scale(.98,1.04)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#bbWall)" />
          {Array.from({ length: 11 }, (_, i) => <rect key={i} x={i * 64 + 14} width="30" height={FLOOR - 14} fill="#f5c98a" opacity="0.28" />)}
          <g transform="translate(250 26)">
            <rect x="-6" y="-6" width="172" height="136" rx="6" fill="#000" opacity="0.14" /><rect x="-12" y="-12" width="172" height="136" rx="6" fill="#fff" /><rect width="148" height="112" fill="url(#bbSky)" />
            <circle cx="118" cy="26" r="15" fill="#fde047" /><path d="M 0 112 V 84 Q 36 60 76 84 T 148 78 V 112 Z" fill="#65a30d" /><path d="M 30 112 V 78" stroke="#78350f" strokeWidth="7" /><circle cx="30" cy="64" r="22" fill="#4d7c0f" /><circle cx="22" cy="56" r="10" fill="#84cc16" opacity="0.6" />
            <path d="M 74 0 V 112 M 0 56 H 148" stroke="#fff" strokeWidth="6" /><path d="M -18 -18 C -6 30 -8 80 -26 128 H 4 C 12 80 10 30 16 -18 Z M 166 -18 C 154 30 156 80 174 128 H 144 C 136 80 138 30 132 -18 Z" fill="#fb7185" stroke="#be123c" strokeOpacity="0.35" strokeWidth="2" /><rect x="-32" y="-24" width="212" height="10" rx="5" fill="#92400e" />
          </g>
          <g transform={`translate(${left ? 470 : 40} 96)`}><rect x="4" y="10" width="160" height="12" rx="2" fill="#000" opacity="0.16" /><path d="M 0 0 l 8 -6 h 152 l -8 6 Z" fill="#d9a066" /><rect width="152" height="12" rx="2" fill="#b5763a" />
            {[[14, 40, '#ef4444'], [30, 48, '#3b82f6'], [46, 36, '#f59e0b'], [60, 44, '#10b981']].map(([x, h, c]) => <g key={x}><rect x={x} y={-h} width="13" height={h} rx="2" fill={c} /><rect x={x} y={-h} width="13" height={h} rx="2" fill="url(#bbShade)" /><rect x={x + 2} y={-h + 7} width="9" height="3" fill="#fff" opacity="0.7" /></g>)}
            <path d="M 104 0 V -20 H 132 V 0 Z" fill="#ea580c" /><path d="M 100 -20 H 136 V -26 H 100 Z" fill="#c2410c" />{[-30, 0, 30].map(r => <path key={r} d="M 118 -26 q -8 -18 0 -34 q 8 16 0 34" fill="#16a34a" transform={`rotate(${r} 118 -26)`} />)}</g>
          <rect y={FLOOR - 14} width={W} height="14" fill="#fffaf0" /><rect y={FLOOR - 3} width={W} height="4" fill="#c9a36a" />
          <path d={`M 0 ${FLOOR} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#bbFloor)" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 85} ${FLOOR} L ${(i - 4) * 150 + 340} ${H}`} stroke="#6b3f1a" strokeOpacity="0.45" strokeWidth="2" />)}
          <path d="M 250 236 L 398 236 L 470 430 L 180 430 Z" fill="url(#bbSun)" />
          <ellipse cx="330" cy="352" rx="304" ry="62" fill="#000" opacity="0.15" /><ellipse cx="330" cy="348" rx="300" ry="60" fill="#0d9488" /><ellipse cx="330" cy="348" rx="268" ry="50" fill="none" stroke="#99f6e4" strokeWidth="7" /><ellipse cx="330" cy="348" rx="226" ry="39" fill="#14b8a6" />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={330 + Math.cos(i * 0.524) * 190} cy={348 + Math.sin(i * 0.524) * 30} r="5" fill="#ccfbf1" opacity="0.8" />)}
        </g>
        {/* the toy box: lid and back, then the toys inside, then the front */}
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx={BX + BW / 2} cy={BB + 4} rx={BW * 0.56} ry="14" fill="#000" opacity="0.35" />
          <path d={`M ${BX + 10} ${BT - 26} L ${BX + 2} ${BT - 104} Q ${BX + 2} ${BT - 112} ${BX + 12} ${BT - 112} H ${BX + BW - 12} Q ${BX + BW - 2} ${BT - 112} ${BX + BW - 2} ${BT - 104} L ${BX + BW - 10} ${BT - 26} Z`} fill="#b45309" stroke="#451a03" strokeWidth="2.5" />
          <path d={`M ${BX + 24} ${BT - 34} L ${BX + 18} ${BT - 98} H ${BX + BW - 18} L ${BX + BW - 24} ${BT - 34} Z`} fill="#92400e" />
          <path d={`M ${BX} ${BT} L ${BX + 10} ${BT - 28} H ${BX + BW - 10} L ${BX + BW} ${BT} Z`} fill="#3b1d06" />
          <path d={`M ${BX + 10} ${BT - 28} H ${BX + BW - 10}`} stroke="#d97706" strokeWidth="4" />
        </g>
        {order.filter(i => at[i].in && !(drag && drag.i === i)).map(toyEl)}
        <g id="box" key={'t' + thump} className={thump ? 'bbThump' : ''} style={{ pointerEvents: 'none' }}>
          <rect x={BX} y={BT} width={BW} height={BB - BT} rx="8" fill="#d97706" stroke="#451a03" strokeWidth="2.5" /><rect x={BX} y={BT} width={BW} height={BB - BT} rx="8" fill="url(#bbShade)" />
          {[1, 2, 3].map(k => <path key={k} d={`M ${BX + 4} ${BT + k * 38} H ${BX + BW - 4}`} stroke="#92400e" strokeWidth="2" opacity="0.6" />)}
          {[0, 1].map(k => <g key={k}><rect x={BX + (k ? BW - 26 : 0)} y={BT} width="26" height={BB - BT} rx="5" fill="#b45309" stroke="#451a03" strokeOpacity="0.5" /><circle cx={BX + (k ? BW - 13 : 13)} cy={BT + 18} r="4" fill="#fcd34d" /><circle cx={BX + (k ? BW - 13 : 13)} cy={BB - 18} r="4" fill="#fcd34d" /></g>)}
          <path transform={`translate(${BX + BW / 2} ${(BT + BB) / 2 + 4}) scale(1.9)`} d="M 0 -24 L 7 -8 L 24 -7 L 11 4 L 15 21 L 0 12 L -15 21 L -11 4 L -24 -7 L -7 -8 Z" fill="#fde047" stroke="#a16207" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x={BX - 5} y={BT - 6} width={BW + 10} height="13" rx="5" fill="#f59e0b" stroke="#451a03" strokeWidth="2" /><rect x={BX} y={BT - 4} width={BW} height="3" rx="1.5" fill="#fef3c7" opacity="0.8" />
        </g>
        {order.filter(i => !at[i].in || (drag && drag.i === i)).map(toyEl)}
      </svg>
    </Panel>
  );
}
