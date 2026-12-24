function Display({ params, lumina }) {
  // Five seats (ready for kindergarten): how many more make five. A bus has five seats, one behind each window. Some friends
  // sit in it. Four groups wait on the pavement, each on its own mat. The child taps the group that fits the empty seats
  // and that group steps up to the bus door. Nobody sits down before Check, so the child has to work out the fit.
  // params.on: the seats taken, 0-4 each. params.groups: three or four different group sizes, 1-5.
  const W = 680, H = 470, SEATS = 5;
  const FACE = ['🐶', '🐰', '🐱', '🐸', '🐷'], WAIT = ['🐻', '🐵', '🐯', '🐼', '🐨'];
  const on = (Array.isArray(params.on) ? params.on : [0, 1, 2]).map(Number).filter(s => s >= 0 && s < SEATS);
  const groups = (Array.isArray(params.groups) && params.groups.length >= 3 ? params.groups : [1, 2, 3, 4]).slice(0, 4).map(g => Math.max(1, Math.min(5, Number(g) || 1)));
  const [pick, setPick] = useState(null);

  useEffect(() => { lumina.goal(pick !== null && groups[pick] === SEATS - on.length); lumina.scene({ seatsOnTheBus: SEATS, friendsOnTheBus: on.length, groupsWaiting: groups, groupAtTheDoor: pick === null ? 'none' : `the group of ${groups[pick]}` }); }, [pick]);

  const SPOT = { 1: [[0, 0]], 2: [[-37, 0], [37, 0]], 3: [[-37, 28], [37, 28], [0, -28]], 4: [[-37, -28], [37, -28], [-37, 28], [37, 28]], 5: [[-57, -26], [0, -26], [57, -26], [-30, 28], [30, 28]] };
  const MW = groups.length > 3 ? 152 : 192, gx = i => 340 + (i - (groups.length - 1) / 2) * (MW + 11), wx = k => 92 + k * 92;
  const face = (f, x, y, s) => <Drawn key={x + ',' + y} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s}>{f}</Drawn>;
  const wheel = x => <g transform={`translate(${x} 250)`}><circle r="34" fill="#1f2937" /><circle r="20" fill="#cbd5e1" stroke="#64748b" strokeWidth="3" />{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={Math.cos(a * 0.01745) * 11} cy={Math.sin(a * 0.01745) * 11} r="2.8" fill="#475569" />)}<circle r="5" fill="#64748b" /></g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="fsSky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="fsBus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fcd34d" /><stop offset="1" stopColor="#e79f0c" /></linearGradient>
          <clipPath id="fsView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#fsView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#fsSky2)" />
            {[[0, 92, 96, '#2b3350'], [96, 60, 78, '#233a57'], [520, 70, 84, '#33314e'], [604, 98, 90, '#26404f']].map(([x, y, w, c]) => <g key={x}><rect x={x} y={y} width={w} height="200" fill={c} />{[0, 1, 2].map(r => [0, 1].map(q => <rect key={r + '-' + q} x={x + 14 + q * (w / 2 - 4)} y={y + 14 + r * 34} width="18" height="20" fill="#fde68a" opacity="0.55" />))}</g>)}
            <path d="M 0 226 H 680 V 296 H 0 Z" fill="#1d2a41" /><path d="M 0 288 H 680" stroke="#fff" strokeWidth="4" strokeDasharray="34 26" opacity="0.75" /><path d="M 0 300 H 680 V 470 H 0 Z" fill="#63452d" /><path d="M 0 300 H 680" stroke="#9a948a" strokeWidth="8" />{[170, 340, 510].map(x => <path key={x} d={`M ${x} 306 V 470`} stroke="#c3bcaf" strokeWidth="3" />)}
            {/* the bus: a roof, five windows each with its seat, then the cab and the door at the right */}
            <ellipse cx="340" cy="284" rx="318" ry="9" fill="#000" opacity="0.25" /><path d="M 30 52 L 48 36 H 590 Q 620 38 630 62 Z" fill="#fde68a" stroke="#ffe26e" strokeWidth="3" strokeLinejoin="round" />
            <path d="M 46 50 H 586 Q 626 52 634 96 L 648 164 Q 654 176 654 190 V 240 Q 654 250 644 250 H 38 Q 28 250 28 240 V 68 Q 28 50 46 50 Z" fill="url(#fsBus)" stroke="#92400e" strokeWidth="4" strokeLinejoin="round" />
            <path d="M 30 186 H 652" stroke="#1f2937" strokeWidth="7" /><path d="M 30 206 H 652" stroke="#1f2937" strokeWidth="3" />
            {Array.from({ length: SEATS }, (_, k) => <g key={k} transform={`translate(${wx(k)} 120)`}><rect x="-41" y="-48" width="82" height="96" rx="10" fill="#e0f2fe" stroke="#6ec5ff" strokeWidth="3.5" /><path d="M -26 47 V 8 Q -26 -8 0 -8 Q 26 -8 26 8 V 47 Z" fill="#3b6ea8" stroke="#6eb2ff" strokeWidth="2.5" /><path d="M -15 14 H 15 M -15 28 H 15" stroke="#1e3a5f" strokeOpacity="0.5" strokeWidth="3" />{on.includes(k) && face(FACE[on.indexOf(k)], 0, 8, 64)}</g>)}
            <path d="M 534 72 H 582 Q 604 74 610 100 L 622 160 H 534 Z" fill="#e0f2fe" stroke="#6ec5ff" strokeWidth="3.5" strokeLinejoin="round" />{face('🧑‍✈️', 574, 124, 60)}
            <circle cx="646" cy="216" r="9" fill="#fef9c3" stroke="#fff36e" strokeWidth="2.5" />{wheel(140)}{wheel(540)}
          </g>
          {groups.map((n, i) => <g key={i} id={'group-' + i} onClick={() => setPick(i)} style={{ cursor: 'pointer', transform: `translate(${gx(i)}px, ${pick === i ? 372 : 386}px)`, transition: 'transform .2s' }}>
            <rect x={4 - MW / 2} y="-66" width={MW} height="142" rx="22" fill="#000" opacity="0.15" /><rect x={-MW / 2} y="-72" width={MW} height="142" rx="22" fill={pick === i ? '#dbeafe' : '#f7f3ea'} stroke={pick === i ? '#1d4ed8' : '#a8a29e'} strokeWidth={pick === i ? 8 : 3} />
            <g style={{ pointerEvents: 'none' }} transform={`scale(${MW / 178})`}>{SPOT[n].map(([x, y], k) => face(WAIT[k], x, y, n === 5 ? 46 : 54))}</g>
          </g>)}
        </g>
      </svg>
    </Panel>
  );
}
