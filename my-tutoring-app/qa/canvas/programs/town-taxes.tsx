// How taxes pay for things everyone shares (K social studies). Each house in town has a tax coin. A tap on a house sends
// its coin to the town jar. A tap on a thing the town could have puts one coin from the jar on it; when every coin
// place is full, it is built for the whole town. A tap on a coin that was put there takes it back to the jar.
// params.houses: how many (1 coin each). params.things: [{ id, pic, name, cost, own? }]; own: true is a thing one family
//   buys for itself. params.buy: how many shared things to pay for.
// Goal: every house has given, that many shared things are fully paid, from the jar, and no coin is on a thing one family buys for itself.
function Display({ params, lumina }) {
  const houses = Math.min(8, Number(params.houses) || 4), things = (Array.isArray(params.things) ? params.things : [{ id: 'park', pic: '🛝', name: 'a playground', cost: 4 }]).slice(0, 4), buy = Number(params.buy) || 1;
  const [given, setGiven] = useState(() => Array(houses).fill(false)), [paid, setPaid] = useState(() => things.map(() => 0)), [bump, setBump] = useState(0);
  const spent = paid.reduce((a, b) => a + b, 0), jar = given.filter(Boolean).length - spent;
  const built = things.map((t, k) => paid[k] === t.cost), met = things.filter((t, k) => built[k] && !t.own).length >= buy && things.every((t, k) => !t.own || paid[k] === 0) && given.every(Boolean);
  useEffect(() => { lumina.goal(met); lumina.scene({ housesThatPaid: given.filter(Boolean).length + ' of ' + houses, coinsInTheTownJar: jar, things: things.map((t, k) => `${t.name}: ${paid[k]} of ${t.cost} coins${built[k] ? ', built' : ''}`) }); }, [given, paid, met]);
  const give = k => { if (given[k]) { if (jar > 0) setGiven(g => g.map((v, j) => (j === k ? false : v))); return; } playSound('chime', { loud: 0.4 }); setBump(b => b + 1); setGiven(g => g.map((v, j) => (j === k ? true : v))); };
  const pay = k => { lumina.say(things[k].name.replace(/^(a|an|the) /, '')); if (built[k] || jar < 1) return; playSound('pop'); setPaid(p => p.map((v, j) => (j === k ? v + 1 : v))); };
  const back = (k, e) => { e.stopPropagation(); playSound('pop', { loud: 0.4 }); setPaid(p => p.map((v, j) => (j === k ? Math.max(0, v - 1) : v))); };
  const W = 680, H = 450, n = things.length, CW = Math.min(210, 650 / n), hx = k => W / 2 + (k - (houses - 1) / 2) * Math.min(84, 640 / houses), cx = k => W / 2 + (k - (n - 1) / 2) * CW;
  const coin = (x, y, r) => <g><circle cx={x} cy={y} r={r} fill="#f59e0b" /><circle cx={x} cy={y} r={r} fill={Art.fill.sheen} stroke="#fde68a" strokeWidth="2" /></g>;
  const pic = (e, x, y, s, o) => <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s} opacity={o}>{e}</Drawn>;
  return (
    <Panel title="The Town Jar" caption="Tap a house to give its coin. Tap a thing to put a coin on it. Tap a coin to take it back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs /><rect x="8" y="8" width={W - 16} height="118" rx="14" fill="#1f4d2b" /><rect x="8" y="8" width={W - 16} height="118" rx="14" fill={Art.fill.shade} />
        {given.map((g, k) => <g key={k} id={'house-' + (k + 1)} onClick={() => give(k)} style={{ cursor: 'pointer' }}><rect x={hx(k) - 38} y="12" width="76" height="110" fill="transparent" />{pic('🏠', hx(k), 52, 62)}{g ? <circle cx={hx(k)} cy="104" r="12" fill="none" stroke="#fde68a" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="4 4" /> : coin(hx(k), 104, 13)}</g>)}
        <g id="jar"><path d="M 262 150 H 418 V 160 Q 432 168 432 184 V 226 Q 432 240 416 240 H 264 Q 248 240 248 226 V 184 Q 248 168 262 160 Z" fill="#93c5fd" fillOpacity="0.14" stroke="#bfdbfe" strokeWidth="2.5" />{Array.from({ length: jar }, (_, k) => <Art.Bounce key={k} play={k === jar - 1 ? bump || null : null} kind="squash">{coin(275 + (k % 5) * 33, 220 - Math.floor(k / 5) * 32, 14)}</Art.Bounce>)}</g>
        {things.map((t, k) => { const slots = Math.min(5, t.cost), rows = Math.ceil(t.cost / 5), x = cx(k); return <g key={t.id} id={'thing-' + t.id} onClick={() => pay(k)} style={{ cursor: 'pointer' }}>
          <rect x={x - CW / 2 + 5} y="258" width={CW - 10} height="184" rx="14" fill={built[k] ? '#24344f' : '#1e293b'} stroke="#64748b" strokeWidth="2" />{t.own && pic('🏠', x + CW / 2 - 34, 288, 46)}
          {pic(t.pic, x, 326, 92, built[k] ? 1 : 0.75)}
          {Array.from({ length: t.cost }, (_, q) => { const sx = x + ((q % 5) - (Math.min(slots, t.cost - Math.floor(q / 5) * 5) - 1) / 2) * 37, sy = 412 - (rows - 1) * 14 + Math.floor(q / 5) * 28; return q < paid[k] ? <g key={q} id={'coin-' + t.id + '-' + (q + 1)} onClick={e => back(k, e)}><circle cx={sx} cy={sy} r="18" fill="transparent" />{coin(sx, sy, 13)}</g> : <circle key={q} cx={sx} cy={sy} r="12" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 4" />; })}</g>; })}
      </svg>
    </Panel>
  );
}
