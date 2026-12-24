function Display({ params, lumina }) {
  // A face for Bear (ready for kindergarten): what happened tells how someone feels. Bear, or Bear and Rabbit, stand beside the
  // thing that just happened. Their faces are blank. The child drags a face from the tray onto a head.
  // params.friends: 1 or 2 of { who: 'bear' | 'rabbit', what: 'present' | 'ice cream fell' | 'thunder' | 'truck taken' | 'balloon'
  // | 'balloon flew away', feels: a face }. params.faces: 3 or 4 of 'happy', 'sad', 'scared', 'mad', 'sleepy', 'silly'.
  const W = 680, H = 470, FACES = ['happy', 'sad', 'scared', 'mad', 'sleepy', 'silly'];
  const friends = (Array.isArray(params.friends) && params.friends.length ? params.friends : [{ who: 'bear', what: 'present', feels: 'happy' }]).slice(0, 2), faces = (Array.isArray(params.faces) ? params.faces : ['sad', 'happy', 'scared']).filter(f => FACES.includes(f)).slice(0, 4);
  const two = friends.length > 1;
  const [at, setAt] = useState(() => faces.map(() => -1)); // the friend each face is on
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const on = k => { const f = at.indexOf(k); return f < 0 ? 'no face yet' : faces[f]; };
    lumina.goal(friends.every((f, k) => on(k) === f.feels));
    lumina.scene({ friends: friends.map((f, k) => ({ who: f.who, whatHappened: f.what, faceOn: on(k) })), facesOnTheTray: faces.filter((f, i) => at[i] < 0) });
  }, [at]);

  const hx = k => (two ? [128, 470][k] : 210), HY = 150, home = i => ({ x: 340 + (i - (faces.length - 1) / 2) * 138, y: 400 });
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    let k = -1; if (p.y < 300) friends.forEach((_, j) => { const d = Math.abs(p.x - hx(j)); if (d < 120 && (k < 0 || d < Math.abs(p.x - hx(k)))) k = j; });
    setAt(a => a.map((v, j) => (j === i ? k : k >= 0 && v === k ? -1 : v)));
  };
  const L = { stroke: '#2b1608', strokeWidth: 5, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }, dot = (x, y, r) => <circle key={x} cx={x} cy={y} r={r} fill="#2b1608" />;
  const look = f => ({
    happy: <g>{dot(-18, -10, 6)}{dot(18, -10, 6)}<path d="M -22 10 Q 0 38 22 10 Z" fill="#b91c1c" stroke="#ff6e6e" strokeWidth="4" strokeLinejoin="round" /></g>,
    sad: <g>{dot(-18, -6, 6)}{dot(18, -6, 6)}<path d="M -28 -18 L -12 -26 M 28 -18 L 12 -26 M -17 26 Q 0 8 17 26" {...L} /><path d="M 24 4 q 8 13 0 17 q -8 -4 0 -17 Z" fill="#38bdf8" stroke="#6ed2ff" strokeWidth="2" /></g>,
    scared: <g>{[-18, 18].map(x => <g key={x}><circle cx={x} cy="-8" r="13" fill="#fff" stroke="#cbd5e1" strokeWidth="3.5" />{dot(x, -8, 4.5)}</g>)}<path d="M -30 -30 L -14 -33 M 30 -30 L 14 -33" {...L} /><ellipse cy="23" rx="10" ry="13" fill="#7f1d1d" stroke="#ff6e6e" strokeWidth="4" /></g>,
    mad: <g>{dot(-17, -4, 6)}{dot(17, -4, 6)}<path d="M -30 -26 L -8 -14 M 30 -26 L 8 -14 M -18 22 Q 0 12 18 22" {...L} strokeWidth="6.5" /></g>,
    sleepy: <g><path d="M -28 -8 Q -18 2 -8 -8 M 8 -8 Q 18 2 28 -8" {...L} /><ellipse cy="20" rx="9" ry="7" fill="#7f1d1d" stroke="#ff6e6e" strokeWidth="4" /></g>,
    silly: <g>{dot(-18, -10, 6)}<path d="M 8 -10 H 28" {...L} /><path d="M -22 10 Q 0 26 22 10" {...L} /><path d="M 2 19 V 32 Q 10 42 18 30 V 15 Z" fill="#fb7185" stroke="#ff6e83" strokeWidth="3.5" strokeLinejoin="round" /></g>,
  }[f]);
  const FUR = { bear: ['#b4743a', '#7a4517', '#f3d9b1'], rabbit: ['#d6dbe3', '#7b8798', '#fff7fb'] };
  const plate = (f, held) => <g><circle r="50" cx="3" cy="5" fill="#000" opacity={held ? 0 : 0.2} /><circle r="50" fill="#f3d9b1" stroke="#ffc66e" strokeWidth="4" /><g style={{ pointerEvents: 'none' }} transform="scale(1.1)">{look(f)}</g></g>;
  const body = (f, k) => { const [a, b, m] = FUR[f.who] || FUR.bear, rab = f.who === 'rabbit'; return <g key={k} transform={`translate(${hx(k)} ${HY})`}>
    <ellipse cy="176" rx="76" ry="10" fill="#000" opacity="0.2" />
    <path d="M -48 170 Q -60 70 0 66 Q 60 70 48 170 Q 0 182 -48 170 Z" fill={a} stroke={Art.line(a)} strokeWidth="4" /><path d="M -48 170 Q -60 70 0 66 Q 60 70 48 170 Q 0 182 -48 170 Z" fill="url(#ffRound)" /><ellipse cy="126" rx="28" ry="36" fill={m} /><path d="M -50 100 Q -78 122 -68 146 M 50 100 Q 78 122 68 146" stroke={b} strokeWidth="26" fill="none" strokeLinecap="round" /><path d="M -50 100 Q -78 122 -68 146 M 50 100 Q 78 122 68 146" stroke={a} strokeWidth="19" fill="none" strokeLinecap="round" />
    <ellipse cx="-26" cy="172" rx="24" ry="13" fill={a} stroke={Art.line(a)} strokeWidth="4" /><ellipse cx="-26" cy="172" rx="24" ry="13" fill="url(#ffRound)" /><ellipse cx="26" cy="172" rx="24" ry="13" fill={a} stroke={Art.line(a)} strokeWidth="4" /><ellipse cx="26" cy="172" rx="24" ry="13" fill="url(#ffRound)" />
    {rab ? [-1, 1].map(s => <g key={s} transform={`translate(${s * 26} -84) rotate(${s * 8})`}><ellipse rx="17" ry="46" fill={a} stroke={Art.line(a)} strokeWidth="4" /><ellipse rx="17" ry="46" fill="url(#ffRound)" /><ellipse cy="4" rx="8" ry="32" fill="#f9c6d6" /></g>) : [-1, 1].map(s => <g key={s}><circle cx={s * 50} cy="-50" r="22" fill={a} stroke={Art.line(a)} strokeWidth="4" /><circle cx={s * 50} cy="-50" r="22" fill="url(#ffRound)" /><circle cx={s * 50} cy="-50" r="11" fill={m} /></g>)}
    <circle r="70" fill={a} stroke={Art.line(a)} strokeWidth="4" /><circle r="70" fill="url(#ffRound)" /><circle r="50" fill={m} stroke={b} strokeWidth="3" strokeDasharray="8 7" /></g>; };
  const balloon = (x, y, s) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M 0 40 Q -10 66 4 92" stroke="#64748b" strokeWidth="3.5" fill="none" /><path d="M -6 46 L 6 46 L 0 36 Z" fill="#be123c" /><ellipse rx="31" ry="39" fill="#f43f5e" stroke="#ff6e87" strokeWidth="3" /><ellipse rx="31" ry="39" fill="url(#ffRound)" /><ellipse cx="-11" cy="-15" rx="7" ry="11" fill="#fff" opacity="0.5" /></g>;
  const big = (e, x, y, s) => <Drawn x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s}>{e}</Drawn>;
  const event = (f, k) => { const x = two ? hx(k) + 136 : 470; return <g key={k}>
    {f.what === 'present' && <g><ellipse cx={x} cy="324" rx="84" ry="11" fill="#000" opacity="0.2" />{big('🎁', x, 240, 172)}</g>}
    {f.what === 'ice cream fell' && <g><ellipse cx={x} cy="318" rx="86" ry="16" fill="#f9a8d4" stroke="#ff6ebd" strokeWidth="3" /><ellipse cx={x + 62} cy="330" rx="26" ry="7" fill="#f9a8d4" stroke="#ff6ebd" strokeWidth="2" /><path d={`M ${x - 44} 306 Q ${x - 40} 258 ${x} 258 Q ${x + 40} 258 ${x + 44} 306 Q ${x} 324 ${x - 44} 306 Z`} fill="#fbcfe8" stroke="#ff6ec0" strokeWidth="3" /><path d={`M ${x - 44} 306 Q ${x - 40} 258 ${x} 258 Q ${x + 40} 258 ${x + 44} 306 Q ${x} 324 ${x - 44} 306 Z`} fill={Art.fill.shade} /><path d={`M ${x - 38} 266 L ${x + 8} 168 L ${x + 40} 270 Q ${x} 284 ${x - 38} 266 Z`} fill="#e0a458" stroke="#ffbf6e" strokeWidth="3" strokeLinejoin="round" /><path d={`M ${x - 38} 266 L ${x + 8} 168 L ${x + 40} 270 Q ${x} 284 ${x - 38} 266 Z`} fill={Art.fill.shade} /><path d={`M ${x - 24} 238 L ${x + 30} 246 M ${x - 10} 210 L ${x + 20} 214 M ${x - 12} 270 L ${x + 14} 190 M ${x + 14} 272 L ${x - 4} 198`} stroke="#8a5a1f" strokeWidth="2.5" opacity="0.6" /></g>}
    {f.what === 'truck taken' && <g><ellipse cx={x + 40} cy="324" rx="120" ry="11" fill="#000" opacity="0.2" />{big('🚚', x - 52, 274, 112)}{big('🦊', x + 74, 232, 128)}<path d={`M ${x + 34} 288 Q ${x + 10} 300 ${x - 2} 290`} stroke="#c2570c" strokeWidth="18" fill="none" strokeLinecap="round" /></g>}
    {f.what === 'balloon' && balloon(x - 14, 152, 1.25)}
    {f.what === 'balloon flew away' && balloon(x - 2, 52, 0.85)}
  </g>; };
  const storm = friends.some(f => f.what === 'thunder');
  const face = i => { const held = drag && drag.i === i, k = at[i], p = held ? drag : k >= 0 ? { x: hx(k), y: HY } : home(i); return <g key={i} id={'face-' + faces[i]} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .25s ease-out' }}>{plate(faces[i], held || k >= 0)}</g>; };
  const all = faces.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="ffRound" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#1a0a04" stopOpacity="0.42" /></radialGradient><linearGradient id="ffSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={storm ? '#1b2436' : '#081228'} /><stop offset="1" stopColor={storm ? '#3b4a63' : '#123a6e'} /></linearGradient>
          <clipPath id="ffView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#ffView)">
          <g style={{ pointerEvents: 'none' }}>
            <Art.Scene w={W} h={H} place="meadow" ground={258} life={false} decor={false} sun={false} clouds={storm ? 0 : 2} />{storm && <rect width={W} height={H} fill="url(#ffSky)" opacity="0.55" />}
            {storm && <g><path d="M 380 120 Q 352 118 354 92 Q 356 66 386 68 Q 396 30 440 36 Q 476 12 514 40 Q 566 34 572 76 Q 604 84 596 108 Q 590 124 566 122 Z" fill="#334155" stroke="#6eaaff" strokeWidth="4" /><path d="M 380 120 Q 352 118 354 92 Q 356 66 386 68 Q 396 30 440 36 Q 476 12 514 40 Q 566 34 572 76 Q 604 84 596 108 Q 590 124 566 122 Z" fill={Art.fill.shade} /><path d="M 486 118 L 440 196 H 474 L 448 276 L 530 176 H 492 L 518 118 Z" fill="#fde047" stroke="#ffe86e" strokeWidth="4" strokeLinejoin="round" />{[396, 420, 556, 580, 604, 372].map((x, i) => <path key={x} d={`M ${x} ${150 + (i % 3) * 34} l -9 26`} stroke="#bae6fd" strokeWidth="5" strokeLinecap="round" />)}</g>}
            {friends.map(event)}{friends.map(body)}
            <path d="M 0 352 L 18 332 H 662 L 680 352 V 470 H 0 Z" fill="#4a2e17" /><path d="M 0 352 L 18 332 H 662 L 680 352 V 470 H 0 Z" fill={Art.fill.shade} /><path d="M 0 352 H 680" stroke="#7a4a1f" strokeWidth="4" opacity="0.5" />
          </g>
          {friends.map((_, k) => <rect key={k} id={'head-' + k} x={hx(k) - 8} y={HY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
          {all.filter(i => !(drag && drag.i === i)).map(face)}{drag && face(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
