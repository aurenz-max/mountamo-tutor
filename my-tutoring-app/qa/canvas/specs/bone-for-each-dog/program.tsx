function Display({ params, lumina }) {
  // A bone for each dog (preschool, age 3): one for you, one for you. Dogs sit in a row with a bowl each and bones lie in
  // a basket. The child drags bones to the dogs. There is one bone too many, so "use them all" is not "one each". A bowl
  // takes a second bone without a word; any bone can be moved again. It stands in the kit's Art.Scene meadow; every drop
  // lands in a puff of dust (Art.Burst), and a dog that is given a bone hops (Art.Bounce), first bone or second.
  // params.dogs: 1-3. params.has: the dogs that already have a bone, by place from the left (0-2).
  const W = 680, H = 450;
  const n = Math.max(1, Math.min(3, Number(params.dogs) || 2));
  const has = (Array.isArray(params.has) ? params.has : []).filter(i => i < n);
  const bones = n + 1;
  const dx = i => W / 2 + (i - (n - 1) / 2) * 210, BOWL = 246;
  const [at, setAt] = useState(() => Array.from({ length: bones }, (_, b) => (b < has.length ? has[b] : -1))); // the dog each bone is with
  const [drag, setDrag] = useState(null);
  const [wag, setWag] = useState(null);
  const [puff, setPuff] = useState(null);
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
    setPuff(f => ({ ...(d >= 0 ? { x: dx(d), y: BOWL } : home(b)), n: (f ? f.n : 0) + 1 }));
    setAt(a => a.map((x, i) => (i === b ? d : x)));
  };
  const home = b => ({ x: W / 2 + (b - (bones - 1) / 2) * 112, y: 374 });
  const inBowl = b => { const same = at.map((x, i) => (x === at[b] ? i : -1)).filter(i => i >= 0), k = same.indexOf(b); return { x: dx(at[b]) + (k - (same.length - 1) / 2) * 34, y: BOWL - 14 - k * 10 }; };

  const COAT = [undefined, 'saturate(0) brightness(1.15)', 'hue-rotate(-14deg) saturate(1.2) brightness(0.72)'];
  const dog = i => <g key={i} id={'dog-' + i} transform={`translate(${dx(i)} 0)`}>
      <Art.Shadow x={0} y={238} w={170} />
      <Art.Bounce play={wag && wag.d === i ? wag.n : 0} kind="hop"><g style={{ filter: COAT[i % 3] }}><Drawn thing="puppy" x="6" y="148.8" textAnchor="middle" dominantBaseline="central" fontSize="165.9" /></g></Art.Bounce>
    </g>;
  // The bowl is drawn whole behind the bones, and its outside once more in front of them.
  const bowl = i => <g transform={`translate(${dx(i)} 0)`}><Drawn thing="bowl" x="0" y="230.7" textAnchor="middle" dominantBaseline="central" fontSize="115.4" /><ellipse cy="227" rx="66" ry="17" fill="#0d2f63" /></g>;
  const bone = b => {
    const held = drag && drag.b === b, p = held ? drag : at[b] >= 0 ? inBowl(b) : home(b);
    return <g key={b} id={'bone-' + b} onPointerDown={e => grab(b, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${held ? 1.1 : 1})`, transition: held ? 'none' : 'transform .35s cubic-bezier(.4,1.5,.6,1)' }}>
      <rect x="-50" y="-44" width="100" height="88" fill="transparent" />
      <Drawn thing="bone" x="0" y="-12.0" textAnchor="middle" dominantBaseline="central" fontSize="80.0" lift />
    </g>;
  };
  const list = at.map((_, b) => b), isHeld = b => !!drag && drag.b === b, dogs = Array.from({ length: n }, (_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={200} sun={false} clouds={0} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {dogs.map(dog)}
          {/* the bone basket */}
          <Art.Shadow x={W / 2} y={428} w={bones * 124} /><rect x={W / 2 - bones * 60} y="322" width={bones * 120} height="104" rx="34" fill="#a86a2c" /><rect x={W / 2 - bones * 60} y="322" width={bones * 120} height="104" rx="34" fill={Art.fill.wood} opacity="0.55" /><rect x={W / 2 - bones * 60 + 12} y="332" width={bones * 120 - 24} height="84" rx="26" fill="#5b3410" /><rect x={W / 2 - bones * 60 + 12} y="332" width={bones * 120 - 24} height="84" rx="26" fill={Art.fill.shade} opacity="0.6" />
          <rect x={W / 2 - bones * 60 + 5} y="327" width={bones * 120 - 10} height="94" rx="30" fill="none" stroke="#e0b07a" strokeWidth="4" strokeDasharray="12 9" />
          {dogs.map(i => <g key={i}><Art.Shadow x={dx(i)} y={BOWL + 36} w={150} />{bowl(i)}</g>)}
        </g>
        {list.filter(b => at[b] >= 0 && !isHeld(b)).map(bone)}
        {dogs.map(i => <g key={i} id={'bowl-' + i} style={{ pointerEvents: 'none' }}><clipPath id={'bdFront' + i}><path d={`M ${dx(i) - 80} ${BOWL - 10} Q ${dx(i)} ${BOWL + 40} ${dx(i) + 80} ${BOWL - 10} V 300 H ${dx(i) - 80} Z`} /></clipPath><g clipPath={`url(#bdFront${i})`}>{bowl(i)}</g></g>)}
        {list.filter(b => at[b] < 0 && !isHeld(b)).map(bone)}
        {list.filter(isHeld).map(bone)}
        {puff && <Art.Burst x={puff.x} y={puff.y + 20} kind="dust" play={puff.n} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
