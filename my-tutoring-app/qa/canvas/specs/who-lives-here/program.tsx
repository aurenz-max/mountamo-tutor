function Display({ params, lumina }) {
  // Who lives here? (preschool, age 4): animals and their homes. Three homes stand in a meadow; three animals wait below.
  // The child drags each animal to a home. A home takes any animal, and an animal can be moved again.
  // Stands in the kit's Art.Scene (a meadow); an animal that is let go lands with a squash and a puff of dust.
  // params.homes: three of HOME's names, left to right. params.animals: three of ANIMAL's names, left to right.
  const W = 680, H = 460;
  const ANIMAL = { bird: ['🐦', 'nest'], bee: ['🐝', 'hive'], fish: ['🐟', 'pond'], dog: ['🐶', 'kennel'], rabbit: ['🐰', 'burrow'], cow: ['🐮', 'barn'], spider: ['🕷️', 'web'], frog: ['🐸', 'pond'], ant: ['🐜', 'hill'] };
  const homes = (Array.isArray(params.homes) && params.homes.length ? params.homes : ['nest', 'pond', 'kennel']).slice(0, 3);
  const animals = (Array.isArray(params.animals) && params.animals.length ? params.animals : ['fish', 'dog', 'bird']).filter(a => ANIMAL[a]).slice(0, 3);
  const X = i => 340 + (i - 1) * 220;
  const [at, setAt] = useState(() => animals.map(() => -1));
  const [drag, setDrag] = useState(null);
  const [lands, setLands] = useState(() => animals.map(() => 0));
  const [puff, setPuff] = useState({ n: 0, i: 0 });
  const svgRef = useRef(null);

  useEffect(() => { lumina.goal(animals.every((a, i) => at[i] >= 0 && homes[at[i]] === ANIMAL[a][1])); lumina.scene({ homes, waiting: animals.filter((a, i) => at[i] < 0), atHome: homes.map((h, k) => ({ home: h, animals: animals.filter((a, i) => at[i] === k) })) }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; setLands(l => l.map((v, j) => (j === i ? v + 1 : v))); setPuff(q => ({ n: q.n + 1, i })); setAt(a => a.map((v, j) => (j === i ? (p.y > 330 ? -1 : Math.max(0, Math.min(2, Math.round((p.x - 340) / 220) + 1))) : v))); };

  const L = { stroke: '#1e293b', strokeOpacity: 0.55, strokeWidth: 2.5, strokeLinejoin: 'round' };
  // Each home is drawn around the place its animal settles, 190 wide.
  const home = h => ({
    nest: <g><path d="M -104 54 Q 0 34 104 60" fill="none" stroke="#92400e" strokeWidth="18" strokeLinecap="round" /><path d="M -72 10 Q -66 62 0 62 Q 66 62 72 10 Q 0 34 -72 10 Z" fill="#b98146" {...L} /><path d="M -64 26 Q -20 46 40 36 M -50 42 Q 0 58 56 38 M -30 18 L 10 56 M 60 20 L 20 54" stroke="#744a1f" strokeWidth="4" fill="none" strokeLinecap="round" />{[[-96, 40], [92, 46]].map(([x, y]) => <path key={x} d={`M ${x} ${y} q 4 -34 34 -30 q -2 30 -34 30 Z`} fill="#63b04f" {...L} />)}</g>,
    hive: <g><path d="M -20 -118 H 110" stroke="#92400e" strokeWidth="15" strokeLinecap="round" /><path d="M 0 -116 V -96" stroke="#78350f" strokeWidth="6" />{[[34, -84], [58, -52], [72, -16], [72, 20], [54, 52]].map(([r, y], i) => <ellipse key={y} cy={y} rx={r} ry="23" fill={i % 2 ? '#f6b73c' : '#fbcf5d'} {...L} />)}<ellipse cy="22" rx="22" ry="25" fill="#5b3208" /></g>,
    pond: <g><path d="M -104 14 Q -104 -42 -20 -46 Q 92 -52 104 2 Q 108 64 0 66 Q -100 66 -104 14 Z" fill="#d9b27c" /><path d="M -92 14 Q -92 -34 -18 -36 Q 82 -42 92 4 Q 94 54 0 56 Q -88 56 -92 14 Z" fill="#38a3e0" {...L} /><path d="M -56 -16 q 12 -8 24 0 M 28 38 q 12 -8 24 0" stroke="#e0f2fe" strokeWidth="4" fill="none" strokeLinecap="round" /><ellipse cx="58" cy="-16" rx="22" ry="9" fill="#4ea554" {...L} />{[-88, -76].map(x => <g key={x}><path d={`M ${x} 0 V -70`} stroke="#4d7c35" strokeWidth="5" /><rect x={x - 5} y="-92" width="10" height="28" rx="5" fill="#78350f" /></g>)}</g>,
    kennel: <g><rect x="-74" y="-38" width="148" height="104" fill="#e2a15f" {...L} /><path d="M -92 -32 L 0 -108 L 92 -32 Z" fill="#b91c1c" {...L} /><path d="M -46 66 V 10 Q -46 -30 0 -30 Q 46 -30 46 10 V 66 Z" fill="#4a2a12" {...L} /><g transform="translate(0 -62)" fill="#fff"><rect x="-13" y="-5" width="26" height="10" />{[[-14, -5], [-14, 5], [14, -5], [14, 5]].map(([x, y]) => <circle key={x + ',' + y} cx={x} cy={y} r="7" />)}</g></g>,
    burrow: <g><path d="M -108 66 Q -92 -62 0 -66 Q 92 -62 108 66 Z" fill="#7fb35a" {...L} /><ellipse cy="26" rx="56" ry="46" fill="#a9744a" /><ellipse cy="30" rx="46" ry="38" fill="#3b210d" />{[[-74, -8], [70, 6], [-10, -46]].map(([x, y]) => <path key={x} d={`M ${x} ${y} l -5 -13 M ${x} ${y} v -16 M ${x} ${y} l 5 -13`} stroke="#4d7c35" strokeWidth="3.5" strokeLinecap="round" />)}</g>,
    barn: <g><path d="M -92 66 V -32 L -62 -82 L 0 -112 L 62 -82 L 92 -32 V 66 Z" fill="#c2352b" {...L} /><path d="M -92 -32 L -62 -82 L 0 -112 L 62 -82 L 92 -32" fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="round" /><rect x="-52" y="-30" width="104" height="96" fill="#4a1d12" stroke="#fff" strokeWidth="6" /><rect x="-15" y="-78" width="30" height="28" fill="#4a1d12" stroke="#fff" strokeWidth="4" /></g>,
    web: <g><path d="M -100 66 Q -84 -40 -96 -118 M 100 66 Q 84 -40 96 -118" stroke="#92400e" strokeWidth="15" fill="none" strokeLinecap="round" /><g fill="none" stroke="#f8fafc" strokeWidth="3.5">{[30, 56, 82].map(r => <path key={r} d={Array.from({ length: 9 }, (_, i) => { const a = i * Math.PI / 4; return `${i ? 'L' : 'M'} ${(r * Math.cos(a)).toFixed(0)} ${(r * 0.98 * Math.sin(a) - 24).toFixed(0)}`; }).join(' ')} />)}{[0, 45, 90, 135].map(a => { const c = 88 * Math.cos(a / 57.3), s = 86 * Math.sin(a / 57.3); return <path key={a} d={`M ${-c} ${-s - 24} L ${c} ${s - 24}`} />; })}</g></g>,
    hill: <g><path d="M -96 66 Q -50 46 -22 -44 Q 0 -66 22 -44 Q 50 46 96 66 Z" fill="#b07a45" {...L} /><ellipse cy="-46" rx="20" ry="8" fill="#3b210d" />{[[-40, 34], [-14, 6], [22, 30], [48, 50], [-62, 56], [4, 52], [10, -18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#7a4d22" />)}</g>,
  })[h];
  const HY = 196;
  const spot = i => { const same = at.map((v, j) => (v === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i), n = same.length; return { x: X(at[i]) + (k - (n - 1) / 2) * 66, y: HY + 14 }; };
  const animal = i => { const held = drag && drag.i === i, p = held ? drag : at[i] >= 0 ? spot(i) : { x: X(i), y: 388 }; return <g key={i} id={'animal-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .3s ease-out' }}><circle r="46" fill="transparent" /><Art.Bounce play={lands[i]} kind="squash"><Drawn textAnchor="middle" dominantBaseline="central" fontSize={at[i] >= 0 ? 82 : 100}>{ANIMAL[animals[i]][0]}</Drawn></Art.Bounce></g>; };
  const puffAt = puff.n ? (at[puff.i] >= 0 ? spot(puff.i) : { x: X(puff.i), y: 388 }) : { x: 0, y: 0 };
  const all = animals.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={214} decor={false} sun={{ x: 450, y: 44 }} clouds={1}>
        <g style={{ pointerEvents: 'none' }}>
          <rect y="318" width={W} height={H - 318} fill="#643d1d" /><rect y="318" width={W} height={H - 318} fill={Art.fill.shade} opacity="0.6" />
          <path d="M 0 318 H 680" stroke="#b98d4c" strokeWidth="5" />
          {[[60, 350], [250, 420], [470, 346], [640, 410]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="9" ry="4" fill="#b98d4c" opacity="0.45" />)}
          {homes.map((h, i) => <g key={i} transform={`translate(${X(i)} ${HY})`}>{!['nest', 'hive', 'web'].includes(h) && <Art.Shadow x={0} y={68} w={220} h={10} />}{home(h)}</g>)}
          {all.filter(i => at[i] < 0).map(i => <Art.Shadow key={i} x={X(i)} y={434} w={84} h={7} />)}
        </g>
        {homes.map((h, i) => <rect key={i} id={'home-' + h} x={X(i) - 8} y={HY - 8} width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).map(animal)}{drag && animal(drag.i)}
        <Art.Burst x={puffAt.x} y={puffAt.y + 34} kind="dust" play={puff.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
