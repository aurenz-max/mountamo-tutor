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
  const frog = s => <Drawn x={0} y={4 * s} textAnchor="middle" dominantBaseline="middle" fontSize={s < 1 ? 54 : 88} lift={s < 1}>🐸</Drawn>;
  const SPOT = { 1: [[0, 0]], 2: [[-30, 14], [30, -14]], 3: [[-34, 20], [34, 20], [0, -24]], 4: [[-34, -22], [34, -22], [-34, 24], [34, 24]] };
  const CXs = i => 340 + (i - 1) * 206;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="fuBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a412c" /><stop offset="1" stopColor="#1a412c" /></linearGradient><linearGradient id="fuLog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b5763a" /><stop offset="0.6" stopColor="#8a5526" /><stop offset="1" stopColor="#5b3413" /></linearGradient>
          <clipPath id="fuView"><rect width={W} height={H} rx="14" /></clipPath>
        </defs>
        <Art.Scene w={W} h={H} place="forest" ground={150} sun={false} clouds={0} decor={false} life={false}>
          <g style={{ pointerEvents: 'none' }}>
            
            {[[24, 70], [60, 92], [628, 64], [662, 90]].map(([x, y]) => <g key={x}><path d={`M ${x} 170 V ${y}`} stroke="#5f9440" strokeWidth="5" strokeLinecap="round" /><path d={`M ${x} 172 q -14 -34 -8 -66`} stroke="#4d8a3a" strokeWidth="5" fill="none" strokeLinecap="round" /><rect x={x - 6} y={y - 30} width="12" height="36" rx="6" fill="#8a4a1c" /><rect x={x - 6} y={y - 30} width="12" height="36" rx="6" fill={Art.fill.cylinder} stroke="#d99a5b" strokeWidth="1" /></g>)}
          </g>
          {Array.from({ length: all }, (_, i) => { const p = where(i), under = hidden && goes.includes(i); return <g key={i} style={{ pointerEvents: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .7s ease-in-out' }}>{!under && <Art.Shadow x={0} y={40} w={84} />}{frog(1)}</g>; })}
          <g id="log" onClick={again} style={{ cursor: 'pointer' }}><Art.Shadow x={340} y={166} w={440} h={14} /><rect x="118" y="46" width="444" height="120" rx="44" fill="url(#fuLog)" stroke="#d99a5b" strokeWidth="2" />{Array.from({ length: 26 }, (_, i) => { const x = 134 + (i * 97) % 350, y = 62 + (i * 37) % 92, l = 26 + (i * 13) % 44; return <g key={i} fill="none" strokeLinecap="round"><path d={`M ${x} ${y} q ${l / 2} ${i % 2 ? 5 : -5} ${l} 0`} stroke="#3b210d" strokeOpacity="0.6" strokeWidth="3.4" /><path d={`M ${x} ${y + 3.4} q ${l / 2} ${i % 2 ? 5 : -5} ${l} 0`} stroke="#d99a5b" strokeOpacity="0.35" strokeWidth="1.4" /></g>; })}<ellipse cx="548" cy="106" rx="34" ry="58" fill="#d9a468" /><ellipse cx="548" cy="106" rx="34" ry="58" fill={Art.fill.sheen} opacity="0.7" stroke="#ffcf95" strokeWidth="2.4" /><ellipse cx="548" cy="106" rx="27" ry="47" fill="none" stroke="#a8682c" strokeWidth="1.6" /><ellipse cx="548" cy="106" rx="20" ry="36" fill="none" stroke="#92400e" strokeWidth="3" /><ellipse cx="548" cy="106" rx="8" ry="15" fill="none" stroke="#92400e" strokeWidth="3" /><path d="M 140 60 Q 180 30 230 48 Q 270 30 310 50 Q 240 66 140 60 Z" fill="#4b8f3c" /><path d="M 140 60 Q 180 30 230 48 Q 270 30 310 50 Q 240 66 140 60 Z" fill={Art.fill.shade} stroke="#9be07a" strokeWidth="1.6" />{[156, 176, 200, 226, 250, 274, 294].map((x, i) => <circle key={x} cx={x} cy={52 - (i % 2) * 5} r="5" fill="#6db556" opacity="0.7" />)}</g>
          <g style={{ pointerEvents: 'none' }}><rect y="288" width={W} height="182" fill={Art.fill.wood} /><rect y="288" width={W} height="14" fill="#fff" opacity="0.08" /><path d="M 0 288 H 680" stroke="#e0a26a" strokeWidth="2" /><path d="M 0 340 H 680 M 0 404 H 680" stroke="#3b1d0a" strokeWidth="2" opacity="0.7" /><path d="M 30 316 H 210 M 330 322 H 560 M 90 372 H 300 M 420 378 H 650 M 20 438 H 180 M 300 444 H 520" stroke="#e0a26a" strokeOpacity="0.2" strokeWidth="1.6" /></g>
          {cards.map((c, i) => <g key={i} id={'card-' + i} onClick={() => { if (hidden) setPick(i); }} style={{ cursor: 'pointer', transform: `translate(${CXs(i)}px, ${pick === i ? 374 : 382}px)`, transition: 'transform .2s' }}><rect x="-84" y="-68" width="176" height="144" rx="16" fill="#000" opacity="0.35" /><rect x="-88" y="-74" width="176" height="144" rx="16" fill="#1b2a4c" stroke={pick === i ? '#93c5fd' : '#5f7fb0'} strokeWidth={pick === i ? 8 : 2.4} /><g style={{ pointerEvents: 'none' }}>{SPOT[c].map(([x, y]) => <g key={x + ',' + y} transform={`translate(${x} ${y})`}>{frog(0.62)}</g>)}</g></g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
