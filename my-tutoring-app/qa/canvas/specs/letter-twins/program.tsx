function Display({ params, lumina }) {
  // Letter twins (preschool, age 4): find the letter that is just the same. A school bag has a letter on its tag. Three
  // cubbies each have a letter over them. The child drags the bag into a cubby. Any cubby takes it, and it can be moved.
  // The letters in one problem share a look more and more closely, so the whole letter has to be compared.
  // params.letter: the bag's letter. params.cubbies: three letters, left to right. params.paint: the colour of all letters.
  // It stands in the kit's Art.Scene (a room by day); the bag squashes and puffs dust wherever it is put down.
  const W = 680, H = 450;
  const cubbies = Array.isArray(params.cubbies) && params.cubbies.length === 3 ? params.cubbies : ['T', 'S', 'O'];
  const letter = params.letter || 'S', paint = params.paint || '#1d4ed8';
  const X = i => 124 + i * 216, HOME = { x: 340, y: 366 };
  const [at, setAt] = useState(-1);
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState(0); // juice: every put-down, in any cubby or on the floor
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(at >= 0 && cubbies[at] === letter);
    lumina.scene({ letterOnTheBag: letter, lettersOnTheCubbies: cubbies, bagIsIn: at < 0 ? 'no cubby, it is on the floor' : `the ${['left', 'middle', 'right'][at]} cubby` });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e);
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    setLands(k => k + 1);
    setAt(p.y > 302 ? -1 : [0, 1, 2].reduce((a, k) => (Math.abs(p.x - X(k)) < Math.abs(p.x - X(a)) ? k : a), 0));
  };
  const glyph = (l, s) => <text textAnchor="middle" dominantBaseline="central" fontSize={s} fontWeight="700" fontFamily="'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill={paint}>{l}</text>;
  const p = drag || (at >= 0 ? { x: X(at), y: 208 } : HOME), s = drag ? 1.05 : at >= 0 ? 0.9 : 1.05;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ltWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eac08a" /><stop offset="1" stopColor="#c08a4c" /></linearGradient>
          <linearGradient id="ltIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b3a1a" /><stop offset="1" stopColor="#9a6a38" /></linearGradient>
          <linearGradient id="ltShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.3" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
        </defs>
        <Art.Scene w={W} h={H} place="room" ground={280} window={false} rug="#5fb3a6">
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={340} y={300} w={680} />
          <rect x="10" y="12" width="660" height="286" rx="10" fill="url(#ltWood)" stroke="#78350f" strokeWidth="3" /><rect x="10" y="12" width="660" height="286" rx="10" fill={Art.fill.woodLight} opacity="0.45" /><rect x="10" y="12" width="660" height="286" rx="10" fill={Art.fill.shade} opacity="0.6" />
        </g>
        {cubbies.map((l, i) => <g key={i} id={'cubby-' + i} style={{ pointerEvents: 'none' }} transform={`translate(${X(i)} 0)`}>
          <rect x="-98" y="112" width="196" height="172" rx="6" fill="url(#ltIn)" stroke="#78350f" strokeWidth="3" /><path d="M -96 114 H 96 L 78 134 H -78 Z" fill="#000" opacity="0.3" /><rect x="-96" y="268" width="192" height="14" fill="#d9a45f" />
          <rect x="-46" y="24" width="96" height="82" rx="10" fill="#000" opacity="0.2" /><rect x="-48" y="20" width="96" height="82" rx="10" fill="#fffdf5" stroke="#78350f" strokeWidth="3" /><g transform="translate(0 63)">{glyph(l, 68)}</g>
        </g>)}
        <g id="bag" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${s})`, transition: drag ? 'none' : 'transform .35s ease-out' }}>
          <rect x="-66" y="-72" width="132" height="140" fill="transparent" />
          <g style={{ pointerEvents: 'none' }}>
            <Art.Shadow x={0} y={64} w={120} /><Art.Bounce play={lands || null} kind="squash"><path d="M -18 -54 Q -18 -74 0 -74 Q 18 -74 18 -54" fill="none" stroke="#7f1d1d" strokeWidth="8" />
            {[-1, 1].map(k => <rect key={k} x={k * 58 - 12} y="0" width="24" height="52" rx="10" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2.5" />)}
            <path d="M -54 62 V -14 Q -54 -60 0 -60 Q 54 -60 54 -14 V 62 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="3" /><path d="M -54 62 V -14 Q -54 -60 0 -60 Q 54 -60 54 -14 V 62 Z" fill="url(#ltShade)" /><path d="M -46 -34 Q 0 -44 46 -34" fill="none" stroke="#fecaca" strokeWidth="3" strokeDasharray="7 5" />
            <rect x="-42" y="-28" width="84" height="80" rx="10" fill="#fffdf5" stroke="#7f1d1d" strokeWidth="3" /><g transform="translate(0 14)">{glyph(letter, 68)}</g>
          </Art.Bounce></g>
        </g>
        {lands > 0 && !drag && <Art.Burst x={p.x} y={p.y + 60 * s} kind="dust" play={lands} size={0.8} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
