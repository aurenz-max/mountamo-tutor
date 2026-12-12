function Display({ params, lumina }) {
  // Frogs under the log (ready for kindergarten): how many are hiding, out of five. Some frogs sit in front of a log. After
  // a while a few hop under it. Three cards below show one, two, three or four frogs; the child taps the card that shows
  // how many are hiding. A tap on the log brings everyone out for another look, as often as wanted.
  // params.all: how many frogs, 2-5. params.hide: how many hop under. params.cards: three different numbers, 1-4.
  const W = 680, H = 470, LOOK = 4200;
  const all = Math.max(2, Math.min(5, Number(params.all) || 3)), hide = Math.max(1, Math.min(all - 1, Number(params.hide) || 1));
  const cards = (Array.isArray(params.cards) && params.cards.length === 3 ? params.cards : [2, 1, 3]);
  const [hidden, setHidden] = useState(false);
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState(null);

  useEffect(() => { const t = setTimeout(() => setHidden(true), LOOK); return () => clearTimeout(t); }, [round]);
  useEffect(() => { lumina.goal(hidden && pick !== null && cards[pick] === hide); lumina.scene({ frogsSeen: hidden ? all - hide : all, log: hidden ? 'some frogs hopped under it' : 'everyone is out in front', looksSoFar: round + 1, cardPicked: pick === null ? 'none yet' : `the card with ${cards[pick]}` }); }, [hidden, pick, round]);

  const again = () => { if (!hidden) return; setPick(null); setHidden(false); setRound(r => r + 1); };
  // The frogs that hide are not next to each other, and the rest close up, so no gap shows how many went.
  const goes = { 2: [0], 3: [1, 0], 4: [2, 0, 3], 5: [1, 3, 0, 4] }[all].slice(0, hide);
  const stay = Array.from({ length: all }, (_, i) => i).filter(i => !goes.includes(i));
  const X = (k, n) => 340 + (k - (n - 1) / 2) * 108;
  const where = i => (!hidden ? { x: X(i, all), y: 226 } : goes.includes(i) ? { x: 340 + (goes.indexOf(i) - (hide - 1) / 2) * 60, y: 108 } : { x: X(stay.indexOf(i), stay.length), y: 226 });
  const frog = s => <g transform={`scale(${s})`}>{[-1, 1].map(k => <g key={k}><ellipse cx={k * 32} cy="20" rx="17" ry="13" fill="#3f9b46" stroke="#14532d" strokeWidth="2.5" /><path d={`M ${k * 24} 30 l ${k * 16} 4 M ${k * 26} 28 l ${k * 20} -2`} stroke="#14532d" strokeWidth="4" strokeLinecap="round" /></g>)}<ellipse cy="8" rx="36" ry="27" fill="#56b85c" stroke="#14532d" strokeWidth="2.5" /><ellipse cy="17" rx="23" ry="15" fill="#d5f2b8" />{[-17, 17].map(x => <g key={x}><circle cx={x} cy="-20" r="13" fill="#56b85c" stroke="#14532d" strokeWidth="2.5" /><circle cx={x} cy="-21" r="8" fill="#fff" /><circle cx={x} cy="-20" r="4.5" fill="#1c1917" /></g>)}<path d="M -16 4 Q 0 15 16 4" fill="none" stroke="#14532d" strokeWidth="3" strokeLinecap="round" /></g>;
  const SPOT = { 1: [[0, 0]], 2: [[-30, 14], [30, -14]], 3: [[-34, 20], [34, 20], [0, -24]], 4: [[-34, -22], [34, -22], [-34, 24], [34, 24]] };
  const CXs = i => 340 + (i - 1) * 206;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="fuBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe8d2" /><stop offset="1" stopColor="#8cc98a" /></linearGradient><linearGradient id="fuLog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b5763a" /><stop offset="0.6" stopColor="#8a5526" /><stop offset="1" stopColor="#5b3413" /></linearGradient>
          <clipPath id="fuView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <g clipPath="url(#fuView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#fuBack)" /><path d="M 0 154 Q 170 132 340 150 T 680 146 V 290 H 0 Z" fill="#74b561" />
            {[[24, 70], [60, 92], [628, 64], [662, 90]].map(([x, y]) => <g key={x}><path d={`M ${x} 170 V ${y}`} stroke="#4d7c35" strokeWidth="5" /><rect x={x - 6} y={y - 30} width="12" height="36" rx="6" fill="#78350f" /></g>)}
          </g>
          {Array.from({ length: all }, (_, i) => { const p = where(i), under = hidden && goes.includes(i); return <g key={i} style={{ pointerEvents: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .7s ease-in-out' }}>{!under && <ellipse cy="36" rx="38" ry="7" fill="#000" opacity="0.18" />}{frog(1)}</g>; })}
          <g id="log" onClick={again} style={{ cursor: 'pointer' }}><ellipse cx="340" cy="166" rx="222" ry="12" fill="#000" opacity="0.22" /><rect x="118" y="46" width="444" height="120" rx="44" fill="url(#fuLog)" stroke="#3b210d" strokeWidth="4" /><path d="M 150 78 H 330 M 380 66 H 500 M 180 112 H 280 M 320 126 H 480 M 400 98 H 520 M 170 142 H 250" stroke="#3b210d" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" /><ellipse cx="548" cy="106" rx="34" ry="58" fill="#e0b07a" stroke="#3b210d" strokeWidth="4" /><ellipse cx="548" cy="106" rx="20" ry="36" fill="none" stroke="#92400e" strokeWidth="3" /><ellipse cx="548" cy="106" rx="8" ry="15" fill="none" stroke="#92400e" strokeWidth="3" /><path d="M 140 60 Q 180 30 230 48 Q 270 30 310 50 Q 240 66 140 60 Z" fill="#63b04f" stroke="#3f7d2a" strokeWidth="2.5" /></g>
          <rect y="288" width={W} height="182" fill="#e9d3a4" style={{ pointerEvents: 'none' }} /><path d="M 0 288 H 680" stroke="#b98d4c" strokeWidth="6" />
          {cards.map((c, i) => <g key={i} id={'card-' + i} onClick={() => { if (hidden) setPick(i); }} style={{ cursor: 'pointer', transform: `translate(${CXs(i)}px, ${pick === i ? 374 : 382}px)`, transition: 'transform .2s' }}><rect x="-84" y="-68" width="176" height="144" rx="16" fill="#000" opacity="0.2" /><rect x="-88" y="-74" width="176" height="144" rx="16" fill="#fffdf5" stroke={pick === i ? '#1d4ed8' : '#a16207'} strokeWidth={pick === i ? 9 : 3} /><g style={{ pointerEvents: 'none' }}>{SPOT[c].map(([x, y]) => <g key={x + ',' + y} transform={`translate(${x} ${y})`}>{frog(0.62)}</g>)}</g></g>)}
        </g>
      </svg>
    </Panel>
  );
}
