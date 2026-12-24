function Display({ params, lumina }) {
  // Follow the arrows (ready for kindergarten): carry out a short list of moves in order, with no word to read. A tractor
  // stands on a field of squares. A strip shows the arrows to follow, the next one ringed. Under it are four big drive
  // buttons, one for each way. Each tap of a button drives the tractor one square that way, if it is the way the next
  // arrow points; any other button shakes, the tractor stays, and the first such slip is a wrong try. Done when every
  // arrow in the strip has been driven.
  // params.start: [column, row], from 0. params.arrows: 2-5 of 'left', 'right', 'up', 'down'.
  const W = 680, H = 560, COLS = 5, ROWS = 3, S = 92, X0 = 110, Y0 = 34;
  const STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, TURN = { right: 0, down: 90, left: 180, up: 270 };
  const start = Array.isArray(params.start) ? params.start.map(Number) : [0, 1], arrows = (Array.isArray(params.arrows) ? params.arrows : ['right', 'right']).filter(a => STEP[a]).slice(0, 5);
  const [done, setDone] = useState(0), [shake, setShake] = useState({ i: -1, n: 0 });
  const slipped = useRef(false);
  const at = arrows.slice(0, done).reduce(([c, r], a) => [Math.max(0, Math.min(COLS - 1, c + STEP[a][0])), Math.max(0, Math.min(ROWS - 1, r + STEP[a][1]))], start);
  // The tractor faces the way it last drove sideways; it starts facing right.
  const lastSide = arrows.slice(0, done).filter(a => a === 'left' || a === 'right').pop(), facesLeft = lastSide === 'left';

  useEffect(() => {
    lumina.goal(done === arrows.length);
    const say = ([c, r]) => `column ${c + 1} from the left, row ${r + 1} from the top`;
    lumina.scene({ tractorStartedAt: say(start), arrowsInOrder: arrows, arrowsDriven: done, tractorNowAt: say(at) });
  }, [done]);

  const PAD = ['left', 'up', 'down', 'right'];
  const drive = way => {
    if (done >= arrows.length) return;
    if (arrows[done] === way) { setDone(d => d + 1); playSound('whoosh', { loud: 0.5 }); return; }
    setShake(s => ({ i: PAD.indexOf(way), n: s.n + 1 })); playSound('boing', { loud: 0.4 });
    if (!slipped.current) { slipped.current = true; lumina.event('wrong-try', `pressed ${way} when the next arrow points ${arrows[done]}`); }
  };

  const cx = c => X0 + S * c + S / 2, cy = r => Y0 + S * r + S / 2;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <style>{'@keyframes faShake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-8px) } 75% { transform: translateX(8px) } }'}</style>
          <linearGradient id="faGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#1a412c" /></linearGradient>
          <clipPath id="faView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <Art.Scene w={W} h={H} place="lawn" decor={false}>
          <g style={{ pointerEvents: 'none' }}>
            {[[54, 70, 1.2], [50, 180, 1], [56, 280, 1.15], [626, 84, 1.05], [628, 196, 1.25], [624, 296, 0.95]].map(([x, y, s]) => <Art.Tree key={y} x={x} y={y + 46} s={0.38 * s} />)}
            <rect x={X0 - 10} y={Y0 - 6} width={COLS * S + 20} height={ROWS * S + 20} rx="12" fill="#000" opacity="0.16" /><rect x={X0 - 9} y={Y0 - 9} width={COLS * S + 18} height={ROWS * S + 18} rx="12" fill="#6b4526" /><rect x={X0 - 9} y={Y0 - 9} width={COLS * S + 18} height={ROWS * S + 18} rx="12" fill={Art.fill.shade} stroke="#c9935c" strokeWidth="2" />
          </g>
          {Array.from({ length: ROWS * COLS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <g key={i} style={{ pointerEvents: 'none' }}>
            <rect x={X0 + c * S + 1.5} y={Y0 + r * S + 1.5} width={S - 3} height={S - 3} rx="8" fill={(c + r) % 2 ? '#54351d' : '#6a4527'} />
            {[-30, -10, 10, 30].map(d => <g key={d}><path d={`M ${X0 + c * S + 9} ${cy(r) + d + 5} q 18 -4 37 0 t 37 0`} stroke="#2f1c0e" strokeOpacity="0.6" strokeWidth="6" fill="none" strokeLinecap="round" /><path d={`M ${X0 + c * S + 9} ${cy(r) + d} q 18 -4 37 0 t 37 0`} stroke="#a8764a" strokeOpacity="0.55" strokeWidth="4" fill="none" strokeLinecap="round" /></g>)}
          </g>; })}
          <g style={{ pointerEvents: 'none' }}>
            <g style={{ transform: `translate(${cx(at[0])}px, ${cy(at[1])}px)`, transition: 'transform .45s ease-in-out' }}>
              <Art.Shadow x={0} y={30} w={74} /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="70" transform={facesLeft ? undefined : 'scale(-1 1)'}>🚜</Drawn>
            </g>
            {/* the strip of arrows, read from the left; driven ones grey, the next one ringed */}
            <rect x={340 - arrows.length * 39 - 34} y="326" width={arrows.length * 78 + 68} height="88" rx="18" fill="#1b2a4c" stroke="#8fb4e8" strokeWidth="2.4" />
            <circle cx={340 - arrows.length * 39 - 15} cy="370" r="7" fill="#94a3b8" /><circle cx={340 + arrows.length * 39 + 15} cy="370" r="7" fill="#94a3b8" />
            {arrows.map((a, i) => <g key={i} transform={`translate(${340 + (i - (arrows.length - 1) / 2) * 78} 370)`}>
              {i === done && <rect x="-38" y="-38" width="76" height="76" rx="13" fill="none" stroke="#f59e0b" strokeWidth="5" />}
              <rect x="-31" y="-31" width="62" height="62" rx="10" fill={i < done ? '#26334f' : '#dbeafe'} stroke={i < done ? '#475775' : '#93c5fd'} strokeWidth="2.4" />
              <path d="M -21 -7 H 2 V -20 L 23 0 L 2 20 V 7 H -21 Z" fill={i < done ? '#64748b' : '#1d4ed8'} transform={`rotate(${TURN[a]})`} /></g>)}
          </g>
          {/* the drive buttons */}
          {PAD.map((way, k) => <g key={way} transform={`translate(${340 + (k - 1.5) * 116} 490)`}><g key={shake.i === k ? shake.n : 0} style={{ animation: shake.i === k && shake.n ? 'faShake .35s' : 'none' }}>
            <rect id={'drive-' + way} onClick={() => drive(way)} style={{ cursor: 'pointer' }} x="-48" y="-48" width="96" height="96" rx="20" fill="#e0701c" stroke="#ffc08a" strokeWidth="2.4" /><rect x="-48" y="-48" width="96" height="96" rx="20" fill={Art.fill.shade} style={{ pointerEvents: 'none' }} />
            <path d="M -28 -10 H 4 V -28 L 32 0 L 4 28 V 10 H -28 Z" fill="#fff" stroke="#cbd5e1" strokeWidth="3" strokeLinejoin="round" transform={`rotate(${TURN[way]})`} style={{ pointerEvents: 'none' }} /></g></g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
