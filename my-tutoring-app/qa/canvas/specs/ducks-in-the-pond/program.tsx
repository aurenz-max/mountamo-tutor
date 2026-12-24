function Display({ params, lumina }) {
  // Ducks in the pond (ready for kindergarten): count out up to ten, each duck once. Ducks stand on the bank. A tapped duck
  // jumps in and swims; a tapped swimmer comes back out to its own place. There are always ducks to spare, so "all of them"
  // is never the answer. No number is shown; the child keeps the count.
  // params.ducks: how many there are (up to 12). params.want: how many should swim. params.swimming: how many swim already.
  const W = 680, H = 460;
  const n = Math.max(2, Math.min(12, Number(params.ducks) || 7)), want = Math.max(1, Math.min(10, Number(params.want) || 5));
  const first = Math.max(0, Math.min(n, Number(params.swimming) || 0));
  const [swim, setSwim] = useState(() => Array.from({ length: first }, (_, i) => i)); // ducks in the water, in the order they went in
  const [seat, setSeat] = useState(() => Object.fromEntries(Array.from({ length: first }, (_, i) => [i, i]))); // each swimmer's place on the water

  useEffect(() => {
    lumina.goal(swim.length === want);
    lumina.scene({ ducksSwimming: swim.length, ducksOnTheBank: n - swim.length });
  }, [swim]);

  const tap = i => {
    if (swim.includes(i)) { setSwim(s => s.filter(d => d !== i)); return; }
    const taken = swim.map(d => seat[d]);
    setSeat(s => ({ ...s, [i]: Array.from({ length: 12 }, (_, k) => k).find(k => !taken.includes(k)) }));
    setSwim(s => [...s, i]);
  };
  // Two loose rows on the bank, and twelve places on the water, filled from the middle so the group never reads as a pattern card.
  const cols = Math.ceil(n / 2), step = Math.min(104, 600 / cols);
  const bank = i => { const r = i < cols ? 0 : 1, c = r ? i - cols : i, k = r ? n - cols : cols; return { x: W / 2 + (c - (k - 1) / 2) * step, y: r ? 418 : 336 }; };
  const WATER = [[300, 150], [396, 104], [210, 98], [470, 178], [176, 186], [382, 200], [300, 66], [548, 116], [120, 126], [264, 216], [474, 62], [576, 188]];
  const spot = i => (swim.includes(i) ? { x: WATER[seat[i]][0], y: WATER[seat[i]][1] } : bank(i));

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <clipPath id="dpDry"><rect x="-60" y="-60" width="120" height="110" /></clipPath><clipPath id="dpWet"><rect x="-60" y="-60" width="120" height="78" /></clipPath>
          <style>{`.dpBob{animation:dpBob 2.6s ease-in-out infinite}@keyframes dpBob{0%,100%{transform:translateY(-2px)}50%{transform:translateY(3px)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Scene w={W} h={H} place="lawn" life={false} decor={false} />
          <path d="M 60 130 Q 50 30 210 24 Q 350 2 490 20 Q 640 26 634 140 Q 640 250 480 262 Q 330 284 190 264 Q 60 246 60 130 Z" fill="#8a6a3a" stroke="#c9a566" strokeWidth="2.5" /><path d="M 60 130 Q 50 30 210 24 Q 350 2 490 20 Q 640 26 634 140 Q 640 250 480 262 Q 330 284 190 264 Q 60 246 60 130 Z" fill={Art.fill.soil} opacity="0.45" /><path id="pond" d="M 76 130 Q 68 44 214 38 Q 350 18 486 34 Q 622 42 618 140 Q 622 238 474 248 Q 330 268 196 250 Q 76 232 76 130 Z" fill="#1c78b8" stroke="#0b3f66" strokeWidth="5" /><path d="M 76 130 Q 68 44 214 38 Q 350 18 486 34 Q 622 42 618 140 Q 622 238 474 248 Q 330 268 196 250 Q 76 232 76 130 Z" fill={Art.fill.water} opacity="0.75" /><ellipse cx="300" cy="96" rx="180" ry="36" fill="#dff3fd" opacity="0.16" filter={Art.filter.soft} />
          <g fill="none" stroke="#e0f2fe" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round"><path d="M 130 76 q 12 -7 24 0 t 24 0" /><path d="M 520 226 q 12 -7 24 0 t 24 0" /><path d="M 330 240 q 12 -7 24 0 t 24 0" /></g>
          {[[34, 92], [648, 214], [42, 240], [652, 70]].map(([x, y]) => <g key={y} transform={`translate(${x} ${y})`} stroke="#5f9138" strokeWidth="4.5" strokeLinecap="round"><path d="M -10 26 V -14 M 2 28 V -28 M 14 26 V -8" fill="none" /><path d="M -10 -14 V -28 M 2 -28 V -44 M 14 -8 V -22" stroke="#7a4420" strokeWidth="10" /><path d="M -12 -15 V -27 M 0 -29 V -43 M 12 -9 V -21" stroke="#d08a55" strokeWidth="2.5" /></g>)}
          {[[56, 384], [628, 376], [340, 290]].map(([x, y]) => <path key={x} d={`M ${x - 8} ${y} l 3 -13 l 5 10 l 4 -14 l 3 17 Z`} fill="#3f7a2a" />)}
        </g>
        {Array.from({ length: n }, (_, i) => {
          const p = spot(i), wet = swim.includes(i);
          return <g key={i} id={'duck-' + i} onClick={() => tap(i)} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .45s ease-in-out' }}>
            <rect x="-40" y="-36" width="80" height="72" fill="transparent" /><g className={wet ? 'dpBob' : ''} style={{ pointerEvents: 'none', animationDelay: `${-i * 0.4}s` }}>
              <ellipse cy={wet ? 24 : 28} rx={wet ? 38 : 26} ry={wet ? 8 : 5} fill={wet ? '#e0f2fe' : '#000'} opacity={wet ? 0.55 : 0.2} />
              <g clipPath={wet ? 'url(#dpWet)' : 'url(#dpDry)'}><Drawn thing="duck" x="0" y="-2.1" textAnchor="middle" dominantBaseline="central" fontSize="62.0" lift /></g>
              {wet && <path d="M -34 18 Q 0 28 34 18" fill="none" stroke="#e0f2fe" strokeWidth="3.5" strokeLinecap="round" />}
            </g>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
