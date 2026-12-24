function Display({ params, lumina }) {
  // Carrots for Rabbit (preschool, age 4): count out four and five. Carrots grow in a garden bed, only their leaves showing.
  // A tap pulls one out and it goes into Rabbit's basket; a tap on a carrot in the basket plants it again. Some problems
  // start with carrots in the basket. params.grow: carrots in the bed, 4-8. params.has: carrots in the basket at the start.
  // params.want: how many Rabbit asks for.
  // It stands in the kit's Art.Scene (a garden by day); a pull throws leaves, a planting puffs dust, and Rabbit hops at either.
  const W = 680, H = 460;
  const grow = Math.max(4, Math.min(8, Number(params.grow) || 6)), has = Math.max(0, Math.min(4, Number(params.has) || 0)), want = Number(params.want) || 4;
  const [basket, setBasket] = useState(() => Array.from({ length: has }, (_, i) => 'b' + i)); // what lies in it, in the order it came
  const [bed, setBed] = useState(() => Array(grow).fill(true));
  const [fx, setFx] = useState({ n: 0, x: 0, y: 0, kind: 'leaves' }); // juice: the last pull or planting, the same for any count

  useEffect(() => { lumina.goal(basket.length === want); lumina.scene({ carrotsInTheBasket: basket.length, carrotsInTheBed: bed.filter(Boolean).length }); }, [basket]);

  const pull = i => { if (!bed[i]) return; setFx(f => ({ n: f.n + 1, x: at(i).x, y: at(i).y, kind: 'leaves' })); setBed(b => b.map((v, j) => (j === i ? false : v))); setBasket(b => [...b, i]); };
  // A carrot goes back where it grew; one that was in the basket from the start takes the first free hole, or stays.
  const back = k => { const hole = typeof basket[k] === 'number' ? basket[k] : bed.indexOf(false); if (hole < 0) return; const free = bed[hole] ? bed.indexOf(false) : hole; if (free < 0) return; setFx(f => ({ n: f.n + 1, x: at(free).x, y: at(free).y + 6, kind: 'dust' })); setBasket(b => b.filter((_, j) => j !== k)); setBed(b => b.map((v, j) => (j === free ? true : v))); };
  const rows = grow > 4 ? 2 : 1, per = Math.ceil(grow / rows);
  const at = i => ({ x: 64 + (i % per) * (304 / (per - 1 || 1)) + (Math.floor(i / per) ? 14 : 0), y: 250 + Math.floor(i / per) * 104 });
  const lie = k => ({ x: 478 + (k % 3) * 68, y: 330 + Math.floor(k / 3) * 64 });
  // One carrot, its point down and its leaves up; in the bed the soil hides all but the crown.
  const carrot = <g transform="rotate(-61) translate(-4 28)"><Drawn thing="carrot" x="0" y="-38.9" textAnchor="middle" dominantBaseline="central" fontSize="70.8" /></g>;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="crSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a34" /><stop offset="1" stopColor="#5f3a1d" /></linearGradient>
          <clipPath id="crUp"><rect x="-50" y="-70" width="100" height="84" /></clipPath>
          <style>{`.crIn{animation:crI .35s ease-out}@keyframes crI{0%{transform:translateY(-70px);opacity:0}100%{transform:none;opacity:1}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="garden" ground={166} decor={false} sun={{ x: 70, y: 56 }}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Shadow x={223} y={438} w={440} />
          <rect x="14" y="196" width="418" height="240" rx="26" fill="url(#crSoil)" stroke="#4a2c14" strokeWidth="4" /><rect x="14" y="196" width="418" height="240" rx="26" fill={Art.fill.soil} opacity="0.55" /><rect x="18" y="200" width="410" height="14" rx="7" fill="#c08a52" opacity="0.5" />{[0, 1].slice(0, rows).map(r => <path key={r} d={`M 34 ${262 + r * 104} Q 120 ${250 + r * 104} 222 ${262 + r * 104} T 412 ${262 + r * 104}`} fill="none" stroke="#a9744a" strokeWidth="16" strokeLinecap="round" opacity="0.55" />)}
          {/* Rabbit behind the basket */}
          <g transform="translate(546 176)"><Art.Bounce play={fx.n || null} kind="hop"><Drawn thing="rabbit" x="-4" y="25.9" textAnchor="middle" dominantBaseline="central" fontSize="193.0" lift /></Art.Bounce></g>
        </g>
        <g id="basket" style={{ pointerEvents: 'none' }}><Art.Shadow x={546} y={442} w={250} /><path d="M 434 288 H 658 L 640 438 H 452 Z" fill="#c98b4a" stroke="#ffb86e" strokeWidth="4" strokeLinejoin="round" /><path d="M 434 288 H 658 L 640 438 H 452 Z" fill={Art.fill.wood} opacity="0.5" /><path d="M 434 288 H 658 L 640 438 H 452 Z" fill={Art.fill.shade} />{[330, 370, 410].map(y => <path key={y} d={`M ${434 + (y - 288) * 0.12} ${y} H ${658 - (y - 288) * 0.12}`} stroke="#78350f" strokeWidth="3" opacity="0.35" />)}<path d="M 446 302 H 646 L 630 424 H 462 Z" fill="#4a2c14" /><path d="M 446 302 H 646 L 630 424 H 462 Z" fill={Art.fill.shade} opacity="0.7" /><path d="M 446 302 H 646 L 643 324 H 449 Z" fill="#000" opacity="0.35" /><rect x="426" y="278" width="240" height="20" rx="10" fill="#e0a765" stroke="#ffbc6e" strokeWidth="3" /><rect x="426" y="278" width="240" height="20" rx="10" fill={Art.fill.cylinder} /></g>
        {bed.map((here, i) => <g key={i} transform={`translate(${at(i).x} ${at(i).y})`}><ellipse cy="12" rx="26" ry="9" fill={here ? '#6b4423' : '#2f1b0b'} style={{ pointerEvents: 'none' }} />{here && <g id={'carrot-' + i} onClick={() => pull(i)} style={{ cursor: 'pointer' }}><rect x="-35" y="-54" width="70" height="78" fill="transparent" /><g clipPath="url(#crUp)"><g transform="translate(0 0)">{carrot}</g></g><path d="M -20 12 Q -10 5 0 10 Q 10 5 20 12 Q 10 20 0 19 Q -10 20 -20 12 Z" fill="#6b4423" /></g>}</g>)}
        {basket.map((c, k) => <g key={c} transform={`translate(${lie(k).x} ${lie(k).y})`}><g className="crIn"><g id={'in-basket-' + k} onClick={() => back(k)} style={{ cursor: 'pointer' }}><rect x="-33" y="-31" width="66" height="62" fill="transparent" /><g transform="rotate(24) scale(.82)">{carrot}</g></g></g></g>)}
        {fx.n > 0 && <Art.Burst x={fx.x} y={fx.y} kind={fx.kind} play={fx.n} size={0.8} />}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
