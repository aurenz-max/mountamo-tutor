// Good or service (K social studies). A street of shops and workers on both sides of a road. Each place is drawn
// as pictures only: a good is a thing on a shelf (bread, apples, a pizza); a service is a worker doing a job for
// someone (cutting hair, driving a bus, bringing a pizza to a house). No word, label or colour says which is which:
// awning colours go by position, and every place has one big and one small picture.
// The child taps every service; a tapped place gets a cyan outline (their own mark) and a second tap takes it off.
// Goal: exactly the services are picked. The said answer is how many services the street has.
// params.find 'goods': the child taps every good instead, and says how many goods.
// Params: places (6 or 7 kinds from KINDS, top row first; 6 = 3 + 3, 7 = 4 + 3).
function Display({ params, lumina }) {
  const KINDS = {
    // goods: things on a shelf you take home
    bread: { good: true, big: '🍞', small: '🥖', says: 'loaves of bread on a shelf' },
    apples: { good: true, big: '🍎', small: '🍏', says: 'a crate of apples' },
    teddy: { good: true, big: '🧸', small: '🧸', says: 'teddy bears on a shelf' },
    balloons: { good: true, big: '🎈', small: '🎈', says: 'balloons on strings' },
    shoes: { good: true, big: '👟', small: '👞', says: 'shoes on a rack' },
    flowers: { good: true, big: '💐', small: '🌷', says: 'flowers in buckets' },
    books: { good: true, big: '📚', small: '📚', says: 'a pile of books' },
    carrots: { good: true, big: '🥕', small: '🥬', says: 'carrots and lettuce in a box' },
    icecream: { good: true, big: '🍦', small: '🍦', says: 'ice cream cones' },
    pizza: { good: true, big: '🍕', small: '📦', says: 'a pizza on the counter, with a pizza box' },
    medicine: { good: true, big: '💊', small: '🧴', says: 'medicine bottles and pills on a shelf' },
    // services: a worker doing a job for someone
    haircut: { good: false, big: '💇', small: '✂️', says: 'a barber cutting a child’s hair with scissors' },
    carwash: { good: false, big: '🚗', small: '🧽', who: '🧑', says: 'a worker washing a car with a sponge' },
    busride: { good: false, big: '🚌', small: '🧒', who: '🧑', says: 'a bus driver beside the bus, giving a child a ride' },
    shoerepair: { good: false, big: '👞', small: '🔨', who: '🧑‍🔧', says: 'a worker fixing a shoe with a hammer' },
    painter: { good: false, big: '🏠', small: '🖌️', who: '🧑‍🎨', says: 'a painter painting a house with a paintbrush' },
    delivery: { good: false, big: '🛵', small: '🍕', who: '🧑', says: 'a scooter rider bringing a pizza to someone' },
    doctor: { good: false, big: '🧑‍⚕️', small: '🩺', says: 'a doctor checking a sick child with a stethoscope' },
  };
  const DEFAULT = ['bread', 'haircut', 'apples', 'teddy', 'balloons', 'carwash'];
  const places = (Array.isArray(params.places) ? params.places : DEFAULT).filter(k => KINDS[k]).slice(0, 7);
  const list = places.length >= 6 ? places : DEFAULT;
  const n = list.length;
  const topCount = n === 7 ? 4 : 3;

  const services = list.filter(k => !KINDS[k].good).length;
  const goods = n - services;
  const findGoods = params.find === 'goods';

  // The said answer: how many services. Same whatever the child taps.
  useEffect(() => {
    const want = findGoods ? goods : services;
    const misrules = [
      findGoods ? { says: services, because: 'counts the workers doing jobs, not the things to take home' } : { says: goods, because: 'thinks only things you can hold are bought, so counts the goods' },
      { says: n, because: 'counts every shop on the street, goods and services alike' },
    ].filter((m, i, a) => m.says !== want && a.findIndex(x => x.says === m.says) === i);
    lumina.answer(want, misrules);
  }, []);

  const [picked, setPicked] = useState(() => list.map(() => false));
  const met = list.every((k, i) => picked[i] === (findGoods ? KINDS[k].good : !KINDS[k].good));

  const whereOf = i => {
    const top = i < topCount;
    const col = top ? i : i - topCount;
    const ord = ['first', 'second', 'third', 'fourth'][col];
    return `${top ? 'top' : 'bottom'} row, ${ord} from the left`;
  };

  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      street: 'a street with shops and workers on both sides of a road',
      places: list.map((k, i) => ({ where: whereOf(i), picture: KINDS[k].says, tapped: picked[i] })),
    });
  }, [picked]);

  // ---------- layout ----------
  const W = 680, H = 420;
  const CW = 150, CH = 146, GAP = 14;
  const rowX = count => (W - (count * CW + (count - 1) * GAP)) / 2;
  const TOP_Y = 26, BOT_Y = 252;
  const pos = i => {
    const top = i < topCount;
    const col = top ? i : i - topCount;
    const count = top ? topCount : n - topCount;
    return { x: rowX(count) + col * (CW + GAP), y: top ? TOP_Y : BOT_Y };
  };
  const AWNING = ['#b91c1c', '#1d4ed8', '#15803d', '#c2410c', '#7c3aed', '#0e7490', '#a16207'];

  const toggle = i => setPicked(p => p.map((v, j) => (j === i ? !v : v)));

  // A shop awning: striped canvas in folds with a scalloped edge, lit from above.
  const awningArt = (x, y, w, h, n, color) => { const s = w / n; return <g>
    {Array.from({ length: n }, (_, k) => { const d = `M ${x + k * s} ${y} h ${s} v ${h} q ${-s / 2} ${s * 0.42} ${-s} 0 z`; return <g key={k}><path d={d} fill={k % 2 ? '#e8e2d4' : color} /><path d={d} fill={Art.fill.shade} /></g>; })}
    <path d={`M ${x} ${y + h} ${Array.from({ length: n }, () => `q ${s / 2} ${s * 0.42} ${s} 0`).join(' ')}`} fill="none" stroke={Art.line(color)} strokeWidth="1.8" />
    <rect x={x - 3} y={y - 4} width={w + 6} height="7" rx="3.5" fill={Art.fill.wood} stroke="#ffcb8a" strokeWidth="1" />
  </g>; };
  const place = (k, i) => {
    const { x, y } = pos(i);
    const kind = KINDS[k];
    const on = picked[i];
    return (
      <g key={i} id={`place-${i + 1}`} onClick={() => toggle(i)} style={{ cursor: 'pointer' }}>
        <rect x={x} y={y} width={CW} height={CH} rx="12" fill={on ? '#334155' : '#1e293b'} stroke="#64748b" strokeWidth="2" />
        <ellipse cx={x + CW / 2} cy={y + 84} rx={CW * 0.46} ry="52" fill={Art.fill.glow} opacity="0.16" />
        {awningArt(x + 4, y + 2, CW - 8, 21, 9, AWNING[i % AWNING.length])}
        {kind.who && <Drawn x={x + 29} y={y + 104} textAnchor="middle" dominantBaseline="middle" fontSize="48">{kind.who}</Drawn>}
        <Drawn lift x={x + (kind.who ? 82 : 58)} y={y + 86} textAnchor="middle" dominantBaseline="middle" fontSize={kind.who ? 56 : 66}>{kind.big}</Drawn>
        <Drawn lift x={x + (kind.who ? 124 : 117)} y={y + 110} textAnchor="middle" dominantBaseline="middle" fontSize="38">{kind.small}</Drawn>
        <rect x={x + 6} y={y + CH - 14} width={CW - 12} height="8" rx="3" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1" />
        {on && <rect x={x - 5} y={y - 5} width={CW + 10} height={CH + 10} rx="16" fill="none" stroke="#22d3ee" strokeWidth="5" />}
      </g>
    );
  };

  return (
    <Panel title="Main Street" caption="Tap a picture to pick it. Tap it again to put it back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {/* the road between the two rows */}
        <rect x="0" y="180" width={W} height="66" fill="#3a475c" /><path d={`M 0 180 H ${W} M 0 246 H ${W}`} stroke="#93a5c4" strokeWidth="1.5" />
        {Array.from({ length: 17 }, (_, k) => <path key={k} d={`M ${k * 42 + 10} 180 v 7 M ${k * 42 + 10} 239 v 7`} stroke="#6b7c99" strokeWidth="1.5" />)}
        <rect x="0" y="187" width={W} height="52" fill="#141c2c" /><path d={`M 0 187 H ${W} M 0 239 H ${W}`} stroke="#c3d0e8" strokeOpacity="0.7" strokeWidth="1.5" />
        <line x1="0" y1="213" x2={W} y2="213" stroke="#fbbf24" strokeWidth="3" strokeDasharray="22 16" opacity="0.85" />
        {list.map((k, i) => place(k, i))}
      </svg>
    </Panel>
  );
}
