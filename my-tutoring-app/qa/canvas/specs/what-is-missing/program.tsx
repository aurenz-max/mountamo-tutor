function Display({ params, lumina }) {
  // What is missing (ready for kindergarten): notice the thing that is gone. Three to five toys lie on a tray. After a while
  // a cloth comes down, goes up again, and one toy is gone. Three toys then wait on a shelf below: the missing one and two
  // that were never on the tray. The child taps one and it goes onto the tray's empty mat. A tap on the folded cloth brings
  // the first tray back for another look, as often as wanted.
  // params.tray: 3-5 pictures, left to right. params.gone: the place (from 0) of the one that goes. params.close: true
  // closes the gap, so its place does not help. params.shelf: the three to choose from.
  const W = 680, H = 460, LOOK = 5200;
  const tray = (Array.isArray(params.tray) && params.tray.length ? params.tray : ['🧸', '⚽', '🚗']).slice(0, 5);
  const gone = Math.max(0, Math.min(tray.length - 1, Number(params.gone) || 0)), close = !!params.close;
  const shelf = (Array.isArray(params.shelf) && params.shelf.length === 3 ? params.shelf : ['🎺', tray[gone], '🍎']);
  const [phase, setPhase] = useState('look'); // look, down (the cloth is over the tray), gone
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState(null);

  useEffect(() => {
    const a = setTimeout(() => setPhase('down'), LOOK), b = setTimeout(() => setPhase('gone'), LOOK + 1300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [round]);
  useEffect(() => {
    lumina.goal(phase === 'gone' && pick !== null && shelf[pick] === tray[gone]);
    lumina.scene({ tray: phase === 'look' ? `${tray.length} toys to look at` : phase === 'down' ? 'under the cloth' : `one toy is gone, ${tray.length - 1} are left`, looksSoFar: round + 1, shelf: phase === 'gone' ? shelf : 'empty', takenFromTheShelf: pick === null ? 'nothing yet' : shelf[pick] });
  }, [phase, pick, round]);

  const again = () => { if (phase === 'down') return; setPick(null); setPhase('look'); setRound(r => r + 1); };
  const step = Math.min(124, 560 / tray.length), TX = (k, n) => W / 2 + (k - (n - 1) / 2) * step;
  const here = tray.map((t, i) => ({ t, i })).filter(o => phase !== 'gone' || o.i !== gone);
  const where = (o, k) => (phase === 'gone' && close ? TX(k, here.length) : TX(o.i, tray.length));
  const MAT = { x: 96, y: 250 }, SX = i => 248 + i * 138;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs /><defs>
          <linearGradient id="wmWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#724521" /><stop offset="1" stopColor="#4d3019" /></linearGradient>
          <linearGradient id="wmCloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38206f" /><stop offset="1" stopColor="#281547" /></linearGradient>
          <linearGradient id="wmWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#865227" /><stop offset="1" stopColor="#865227" /></linearGradient>
          <clipPath id="wmView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#wmView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#wmWall)" />
            {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${i * 60 + 12} 0 V 300`} stroke="#fff" strokeOpacity="0.07" strokeWidth="14" />)}
            <path d={`M 0 200 H ${W} V ${H} H 0 Z`} fill="#392719" /><path d={`M 0 200 H ${W} V ${H} H 0 Z`} fill={Art.fill.shade} /><rect y="194" width={W} height="11" fill="#553419" />
            {/* the tray */}
            <ellipse cx="340" cy="196" rx="318" ry="16" fill="#000" opacity="0.22" /><rect x="22" y="40" width="636" height="146" rx="26" fill="url(#wmWood)" stroke="#78350f" strokeWidth="4" /><rect x="38" y="54" width="604" height="118" rx="18" fill="#fff7ed" stroke="#b5763a" strokeWidth="3" />
            {here.map((o, k) => <g key={o.i} style={{ transform: `translate(${where(o, k)}px, 113px)`, transition: 'none' }}><ellipse cy="42" rx="36" ry="6" fill="#000" opacity="0.18" /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="84">{o.t}</Drawn></g>)}
            {/* a mat for the one the child picks, and the shelf */}
            <ellipse id="mat" cx={MAT.x} cy="372" rx="74" ry="38" fill="#fff" fillOpacity="0.35" stroke="#fef3c7" strokeWidth="4" strokeDasharray="11 8" />
            <rect x="180" y="392" width="412" height="16" rx="4" fill="#e0b07a" stroke="#ffbb6e" strokeWidth="3" /><rect x="180" y="392" width="412" height="16" rx="4" fill={Art.fill.shade} /><path d="M 210 408 V 436 M 562 408 V 436" stroke="#78350f" strokeWidth="10" strokeLinecap="round" />
          </g>
          {phase === 'gone' && shelf.map((s, i) => <g key={i} id={'toy-' + i} onClick={() => setPick(i)} style={{ cursor: 'pointer', transform: pick === i ? `translate(${MAT.x}px, 346px)` : `translate(${SX(i)}px, 346px)`, transition: 'transform .4s ease-out' }}><rect x="-56" y="-56" width="112" height="106" fill="transparent" /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="90" style={{ pointerEvents: 'none' }}>{s}</Drawn></g>)}
          {/* the cloth: folded on its rail until it comes down; a tap gives another look */}
          <g id="cloth" onClick={again} style={{ cursor: 'pointer' }}>
            <rect x="10" y="0" width="660" height="70" fill="transparent" /><rect x="6" y="4" width="668" height="9" rx="4" fill="#78350f" />
            <g style={{ transform: `scaleY(${phase === 'down' ? 1 : 0.2})`, transformOrigin: '0 10px', transition: 'transform .45s ease-in-out' }}><path d={`M 14 10 H 666 V 196 ${Array.from({ length: 10 }, (_, i) => `Q ${666 - i * 65.2 - 32.6} 214 ${666 - (i + 1) * 65.2} 196`).join(' ')} Z`} fill="url(#wmCloth)" stroke="#4c1d95" strokeWidth="3" />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${80 + i * 65.2} 12 V 196`} stroke="#4c1d95" strokeOpacity="0.45" strokeWidth="6" />)}</g>
          </g>
        </g>
      </svg>
    </Panel>
  );
}
