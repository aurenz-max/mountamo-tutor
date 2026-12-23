function Display({ params, lumina }) {
  // Which is heavier? (ready for kindergarten): heavy and light on a balance. Two or three things stand on a shelf. The
  // child puts them on the two pans, and the heavy side sinks. Bear stands by the right pan and wants the heaviest thing on
  // his side, or the lightest. Things can be swapped as often as wanted.
  // params.things: 2-3 of { pic, weight, size }, left to right, all weights different; pic 'box' is a wrapped box that does
  // not show what is in it. params.want: 'heaviest' | 'lightest'.
  const W = 680, H = 470, CX = 250, BY = 96, ARM = 150;
  const things = (Array.isArray(params.things) && params.things.length > 1 ? params.things : [{ pic: '🪨', weight: 5 }, { pic: '🎈', weight: 1 }]).slice(0, 3);
  const best = things.reduce((a, t, i) => ((params.want === 'lightest' ? t.weight < things[a].weight : t.weight > things[a].weight) ? i : a), 0);
  const [at, setAt] = useState(() => things.map(() => 'shelf')); // 'shelf' | 'left' | 'right'
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const load = s => things.reduce((a, t, i) => a + (at[i] === s && !(drag && drag.i === i) ? Number(t.weight) : 0), 0);
  const l = load('left'), r = load('right'), tilt = l === r ? 0 : (r > l ? 1 : -1) * Math.min(15, 6 + Math.abs(r - l) * 3);
  const say = t => (t.pic === 'box' ? `the ${t.colour || 'red'} box` : t.pic);

  useEffect(() => { lumina.goal(at[best] === 'right' && at.includes('left')); lumina.scene({ farPan: things.filter((t, i) => at[i] === 'left').map(say), bearsPan: things.filter((t, i) => at[i] === 'right').map(say), balance: tilt === 0 ? 'level' : tilt > 0 ? "Bear's side is down" : "Bear's side is up", onTheShelf: things.filter((t, i) => at[i] === 'shelf').map(say) }); }, [at, tilt]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    const to = p.y > 352 ? 'shelf' : p.x < CX ? 'left' : 'right';
    setAt(a => a.map((v, j) => (j === i ? to : v === to && to !== 'shelf' ? 'shelf' : v))); // a pan holds one thing
  };
  const rad = tilt * Math.PI / 180, end = s => ({ x: CX + s * ARM * Math.cos(rad), y: BY + s * ARM * Math.sin(rad) });
  const PAN = { left: end(-1), right: end(1) };
  const spot = i => (at[i] === 'shelf' ? { x: W / 2 + (i - (things.length - 1) / 2) * 190, y: 398 } : { x: PAN[at[i]].x, y: PAN[at[i]].y + 126 });
  const thing = i => {
    const t = things[i], held = drag && drag.i === i, p = held ? drag : spot(i), s = Number(t.size) || 1;
    return <g key={i} id={'thing-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .45s ease-in-out' }}><circle r="46" fill="transparent" />
      {t.pic === 'box' ? <g><rect x="-38" y="-36" width="76" height="76" rx="6" fill={{ red: '#f87171', blue: '#60a5fa', green: '#4ade80' }[t.colour] || '#f87171'} stroke="#1e293b" strokeOpacity="0.6" strokeWidth="3" /><rect x="-7" y="-36" width="14" height="76" fill="#fef3c7" /><rect x="-38" y="-5" width="76" height="13" fill="#fef3c7" /><path d="M 0 -36 Q -28 -62 -30 -42 Q -26 -32 0 -36 Q 28 -62 30 -42 Q 26 -32 0 -36 Z" fill="#fde68a" stroke="#1e293b" strokeOpacity="0.5" strokeWidth="2" /></g> : <Drawn y={40 - 40 * s} textAnchor="middle" dominantBaseline="central" fontSize={82 * s}>{t.pic}</Drawn>}</g>;
  };
  const all = things.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="whWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a7d8d0" /><stop offset="1" stopColor="#def3ee" /></linearGradient><linearGradient id="whBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#ca8a04" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#whWall)" />{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${i * 60 + 12} 0 V 330`} stroke="#fff" strokeOpacity="0.35" strokeWidth="14" />)}
          <path d={`M 0 326 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#d9a86c" /><rect y="322" width={W} height="12" fill="#92612c" /><rect x="36" y="440" width="608" height="14" rx="6" fill="#92612c" />
          {/* the balance */}
          <ellipse cx={CX} cy="330" rx="92" ry="9" fill="#000" opacity="0.22" /><path d={`M ${CX - 9} ${BY} L ${CX - 14} 306 H ${CX + 14} L ${CX + 9} ${BY} Z`} fill="url(#whBrass)" stroke="#78350f" strokeWidth="3" /><path d={`M ${CX - 74} 326 Q ${CX - 60} 300 ${CX} 300 Q ${CX + 60} 300 ${CX + 74} 326 Z`} fill="url(#whBrass)" stroke="#78350f" strokeWidth="3" />
          <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: `${CX}px ${BY}px`, transition: 'transform .45s ease-in-out' }}><rect x={CX - ARM - 8} y={BY - 8} width={2 * ARM + 16} height="16" rx="8" fill="url(#whBrass)" stroke="#78350f" strokeWidth="3" /></g><circle cx={CX} cy={BY} r="16" fill="#fef3c7" stroke="#78350f" strokeWidth="3" />
          {['left', 'right'].map(s => <g key={s} style={{ transform: `translate(${PAN[s].x}px, ${PAN[s].y}px)`, transition: 'transform .45s ease-in-out' }}><path d="M 0 0 L -62 166 M 0 0 L 62 166" stroke="#78350f" strokeWidth="3" /><path d="M -74 164 H 74 Q 62 192 0 192 Q -62 192 -74 164 Z" fill="url(#whBrass)" stroke="#78350f" strokeWidth="3" /><circle r="6" fill="#78350f" /></g>)}
          {/* Bear by his pan */}
          <ellipse cx="572" cy="330" rx="66" ry="9" fill="#000" opacity="0.22" /><g transform="translate(572 0)" stroke="#713f12" strokeWidth="3">{[-1, 1].map(s => <g key={s}><ellipse cx={s * 26} cy="314" rx="25" ry="17" fill="#c98c42" /><ellipse cx={s * 54} cy={s < 0 ? 214 : 240} rx="14" ry="36" fill="#c98c42" transform={`rotate(${s < 0 ? 62 : -24} ${s * 54} ${s < 0 ? 214 : 240})`} /><circle cx={s * 38} cy="106" r="19" fill="#c98c42" /><circle cx={s * 38} cy="106" r="10" fill="#f3d9b1" stroke="none" /></g>)}<ellipse cy="256" rx="53" ry="60" fill="#c98c42" /><ellipse cy="262" rx="31" ry="40" fill="#f3d9b1" stroke="none" /><circle cy="148" r="54" fill="#c98c42" /><ellipse cy="168" rx="27" ry="20" fill="#f3d9b1" stroke="none" /><ellipse cy="159" rx="10" ry="7" fill="#1c1917" stroke="none" /><path d="M -11 174 Q 0 183 11 174" fill="none" stroke="#1c1917" strokeLinecap="round" />{[-21, 21].map(x => <g key={x} stroke="none"><circle cx={x} cy="140" r="7" fill="#1c1917" /><circle cx={x + 2.4} cy="137" r="2.5" fill="#fff" /></g>)}</g>
        </g>
        <rect id="pan-left" x={CX - ARM - 8} y="216" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} /><rect id="pan-right" x={CX + ARM - 8} y="216" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
        {all.filter(i => !drag || drag.i !== i).map(thing)}{drag && thing(drag.i)}
      </svg>
    </Panel>
  );
}
