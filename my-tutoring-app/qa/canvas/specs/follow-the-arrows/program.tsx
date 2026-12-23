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
  const tree = (x, y, s) => <g key={x + '-' + y} transform={`translate(${x} ${y}) scale(${s})`}><ellipse cy="44" rx="30" ry="6" fill="#000" opacity="0.2" /><rect x="-6" y="14" width="12" height="30" fill="#8a5a2b" /><circle r="26" cy="-4" fill="#4f9a3c" /><circle r="17" cx="-14" cy="8" fill="#5fae49" /><circle r="17" cx="14" cy="6" fill="#458a34" /></g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <style>{'@keyframes faShake { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-8px) } 75% { transform: translateX(8px) } }'}</style>
          <linearGradient id="faGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a6d68a" /><stop offset="1" stopColor="#7dbb60" /></linearGradient>
          <clipPath id="faView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#faView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#faGrass)" />{[[54, 70, 1.2], [50, 180, 1], [56, 280, 1.15], [626, 84, 1.05], [628, 196, 1.25], [624, 296, 0.95]].map(a => tree(...a))}
            <rect x={X0 - 10} y={Y0 - 6} width={COLS * S + 20} height={ROWS * S + 20} rx="12" fill="#000" opacity="0.16" /><rect x={X0 - 9} y={Y0 - 9} width={COLS * S + 18} height={ROWS * S + 18} rx="12" fill="#8a6236" />
          </g>
          {Array.from({ length: ROWS * COLS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <g key={i} style={{ pointerEvents: 'none' }}>
            <rect x={X0 + c * S + 1.5} y={Y0 + r * S + 1.5} width={S - 3} height={S - 3} rx="8" fill={(c + r) % 2 ? '#dcb27b' : '#e8c592'} />
            <path d={`M ${X0 + c * S + 14} ${cy(r) - 18} h 64 M ${X0 + c * S + 14} ${cy(r)} h 64 M ${X0 + c * S + 14} ${cy(r) + 18} h 64`} stroke="#b98a50" strokeWidth="3" strokeDasharray="10 8" opacity="0.5" style={{ pointerEvents: 'none' }} /></g>; })}
          <g style={{ pointerEvents: 'none' }}>
            <g style={{ transform: `translate(${cx(at[0])}px, ${cy(at[1])}px)`, transition: 'transform .45s ease-in-out' }}>
              <ellipse cy="32" rx="34" ry="6" fill="#000" opacity="0.25" /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="70" transform={facesLeft ? undefined : 'scale(-1 1)'}>🚜</Drawn>
            </g>
            {/* the strip of arrows, read from the left; driven ones grey, the next one ringed */}
            <rect x={340 - arrows.length * 39 - 34} y="326" width={arrows.length * 78 + 68} height="88" rx="18" fill="#fffaf0" stroke="#8a6236" strokeWidth="5" />
            <circle cx={340 - arrows.length * 39 - 15} cy="370" r="7" fill="#94a3b8" /><circle cx={340 + arrows.length * 39 + 15} cy="370" r="7" fill="#94a3b8" />
            {arrows.map((a, i) => <g key={i} transform={`translate(${340 + (i - (arrows.length - 1) / 2) * 78} 370)`}>
              {i === done && <rect x="-38" y="-38" width="76" height="76" rx="13" fill="none" stroke="#f59e0b" strokeWidth="5" />}
              <rect x="-31" y="-31" width="62" height="62" rx="10" fill={i < done ? '#e2e8f0' : '#dbeafe'} stroke={i < done ? '#94a3b8' : '#1d4ed8'} strokeWidth="3" />
              <path d="M -21 -7 H 2 V -20 L 23 0 L 2 20 V 7 H -21 Z" fill={i < done ? '#94a3b8' : '#1d4ed8'} transform={`rotate(${TURN[a]})`} /></g>)}
          </g>
          {/* the drive buttons */}
          {PAD.map((way, k) => <g key={way} transform={`translate(${340 + (k - 1.5) * 116} 490)`}><g key={shake.i === k ? shake.n : 0} style={{ animation: shake.i === k && shake.n ? 'faShake .35s' : 'none' }}>
            <rect id={'drive-' + way} onClick={() => drive(way)} style={{ cursor: 'pointer' }} x="-48" y="-48" width="96" height="96" rx="20" fill="#fb923c" stroke="#9a3412" strokeWidth="5" />
            <path d="M -28 -10 H 4 V -28 L 32 0 L 4 28 V 10 H -28 Z" fill="#fff" stroke="#9a3412" strokeWidth="3" strokeLinejoin="round" transform={`rotate(${TURN[way]})`} style={{ pointerEvents: 'none' }} /></g></g>)}
        </g>
      </svg>
    </Panel>
  );
}
