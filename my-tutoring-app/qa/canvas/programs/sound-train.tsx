function Display({ params, lumina }) {
  // Sound Train: a word comes in pieces, one in each car. A tap on a car says its piece. The child pushes the last car up
  // to the engine, so the pieces get closer and closer, and works out the word: says it, or taps its picture.
  // mode 'off': the train is a whole word; the child drives one car away and works out what is left.
  // params.word: the answer. params.cars: 2-3 pieces, each { say } (text the tutor says, or { sound: 'm' }) with an optional
  // text drawn on the car (a letter, for reading) or pic (a help: a picture of that piece).
  // params.pics: [[name, emoji], ...] 2-3 pictures, their names never said, so the child does the joining.
  // params.off: the car that drives away (mode 'off'). params.wrong: [{ says, because }] the wrong words children say.
  // params.slow: a help. The cars start joined and the train says the word slowly when tapped.
  // params.whole (mode 'off'): the whole word. Every car says it when tapped, so no tap says what is left; with
  // params.slow the car that leaves says its own piece and the others say the whole word slowly.
  // An arrow over the car that leaves shows which way it drives.
  // params.read: true when the cars carry letters, so the said answer is a printed word read aloud.
  const W = 680, H = 460, RAIL = 398;
  const cars = (Array.isArray(params.cars) && params.cars.length ? params.cars : [{ say: 'mmm' }, { say: 'oon' }]).slice(0, 3), n = cars.length;
  const pics = (Array.isArray(params.pics) && params.pics.length ? params.pics : [['moon', '🌙'], ['spoon', '🥄'], ['mouse', '🐭']]).slice(0, 3);
  const word = String(params.word || pics[0][0]), off = params.mode === 'off' ? Number(params.off) || 0 : null, slow = !!params.slow;
  const [pick, setPick] = useState(null);
  const [gap, setGap] = useState(off === null && !slow ? 1 : 0); // 1: far apart, 0: joined
  const [gone, setGone] = useState(0);                        // off: how far the car has driven away, 0 to 1
  const [drag, setDrag] = useState(null);
  const [tap, setTap] = useState({ id: null, n: 0 });
  const svgRef = useRef(null);
  const apart = off === null ? (gap < 0.08 ? 'joined' : gap > 0.9 ? 'far apart' : 'closer together') : gone > 0.9 ? 'one car has driven away' : 'all joined';

  useEffect(() => { lumina.answer(params.read ? { read: word } : word, params.read ? undefined : (params.wrong || [])); }, []);
  useEffect(() => { lumina.goal(pick !== null && pics[pick][0] === word); lumina.scene({ cars: n, lettersOnTheCars: cars.map(c => c.text).filter(Boolean).join(' ') || 'none', train: apart, pictures: pics.map(p => p[0]), pictureOnTheTicket: pick === null ? 'none' : pics[pick][0] }); }, [pick, apart]);

  const CW = 116, x0 = 214, carX = i => (off === null ? x0 + i * CW + gap * i * (n === 2 ? 150 : 64) : x0 + i * CW + (i === off ? gone * (off === n - 1 ? 440 : -420) : 0));
  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x0: p.x, y0: p.y, far: 0, was: off === null ? gap : gone }); };
  const move = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), dx = p.x - drag.x0, clamp = v => Math.max(0, Math.min(1, v));
    if (Math.abs(dx) > 10 && drag.far < 10) setDrag(d => (d ? { ...d, far: Math.abs(dx) } : null));
    if (off === null && !slow && drag.i > 0) setGap(clamp(drag.was + dx / (drag.i * (n === 2 ? 150 : 64))));
    if (off !== null && drag.i === off) setGone(clamp(drag.was + Math.abs(dx) / 130));
  };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; setDrag(null);
    if (d.far < 10) { setTap(t => ({ id: 'car-' + d.i, n: t.n + 1 })); lumina.say(off !== null ? (!slow ? String(params.whole || word) : d.i === off ? cars[d.i].say : { slow: String(params.whole || word) }) : slow ? { slow: word } : cars[d.i].say); return; }
    if (off === null) { setGap(g => (g < 0.3 ? 0 : g)); if (gap < 0.3) playSound('click'); } else setGone(g => (g > 0.35 ? 1 : 0));
  };
  const choose = i => { setPick(i); setTap(t => ({ id: 'pic-' + i, n: t.n + 1 })); playSound('pop'); };
  const COL = ['#f87171', '#fbbf24', '#60a5fa'];
  const NAMED = { '🍳': 'pan' }; // the pan emoji holds an egg, so a pan is drawn by name, empty
  // An iron wheel with a bright tyre, spokes and a hub.
  const wheel = (x, r = 16) => <g key={x} transform={`translate(${x} ${RAIL - r})`}><circle r={r} fill="#334155" stroke="#cbd5e1" strokeWidth="2.5" /><circle r={r * 0.68} fill="#0f172a" />{[0, 45, 90, 135].map(a => <path key={a} d={`M ${-r * 0.7} 0 H ${r * 0.7}`} transform={`rotate(${a})`} stroke="#94a3b8" strokeWidth="2.5" />)}<circle r={r * 0.24} fill="#e2e8f0" /></g>;
  const px = i => 340 + (i - (pics.length - 1) / 2) * 200;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={Art.places.includes(params.place) ? params.place : 'meadow'} ground={300} decor={false} life={false} sun={false} clouds={2}>
          <g style={{ pointerEvents: 'none' }}>
            <rect y={RAIL + 2} width={W} height="24" fill="#475569" />{Array.from({ length: 60 }, (_, i) => <ellipse key={i} cx={i * 11.6 + 4} cy={RAIL + 11 + (i * 7) % 12} rx="5" ry="3.2" fill={['#64748b', '#334155', '#7c8aa0'][i % 3]} />)}{Array.from({ length: 18 }, (_, i) => <g key={i}><rect x={i * 40 + 4} y={RAIL + 4} width="20" height="15" rx="2" fill="#8a5a2b" /><rect x={i * 40 + 4} y={RAIL + 4} width="20" height="15" rx="2" fill={Art.fill.shade} /></g>)}
            <rect y={RAIL} width={W} height="7" fill="#94a3b8" /><rect y={RAIL} width={W} height="2.5" fill="#f1f5f9" />
            {/* the engine */}
            <Art.Shadow x={92} y={RAIL + 8} w={150} />
            {/* a steam engine: boiler with brass bands, dome, chimney, lamp, cab, cowcatcher, driving wheels and their rod */}
            <path d={`M 24 ${RAIL - 30} L 4 ${RAIL - 4} H 34 V ${RAIL - 30} Z`} fill="#64748b" stroke="#cbd5e1" strokeWidth="2" strokeLinejoin="round" /><path d={`M 18 ${RAIL - 22} L 12 ${RAIL - 5} M 26 ${RAIL - 28} V ${RAIL - 5}`} stroke="#1e293b" strokeWidth="2.5" />
            {['#475569', Art.fill.shade].map(f => <rect key={f} x="20" y={RAIL - 40} width="134" height="15" rx="4" fill={f} />)}
            <path d={`M 42 ${RAIL - 88} V ${RAIL - 112} L 34 ${RAIL - 128} H 68 L 60 ${RAIL - 112} V ${RAIL - 88} Z`} fill="#334155" stroke="#94a3b8" strokeWidth="2" strokeLinejoin="round" /><rect x="32" y={RAIL - 131} width="38" height="7" rx="3" fill="#fbbf24" />
            {['#fbbf24', Art.fill.shade].map(f => <path key={f} d={`M 74 ${RAIL - 88} V ${RAIL - 96} Q 74 ${RAIL - 108} 84 ${RAIL - 108} Q 94 ${RAIL - 108} 94 ${RAIL - 96} V ${RAIL - 88} Z`} fill={f} />)}
            {['#dc2626', Art.fill.cylinder].map(f => <rect key={f} x="24" y={RAIL - 92} width="82" height="54" rx="9" fill={f} />)}
            <rect x="24" y={RAIL - 92} width="82" height="54" rx="9" fill="none" stroke="#fca5a5" strokeWidth="2" /><path d={`M 46 ${RAIL - 91} V ${RAIL - 39} M 72 ${RAIL - 91} V ${RAIL - 39}`} stroke="#fbbf24" strokeWidth="3.5" /><rect x="18" y={RAIL - 88} width="10" height="46" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
            <Art.Glow x={18} y={RAIL - 98} r={26} color="#fde047" /><rect x="14" y={RAIL - 106} width="18" height="16" rx="4" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" /><circle cx="16" cy={RAIL - 98} r="7" fill="#fef9c3" />
            {['#b91c1c', Art.fill.shade].map(f => <path key={f} d={`M 100 ${RAIL - 38} V ${RAIL - 140} H 152 V ${RAIL - 38} Z`} fill={f} stroke="#fca5a5" strokeWidth="2" strokeLinejoin="round" />)}
            <rect x="109" y={RAIL - 128} width="34" height="34" rx="5" fill="#fde68a" stroke="#fbbf24" strokeWidth="3" /><path d={`M 126 ${RAIL - 128} v 34`} stroke="#b45309" strokeWidth="2.5" />
            {['#475569', Art.fill.shade].map(f => <path key={f} d={`M 88 ${RAIL - 138} Q 126 ${RAIL - 160} 164 ${RAIL - 138} Z`} fill={f} stroke="#94a3b8" strokeWidth="2" strokeLinejoin="round" />)}
            {[0, 1].map(k => <Art.Float key={k} amp={5} s={2 + k}><circle cx={44 - k * 18} cy={RAIL - 146 - k * 24} r={13 + k * 5} fill="#fff" opacity="0.7" /></Art.Float>)}
            {wheel(44, 14)}{wheel(84, 22)}{wheel(132, 22)}<path d={`M 40 ${RAIL - 16} H 132`} stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" /><circle cx="84" cy={RAIL - 16} r="4" fill="#64748b" /><circle cx="132" cy={RAIL - 16} r="4" fill="#64748b" />
          </g>
          {cars.map((c, i) => <g key={i} id={'car-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${carX(i)}px, 0px)`, transition: drag ? 'none' : 'transform .35s ease-out' }}>
            <g style={{ pointerEvents: 'none' }}><Art.Shadow x={0} y={RAIL + 8} w={96} /><path d={`M -62 ${RAIL - 34} H -48`} stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" /></g>
            <Art.Bounce play={tap.id === 'car-' + i || (slow && off === null && tap.id && tap.id.startsWith('car')) ? tap.n : 0} kind="hop">
              <rect x="-50" y={RAIL - 112} width="100" height="88" rx="14" fill={COL[i]} stroke={Art.line(COL[i])} strokeWidth="3" /><rect x="-50" y={RAIL - 112} width="100" height="88" rx="14" fill={Art.fill.shade} />
              {c.text ? <><rect x="-36" y={RAIL - 104} width="72" height="70" rx="12" fill="#fffdf5" /><text y={RAIL - 67} textAnchor="middle" dominantBaseline="central" fontSize="58" fontWeight="700" fontFamily="Andika, 'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b">{c.text}</text></>
                : c.pic ? <><rect x="-36" y={RAIL - 104} width="72" height="70" rx="12" fill="#fffdf5" />{c.pic === '🔴' ? <circle cy={RAIL - 69} r="26" fill="#dc2626" stroke="#fca5a5" strokeWidth="2" /> : <Drawn thing={NAMED[c.pic]} y={RAIL - 69} textAnchor="middle" dominantBaseline="central" fontSize="58">{c.pic}</Drawn>}</>
                : <g stroke="#1f2937" strokeWidth="5" strokeLinecap="round" fill="none"><path d={`M -20 ${RAIL - 76} h 10 l 14 -12 v 40 l -14 -12 h -10 Z`} fill="#fffdf5" strokeWidth="3.5" strokeLinejoin="round" /><path d={`M 14 ${RAIL - 80} q 8 12 0 24 M 24 ${RAIL - 88} q 14 20 0 40`} stroke="#fffdf5" /></g>}
            </Art.Bounce>
            {wheel(-26)}{wheel(26)}
            {i === off && gone < 0.1 && <g style={{ pointerEvents: 'none' }}><Art.Float amp={4} s={1.6}><path d={off === 0 ? `M 26 ${RAIL - 138} H -22 M -6 ${RAIL - 154} L -24 ${RAIL - 138} L -6 ${RAIL - 122}` : `M -26 ${RAIL - 138} H 22 M 6 ${RAIL - 154} L 24 ${RAIL - 138} L 6 ${RAIL - 122}`} fill="none" stroke="#e0f2fe" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></Art.Float></g>}
          </g>)}
          {slow && <Drawn lift x={x0 + (n - 1) * CW + 100} y={RAIL - 48} textAnchor="middle" dominantBaseline="central" fontSize="66" style={{ pointerEvents: 'none' }}>🐌</Drawn>}
          {/* the pictures, on signs over the track: tap the one the train says */}
          {pics.map((p, i) => <g key={p[0]} id={'pic-' + i} onClick={() => choose(i)} style={{ cursor: 'pointer' }} transform={`translate(${px(i)} 118)`}>
            <rect x="-6" y="66" width="12" height="70" fill="#8a5a2b" style={{ pointerEvents: 'none' }} />
            <Art.Bounce play={tap.id === 'pic-' + i ? tap.n : 0} kind="wobble">
              <rect x="-76" y="-84" width="152" height="152" rx="22" fill="#fff7e0" stroke={pick === i ? '#0891b2' : '#8a5a2b'} strokeWidth={pick === i ? 10 : 6} /><rect x="-76" y="-84" width="152" height="152" rx="22" fill={Art.fill.shade} />
              {p[1] === '🔴' ? <circle cy="-8" r="46" fill="#dc2626" stroke="#fca5a5" strokeWidth="3" style={{ pointerEvents: 'none' }} /> : <Drawn thing={NAMED[p[1]]} y="-8" textAnchor="middle" dominantBaseline="central" fontSize="102" style={{ pointerEvents: 'none' }}>{p[1]}</Drawn>}
            </Art.Bounce>
          </g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
