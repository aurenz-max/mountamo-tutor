function Display({ params, lumina }) {
  // Busy Bee (grade 2): a garden of strawberry and pumpkin flowers and a bee by its hive. The child flies the bee from
  // flower to flower (drag it, or tap the bee and then a flower). On each flower the bee's legs pick up that flower's
  // pollen, and it leaves on the flower the pollen it brought. A flower that gets pollen from ANOTHER flower of its own
  // kind drops its petals and grows its fruit; pollen from a different kind, or from the same flower, does nothing. So
  // a fruit needs the bee to carry pollen between two flowers of one kind. Plants depend on animals to move pollen.
  // params.flowers: left to right, 'strawberry' | 'pumpkin' (2-5). params.want: 'all' (every flower makes fruit) or a
  //   kind ('strawberry' | 'pumpkin': at least one of that kind makes fruit). params.say: true asks whether pumpkin pollen
  //   can make a strawberry.
  const W = 680, H = 440, G = 300;
  const KINDS = ['strawberry', 'pumpkin'];
  const flowers = (Array.isArray(params.flowers) ? params.flowers.filter(f => KINDS.includes(f)) : []).slice(0, 5);
  const list = flowers.length >= 2 ? flowers : ['strawberry', 'strawberry'];
  const want = params.want === 'all' ? 'all' : KINDS.includes(params.want) ? params.want : list[0];
  const POLLEN = { strawberry: '#facc15', pumpkin: '#ea580c' };
  const gap = Math.min(130, 520 / list.length), x0 = 380 - ((list.length - 1) * gap) / 2;
  const fx = i => x0 + i * gap, FY = 214;
  const svgRef = useRef(null);
  const ZONES = Object.fromEntries(list.map((_, i) => ['flower-' + i, { x: fx(i) - 50, y: FY - 56, w: 100, h: 110 }]));
  const [carry, setCarry] = useState(null); // { kind, from }
  const [fruit, setFruit] = useState(() => list.map(() => false));
  const [visits, setVisits] = useState(0);
  const [puff, setPuff] = useState({ i: -1, n: 0, c: '#facc15' });
  const dnd = useDragDrop({
    svgRef, zones: ZONES, reach: 36, start: { bee: null },
    onDrop: (item, zone) => {
      if (!zone) return;
      const i = Number(zone.split('-')[1]), kind = list[i];
      setVisits(v => v + 1);
      setPuff(p => ({ i, n: p.n + 1, c: POLLEN[kind] }));
      playSound('pop', { loud: 0.35 });
      if (carry && carry.kind === kind && carry.from !== i) setFruit(f => f.map((x, k) => (k === i ? true : x)));
      setCarry(fruit[i] ? carry : { kind, from: i });
    },
  });
  const beeAt = dnd.at.bee ? Number(String(dnd.at.bee).split('-')[1]) : null;

  const key = params.say ? 'no' : null;
  useEffect(() => {
    if (key) lumina.answer('no', [{ says: 'yes', because: 'thinks any pollen a bee brings makes fruit' }], ['yes', 'no']);
  }, []);

  useEffect(() => {
    lumina.goal(want === 'all' ? fruit.every(Boolean) : list.some((k, i) => k === want && fruit[i]));
    lumina.scene({
      flowers: list.map((k, i) => `${k} plant ${i + 1}: ${fruit[i] ? (k === 'strawberry' ? 'its petals fell and a red strawberry is growing' : 'its petals fell and an orange pumpkin is growing') : 'an open flower'}`),
      bee: beeAt === null ? 'at its hive' : `on ${list[beeAt]} plant ${beeAt + 1}`,
      beeCarries: carry ? `${carry.kind} pollen` : 'no pollen',
      flowerVisits: visits,
    });
  }, [fruit.join(), beeAt, carry && carry.kind, carry && carry.from, visits]);

  const T = 'transform .9s cubic-bezier(.34,1.3,.64,1), opacity .6s';
  const plant = (k, i) => {
    const x = fx(i), done = fruit[i], hover = dnd.hover === 'flower-' + i;
    const leaf = (dx, dy, r, c) => <path d={`M 0 0 q ${dx * 0.5} ${-dy} ${dx} 0 q ${-dx * 0.5} ${dy * 0.6} ${-dx} 0`} transform={`translate(0 ${r})`} fill={c} stroke="#14532d" strokeWidth="1.5" />;
    return <g key={i}>
      <g transform={`translate(${x} 0)`} style={{ pointerEvents: 'none' }}>
        <Art.Shadow x={0} y={G + 96} w={90} />
        <path d={`M 0 ${G + 96} C -6 ${G + 40} 6 ${FY + 60} 0 ${FY + 18}`} stroke="#15803d" strokeWidth="7" fill="none" strokeLinecap="round" />
        <g transform={`translate(0 ${G + 40})`}>{leaf(-56, 30, 0, k === 'pumpkin' ? '#16a34a' : '#22c55e')}{leaf(54, 28, 14, k === 'pumpkin' ? '#15803d' : '#16a34a')}</g>
        {k === 'pumpkin' && <path d={`M 0 ${G + 70} q 30 -6 40 10 q 6 8 -4 10`} stroke="#4d7c0f" strokeWidth="3" fill="none" />}
        {/* a seed-packet marker at the foot of each plant shows what it grows */}
        <g transform={`translate(${-34} ${G + 70})`}>
          <rect x="-2" y="0" width="4" height="26" fill="#92400e" />
          <rect x="-18" y="-30" width="36" height="32" rx="5" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
          {k === 'strawberry'
            ? <g transform="translate(0 -14) scale(0.38)"><path d="M -26 -14 Q -30 14 0 40 Q 30 14 26 -14 Q 0 -26 -26 -14 Z" fill="#ef4444" /><path d="M -18 -16 L 0 -32 L 18 -16 Z" fill="#16a34a" /></g>
            : <g transform="translate(0 -14) scale(0.34)"><ellipse rx="40" ry="30" fill="#f97316" /><rect x="-5" y="-42" width="10" height="14" fill="#4d7c0f" /></g>}
        </g>
        <g transform={`translate(0 ${FY})`}>
          {/* the flower: petals fall when it has been pollinated */}
          <g style={{ transform: `scale(${done ? 0.2 : hover ? 1.1 : 1}) translateY(${done ? 40 : 0}px)`, opacity: done ? 0 : 1, transition: T }}>
            {k === 'strawberry'
              ? <g>{Array.from({ length: 5 }, (_, p) => <ellipse key={p} cx="0" cy="-24" rx="17" ry="22" fill="#fff" stroke="#e2e8f0" strokeWidth="2" transform={`rotate(${p * 72})`} />)}
                <circle r="15" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />{Array.from({ length: 8 }, (_, d) => <circle key={d} cx={Math.cos(d) * 8} cy={Math.sin(d) * 8} r="2.4" fill="#ca8a04" />)}</g>
              : <g><path d="M -36 -14 L -20 -46 L 0 -30 L 20 -46 L 36 -14 L 30 14 Q 0 30 -30 14 Z" fill="#fb923c" stroke="#c2410c" strokeWidth="2.5" />
                <path d="M -24 -6 L -12 -34 L 0 -20 L 12 -34 L 24 -6 Q 0 8 -24 -6 Z" fill="#fdba74" />
                <ellipse cx="0" cy="-4" rx="9" ry="16" fill="#ea580c" />{Array.from({ length: 6 }, (_, d) => <circle key={d} cx={Math.cos(d) * 5} cy={-6 + Math.sin(d) * 9} r="2.4" fill="#9a3412" />)}</g>}
          </g>
          {/* the fruit grows where the flower was */}
          <g style={{ transform: `scale(${done ? 1 : 0.05})`, opacity: done ? 1 : 0, transition: T, transformOrigin: '0px 0px' }}>
            {k === 'strawberry'
              ? <g transform="translate(0 18)"><path d="M -26 -14 Q -30 14 0 40 Q 30 14 26 -14 Q 0 -26 -26 -14 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="2.5" />
                <path d="M -26 -14 Q -30 14 0 40 Q 30 14 26 -14 Q 0 -26 -26 -14 Z" fill={Art.fill.sheen} />
                {[[-12, -2], [0, -6], [12, -2], [-8, 12], [8, 12], [0, 26], [-16, 8], [16, 8]].map(([a, b], d) => <ellipse key={d} cx={a} cy={b} rx="1.8" ry="2.8" fill="#fef08a" />)}
                <path d="M -18 -16 L -6 -22 L 0 -32 L 6 -22 L 18 -16 L 6 -12 L 0 -18 L -6 -12 Z" fill="#16a34a" /></g>
              : <g transform="translate(0 70)"><ellipse cx="0" cy="0" rx="46" ry="34" fill="#f97316" stroke="#9a3412" strokeWidth="2.5" />
                {[-24, -8, 8, 24].map(a => <path key={a} d={`M ${a} -32 Q ${a * 1.4} 0 ${a} 32`} stroke="#c2410c" strokeWidth="2.5" fill="none" />)}
                <ellipse cx="0" cy="0" rx="46" ry="34" fill={Art.fill.sheen} /><rect x="-5" y="-44" width="10" height="16" rx="3" fill="#4d7c0f" /></g>}
          </g>
        </g>
      </g>
      <rect {...dnd.zone('flower-' + i)} x={x - 50} y={FY - 56} width="100" height="110" fill="transparent" />
      <Art.Burst x={x} y={FY} kind="dust" color={puff.c} play={puff.i === i ? puff.n : null} size={0.8} />
    </g>;
  };

  const bee = () => {
    const home = beeAt === null ? { x: 96, y: 100 } : { x: fx(beeAt) + 6, y: FY - 30 };
    const p = dnd.pos('bee', home), held = dnd.held === 'bee';
    return <g {...dnd.item('bee')} transform={`translate(${p.x} ${p.y}) scale(${held ? 1.15 : 1})`} aria-label="bee">
      <rect x="-48" y="-40" width="96" height="80" fill="transparent" />
      <g style={{ pointerEvents: 'none' }}>
        <Art.Float amp={-6} s={1.4}>
          <ellipse className="bbWing" cx="-8" cy="-24" rx="14" ry="20" fill="#e0f2fe" stroke="#94a3b8" strokeWidth="2" opacity="0.9" transform="rotate(-20 -8 -24)" />
          <ellipse className="bbWing" cx="10" cy="-24" rx="14" ry="20" fill="#e0f2fe" stroke="#94a3b8" strokeWidth="2" opacity="0.9" transform="rotate(20 10 -24)" />
          <ellipse cx="0" cy="0" rx="30" ry="21" fill="#facc15" stroke="#422006" strokeWidth="3" />
          <path d="M -12 -19 Q -16 0 -12 19 M 2 -21 Q -2 0 2 21" stroke="#422006" strokeWidth="7" fill="none" />
          <ellipse cx="0" cy="0" rx="30" ry="21" fill={Art.fill.sheen} />
          <path d="M -30 0 L -40 4 L -30 6 Z" fill="#422006" />
          <circle cx="26" cy="-4" r="13" fill="#422006" /><circle cx="30" cy="-8" r="4" fill="#fff" />
          <path d="M 30 -16 q 4 -12 12 -14 M 24 -16 q -2 -12 4 -18" stroke="#422006" strokeWidth="2.5" fill="none" />
          {carry && <g>{[[-14, 22], [6, 24], [16, 20]].map(([a, b], d) => <circle key={d} cx={a} cy={b} r="6" fill={POLLEN[carry.kind]} stroke="#422006" strokeWidth="1.5" />)}</g>}
        </Art.Float>
      </g>
    </g>;
  };

  return (
    <Panel title="Bee Garden" caption="Drag the bee to a flower, or tap the bee and then a flower.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`.bbWing{transform-box:fill-box;transform-origin:50% 100%;animation:bbBuzz .08s linear infinite alternate}@keyframes bbBuzz{to{transform:scaleY(.55)}}`}</style>
        <Art.Scene w={W} h={H} place="garden" time="day" ground={G} sun={{ x: 600, y: 64 }} life={false} front>
          {/* the hive hangs from a branch at the top left */}
          <g style={{ pointerEvents: 'none' }}>
            <path d="M 0 30 Q 70 40 150 30" stroke="#6b4423" strokeWidth="12" fill="none" strokeLinecap="round" />
            <path d="M 96 36 V 50" stroke="#6b4423" strokeWidth="4" />
            <g transform="translate(96 96)">
              {[[-30, -36, 60], [-40, -20, 80], [-44, -2, 88], [-40, 16, 80], [-30, 32, 60]].map(([x, y, w], k) => <rect key={k} x={x} y={y} width={w} height="18" rx="9" fill="#f59e0b" stroke="#92400e" strokeWidth="2.5" />)}
              <ellipse cx="0" cy="20" rx="9" ry="7" fill="#422006" />
            </g>
          </g>
          {list.map(plant)}
          {bee()}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
