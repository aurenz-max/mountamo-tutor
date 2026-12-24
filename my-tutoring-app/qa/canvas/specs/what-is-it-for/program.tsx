function Display({ params, lumina }) {
  // What is it for (preschool, age 4): what a thing is used for. One thing lies on the table. Three pictures show three
  // places where something is needed. The child drags the thing to the place where it helps. It stays wherever it is put,
  // the same way in every picture, and can be moved again. It stands in the kit's Art.Scene (a room); each drop lands
  // with the same dust burst and squash, wherever it goes.
  // params.thing: 'umbrella' | 'broom' | 'torch' | 'coat' | 'brush'. params.places: three of 'rain' | 'crumbs' | 'dark' | 'snow' | 'teeth'.
  const W = 680, H = 450;
  const HELPS = { umbrella: 'rain', broom: 'crumbs', torch: 'dark', coat: 'snow', brush: 'teeth' };
  const PIC = { umbrella: '☂️', broom: '🧹', torch: '🔦', coat: '🧥', brush: '🪥' };
  const SAY = { rain: 'a child standing in the rain', crumbs: 'crumbs all over the floor', dark: 'a dark cave with two eyes', snow: 'a shivering child in the snow', teeth: 'a mouth with dirty teeth' };
  const thing = HELPS[params.thing] ? params.thing : 'umbrella';
  const places = Array.isArray(params.places) && params.places.length === 3 ? params.places : ['crumbs', 'rain', 'dark'];
  const X = i => 121 + i * 219, HOME = { x: 340, y: 368 };
  const [at, setAt] = useState(-1);
  const [drag, setDrag] = useState(null);
  const [drops, setDrops] = useState(0);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(at >= 0 && places[at] === HELPS[thing]);
    lumina.scene({ thing: { torch: 'a flashlight', brush: 'a toothbrush' }[thing] || `a ${thing}`, pictures: places.map(p => SAY[p]), thingIsAt: at < 0 ? 'the table' : `the picture of ${SAY[places[at]]}` });
  }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e);
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return;
    setDrops(k => k + 1);
    setAt(p.y > 292 ? -1 : [0, 1, 2].reduce((a, k) => (Math.abs(p.x - X(k)) < Math.abs(p.x - X(a)) ? k : a), 0));
  };

  // Each picture fills a 200 x 250 card, from -100,0. The right lower corner is left free for the thing.
  const child = (x, y, cold) => <g transform={`translate(${x} ${y})`}>
    <path d="M -26 96 Q -34 34 0 30 Q 34 34 26 96 Z" fill={cold ? '#fca5a5' : '#86efac'} stroke="#334155" strokeWidth="2.5" /><path d="M -26 96 Q -34 34 0 30 Q 34 34 26 96 Z" fill={Art.fill.shade} /><path d="M -14 96 V 118 M 14 96 V 118" stroke="#334155" strokeWidth="11" strokeLinecap="round" /><path d={cold ? 'M -26 56 Q 0 74 18 58 M 26 56 Q 0 72 -18 60' : 'M -27 54 Q -42 70 -36 88 M 27 54 Q 42 70 36 88'} fill="none" stroke="#c98a5b" strokeWidth="9" strokeLinecap="round" />
    <circle r="34" fill="#d9a074" stroke="#ffad6e" strokeWidth="2.5" /><circle r="34" fill="url(#wfRound)" /><path d="M -34 -4 Q -36 -38 0 -38 Q 36 -38 34 -4 Q 20 -22 0 -22 Q -20 -22 -34 -4 Z" fill="#3b2314" />{[-12, 12].map(a => <circle key={a} cx={a} cy="2" r="4" fill="#1c1917" />)}{cold ? <path d="M -11 17 l 5 -5 l 6 5 l 6 -5 l 5 5" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinejoin="round" /> : <path d="M -9 18 Q 0 11 9 18" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />}
  </g>;
  const place = p => {
    if (p === 'rain') return <g><rect x="-100" width="200" height="250" fill="#3b4c68" /><path d="M -100 206 Q 0 192 100 206 V 250 H -100 Z" fill="#2a3850" /><ellipse cx="46" cy="232" rx="44" ry="9" fill="#bae6fd" />{child(-32, 112)}<Art.Cloud x={2} y={28} s={1.35} /><g stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round">{Array.from({ length: 15 }, (_, i) => <path key={i} d={`M ${-84 + (i % 5) * 41 + Math.floor(i / 5) * 12} ${66 + Math.floor(i / 5) * 52} l -6 18`} />)}</g></g>;
    if (p === 'snow') return <g><rect x="-100" width="200" height="250" fill="url(#wfNight)" /><path d="M -100 196 Q -30 172 40 192 T 100 188 V 250 H -100 Z" fill="#f8fafc" /><path d="M -100 196 Q -30 172 40 192 T 100 188 V 250 H -100 Z" fill={Art.fill.shade} /><Art.Tree x={66} y={192} s={0.52} kind="pine" />{child(-32, 104, true)}<path d="M -78 96 q -8 10 0 20 M -80 122 q -8 10 0 20 M 14 92 q 8 10 0 20" fill="none" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={-86 + (i * 53) % 180} cy={14 + (i * 37) % 168} r={3 + (i % 3)} fill="#fff" />)}</g>;
    if (p === 'dark') return <g><rect x="-100" width="200" height="250" fill="#334155" /><path d="M -84 250 V 96 Q -80 22 0 20 Q 80 22 84 96 V 250 Z" fill="#020617" /><path d="M -100 250 L -84 170 L -60 214 L -48 250 Z M 100 250 L 84 160 L 64 220 L 56 250 Z" fill="#475569" />{[-22, 22].map(x => <g key={x}><ellipse cx={x - 8} cy="112" rx="15" ry="18" fill="#fef9c3" /><circle cx={x - 6} cy="114" r="8" fill="#0f172a" /></g>)}<path d="M -60 40 L -52 64 L -44 36 M 30 30 L 38 56 L 48 34" fill="#475569" /></g>;
    if (p === 'teeth') return <g><rect x="-100" width="200" height="250" fill="#33486b" /><circle cy="112" r="88" fill="#d9a074" stroke="#ffad6e" strokeWidth="3" /><circle cy="112" r="88" fill="url(#wfRound)" />{[-34, 34].map(x => <g key={x}><circle cx={x} cy="76" r="9" fill="#1c1917" /><circle cx={x + 3} cy="73" r="3" fill="#fff" /></g>)}<path d="M -54 106 Q 0 94 54 106 Q 56 172 0 174 Q -56 172 -54 106 Z" fill="#7f1d1d" stroke="#be5a4a" strokeWidth="6" />{[-36, -12, 12, 36].map(x => <g key={x}><rect x={x - 11} y="103" width="22" height="26" rx="5" fill="#fff7d6" stroke="#d6c9a0" strokeWidth="1.5" /><ellipse cx={x - 2} cy="120" rx="6" ry="5" fill="#65a30d" /></g>)}{[-24, 0, 24].map(x => <rect key={x} x={x - 11} y="146" width="22" height="20" rx="5" fill="#fff7d6" stroke="#d6c9a0" strokeWidth="1.5" />)}</g>;
    return <g><rect x="-100" width="200" height="250" fill="#5a3a22" /><rect x="-100" width="200" height="250" fill={Art.fill.shade} /><rect x="-100" y="118" width="200" height="132" fill="#7a4a26" /><rect x="-100" y="118" width="200" height="132" fill={Art.fill.shade} />{[150, 184, 218].map(y => <path key={y} d={`M -100 ${y} H 100`} stroke="#8a5426" strokeOpacity="0.4" strokeWidth="2" />)}<path d="M -80 72 H 40 V 84 H 30 V 150 H 20 V 84 H -60 V 150 H -70 V 84 H -80 Z" fill="#92400e" /><path d="M -80 72 H 40 V 84 H 30 V 150 H 20 V 84 H -60 V 150 H -70 V 84 H -80 Z" fill={Art.fill.shade} /><ellipse cx="-20" cy="68" rx="32" ry="7" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" /><path d="M -34 64 Q -20 44 -4 62 Z" fill="#b45309" />{[[-70, 178, 6], [-52, 200, 8], [-34, 172, 5], [-28, 222, 7], [-8, 192, 8], [8, 168, 6], [14, 214, 5], [-76, 226, 5], [34, 180, 7], [56, 162, 5], [-48, 236, 5], [72, 190, 6]].map(([x, y, r]) => <path key={x} transform={`translate(${x} ${y}) scale(${r / 6})`} d="M -7 2 L -3 -6 L 5 -5 L 8 2 L 1 7 Z" fill="#fcd34d" stroke="#ffdd6e" strokeWidth="1.5" />)}</g>;
  };
  const p = drag || (at >= 0 ? { x: X(at) + 46, y: 204 } : HOME);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="wfRound" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#1a0a04" stopOpacity="0.42" /></radialGradient><linearGradient id="wfNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a1730" /><stop offset="1" stopColor="#2b5a90" /></linearGradient><clipPath id="wfCard"><rect x="-100" width="200" height="250" rx="12" /></clipPath>
        </defs>
        <Art.Scene w={W} h={H} place="room" ground={318} window={false} wall="#a7d8d0">
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={340} y={412} w={270} />
          <ellipse cx="340" cy="404" rx="130" ry="30" fill="#24406b" /><ellipse cx="340" cy="404" rx="130" ry="30" fill={Art.fill.sheen} /><ellipse cx="340" cy="404" rx="114" ry="23" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="11 8" />
        </g>
        {places.map((q, i) => <g key={q} id={'place-' + q} style={{ pointerEvents: 'none' }} transform={`translate(${X(i)} 26)`}>
          <rect x="-104" y="0" width="212" height="260" rx="16" fill="#000" opacity="0.25" /><rect x="-106" y="-6" width="212" height="262" rx="16" fill={Art.fill.woodLight} stroke="#92400e" strokeWidth="4" /><rect x="-102" y="-2" width="204" height="254" rx="14" fill="#fffdf5" /><g clipPath="url(#wfCard)">{place(q)}</g>
        </g>)}
        <g id="thing" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${drag ? 1.08 : at >= 0 ? 0.86 : 1})`, transition: drag ? 'none' : 'transform .35s ease-out' }}>
          <circle r="58" fill="transparent" /><Art.Bounce play={drops} kind="squash"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="104" style={{ pointerEvents: 'none' }}>{PIC[thing]}</Drawn></Art.Bounce>
        </g>
        <Art.Burst x={p.x} y={p.y + 40} kind="dust" play={drops} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
