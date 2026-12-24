function Display({ params, lumina }) {
  // My turn, your turn (ready for kindergarten): wait, then take a turn. The child and one or two friends build a tower
  // together. The child's blocks are blue; a tap on the blue pile puts one on. The friends take their turns by themselves
  // and take their time. A blue block goes on whenever the pile is tapped, also out of turn, and the tower shows it.
  // params.turns: the order of turns, 2-3 of 'me' | 'bear' | 'bunny'. params.height: blocks in the finished tower.
  // params.think: how long a friend thinks, in milliseconds.
  const W = 680, H = 460, BH = 38, BASE = 352;
  const turns = Array.isArray(params.turns) && params.turns.length > 1 ? params.turns : ['me', 'bear'];
  const height = Math.max(3, Math.min(7, Number(params.height) || 4)), think = Math.max(1200, Math.min(5000, Number(params.think) || 2400));
  const COL = { me: '#3b82f6', bear: '#f59e0b', bunny: '#ec4899' };
  const friends = turns.filter(t => t !== 'me');
  const [tower, setTower] = useState([]); // who put each block on, bottom first
  const [turn, setTurn] = useState(0); // whose turn it is, by place in turns
  const timer = useRef(null), slipped = useRef(false);
  const full = tower.length >= height, now = full ? null : turns[turn % turns.length];

  useEffect(() => {
    if (full || now === 'me') return undefined;
    timer.current = setTimeout(() => { setTower(t => (t.length < height ? [...t, now] : t)); setTurn(n => n + 1); }, think);
    return () => clearTimeout(timer.current);
  }, [turn, full]);
  useEffect(() => {
    lumina.goal(full && tower.every((w, i) => w === turns[i % turns.length]));
    lumina.scene({ towerFromTheBottom: tower.map(w => (w === 'me' ? 'child' : w)), blocksStillToGo: height - tower.length, whoseTurn: full ? 'the tower is finished' : now === 'me' ? 'the child' : `${now}, who is thinking` });
  }, [tower, turn]);

  const mine = () => {
    if (full) return;
    setTower(t => (t.length < height ? [...t, 'me'] : t));
    if (now === 'me') setTurn(n => n + 1);
    else if (!slipped.current) { slipped.current = true; lumina.event('wrong-try', `put a block on during ${now}'s turn`); }
  };

  const cube = (who, x, y, key) => <g key={key} transform={`translate(${x} ${y})`} stroke="#1e293b" strokeOpacity="0.55" strokeWidth="2" strokeLinejoin="round"><path d="M -40 0 l 12 -12 h 80 l -12 12 Z" fill={COL[who]} /><path d="M -40 0 l 12 -12 h 80 l -12 12 Z" fill="#fff" opacity="0.4" /><path d={`M 40 0 l 12 -12 v ${BH} l -12 12 Z`} fill={COL[who]} /><path d={`M 40 0 l 12 -12 v ${BH} l -12 12 Z`} fill="#000" opacity="0.3" /><rect x="-40" width="80" height={BH} fill={COL[who]} /><rect x="-30" y="9" width="60" height={BH - 18} rx="6" fill="#fff" opacity="0.22" stroke="none" /></g>;
  const pal = (who, x) => {
    const [c, inner, line] = who === 'bear' ? ['#b7791f', '#e7c78f', '#713f12'] : ['#e7e5e4', '#fbcfe8', '#78716c'], busy = now === who;
    return <g key={who} id={who} transform={`translate(${x} 356)`} style={{ pointerEvents: 'none' }}>
      <ellipse rx="64" ry="11" fill="#000" opacity="0.25" />
      {who === 'bear' ? [-1, 1].map(s => <g key={s}><circle cx={s * 33} cy="-164" r="16" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><circle cx={s * 33} cy="-164" r="8" fill={inner} /></g>) : [-1, 1].map(s => <g key={s} transform={`rotate(${s * 10} ${s * 16} -160)`}><ellipse cx={s * 16} cy="-196" rx="13" ry="36" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><ellipse cx={s * 16} cy="-194" rx="6" ry="25" fill={inner} /></g>)}
      <path d="M -40 -10 Q -54 -82 0 -88 Q 54 -82 40 -10 Z" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><ellipse cy="-46" rx="25" ry="30" fill={inner} />{[-1, 1].map(s => <ellipse key={s} cx={s * 24} cy="-8" rx="22" ry="12" fill={c} stroke={Art.line(c)} strokeWidth="2.5" />)}
      <circle cy="-130" r="47" fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><circle cy="-130" r="47" fill="url(#mtBall)" /><ellipse cy="-113" rx="24" ry="17" fill={inner} />{[-18, 18].map(e => <g key={e}><circle cx={e} cy="-136" r="6.5" fill="#1c1917" /><circle cx={e + (busy ? 0 : 2)} cy={busy ? -140 : -139} r="2.3" fill="#fff" /></g>)}<ellipse cy="-121" rx="7" ry="5" fill="#1c1917" /><path d="M -9 -109 Q 0 -101 9 -109" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" />
      {busy ? <g><g transform="translate(6 -48) scale(.62)">{cube(who, 0, 0, 'h')}</g>{[-1, 1].map(s => <ellipse key={s} cx={s * 34} cy="-42" rx="12" ry="24" fill={c} stroke={Art.line(c)} strokeWidth="2.5" transform={`rotate(${s * 62} ${s * 34} -42)`} />)}<g transform={x < 500 ? 'scale(-1 1)' : undefined}><g fill="#fff" stroke="#94a3b8" strokeWidth="2"><circle cx="44" cy="-186" r="5" /><circle cx="56" cy="-202" r="8" /><path d="M 44 -222 Q 36 -246 58 -248 Q 70 -264 88 -252 Q 108 -252 104 -234 Q 106 -216 86 -216 Q 66 -208 44 -222 Z" /></g><g fill="#64748b" className="mtDots"><circle cx="62" cy="-233" r="4" /><circle cx="75" cy="-233" r="4" /><circle cx="88" cy="-233" r="4" /></g></g></g> : [-1, 1].map(s => <ellipse key={s} cx={s * 44} cy="-46" rx="12" ry="26" fill={c} stroke={Art.line(c)} strokeWidth="2.5" transform={`rotate(${s * -22} ${s * 44} -46)`} />)}
    </g>;
  };
  const left = height - tower.length;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="mtBall" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.24" /></radialGradient>
          <linearGradient id="mtWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#1a412c" /></linearGradient>
          <style>{`.mtDots{animation:mtD 1s ease-in-out infinite}@keyframes mtD{0%,100%{opacity:.25}50%{opacity:1}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#mtWall)" />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i * 60 + 24} cy={(i % 2) * 80 + 40} r="8" fill="#fff" opacity="0.6" />)}
          <rect y="286" width={W} height="11" fill="#3b4e72" /><path d={`M 0 296 H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#4c311c" /><ellipse cx="340" cy="380" rx="320" ry="64" fill="#33247b" stroke="#ddd6fe" strokeWidth="2.5" /><ellipse cx="340" cy="380" rx="300" ry="54" fill="none" stroke="#7c3aed" strokeOpacity="0.6" strokeWidth="4" strokeDasharray="12 9" />
          {/* the tower's post: its rings show how high it will be */}
          <ellipse cx="346" cy={BASE + 44} rx="76" ry="13" fill="#000" opacity="0.22" />{Array.from({ length: height }, (_, i) => <path key={i} d={`M 300 ${BASE - i * BH} v ${BH} h 80 v ${-BH} Z`} fill="#fff" fillOpacity="0.35" stroke="#cbd5e1" strokeOpacity="0.4" strokeWidth="2.5" strokeDasharray="8 7" />)}
        </g>
        {friends.map((f, i) => pal(f, friends.length === 1 ? 560 : i ? 592 : 474))}
        <g id="tower" style={{ pointerEvents: 'none' }}>{tower.map((w, i) => cube(w, 340, BASE - i * BH, i))}</g>
        <g id="my-pile" onClick={mine} style={{ cursor: 'pointer' }}>
          <rect x="46" y="214" width="190" height="200" fill="transparent" /><g style={{ pointerEvents: 'none' }}><ellipse cx="144" cy="394" rx="96" ry="13" fill="#000" opacity="0.22" />{cube('me', 96, 350, 'a')}{cube('me', 188, 350, 'b')}{left > 1 && cube('me', 140, 312, 'c')}{left > 3 && cube('me', 140, 274, 'd')}</g>
        </g>
      </svg>
    </Panel>
  );
}
