function Display({ params, lumina }) {
  // Follow the arrows (ready for kindergarten): keep a short list of moves in order, with no word to read. A tractor stands on a
  // field of squares. A strip shows arrows; each one is one square. The child works out where the tractor stops and taps that
  // square to plant a flag. The tractor does not move, so the child has to make the moves in the mind or with a finger.
  // params.start: [column, row], from 0. params.arrows: 2-5 of 'left', 'right', 'up', 'down'.
  const W = 680, H = 470, COLS = 5, ROWS = 3, S = 92, X0 = 110, Y0 = 34;
  const STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, TURN = { right: 0, down: 90, left: 180, up: 270 };
  const start = Array.isArray(params.start) ? params.start.map(Number) : [0, 1], arrows = (Array.isArray(params.arrows) ? params.arrows : ['right', 'right']).filter(a => STEP[a]).slice(0, 5);
  const end = arrows.reduce(([c, r], a) => [c + STEP[a][0], r + STEP[a][1]], start);
  const [flag, setFlag] = useState(null);

  useEffect(() => {
    lumina.goal(!!flag && flag[0] === end[0] && flag[1] === end[1]);
    const say = ([c, r]) => `column ${c + 1} from the left, row ${r + 1} from the top`;
    lumina.scene({ tractorStandsAt: say(start), arrowsInOrder: arrows, flagAt: flag ? say(flag) : 'not planted' });
  }, [flag]);

  const cx = c => X0 + S * c + S / 2, cy = r => Y0 + S * r + S / 2;
  const tree = (x, y, s) => <g key={x + '-' + y} transform={`translate(${x} ${y}) scale(${s})`}><ellipse cy="44" rx="30" ry="6" fill="#000" opacity="0.2" /><rect x="-6" y="14" width="12" height="30" fill="#8a5a2b" /><circle r="26" cy="-4" fill="#4f9a3c" /><circle r="17" cx="-14" cy="8" fill="#5fae49" /><circle r="17" cx="14" cy="6" fill="#458a34" /></g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="faGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a6d68a" /><stop offset="1" stopColor="#7dbb60" /></linearGradient>
          <clipPath id="faView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#faView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#faGrass)" />{[[54, 70, 1.2], [50, 180, 1], [56, 280, 1.15], [626, 84, 1.05], [628, 196, 1.25], [624, 296, 0.95]].map(a => tree(...a))}
            <rect x={X0 - 10} y={Y0 - 6} width={COLS * S + 20} height={ROWS * S + 20} rx="12" fill="#000" opacity="0.16" /><rect x={X0 - 9} y={Y0 - 9} width={COLS * S + 18} height={ROWS * S + 18} rx="12" fill="#8a6236" />
          </g>
          {Array.from({ length: ROWS * COLS }, (_, i) => { const c = i % COLS, r = Math.floor(i / COLS); return <g key={i} id={`square-${c}-${r}`} onClick={() => setFlag([c, r])} style={{ cursor: 'pointer' }}>
            <rect x={X0 + c * S + 1.5} y={Y0 + r * S + 1.5} width={S - 3} height={S - 3} rx="8" fill={(c + r) % 2 ? '#dcb27b' : '#e8c592'} />
            <path d={`M ${X0 + c * S + 14} ${cy(r) - 18} h 64 M ${X0 + c * S + 14} ${cy(r)} h 64 M ${X0 + c * S + 14} ${cy(r) + 18} h 64`} stroke="#b98a50" strokeWidth="3" strokeDasharray="10 8" opacity="0.5" style={{ pointerEvents: 'none' }} /></g>; })}
          <g style={{ pointerEvents: 'none' }}>
            <ellipse cx={cx(start[0])} cy={cy(start[1]) + 32} rx="34" ry="6" fill="#000" opacity="0.25" /><text x={cx(start[0])} y={cy(start[1])} textAnchor="middle" dominantBaseline="central" fontSize="70" transform={`translate(${2 * cx(start[0])} 0) scale(-1 1)`}>🚜</text>
            {flag && <g transform={`translate(${cx(flag[0]) - 6} ${cy(flag[1])})`}><ellipse cy="32" rx="18" ry="5" fill="#000" opacity="0.3" /><path d="M 0 32 V -36" stroke="#475569" strokeWidth="7" strokeLinecap="round" /><path d="M 3 -36 L 40 -20 L 3 -4 Z" fill="#7c3aed" stroke="#4c1d95" strokeWidth="3" strokeLinejoin="round" /></g>}
            {/* the strip of arrows, read from the left */}
            <rect x={340 - arrows.length * 45 - 46} y="352" width={arrows.length * 90 + 92} height="104" rx="20" fill="#fffaf0" stroke="#8a6236" strokeWidth="5" />
            <circle cx={340 - arrows.length * 45 - 20} cy="404" r="9" fill="#94a3b8" /><circle cx={340 + arrows.length * 45 + 20} cy="404" r="9" fill="#94a3b8" />
            {arrows.map((a, i) => <g key={i} transform={`translate(${340 + (i - (arrows.length - 1) / 2) * 90} 404)`}><rect x="-39" y="-39" width="78" height="78" rx="12" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="3" /><path d="M -26 -9 H 2 V -25 L 28 0 L 2 25 V 9 H -26 Z" fill="#1d4ed8" transform={`rotate(${TURN[a]})`} /></g>)}
          </g>
        </g>
      </svg>
    </Panel>
  );
}
