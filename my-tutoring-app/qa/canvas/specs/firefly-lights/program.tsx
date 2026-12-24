function Display({ params, lumina }) {
  // Firefly lights (ready for kindergarten): remember an order that was seen. The jars light up one after another, then go dark. The child
  // taps the same jars in the same order. A tap on the moon shows the lights again and clears the taps.
  // params.order: which jars light, in order, by number from 0. params.jars: how many jars, 4 or 5. params.beat: ms for each light.
  const W = 680, H = 450, jars = Math.max(4, Math.min(5, Number(params.jars) || 4)), order = (Array.isArray(params.order) ? params.order : [2, 0]).map(Number).filter(v => v >= 0 && v < jars), beat = Number(params.beat) || 850;
  const SPOT = [[110, 268], [250, 356], [372, 246], [510, 352], [596, 218]].slice(0, jars), NOTE = ['C4', 'E4', 'G4', 'A4', 'C5'];
  const [taps, setTaps] = useState([]);
  const [lit, setLit] = useState(-1);
  const [show, setShow] = useState(0);
  const timers = useRef([]), after = (ms, f) => timers.current.push(setTimeout(f, ms)), stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => { stop(); order.forEach((j, i) => { after(700 + i * beat, () => { setLit(j); playNote(NOTE[j]); }); after(700 + i * beat + beat * 0.7, () => setLit(-1)); }); return stop; }, [show]);
  useEffect(() => { lumina.goal(taps.length === order.length && taps.every((t, i) => t === order[i])); lumina.scene({ jars, lightsInTheShow: order.length, timesTheShowPlayed: show + 1, jarsTheChildTapped: taps.length ? taps.map(t => `jar ${t + 1} from the left`) : 'none yet' }); }, [taps, show]);
  const tap = j => { if (taps.length >= order.length) return; stop(); setLit(j); playNote(NOTE[j]); after(350, () => setLit(-1)); setTaps(l => [...l, j]); };
  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs><linearGradient id="ffSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient><radialGradient id="ffGlow"><stop offset="0" stopColor="#fef08a" /><stop offset="0.45" stopColor="#facc15" stopOpacity="0.7" /><stop offset="1" stopColor="#facc15" stopOpacity="0" /></radialGradient><clipPath id="ffView"><rect width={W} height={H} rx="14" /></clipPath></defs>
        <g clipPath="url(#ffView)">
          <g style={{ pointerEvents: 'none' }}><rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#ffSky)" />{Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * i * 37 + i * 91) % 680} cy={(i * i * 13 + i * 29) % 150} r={1.5 + (i % 3)} fill="#fff" opacity="0.8" />)}<path d="M 0 208 Q 150 150 330 190 T 680 156 V 450 H 0 Z" fill="#27502f" /><path d="M 0 300 Q 200 262 400 292 T 680 270 V 450 H 0 Z" fill="#1d3f26" />{Array.from({ length: 22 }, (_, i) => <path key={i} d={`M ${(i * i * 41 + i * 67) % 680} ${300 + ((i * 47) % 140)} l -5 -14 m 5 14 l 1 -18 m -1 18 l 7 -12`} stroke="#3f7a4b" strokeWidth="3" strokeLinecap="round" />)}</g>
          <g id="moon" onClick={() => { setTaps([]); setLit(-1); setShow(n => n + 1); }} style={{ cursor: 'pointer' }} transform="translate(98 84)"><circle r="56" fill="#fef9c3" stroke="#fde68a" strokeWidth="5" /><g style={{ pointerEvents: 'none' }}><circle cx="-18" cy="-22" r="9" fill="#fde68a" /><circle cx="24" cy="26" r="11" fill="#fde68a" /><path d="M -20 8 A 22 22 0 1 0 -10 -16" stroke="#92400e" strokeWidth="7" fill="none" strokeLinecap="round" /><path d="M -24 -24 L -4 -20 L -18 -4 Z" fill="#92400e" /></g></g>
          <g style={{ pointerEvents: 'none' }}>{order.map((_, i) => <circle key={i} cx={360 + (i - (order.length - 1) / 2) * 54} cy="56" r="18" fill={i < taps.length ? '#fde047' : '#16224f'} stroke="#c7d2fe" strokeWidth="4" />)}</g>
          {SPOT.map(([x, y], j) => <g key={j} id={'jar-' + j} onClick={() => tap(j)} style={{ cursor: 'pointer' }} transform={`translate(${x} ${y})`}><rect x="-50" y="-66" width="100" height="126" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}>{lit === j && <circle r="104" fill="url(#ffGlow)" />}<ellipse cy="56" rx="44" ry="9" fill="#000" opacity="0.35" /><path d="M -30 -40 H 30 Q 44 -30 44 -12 V 40 Q 44 56 28 56 H -28 Q -44 56 -44 40 V -12 Q -44 -30 -30 -40 Z" fill={lit === j ? '#fef08a' : '#93b4d8'} fillOpacity={lit === j ? 0.9 : 0.4} stroke="#dbeafe" strokeWidth="4" /><rect x="-34" y="-58" width="68" height="20" rx="6" fill="#b45309" stroke="#ffad6e" strokeWidth="3" /><path d="M -30 -20 V 30" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.6" /><g><ellipse cx="-9" cy="0" rx="13" ry="7" fill="#e0f2fe" opacity="0.85" transform="rotate(28 -9 0)" /><ellipse cx="13" cy="0" rx="13" ry="7" fill="#e0f2fe" opacity="0.85" transform="rotate(-28 13 0)" /><ellipse cx="2" cy="14" rx="9" ry="15" fill={lit === j ? '#facc15' : '#57534e'} stroke="#1c1917" strokeWidth="2.5" /><circle cx="2" cy="-4" r="8" fill="#1c1917" /></g></g></g>)}
        </g>
      </svg>
    </Panel>
  );
}
