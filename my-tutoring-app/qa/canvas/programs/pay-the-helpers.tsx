// Paying people for their work (K social studies). Each helper stands by a job card: the picture before and now, and how
// many coins the job pays. The child drags play coins from the purse to a helper's hand.
// params.helpers: [{ id, pic, name, job, mess, pay, done }]: job is what they were to do (for the tutor), mess the emoji
//   that was there before the job (three of them), done whether it is all in the basket now. params.coins: coins in the purse.
// Goal: each helper whose job is done holds exactly the job's pay, and one whose job is not done holds none.
function Display({ params, lumina }) {
  const helpers = (Array.isArray(params.helpers) ? params.helpers : [{ id: 'ana', pic: '👧🏽', name: 'Ana', job: 'pick up the leaves', mess: '🍂', pay: 3, done: true }]).slice(0, 3), coins = Math.min(10, Number(params.coins) || 6);
  const n = helpers.length, W = 680, H = 440, CW = Math.min(300, 650 / n), svgRef = useRef(null), cx = k => W / 2 + (k - (n - 1) / 2) * CW;
  const zones = {}; helpers.forEach((h, k) => { zones['hand-' + h.id] = { x: cx(k) - CW / 2 + 8, y: 8, w: CW - 16, h: 324 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 24, onDrop: () => playSound('chime', { loud: 0.3 }) });
  const holds = h => dd.inZone('hand-' + h.id).length, met = helpers.every(h => holds(h) === (h.done ? h.pay : 0));
  useEffect(() => { lumina.goal(met); lumina.scene({ helpers: helpers.map(h => `${h.name}: job is to ${h.job}, ${h.done ? 'the mess is gone' : 'the mess is still there'}, the job pays ${h.pay}, has been given ${holds(h)}`), coinsInThePurse: coins - helpers.reduce((s, h) => s + holds(h), 0) }); }, [dd.at, met]);
  const pic = (e, x, y, s) => <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s} style={{ pointerEvents: 'none' }}>{e}</Drawn>;
  const coin = r => <g><circle r={r} fill="#f59e0b" /><circle r={r} fill={Art.fill.sheen} stroke="#fde68a" strokeWidth="2" /></g>;
  const floor = (h, x, mess) => <g><rect x={x - 48} y="22" width="96" height="78" rx="10" fill="#6b4423" /><rect x={x - 48} y="22" width="96" height="78" rx="10" fill={Art.fill.wood} opacity="0.55" stroke="#ffcf96" strokeWidth="1.5" />{!mess && <g>{[-13, 0, 13].map(a => <g key={a}>{pic(h.mess, x + a, 48, 24)}</g>)}{pic('🧺', x, 66, 58)}</g>}{mess && [[-24, 46], [20, 52], [-4, 80]].map(([a, b], i) => <g key={i}>{pic(h.mess, x + a, b, 30)}</g>)}</g>;
  return (
    <Panel title="Pay the Helpers" caption="Drag a coin to a helper. Drag it back to the purse to take it away.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {helpers.map((h, k) => { const x = cx(k), g = Math.min(66, CW * 0.26); return <g key={h.id} id={'helper-' + h.id}>
          <rect x={x - CW / 2 + 5} y="8" width={CW - 10} height="324" rx="16" fill="#16223a" stroke="#475569" strokeWidth="2" {...dd.zone('hand-' + h.id)} />
          <g transform={n > 2 ? `translate(${x * 0.06}, 4) scale(0.94)` : undefined}>{floor(h, x - g, true)}{floor(h, x + g, !h.done)}<path d={`M ${x - 8} 61 h 14 m -6 -6 l 7 6 l -7 6`} stroke="#e2e8f0" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
          <Drawn lift x={x - g * 0.9} y="166" textAnchor="middle" dominantBaseline="middle" fontSize="98">{h.pic}</Drawn>
          <g><rect x={x + g * 0.05} y="128" width={g * 1.7} height="82" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="2" />{Array.from({ length: h.pay }, (_, q) => <g key={q} transform={`translate(${x + g * 0.9 + ((q % 3) - (Math.min(3, h.pay - Math.floor(q / 3) * 3) - 1) / 2) * 28}, ${h.pay > 3 ? 154 + Math.floor(q / 3) * 30 : 169})`}><circle r="11" fill="none" stroke="#fbbf24" strokeWidth="2.5" /></g>)}</g>
          <rect x={x - CW / 2 + 14} y="234" width={CW - 28} height="88" rx="14" fill={dd.hover === 'hand-' + h.id ? '#334155' : '#0f172a'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" /></g>; })}
        <rect x="16" y="344" width={W - 32} height="86" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />{pic('👛', 64, 386, 62)}
        {Array.from({ length: coins }, (_, k) => { const id = 'coin-' + (k + 1), z = dd.at[id], i = z ? dd.inZone(z).indexOf(id) : 0, box = z && zones[z], per = Math.max(3, Math.floor(((box ? box.w : 200) - 30) / 42)), home = z ? { x: box.x + box.w / 2 + ((i % per) - (Math.min(per, dd.inZone(z).length - Math.floor(i / per) * per) - 1) / 2) * 42, y: (dd.inZone(z).length > per ? 258 : 278) + Math.floor(i / per) * 40 } : { x: 136 + k * 54, y: 387 }, p = dd.pos(id, home); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><circle r="24" fill={dd.picked === id ? '#475569' : 'transparent'} />{coin(18)}</g>); })}
      </svg>
    </Panel>
  );
}
