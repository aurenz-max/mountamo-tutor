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
        <Art.Scene w={W} h={H} place="meadow" time="night" ground={232} moon={false} clouds={0} decor={false} life={false}>
          <Art.Tree x={204} y={236} s={0.42} kind="pine" /><Art.Tree x={470} y={236} s={0.5} kind="pine" /><Art.Tree x={30} y={238} s={0.44} />
          <g id="moon" onClick={() => { setTaps([]); setLit(-1); setShow(n => n + 1); }} style={{ cursor: 'pointer' }} transform="translate(98 84)"><circle r="56" fill="#efe9c9" /><circle r="56" fill={Art.fill.sheen} stroke="#fffbe0" strokeWidth="2.4" /><g style={{ pointerEvents: 'none' }}>{[[-30, -26, 8], [30, 24, 11], [32, -20, 6], [-34, 18, 7], [2, 40, 6]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#cfc69d" /><path d={`M ${x - r} ${y} A ${r} ${r} 0 0 1 ${x + r * 0.6} ${y - r * 0.8}`} fill="none" stroke="#a89e74" strokeWidth="1.4" /></g>)}<path d="M -20 8 A 22 22 0 1 0 -10 -16" stroke="#5b3a12" strokeWidth="7" fill="none" strokeLinecap="round" /><path d="M -24 -24 L -4 -20 L -18 -4 Z" fill="#5b3a12" /></g></g>
          <g style={{ pointerEvents: 'none' }}>{order.map((_, i) => <circle key={i} cx={360 + (i - (order.length - 1) / 2) * 54} cy="56" r="18" fill={i < taps.length ? '#fde047' : '#16224f'} stroke="#c7d2fe" strokeWidth="4" />)}</g>
          {SPOT.map(([x, y], j) => <g key={j} id={'jar-' + j} onClick={() => tap(j)} style={{ cursor: 'pointer' }} transform={`translate(${x} ${y})`}><rect x="-50" y="-66" width="100" height="126" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}>{lit === j && <circle r="104" fill="url(#ffGlow)" />}<Art.Shadow x={0} y={58} w={84} /><Drawn thing="jar" x={0} y={-4} textAnchor="middle" dominantBaseline="middle" fontSize="108" />{lit === j && <g><path d="M -26 -32 H 26 Q 37 -26 37 -12 V 38 Q 37 52 24 52 H -24 Q -37 52 -37 38 V -12 Q -37 -26 -26 -32 Z" fill="#facc15" opacity="0.55" /><circle cx="2" cy="16" r="60" fill="url(#ffGlow)" /></g>}
            <g strokeLinejoin="round"><path d="M -6 -12 q -4 -8 -10 -9 M 8 -12 q 4 -8 10 -9" stroke="#3b2a1a" strokeWidth="2" fill="none" strokeLinecap="round" /><ellipse cx="-12" cy="4" rx="15" ry="7" fill="#eff6ff" opacity="0.9" stroke="#93b4d8" strokeWidth="1" transform="rotate(28 -12 4)" /><ellipse cx="15" cy="4" rx="15" ry="7" fill="#eff6ff" opacity="0.9" stroke="#93b4d8" strokeWidth="1" transform="rotate(-28 15 4)" /><ellipse cx="2" cy="10" rx="9" ry="15" fill="#4a3426" /><ellipse cx="2" cy="10" rx="9" ry="15" fill={Art.fill.sheen} stroke="#1f140c" strokeWidth="1.2" /><path d="M -6 16 Q 2 20 10 16 Q 10 32 2 34 Q -6 32 -6 16 Z" fill={lit === j ? '#facc15' : '#7d8060'} stroke={lit === j ? '#fef9c3' : '#4a4d38'} strokeWidth="1.4" /><circle cx="2" cy="-8" r="8" fill="#9a3412" /><circle cx="2" cy="-8" r="8" fill={Art.fill.sheen} /><circle cx="-2" cy="-9" r="2" fill="#0f172a" /><circle cx="6" cy="-9" r="2" fill="#0f172a" /></g></g></g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
