function Display({ params, lumina }) {
  // Number doors (ready for kindergarten): the numerals one to five. A street of doors, each with a numeral, never in
  // counting order. The tutor names a number, or asks how many friends are waiting on the path. The child taps that door
  // and it opens on a lit hall; another tap opens another and shuts the first. Every door opens alike.
  // params.doors: 3-5 numerals from 1 to 5, left to right. params.knock: the number of the right door.
  // params.friends: how many wait on the path (0 = nobody). params.who: 'mouse' | 'cat' | 'dog'.
  const W = 680, H = 450, STEP = 300;
  const PIC = { mouse: '🐁', cat: '🐈', dog: '🐕' };
  const doors = (Array.isArray(params.doors) && params.doors.length >= 3 ? params.doors : [2, 3, 1]).slice(0, 5).map(Number);
  const knock = Number(params.knock) || 3, friends = Math.max(0, Math.min(5, Number(params.friends) || 0)), who = PIC[params.who] ? params.who : 'mouse';
  const [open, setOpen] = useState(null);
  const wide = 640 / doors.length, X = i => 20 + wide * (i + 0.5), dw = Math.min(58, wide / 2 - 14);

  useEffect(() => {
    lumina.goal(open !== null && doors[open] === knock);
    lumina.scene({ numbersOnTheDoors: doors, friendsWaiting: friends ? `${who === 'mouse' && friends > 1 ? 'mice' : friends > 1 ? who + 's' : who} on the path` : 'nobody', openDoor: open === null ? 'none' : `number ${doors[open]}` });
  }, [open]);

  const PAINT = ['#7c93b8', '#b58a7a', '#8aa58a', '#a68fb5', '#b3a06e'], BRICK = ['#6b4a2a', '#2f4468', '#6b3a34', '#2c5a3c', '#4a3a72'];
  const digit = (d, x, y, s) => <Drawn x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s} fontWeight="700" fontFamily="'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b">{d}</Drawn>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="ndShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b4e72" stopOpacity="0.3" /><stop offset="0.5" stopColor="#3b4e72" stopOpacity="0" /><stop offset="1" stopColor="#000000" stopOpacity="0.22" /></linearGradient>
          <linearGradient id="ndHall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef3c7" /><stop offset="1" stopColor="#f59e0b" /></linearGradient>
          <linearGradient id="ndSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#ndSky)" />
          <path d={`M 0 ${STEP} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#23354e" /><path d={`M 0 ${STEP + 8} H ${W} V ${STEP + 30} H 0 Z`} fill="#2d4664" />{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${i * 60 + 20} ${STEP + 8} l -10 22`} stroke="#94a3b8" strokeWidth="3" />)}
          <ellipse cx="340" cy="392" rx="300" ry="44" fill="#314b6d" stroke="#e2e8f0" strokeWidth="2.5" />
        </g>
        {doors.map((d, i) => {
          const on = open === i;
          return <g key={i} id={'door-' + d} onClick={() => setOpen(i)} style={{ cursor: 'pointer' }} transform={`translate(${X(i)} 0)`}>
            <rect x={-wide / 2 + 3} y="30" width={wide - 6} height={STEP - 22} fill={BRICK[i]} stroke="#64748b" strokeWidth="2.5" />
            <g style={{ pointerEvents: 'none' }}>
              <path d={`M ${-wide / 2 - 1} 34 L 0 4 L ${wide / 2 + 1} 34 Z`} fill="#64748b" stroke="#6ea9ff" strokeWidth="2.5" strokeLinejoin="round" />
              <rect x="-38" y="40" width="76" height="70" rx="10" fill="#fffdf5" stroke="#cbd5e1" strokeWidth="3" />{digit(d, 0, 77, 62)}
              <path d={`M ${-dw - 7} ${STEP} V 168 Q ${-dw - 7} 118 0 118 Q ${dw + 7} 118 ${dw + 7} 168 V ${STEP} Z`} fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2.5" />
              <path d={`M ${-dw} ${STEP} V 170 Q ${-dw} 126 0 126 Q ${dw} 126 ${dw} 170 V ${STEP} Z`} fill="url(#ndHall)" /><path d={`M 0 126 V 150 M -11 162 Q -11 150 0 150 Q 11 150 11 162 Z`} fill="#2a180c" stroke="#ffa56e" strokeWidth="2" /><path d={`M ${-dw} ${STEP} L ${-dw + 16} 270 H ${dw - 16} L ${dw} ${STEP} Z`} fill="#b91c1c" opacity="0.75" />
              <g style={{ transform: `translateX(${-dw}px) scaleX(${on ? 0.2 : 1})`, transition: 'transform .45s ease-in-out' }}><path d={`M 0 ${STEP} V 170 Q 0 126 ${dw} 126 Q ${dw * 2} 126 ${dw * 2} 170 V ${STEP} Z`} fill={PAINT[i]} stroke="#334155" strokeWidth="2.5" /><path d={`M 0 ${STEP} V 170 Q 0 126 ${dw} 126 Q ${dw * 2} 126 ${dw * 2} 170 V ${STEP} Z`} fill="url(#ndShade)" /><rect x={dw * 0.36} y="180" width={dw * 1.28} height="44" rx="5" fill="none" stroke="#334155" strokeOpacity="0.5" strokeWidth="3" /><rect x={dw * 0.36} y="238" width={dw * 1.28} height="46" rx="5" fill="none" stroke="#334155" strokeOpacity="0.5" strokeWidth="3" /><circle cx={dw * 1.8} cy="232" r="6" fill="#fde047" stroke="#ffe86e" strokeWidth="2" /></g>
              <rect x={-dw - 14} y={STEP - 4} width={dw * 2 + 28} height="13" rx="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" />
            </g>
          </g>;
        })}
        <g id="path" style={{ pointerEvents: 'none' }}>
          {Array.from({ length: friends }, (_, i) => <g key={i} transform={`translate(${340 + (i - (friends - 1) / 2) * 106} ${384 + (i % 2) * 12})`}><ellipse cy="34" rx="34" ry="6" fill="#000" opacity="0.22" /><Drawn textAnchor="middle" dominantBaseline="central" fontSize="74">{PIC[who]}</Drawn></g>)}
          {!friends && <g transform="translate(340 388)"><ellipse cy="30" rx="46" ry="7" fill="#000" opacity="0.22" /><rect x="-38" y="-30" width="76" height="60" rx="5" fill="#d29a5b" stroke="#ffbb6e" strokeWidth="3" /><rect x="-38" y="-30" width="76" height="60" rx="5" fill="url(#ndShade)" /><rect x="-8" y="-30" width="16" height="60" fill="#e11d48" /><rect x="-38" y="-8" width="76" height="14" fill="#e11d48" /><path d="M 0 -30 C -12 -54 -38 -48 -30 -34 C -26 -28 -10 -28 0 -30 C 12 -54 38 -48 30 -34 C 26 -28 10 -28 0 -30 Z" fill="#f43f5e" stroke="#ff6e87" strokeWidth="2.5" /></g>}
        </g>
      </svg>
    </Panel>
  );
}
