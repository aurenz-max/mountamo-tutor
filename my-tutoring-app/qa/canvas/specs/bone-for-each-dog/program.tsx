function Display({ params, lumina }) {
  // A bone for each dog (preschool, age 3): one for you, one for you. Dogs sit in a row with a bowl each and bones lie in
  // a basket. The child drags bones to the dogs. There is one bone too many, so "use them all" is not "one each". A bowl
  // takes a second bone without a word; any bone can be moved again.
  // params.dogs: 1-3. params.has: the dogs that already have a bone, by place from the left (0-2).
  const W = 680, H = 450;
  const n = Math.max(1, Math.min(3, Number(params.dogs) || 2));
  const has = (Array.isArray(params.has) ? params.has : []).filter(i => i < n);
  const bones = n + 1;
  const dx = i => W / 2 + (i - (n - 1) / 2) * 210, BOWL = 246;
  const [at, setAt] = useState(() => Array.from({ length: bones }, (_, b) => (b < has.length ? has[b] : -1))); // the dog each bone is with
  const [drag, setDrag] = useState(null);
  const [wag, setWag] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const each = Array.from({ length: n }, (_, d) => at.filter(x => x === d).length);
    lumina.goal(each.every(c => c === 1));
    lumina.scene({ dogs: n, bonesInEachBowl: each, bonesInTheBasket: at.filter(x => x < 0).length });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (b, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ b, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), b = drag.b;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; // a tap moves nothing
    let d = -1;
    if (p.y < 310) for (let i = 0; i < n; i++) if (Math.abs(p.x - dx(i)) < 105) d = i;
    if (d >= 0) setWag(w => ({ d, n: (w ? w.n : 0) + 1 }));
    setAt(a => a.map((x, i) => (i === b ? d : x)));
  };
  const home = b => ({ x: W / 2 + (b - (bones - 1) / 2) * 112, y: 374 });
  const inBowl = b => { const same = at.map((x, i) => (x === at[b] ? i : -1)).filter(i => i >= 0), k = same.indexOf(b); return { x: dx(at[b]) + (k - (same.length - 1) / 2) * 34, y: BOWL - 14 - k * 10 }; };

  const COAT = [['#c98a4b', '#8a5426'], ['#f1f5f9', '#475569'], ['#78716c', '#44403c']];
  const dog = i => {
    const [c, dark] = COAT[i % 3], w = wag && wag.d === i;
    return <g key={i} id={'dog-' + i} transform={`translate(${dx(i)} 0)`}>
      <ellipse cy="236" rx="86" ry="14" fill="#000" opacity="0.28" />
      <g key={w ? 'w' + wag.n : 's'} className={w ? 'bdWag' : ''}><path d="M 46 196 Q 92 182 82 138" fill="none" stroke={c} strokeWidth="16" strokeLinecap="round" /></g>
      <path d="M -46 232 Q -56 150 0 146 Q 56 150 46 232 Z" fill={c} /><path d="M -46 232 Q -56 150 0 146 Q 56 150 46 232 Z" fill="url(#bdShade)" /><ellipse cy="206" rx="22" ry="30" fill="#fff" opacity="0.5" />
      {[-1, 1].map(s => <path key={s} d={`M ${s * 34} 62 Q ${s * 78} 64 ${s * 68} 126 Q ${s * 50} 134 ${s * 40} 100 Z`} fill={dark} />)}
      <circle cy="98" r="52" fill={c} /><circle cy="98" r="52" fill="url(#bdBall)" />
      {i % 3 === 1 && <path d="M 8 52 Q 46 58 44 98 Q 26 112 14 92 Z" fill={dark} />}
      <ellipse cy="120" rx="28" ry="21" fill="#fff7ed" />{[-19, 19].map(a => <g key={a}><circle cx={a} cy="90" r="7.5" fill="#1c1917" stroke="#fff" strokeWidth="1.5" /><circle cx={a + 2} cy="87" r="2.5" fill="#fff" /></g>)}
      <ellipse cy="110" rx="10" ry="7" fill="#1c1917" /><path d="M 0 117 V 125 M -12 124 Q 0 134 12 124" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
    </g>;
  };
  const front = i => `M ${dx(i) - 66} ${BOWL} L ${dx(i) - 54} ${BOWL + 34} H ${dx(i) + 54} L ${dx(i) + 66} ${BOWL} Q ${dx(i)} ${BOWL + 26} ${dx(i) - 66} ${BOWL} Z`;
  const bone = b => {
    const held = drag && drag.b === b, p = held ? drag : at[b] >= 0 ? inBowl(b) : home(b);
    return <g key={b} id={'bone-' + b} onPointerDown={e => grab(b, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: held ? 'none' : 'transform .35s cubic-bezier(.4,1.5,.6,1)' }}>
      <rect x="-50" y="-44" width="100" height="88" fill="transparent" />
      <path d="M -26 -10 H 26 C 24 -30 46 -30 44 -12 C 58 -8 58 8 44 12 C 46 30 24 30 26 10 H -26 C -24 30 -46 30 -44 12 C -58 8 -58 -8 -44 -12 C -46 -30 -24 -30 -26 -10 Z" fill="#fffbeb" stroke="#a8a29e" strokeWidth="3" strokeLinejoin="round" transform="rotate(-12)" /><path d="M -24 -5 H 24" stroke="#fff" strokeWidth="4" strokeLinecap="round" transform="rotate(-12)" />
    </g>;
  };
  const list = at.map((_, b) => b), isHeld = b => !!drag && drag.b === b, dogs = Array.from({ length: n }, (_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="bdBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></radialGradient>
          <linearGradient id="bdShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <linearGradient id="bdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" /><stop offset="1" stopColor="#e0f2fe" /></linearGradient>
          <linearGradient id="bdGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#86d05a" /><stop offset="1" stopColor="#3f8a1f" /></linearGradient>
          <style>{`.bdWag{animation:bdWag .6s ease-in-out;transform-origin:46px 196px}@keyframes bdWag{20%{transform:rotate(22deg)}40%{transform:rotate(-14deg)}60%{transform:rotate(20deg)}80%{transform:rotate(-8deg)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#bdSky)" />
          <g fill="#fff" opacity="0.9"><circle cx="90" cy="44" r="15" /><circle cx="112" cy="36" r="20" /><circle cx="136" cy="44" r="14" /></g>
          {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M ${i * 39 + 2} 206 V 84 l 16 -16 l 16 16 V 206 Z`} fill="#fef3c7" stroke="#d6b98a" strokeWidth="2" />)}
          <path d={`M 0 200 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#bdGrass)" />
          {dogs.map(dog)}
          {/* the bone basket */}
          <ellipse cx={W / 2} cy="428" rx={bones * 62} ry="12" fill="#000" opacity="0.25" /><rect x={W / 2 - bones * 60} y="322" width={bones * 120} height="104" rx="34" fill="#a86a2c" /><rect x={W / 2 - bones * 60 + 12} y="332" width={bones * 120 - 24} height="84" rx="26" fill="#5b3410" />
          <rect x={W / 2 - bones * 60 + 5} y="327" width={bones * 120 - 10} height="94" rx="30" fill="none" stroke="#e0b07a" strokeWidth="4" strokeDasharray="12 9" />
          {dogs.map(i => <g key={i}><ellipse cx={dx(i)} cy={BOWL + 36} rx="74" ry="9" fill="#000" opacity="0.3" /><ellipse cx={dx(i)} cy={BOWL} rx="66" ry="13" fill="#075985" /></g>)}
        </g>
        {list.filter(b => at[b] >= 0 && !isHeld(b)).map(bone)}
        {dogs.map(i => <g key={i} id={'bowl-' + i} style={{ pointerEvents: 'none' }}><path d={front(i)} fill="#0ea5e9" /><path d={front(i)} fill="url(#bdShade)" /></g>)}
        {list.filter(b => at[b] < 0 && !isHeld(b)).map(bone)}
        {list.filter(isHeld).map(bone)}
      </svg>
    </Panel>
  );
}
