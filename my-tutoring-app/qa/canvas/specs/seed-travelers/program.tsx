function Display({ params, lumina }) {
  // Seed Travelers (grade 2): seeds lie in the deep shade under their parent tree, where they cannot grow well. Across a
  // stream is a sunny open field. The child hands each seed to a traveller: the wind (a gust in the sky), the stream, a
  // dog that runs by, or a bird in the tree. A traveller carries only the seeds its kind can move: the wind lifts a
  // dandelion's fluff and spins a maple's wing, the stream floats a coconut, a burr's hooks catch in the dog's fur, a bird
  // eats a berry and drops its seed far away. A seed given to the wrong traveller falls back under the tree. In the
  // field each seed sprouts in the sun. Seeds are shaped for how they travel.
  // params.seeds: 'dandelion' | 'maple' | 'coconut' | 'burr' | 'berry' (1-3). params.movers: which travellers are here:
  //   'wind' | 'stream' | 'dog' | 'bird'. params.say: true asks which traveller carries the first seed.
  const W = 680, H = 440, G = 300;
  const FITS = { dandelion: 'wind', maple: 'wind', coconut: 'stream', burr: 'dog', berry: 'bird' };
  const NAME = { dandelion: 'dandelion seed', maple: 'maple seed', coconut: 'coconut', burr: 'burr', berry: 'berry' };
  const WHY = {
    wind: { coconut: 'too heavy for the wind', burr: 'too heavy for the wind', berry: 'too heavy for the wind' },
    stream: { dandelion: 'soaked and sank', maple: 'soaked and sank', burr: 'sank', berry: 'sank' },
    dog: { dandelion: 'slid off its fur', maple: 'slid off its fur', coconut: 'too big for it to carry', berry: 'not something it eats or carries' },
    bird: { dandelion: 'not food for it', maple: 'not food for it', coconut: 'far too big for it', burr: 'too prickly to eat' },
  };
  const seeds = (Array.isArray(params.seeds) ? params.seeds.filter(s => FITS[s]) : []).slice(0, 3);
  const list = seeds.length ? seeds : ['dandelion'];
  const ALLM = ['wind', 'stream', 'dog', 'bird'];
  const movers = (Array.isArray(params.movers) ? params.movers.filter(m => ALLM.includes(m)) : []);
  const here = movers.length ? movers : ['wind', 'stream'];
  const ids = list.map((_, i) => 'seed-' + i);

  const MZ = { wind: { x: 230, y: 40, w: 190, h: 110 }, stream: { x: 300, y: 318, w: 110, h: 122 }, dog: { x: 212, y: 296, w: 96, h: 90 }, bird: { x: 150, y: 120, w: 84, h: 70 } };
  const svgRef = useRef(null);
  const zones = Object.fromEntries(here.map(m => [m, MZ[m]]));
  const [at, setAt] = useState(() => list.map(() => 'tree'));
  const [fell, setFell] = useState(() => list.map(() => null));
  const [moved, setMoved] = useState({ by: null, n: 0 });
  const dnd = useDragDrop({
    svgRef, zones, reach: 26,
    onDrop: (item, zone) => {
      setTimeout(() => dnd.move(item, null), 0);
      if (!zone) return;
      const i = ids.indexOf(item), s = list[i];
      setMoved(m => ({ by: zone, n: m.n + 1 }));
      if (FITS[s] === zone) {
        setAt(a => a.map((x, k) => (k === i ? 'field' : x)));
        setFell(f => f.map((x, k) => (k === i ? null : x)));
        playSound(zone === 'wind' ? 'whoosh' : zone === 'stream' ? 'splash' : 'chime', { loud: 0.45 });
      } else {
        setFell(f => f.map((x, k) => (k === i ? zone : x)));
        playSound('boing', { loud: 0.4 });
      }
    },
  });

  const key = params.say ? FITS[list[0]] : null;
  const SAY = { wind: 'wind', stream: 'stream', dog: 'dog', bird: 'bird' };
  useEffect(() => {
    if (!key) return;
    const wrong = key === 'wind' ? { says: 'bird', because: 'thinks any light seed is carried by a bird' } : { says: 'wind', because: 'thinks the wind carries every seed' };
    lumina.answer(SAY[key], [wrong], here.map(m => SAY[m]));
  }, []);

  useEffect(() => {
    lumina.goal(at.every(a => a === 'field'));
    lumina.scene({
      seeds: list.map((s, i) => at[i] === 'field' ? `the ${NAME[s]} travelled to the sunny field and sprouted`
        : fell[i] ? `the ${NAME[s]} was given to the ${fell[i]}, was ${WHY[fell[i]][s]}, and fell back into the shade under its tree`
        : `the ${NAME[s]} lies in the deep shade under its tree`),
      travellersHere: here.map(m => ({ wind: 'a gust of wind in the sky', stream: 'a stream flowing past', dog: 'a furry dog', bird: 'a bird in the tree' }[m])),
    });
  }, [at.join(), fell.join()]);

  // Where a seed lies: in the shade under the tree, or in its own patch of the field.
  const TREE = i => ({ x: 64 + i * 78, y: 398 });
  const FIELD = i => ({ x: 476 + i * 76, y: 392 });
  const seedShape = s => {
    if (s === 'dandelion') return <g><path d="M 0 18 V -8" stroke="#e0b06a" strokeWidth="2.5" /><ellipse cx="0" cy="22" rx="4.5" ry="7.5" fill="#92400e" stroke="#fdba74" strokeWidth="1.4" />
      {Array.from({ length: 11 }, (_, k) => { const a = -Math.PI + (k / 10) * Math.PI; return <g key={k}><path d={`M 0 -8 L ${Math.cos(a) * 22} ${-8 + Math.sin(a) * 22}`} stroke="#f8fafc" strokeWidth="1.8" /><circle cx={Math.cos(a) * 22} cy={-8 + Math.sin(a) * 22} r="3" fill="#fff" /></g>; })}</g>;
    if (s === 'maple') return <g><ellipse cx="-12" cy="10" rx="9" ry="8" fill="#a16207" /><ellipse cx="-12" cy="10" rx="9" ry="8" fill={Art.fill.sheen} stroke="#fcd34d" strokeWidth="1.8" /><path d="M -10 4 C 0 -20 24 -24 30 -10 C 20 -6 4 0 -4 12 Z" fill="#c2700c" /><path d="M -10 4 C 0 -20 24 -24 30 -10 C 20 -6 4 0 -4 12 Z" fill={Art.fill.shade} stroke="#fcd34d" strokeWidth="1.8" strokeLinejoin="round" /><path d="M -6 6 L 26 -13 M 2 1 L 8 -11 M 9 -3 L 17 -14" stroke="#fcd34d" strokeOpacity="0.7" strokeWidth="1.3" /></g>;
    if (s === 'coconut') return <g><ellipse cx="0" cy="0" rx="24" ry="21" fill="#7c3f12" /><ellipse cx="0" cy="0" rx="24" ry="21" fill={Art.fill.sheen} stroke="#e0a26a" strokeWidth="2" /><path d="M -18 8 q 6 -2 9 3 M -4 14 q 6 -3 10 1 M 10 8 q 5 -3 9 0 M -20 -4 q 4 -2 7 1 M 13 -4 q 4 -2 7 1" stroke="#e0a26a" strokeOpacity="0.55" strokeWidth="1.5" fill="none" strokeLinecap="round" />{[[-7, -6], [5, -8], [-1, 2]].map(([a, b], k) => <circle key={k} cx={a} cy={b} r="3" fill="#451a03" />)}</g>;
    if (s === 'burr') return <g><circle r="15" fill="#a16207" />{Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; return <path key={k} d={`M ${Math.cos(a) * 13} ${Math.sin(a) * 13} L ${Math.cos(a) * 24} ${Math.sin(a) * 24} q ${Math.cos(a + 1.6) * 5} ${Math.sin(a + 1.6) * 5} ${Math.cos(a + 2.4) * 3} ${Math.sin(a + 2.4) * 3}`} stroke="#f0c674" strokeWidth="2" fill="none" />; })}<circle r="15" fill={Art.fill.sheen} stroke="#f0c674" strokeWidth="1.6" /></g>;
    return <g>{[[-8, 4], [8, 4], [0, -9]].map(([a, b], k) => <g key={k}><circle cx={a} cy={b} r="11" fill="#dc2626" /><circle cx={a} cy={b} r="11" fill={Art.fill.sheen} stroke="#fecaca" strokeWidth="1.8" /></g>)}<path d="M 0 -20 q 4 -10 12 -10" stroke="#86efac" strokeWidth="3" fill="none" strokeLinecap="round" /></g>;
  };
  const sprout = (s, i) => {
    const p = FIELD(i);
    return <g key={'sp' + i} transform={`translate(${p.x} ${p.y}) scale(1.35)`} style={{ pointerEvents: 'none' }}>
      <Art.Bounce play={1} kind="pop-in">
        <Art.Shadow x={0} y={10} w={56} />
        <path d="M -20 10 Q 0 -4 20 10 Z" fill={Art.fill.soil} stroke="#c08a50" strokeWidth="1.4" />
        <path d="M 0 6 V -34" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" />
        <path d="M 0 -20 q -24 -4 -26 -22 q 20 0 26 22" fill="#22c55e" stroke="#bbf7d0" strokeWidth="1.5" />
        <path d="M 0 -28 q 24 -6 26 -24 q -20 0 -26 24" fill="#16a34a" stroke="#bbf7d0" strokeWidth="1.5" />
        <g transform="translate(16 2) scale(0.55)">{seedShape(s)}</g>
      </Art.Bounce>
    </g>;
  };
  const seed = (s, i) => {
    if (at[i] === 'field') return sprout(s, i);
    const p = dnd.pos(ids[i], TREE(i)), held = dnd.held === ids[i];
    return <g key={ids[i]} {...dnd.item(ids[i])} transform={`translate(${p.x} ${p.y}) scale(${held ? 1.2 : 1})`} aria-label={NAME[s]}>
      <rect x="-36" y="-40" width="72" height="76" rx="12" fill="transparent" />
      <g style={{ pointerEvents: 'none' }} transform="scale(1.3)"><Art.Bounce play={fell[i] ? moved.n : null} kind="shake">{seedShape(s)}</Art.Bounce></g>
    </g>;
  };

  return (
    <Panel title="Seed Travelers" caption="Drag a seed to the wind, the stream, the dog or the bird.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`.stGust{animation:stGust 2.4s ease-in-out infinite}@keyframes stGust{0%{transform:translateX(-10px);opacity:.5}50%{opacity:1}100%{transform:translateX(30px);opacity:.5}}
.stFlow{animation:stFlow 1.6s linear infinite}@keyframes stFlow{to{stroke-dashoffset:-40}}
.stTrot{animation:stTrot .5s ease-in-out infinite alternate}@keyframes stTrot{to{transform:translateY(-4px)}}`}</style>
        <Art.Scene w={W} h={H} place="meadow" time="day" ground={G} sun={{ x: 610, y: 66 }} clouds={0} life={false} front>
          <g style={{ pointerEvents: 'none' }}>
            {/* the sunny field across the stream */}
            <path d={`M 390 ${G} H ${W} V ${H} H 410 C 430 380 370 350 390 ${G} Z`} fill={Art.fill.beam} opacity="0.35" />
            <path d={[440, 500, 556, 618, 660, 470, 590].map((x, k) => `M ${x} ${G + 24 + (k * 37) % 90} l -5 -10 m 5 10 l 0 -14 m 0 14 l 6 -9`).join(' ')} stroke="#a3e635" strokeOpacity="0.8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M 572 96 L 420 300 L 680 300 L 680 120 Z" fill={Art.fill.beam} opacity="0.6" />
            {/* the parent tree and its deep shade */}
            <ellipse cx="130" cy="392" rx="150" ry="50" fill="#052e16" opacity="0.45" />
            <Art.Tree x={120} y={G + 10} s={1.35} kind="round" sway={false} />
            <path d={`M 0 ${G + 14} H 250 Q 312 ${G + 70} 286 ${H} H 0 Z`} fill="#052e16" opacity="0.28" />
            {/* the stream */}
            <path d={`M 330 ${G} C 310 350 380 380 350 ${H} H 400 C 430 380 360 350 380 ${G} Z`} fill="#0f4c81" /><path d={`M 330 ${G} C 310 350 380 380 350 ${H} H 400 C 430 380 360 350 380 ${G} Z`} fill={Art.fill.water} opacity="0.55" stroke="#bae6fd" strokeWidth="2" />
            <path d={`M 355 ${G + 6} C 340 350 400 380 372 ${H}`} stroke="#e0f2fe" strokeWidth="3" fill="none" strokeDasharray="10 10" className="stFlow" />
          </g>
          {here.includes('stream') && <rect {...dnd.zone('stream')} x={MZ.stream.x} y={MZ.stream.y} width={MZ.stream.w} height={MZ.stream.h} fill="transparent" />}
          {here.includes('wind') && <g>
            <g style={{ pointerEvents: 'none' }}>
              <Art.Cloud x={300} y={84} s={1.2} drift={false} />
              <g className="stGust" stroke="#f8fafc" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.9">
                <path d="M 260 120 q 60 -10 110 0 q 30 6 22 -14" /><path d="M 280 138 q 50 -8 92 2" /><path d="M 248 104 q 40 -8 70 -2" />
              </g>
            </g>
            <rect {...dnd.zone('wind')} x={MZ.wind.x} y={MZ.wind.y} width={MZ.wind.w} height={MZ.wind.h} fill="transparent" />
          </g>}
          {here.includes('bird') && <g>
            <g transform="translate(192 160)" style={{ pointerEvents: 'none' }}><Art.Bounce play={moved.by === 'bird' ? moved.n : null} kind="hop">
              <ellipse cx="0" cy="0" rx="22" ry="16" fill="#2563eb" /><path d="M -18 -4 L -38 -12 L -33 7 Z" fill="#1d4ed8" stroke="#bfdbfe" strokeWidth="2" strokeLinejoin="round" /><path d="M 8 -20 A 11 11 0 1 1 22 -4 Q 20 14 0 16 Q -22 15 -21 -2 Q -10 -16 8 -20 Z" fill="#2563eb" /><path d="M 8 -20 A 11 11 0 1 1 22 -4 Q 20 14 0 16 Q -22 15 -21 -2 Q -10 -16 8 -20 Z" fill={Art.fill.sheen} stroke="#bfdbfe" strokeWidth="2" strokeLinejoin="round" />
              <path d="M -14 0 Q -2 -8 8 0 Q -2 12 -14 0 Z" fill="#1e40af" stroke="#93c5fd" strokeWidth="1.5" /><path d="M 6 12 Q 17 8 18 -2 Q 12 4 2 6 Z" fill="#fde68a" opacity="0.85" />
              <circle cx="19" cy="-16" r="3.2" fill="#0f172a" /><circle cx="20" cy="-17" r="1.1" fill="#fff" /><path d="M 26 -15 L 38 -11 L 25 -8 Z" fill="#f59e0b" stroke="#fde68a" strokeWidth="1.2" strokeLinejoin="round" /></Art.Bounce></g>
            <rect {...dnd.zone('bird')} x={MZ.bird.x} y={MZ.bird.y} width={MZ.bird.w} height={MZ.bird.h} fill="transparent" />
          </g>}
          {here.includes('dog') && <g>
            <g style={{ pointerEvents: 'none' }}><g className="stTrot"><Buddy kind="dog" x={260} y={384} size={0.48} mood="happy" act={moved.by === 'dog' ? 'jump' : null} actKey={moved.n} /></g></g>
            <rect {...dnd.zone('dog')} x={MZ.dog.x} y={MZ.dog.y} width={MZ.dog.w} height={MZ.dog.h} fill="transparent" />
          </g>}
          {list.map(seed)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
