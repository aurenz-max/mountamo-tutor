function Display({ params, lumina }) {
  // Get a grown-up (ready for kindergarten): some things are not for children to touch; a child leaves them and gets a
  // grown-up. Things stand about in a room. The child taps each one that needs a grown-up and it gets a hand sign; another
  // tap takes the sign off. Every thing takes the sign alike.
  // params.room: 'kitchen' | 'bathroom' | 'garage' | 'camp'. params.things: 4-6 names, top shelf first.
  const W = 680, H = 470;
  const THING = { 'hot pan': ['🍳', 1], knife: ['🔪', 1], apple: ['🍎', 0], cup: ['🥤', 0], spoon: ['🥄', 0], medicine: ['💊', 1], toothbrush: ['🪥', 0], soap: ['🧼', 0], 'teddy bear': ['🧸', 0], saw: ['🪚', 1], ball: ['⚽', 0], 'paint brush': ['🖌️', 0], axe: ['🪓', 1], 'power plug': ['🔌', 1], candle: ['🕯️', 1], fire: ['🔥', 1], tent: ['⛺', 0], flashlight: ['🔦', 0], leaf: ['🍁', 0], book: ['📕', 0], crayon: ['🖍️', 0] };
  const things = (Array.isArray(params.things) ? params.things : []).filter(t => THING[t]).slice(0, 6);
  if (things.length < 3) things.splice(0, things.length, 'apple', 'hot pan', 'cup', 'teddy bear');
  const ROOM = { kitchen: ['#fdeccd', '#f7d79a', '#d9a066'], bathroom: ['#d5ecf5', '#a9d5e6', '#8fb3c4'], garage: ['#dfe3ea', '#c3cad6', '#94a3b8'], camp: ['#31466e', '#253659', '#2f5a38'] };
  const room = ROOM[params.room] ? params.room : 'kitchen', [wall, mark, floor] = ROOM[room], camp = room === 'camp';
  const [signs, setSigns] = useState([]);

  useEffect(() => { lumina.goal(things.every((t, i) => (THING[t][1] === 1) === signs.includes(i))); lumina.scene({ room: camp ? 'a camp at night' : `a ${room}`, thingsWithAHandSign: signs.map(i => things[i]), thingsWithoutOne: things.filter((t, i) => !signs.includes(i)) }); }, [signs]);

  const top = Math.ceil(things.length / 2), tap = i => setSigns(s => (s.includes(i) ? s.filter(x => x !== i) : [...s, i]));
  const spot = i => { const n = i < top ? top : things.length - top, k = i < top ? i : i - top; return { x: 340 + (k - (n - 1) / 2) * 204, y: i < top ? 128 : 334 }; };
  const plank = y => <g><rect x="26" y={y + 14} width="628" height="10" fill="#000" opacity="0.16" /><path d={`M 26 ${y} L 40 ${y - 14} H 640 L 654 ${y} Z`} fill="#e7b983" stroke="#ffbc6e" strokeWidth="2.5" strokeLinejoin="round" /><rect x="26" y={y} width="628" height="16" rx="3" fill="#b5763a" stroke="#ffb56e" strokeWidth="2.5" /></g>;
  const hand = <g style={{ pointerEvents: 'none' }}><circle cx="2" cy="4" r="36" fill="#000" opacity="0.25" /><path d="M -14 -34 H 14 L 34 -14 V 14 L 14 34 H -14 L -34 14 V -14 Z" fill="#dc2626" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /><path d="M -14 2 V -10 a 4 4 0 0 1 8 0 V -16 a 4 4 0 0 1 8 0 V -13 a 4 4 0 0 1 8 0 V -4 a 4 4 0 0 1 7 0 V 8 Q 16 23 1 23 Q -8 23 -13 13 L -21 4 a 4 4 0 0 1 7 -2 Z" fill="#fff" /></g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><clipPath id="agView"><rect width={W} height={H} rx="14" /></clipPath><radialGradient id="agGlow"><stop offset="0" stopColor="#fff" stopOpacity="0.95" /><stop offset="0.6" stopColor="#fff" stopOpacity="0.55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient></defs>
        <g clipPath="url(#agView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill={wall} />
            {camp ? <g>{[[60, 34], [150, 60], [250, 26], [430, 48], [520, 22], [604, 66]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#fef9c3" />)}<path d="M 644 22 A 26 26 0 1 0 662 62 A 21 21 0 1 1 644 22 Z" fill="#fef3c7" />{[30, 110, 560, 650].map(x => <path key={x} d={`M ${x} 70 L ${x + 44} 206 H ${x - 44} Z`} fill={mark} />)}<path d="M 0 184 Q 170 164 340 182 T 680 176 V 470 H 0 Z" fill="#10281b" /><path d="M 0 390 Q 200 376 400 388 T 680 384 V 470 H 0 Z" fill={floor} /></g>
              : <g>{Array.from({ length: 11 }, (_, i) => (room === 'bathroom' ? <path key={i} d={`M ${i * 68} 0 V 420 M 0 ${i * 42} H 680`} stroke={mark} strokeWidth="3" /> : <path key={i} d={`M ${i * 68 + 34} 0 V 420`} stroke={mark} strokeWidth={room === 'garage' ? 4 : 18} opacity="0.07" />))}<rect y="420" width={W} height="50" fill={floor} /><rect y="414" width={W} height="9" fill="#3b4e72" opacity="0.8" /><rect width={W} height={H} fill="#3f4d80" style={{ mixBlendMode: 'multiply' }} />{plank(194)}{plank(400)}</g>}
          </g>
          {things.map((t, i) => { const p = spot(i), on = signs.includes(i); return <g key={i} id={'thing-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer' }} transform={`translate(${p.x} ${p.y})`}>
            <circle r="76" fill="#fff" fillOpacity="0.001" /><g style={{ pointerEvents: 'none' }}><circle r="74" fill="url(#agGlow)" opacity={camp ? 0.6 : 0.8} /><ellipse cy="57" rx="50" ry="7" fill="#000" opacity="0.2" /><Drawn y="4" textAnchor="middle" dominantBaseline="central" fontSize="112">{THING[t][0]}</Drawn>{t === 'hot pan' && [-26, -8, 10].map(x => <path key={x} d={`M ${x} -50 q -9 -9 0 -18 q 9 -9 0 -18`} fill="none" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />)}</g>
            {on && <g transform="translate(46 -40)">{hand}</g>}
          </g>; })}
        </g>
      </svg>
    </Panel>
  );
}
