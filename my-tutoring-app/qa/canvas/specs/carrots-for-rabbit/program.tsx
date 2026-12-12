function Display({ params, lumina }) {
  // Carrots for Rabbit (preschool, age 4): count out four and five. Carrots grow in a garden bed, only their leaves showing.
  // A tap pulls one out and it goes into Rabbit's basket; a tap on a carrot in the basket plants it again. Some problems
  // start with carrots in the basket. params.grow: carrots in the bed, 4-8. params.has: carrots in the basket at the start.
  // params.want: how many Rabbit asks for.
  const W = 680, H = 460;
  const grow = Math.max(4, Math.min(8, Number(params.grow) || 6)), has = Math.max(0, Math.min(4, Number(params.has) || 0)), want = Number(params.want) || 4;
  const [basket, setBasket] = useState(() => Array.from({ length: has }, (_, i) => 'b' + i)); // what lies in it, in the order it came
  const [bed, setBed] = useState(() => Array(grow).fill(true));

  useEffect(() => { lumina.goal(basket.length === want); lumina.scene({ carrotsInTheBasket: basket.length, carrotsInTheBed: bed.filter(Boolean).length }); }, [basket]);

  const pull = i => { if (!bed[i]) return; setBed(b => b.map((v, j) => (j === i ? false : v))); setBasket(b => [...b, i]); };
  // A carrot goes back where it grew; one that was in the basket from the start takes the first free hole, or stays.
  const back = k => { const hole = typeof basket[k] === 'number' ? basket[k] : bed.indexOf(false); if (hole < 0) return; const free = bed[hole] ? bed.indexOf(false) : hole; if (free < 0) return; setBasket(b => b.filter((_, j) => j !== k)); setBed(b => b.map((v, j) => (j === free ? true : v))); };
  const rows = grow > 4 ? 2 : 1, per = Math.ceil(grow / rows);
  const at = i => ({ x: 64 + (i % per) * (304 / (per - 1 || 1)) + (Math.floor(i / per) ? 14 : 0), y: 250 + Math.floor(i / per) * 104 });
  const lie = k => ({ x: 478 + (k % 3) * 68, y: 330 + Math.floor(k / 3) * 64 });
  const leaf = <g stroke="#3f7d2a" strokeWidth="2.5"><path d="M 0 0 Q -26 -20 -24 -46 Q -6 -32 0 0 Z" fill="#65b34a" /><path d="M 0 0 Q 26 -20 24 -46 Q 6 -32 0 0 Z" fill="#65b34a" /><path d="M 0 0 Q -12 -32 0 -58 Q 12 -32 0 0 Z" fill="#86cf69" /></g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="crSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#93d5fb" /><stop offset="1" stopColor="#f0faff" /></linearGradient>
          <linearGradient id="crSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a34" /><stop offset="1" stopColor="#5f3a1d" /></linearGradient>
          <linearGradient id="crCarrot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fdba74" /><stop offset="1" stopColor="#ea580c" /></linearGradient>
          <radialGradient id="crFur" cx="0.38" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#cfcac5" /></radialGradient>
          <style>{`.crIn{animation:crI .35s ease-out}@keyframes crI{0%{transform:translateY(-70px);opacity:0}100%{transform:none;opacity:1}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#crSky)" /><circle cx="70" cy="56" r="28" fill="#fde047" />
          <path d={`M 0 170 Q 170 138 340 166 T ${W} 158 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#a3cf7e" />
          {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M ${14 + i * 38} 176 V 124 L ${26 + i * 38} 112 L ${38 + i * 38} 124 V 176 Z`} fill="#fffaf0" stroke="#cbb89b" strokeWidth="2" />)}<rect x="8" y="138" width="420" height="9" fill="#fffaf0" stroke="#cbb89b" strokeWidth="2" />
          <rect x="14" y="196" width="418" height="240" rx="26" fill="url(#crSoil)" stroke="#4a2c14" strokeWidth="4" />{[0, 1].slice(0, rows).map(r => <path key={r} d={`M 34 ${262 + r * 104} Q 120 ${250 + r * 104} 222 ${262 + r * 104} T 412 ${262 + r * 104}`} fill="none" stroke="#a9744a" strokeWidth="16" strokeLinecap="round" opacity="0.55" />)}
          {/* Rabbit behind the basket */}
          <g transform="translate(546 176)" stroke="#78716c" strokeWidth="2.5">
            {[-1, 1].map(s => <g key={s} transform={`rotate(${s * 9} ${s * 18} -30)`}><ellipse cx={s * 20} cy="-84" rx="16" ry="50" fill="url(#crFur)" /><ellipse cx={s * 20} cy="-80" rx="8" ry="34" fill="#fbcfe8" stroke="none" /></g>)}
            <path d="M -60 112 Q -66 36 0 30 Q 66 36 60 112 Z" fill="url(#crFur)" /><circle cy="-8" r="52" fill="url(#crFur)" />{[-19, 19].map(x => <g key={x} stroke="none"><circle cx={x} cy="-16" r="7.5" fill="#1c1917" /><circle cx={x + 2.5} cy="-19" r="2.6" fill="#fff" /></g>)}<ellipse cy="-1" rx="7" ry="5" fill="#f472b6" stroke="none" /><path d="M -12 9 Q 0 20 12 9" fill="none" stroke="#1c1917" strokeWidth="3.5" strokeLinecap="round" /><rect x="-7" y="13" width="14" height="11" rx="2" fill="#fff" strokeWidth="1.5" />
          </g>
        </g>
        <g id="basket" style={{ pointerEvents: 'none' }}><ellipse cx="546" cy="444" rx="118" ry="10" fill="#000" opacity="0.22" /><path d="M 434 288 H 658 L 640 438 H 452 Z" fill="#c98b4a" stroke="#78350f" strokeWidth="4" strokeLinejoin="round" /><path d="M 446 302 H 646 L 630 424 H 462 Z" fill="#7a4a20" /><rect x="426" y="278" width="240" height="20" rx="10" fill="#e0a765" stroke="#78350f" strokeWidth="3" /></g>
        {bed.map((here, i) => <g key={i} transform={`translate(${at(i).x} ${at(i).y})`}><ellipse cy="12" rx="26" ry="9" fill={here ? '#6b4423' : '#2f1b0b'} style={{ pointerEvents: 'none' }} />{here && <g id={'carrot-' + i} onClick={() => pull(i)} style={{ cursor: 'pointer' }}><rect x="-35" y="-54" width="70" height="78" fill="transparent" /><path d="M -13 10 Q -15 -6 0 -6 Q 15 -6 13 10 Z" fill="#f97316" stroke="#9a3412" strokeWidth="2" />{leaf}</g>}</g>)}
        {basket.map((c, k) => <g key={c} transform={`translate(${lie(k).x} ${lie(k).y})`}><g className="crIn"><g id={'in-basket-' + k} onClick={() => back(k)} style={{ cursor: 'pointer' }}><rect x="-33" y="-31" width="66" height="62" fill="transparent" /><g transform="rotate(28) scale(.62)"><g transform="translate(0 -26)">{leaf}</g><path d="M -19 -26 Q 0 -38 19 -26 Q 18 16 0 50 Q -18 16 -19 -26 Z" fill="url(#crCarrot)" stroke="#9a3412" strokeWidth="3" /><path d="M -14 -8 h 12 M 4 6 h 9 M -8 18 h 8" stroke="#9a3412" strokeWidth="2.5" strokeLinecap="round" /></g></g></g></g>)}
      </svg>
    </Panel>
  );
}
