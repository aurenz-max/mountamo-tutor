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
  const wheel = x => <g key={x} transform={`translate(${x} ${RAIL - 16})`}><circle r="16" fill="#1f2937" /><circle r="9" fill="#cbd5e1" /><path d="M -9 0 H 9 M 0 -9 V 9" stroke="#475569" strokeWidth="2.5" /></g>;
  const px = i => 340 + (i - (pics.length - 1) / 2) * 200;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={Art.places.includes(params.place) ? params.place : 'meadow'} ground={300} decor={false} life={false} sun={false} clouds={2}>
          <g style={{ pointerEvents: 'none' }}>
            <rect y={RAIL - 2} width={W} height="26" fill="#a16207" opacity="0.55" />{Array.from({ length: 18 }, (_, i) => <rect key={i} x={i * 40 + 4} y={RAIL + 2} width="14" height="20" rx="3" fill="#713f12" />)}
            <rect y={RAIL} width={W} height="7" fill="#94a3b8" /><rect y={RAIL} width={W} height="2.5" fill="#f1f5f9" />
            {/* the engine */}
            <Art.Shadow x={92} y={RAIL + 8} w={150} />
            {['#dc2626', Art.fill.shade].map(f => <g key={f} fill={f}><path d={`M 24 ${RAIL - 26} V ${RAIL - 74} Q 24 ${RAIL - 90} 40 ${RAIL - 90} H 96 V ${RAIL - 140} H 152 V ${RAIL - 26} Z`} /></g>)}
            <rect x="106" y={RAIL - 126} width="34" height="32" rx="5" fill="#bae6fd" /><rect x="88" y={RAIL - 150} width="72" height="14" rx="6" fill="#7f1d1d" />
            <path d={`M 44 ${RAIL - 90} l -6 -34 h 32 l -6 34 Z`} fill="#1f2937" /><circle cx="24" cy={RAIL - 58} r="10" fill="#fde047" />
            {[0, 1].map(k => <Art.Float key={k} amp={5} s={2 + k}><circle cx={44 - k * 18} cy={RAIL - 146 - k * 24} r={13 + k * 5} fill="#fff" opacity="0.7" /></Art.Float>)}
            {wheel(50)}{wheel(92)}{wheel(132)}
          </g>
          {cars.map((c, i) => <g key={i} id={'car-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${carX(i)}px, 0px)`, transition: drag ? 'none' : 'transform .35s ease-out' }}>
            <g style={{ pointerEvents: 'none' }}><Art.Shadow x={0} y={RAIL + 8} w={96} /><path d={`M -62 ${RAIL - 34} H -48`} stroke="#334155" strokeWidth="8" strokeLinecap="round" /></g>
            <Art.Bounce play={tap.id === 'car-' + i || (slow && off === null && tap.id && tap.id.startsWith('car')) ? tap.n : 0} kind="hop">
              <rect x="-50" y={RAIL - 112} width="100" height="88" rx="14" fill={COL[i]} stroke="#1f2937" strokeWidth="4" /><rect x="-50" y={RAIL - 112} width="100" height="88" rx="14" fill={Art.fill.shade} />
              {c.text ? <><rect x="-36" y={RAIL - 104} width="72" height="70" rx="12" fill="#fffdf5" /><text y={RAIL - 67} textAnchor="middle" dominantBaseline="central" fontSize="58" fontWeight="700" fontFamily="Andika, 'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b">{c.text}</text></>
                : c.pic ? <><rect x="-36" y={RAIL - 104} width="72" height="70" rx="12" fill="#fffdf5" /><text y={RAIL - 66} textAnchor="middle" dominantBaseline="central" fontSize="52">{c.pic}</text></>
                : <g stroke="#1f2937" strokeWidth="5" strokeLinecap="round" fill="none"><path d={`M -20 ${RAIL - 76} h 10 l 14 -12 v 40 l -14 -12 h -10 Z`} fill="#fffdf5" strokeWidth="3.5" strokeLinejoin="round" /><path d={`M 14 ${RAIL - 80} q 8 12 0 24 M 24 ${RAIL - 88} q 14 20 0 40`} stroke="#fffdf5" /></g>}
            </Art.Bounce>
            {wheel(-26)}{wheel(26)}
            {i === off && gone < 0.1 && <g style={{ pointerEvents: 'none' }}><Art.Float amp={4} s={1.6}><path d={off === 0 ? `M 26 ${RAIL - 138} H -22 M -6 ${RAIL - 154} L -24 ${RAIL - 138} L -6 ${RAIL - 122}` : `M -26 ${RAIL - 138} H 22 M 6 ${RAIL - 154} L 24 ${RAIL - 138} L 6 ${RAIL - 122}`} fill="none" stroke="#1e3a8a" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></Art.Float></g>}
          </g>)}
          {slow && <text x={x0 + (n - 1) * CW + 96} y={RAIL - 74} textAnchor="middle" dominantBaseline="central" fontSize="54" style={{ pointerEvents: 'none' }}>🐌</text>}
          {/* the pictures, on signs over the track: tap the one the train says */}
          {pics.map((p, i) => <g key={p[0]} id={'pic-' + i} onClick={() => choose(i)} style={{ cursor: 'pointer' }} transform={`translate(${px(i)} 118)`}>
            <rect x="-6" y="66" width="12" height="70" fill="#8a5a2b" style={{ pointerEvents: 'none' }} />
            <Art.Bounce play={tap.id === 'pic-' + i ? tap.n : 0} kind="wobble">
              <rect x="-76" y="-84" width="152" height="152" rx="22" fill="#fff7e0" stroke={pick === i ? '#0891b2' : '#8a5a2b'} strokeWidth={pick === i ? 10 : 6} /><rect x="-76" y="-84" width="152" height="152" rx="22" fill={Art.fill.shade} />
              <text y="-4" textAnchor="middle" dominantBaseline="central" fontSize="98" style={{ pointerEvents: 'none' }}>{p[1]}</text>
            </Art.Bounce>
          </g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
