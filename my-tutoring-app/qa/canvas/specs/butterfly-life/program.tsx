function Display({ params, lumina }) {
  // Caterpillar to Butterfly (kindergarten, grade 1): a garden with a milkweed plant, a rose bush and a twig. The child
  // taps the sun to let a day go by and drags the caterpillar or the butterfly to a plant or the twig. Each day the world
  // follows the monarch's life: an egg hatches; a caterpillar on milkweed eats leaves and grows (on the rose or the twig
  // it eats nothing and stays small); a big caterpillar on the twig hangs and becomes a chrysalis; two days later a
  // butterfly comes out; a butterfly on milkweed lays eggs there, and on the rose only drinks nectar. A life cycle, and
  // that each stage needs its own thing.
  // params.start: 'egg' | 'caterpillar' | 'butterfly'. params.size: 1-3 for a caterpillar. params.at: 'milkweed' | 'rose' | 'twig'.
  // params.want: 'big' (a caterpillar grown to size 3) | 'butterfly' | 'eggs' (eggs laid on the milkweed).
  // params.say: true asks what the big caterpillar becomes next.
  const W = 680, H = 460;
  const PLACES = ['milkweed', 'rose', 'twig'];
  const start = ['egg', 'caterpillar', 'butterfly'].includes(params.start) ? params.start : 'caterpillar';
  const want = ['big', 'butterfly', 'eggs'].includes(params.want) ? params.want : 'big';
  const [life, setLife] = useState(() => ({
    stage: start, size: Math.max(1, Math.min(3, Number(params.size) || 1)), cocoonDays: 0, days: 0, eaten: 0, eggs: false, sipped: 0,
  }));
  const svgRef = useRef(null);
  const ZONES = { milkweed: { x: 96, y: 110, w: 190, h: 320 }, rose: { x: 300, y: 236, w: 180, h: 190 }, twig: { x: 496, y: 90, w: 170, h: 170 } };
  const startAt = PLACES.includes(params.at) ? params.at : 'milkweed';
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 40, start: { bug: startAt } });
  const at = dnd.at.bug || startAt;
  const [nightKey, setNightKey] = useState(0);

  const day = () => {
    setNightKey(k => k + 1);
    playSound('chime', { loud: 0.4 });
    setLife(l => {
      const n = Object.assign({}, l, { days: l.days + 1 });
      if (l.stage === 'egg') { n.stage = 'caterpillar'; n.size = 1; }
      else if (l.stage === 'caterpillar') {
        if (at === 'milkweed') { n.eaten = l.eaten + 1; n.size = Math.min(3, l.size + 1); }
        else if (at === 'twig' && l.size >= 3) { n.stage = 'chrysalis'; n.cocoonDays = 0; }
      } else if (l.stage === 'chrysalis') {
        n.cocoonDays = l.cocoonDays + 1;
        if (n.cocoonDays >= 2) n.stage = 'butterfly';
      } else if (l.stage === 'butterfly') {
        if (at === 'milkweed') n.eggs = true;
        if (at === 'rose') n.sipped = l.sipped + 1;
      }
      return n;
    });
  };
  // The egg and the chrysalis cannot move; a caterpillar and a butterfly can.
  const canMove = life.stage === 'caterpillar' || life.stage === 'butterfly';

  const key = params.say ? 'chrysalis' : null;
  useEffect(() => {
    if (key) lumina.answer('chrysalis', [{ says: 'butterfly', because: 'thinks a caterpillar turns straight into a butterfly' }, { says: 'egg', because: 'thinks the caterpillar goes back into an egg' }], ['egg', 'chrysalis', 'butterfly']);
  }, []);

  const goal = want === 'big' ? life.stage === 'caterpillar' && life.size >= 3
    : want === 'butterfly' ? life.stage === 'butterfly'
    : life.eggs;
  const PLACE_WORDS = { milkweed: 'on the milkweed plant', rose: 'on the rose bush', twig: 'on the bare twig' };
  useEffect(() => {
    lumina.goal(goal);
    lumina.scene({
      daysGoneBy: life.days,
      it: life.stage === 'egg' ? 'a tiny egg on a milkweed leaf'
        : life.stage === 'caterpillar' ? `a ${['', 'tiny', 'middle-sized', 'big'][life.size]} caterpillar ${PLACE_WORDS[at]}`
        : life.stage === 'chrysalis' ? `a green chrysalis hanging from the twig, ${life.cocoonDays === 0 ? 'just made' : 'for ' + life.cocoonDays + ' day'}`
        : `an orange butterfly ${PLACE_WORDS[at]}`,
      milkweedLeavesEaten: life.eaten,
      newEggsOnTheMilkweed: life.eggs ? 'yes' : 'none',
      nectarDrinksFromTheRose: life.sipped,
    });
  }, [life, at]);

  // Where the bug rests at each place.
  const REST = { milkweed: { x: 196, y: 262 }, rose: { x: 392, y: 300 }, twig: { x: 586, y: 176 } };
  const caterpillar = (size, hungry) => {
    const s = [0, 0.55, 0.78, 1][size];
    return <g transform={`scale(${s})`}>
      <g className="blCrawl">
        {Array.from({ length: 7 }, (_, k) => <g key={k} transform={`translate(${-48 + k * 15} ${k % 2 ? -3 : 0})`}>
          <circle r="13" fill={['#fef9c3', '#111827', '#fef9c3', '#111827', '#fef9c3', '#111827', '#fef9c3'][k]} />
          <rect x="-13" y="-4" width="26" height="4" fill={k % 2 ? '#fde047' : '#111827'} />
          <rect x="-2" y="-13" width="4" height="26" fill={k % 2 ? '#fef9c3' : '#facc15'} opacity="0.9" />
          <circle r="13" fill={Art.fill.sheen} /><circle r="13" fill={Art.fill.shade} stroke="#fde68a" strokeOpacity="0.55" strokeWidth="1.2" />
          <path d="M -4 12 v 8 M 4 12 v 8" stroke="#4b5563" strokeWidth="3" strokeLinecap="round" />
        </g>)}
        <circle cx="52" cy="-4" r="15" fill="#1f2937" /><circle cx="52" cy="-4" r="15" fill={Art.fill.sheen} stroke="#fde68a" strokeOpacity="0.7" strokeWidth="1.4" /><circle cx="58" cy="-8" r="3.5" fill="#fff" />
        <path d="M 50 -18 q -6 -14 -14 -16 M 56 -18 q 2 -16 10 -20" stroke="#8b93a7" strokeWidth="3" fill="none" strokeLinecap="round" />
        {hungry && <path d="M 64 2 q 6 4 0 8" stroke="#fef3c7" strokeWidth="3" fill="none" />}
      </g>
    </g>;
  };
  const butterfly = () => <g className="blFloat">
    <Drawn x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize="112">🦋</Drawn>
  </g>;
  const chrysalis = () => <g>
    <path d="M 0 -30 V -12" stroke="#cbd5e1" strokeWidth="3" />
    <path d="M 0 -14 C -22 -8 -24 30 -10 46 Q 0 56 10 46 C 24 30 22 -8 0 -14 Z" fill="url(#blJade)" stroke="#bbf7d0" strokeWidth="2" /><path d="M 0 -14 C -22 -8 -24 30 -10 46 Q 0 56 10 46 C 24 30 22 -8 0 -14 Z" fill={Art.fill.sheen} />
    <path d="M -15 6 Q 0 12 15 6" stroke="#111827" strokeWidth="3" fill="none" />
    {[[-12, 0], [-4, 2], [4, 2], [12, 0], [-8, 30], [8, 30]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.6" fill="#fbbf24" />)}
    <ellipse cx="-6" cy="16" rx="4" ry="12" fill="#fff" opacity="0.35" />
  </g>;

  const bug = () => {
    const home = life.stage === 'chrysalis' ? { x: 586, y: 190 } : REST[at];
    const p = canMove ? dnd.pos('bug', home) : home, held = dnd.held === 'bug';
    const body = life.stage === 'egg' ? <g><circle r="22" fill="#fef9c3" opacity="0.35" /><ellipse rx="8" ry="11" fill="#fefce8" stroke="#ca8a04" strokeWidth="2.5" /><path d="M -5 -4 h 10 M -6 2 h 12" stroke="#eab308" strokeWidth="1.5" /></g>
      : life.stage === 'caterpillar' ? caterpillar(life.size, at !== 'milkweed')
      : life.stage === 'chrysalis' ? chrysalis()
      : butterfly();
    const props = canMove ? dnd.item('bug') : { id: 'bug' };
    return <g {...props} transform={`translate(${p.x} ${p.y}) scale(${held ? 1.1 : 1})`} aria-label={life.stage}>
      {canMove && <rect x="-70" y="-56" width="140" height="100" fill="transparent" />}
      <g style={{ pointerEvents: 'none' }}>{body}</g>
    </g>;
  };

  // A milkweed leaf, with bites taken out of it as the caterpillar eats.
  const leaf = (x, y, rot, k) => {
    const bitten = life.eaten > k;
    return <g key={k} transform={`translate(${x} ${y}) rotate(${rot})`}>
      {[['url(#blLeaf)', '#86efac'], [Art.fill.shade, 'none']].map(([f, s]) => <path key={f} d={bitten ? 'M 0 0 C 14 -17 36 -19 49 -18 Q 51 -5 63 -9 Q 66 5 77 0 Q 82 7 88 4 C 68 22 20 24 0 0 Z' : 'M 0 0 C 20 -24 70 -22 92 0 C 70 22 20 24 0 0 Z'} fill={f} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />)}
      <path d={bitten ? 'M 4 1 H 60' : 'M 4 0 H 86'} stroke="#d9f99d" strokeWidth="2" opacity="0.7" />
    </g>;
  };
  const LEAVES = [[196, 380, -24], [196, 380, 204], [196, 320, -18], [196, 320, 198], [196, 262, -14], [196, 262, 194], [196, 204, -10], [196, 204, 190]];

  const eggCluster = life.eggs && <g style={{ pointerEvents: 'none' }}>{[[150, 326], [168, 318], [236, 330], [248, 214]].map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}><circle r="12" fill="#fef9c3" opacity="0.4" /><ellipse rx="5" ry="7" fill="#fefce8" stroke="#ca8a04" strokeWidth="2" /></g>)}</g>;

  return (
    <Panel title="Butterfly Garden" caption="Tap the sun to let a day go by. Drag the caterpillar or butterfly.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <defs>
          <linearGradient id="blSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="0.8" stopColor="#0d264b" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <linearGradient id="blLeaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#15803d" /><stop offset="1" stopColor="#4ade80" /></linearGradient>
          <linearGradient id="blWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdba74" /><stop offset="1" stopColor="#ea580c" /></linearGradient>
          <radialGradient id="blJade" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#bbf7d0" /><stop offset="1" stopColor="#16a34a" /></radialGradient>
          <radialGradient id="blSun"><stop offset="0" stopColor="#fefce8" stopOpacity="0.95" /><stop offset="1" stopColor="#fde047" stopOpacity="0" /></radialGradient>
          <linearGradient id="blBark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#25160b" /><stop offset="0.5" stopColor="#3b2512" /><stop offset="1" stopColor="#1f1309" /></linearGradient>
        </defs>
        <style>{`.blCrawl{animation:blCrawl 1.2s ease-in-out infinite alternate}@keyframes blCrawl{to{transform:scaleX(1.06) translateX(3px)}}
.blWingL{transform-box:fill-box;transform-origin:100% 50%;animation:blFlapL .35s ease-in-out infinite alternate}@keyframes blFlapL{to{transform:scaleX(.35)}}
.blWingR{transform-box:fill-box;transform-origin:0% 50%;animation:blFlapR .35s ease-in-out infinite alternate}@keyframes blFlapR{to{transform:scaleX(.35)}}
.blFloat{animation:blFloat 2s ease-in-out infinite alternate}@keyframes blFloat{to{transform:translateY(-8px)}}
.blNight{animation:blNight 1s ease-in-out forwards;opacity:0}@keyframes blNight{0%{opacity:0}45%{opacity:.75}100%{opacity:0}}
.blRays{transform-origin:76px 70px;animation:blSpin 20s linear infinite}@keyframes blSpin{to{transform:rotate(360deg)}}
.blSway{transform-origin:196px 430px;animation:blSway 5s ease-in-out infinite alternate}@keyframes blSway{to{transform:rotate(1.5deg)}}`}</style>
        <Art.Scene w={W} h={H} place="meadow" ground={404} sun={false} clouds={1} decor={false} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the tree whose twig reaches in from the right */}
          <path d="M 640 460 C 650 330 640 200 660 0 H 690 V 460 Z" fill="url(#blBark)" stroke="#a5754a" strokeWidth="1.6" />{[60, 150, 230, 310, 380].map((y, i) => <path key={y} d={`M ${655 + (i % 2) * 8} ${y} q 6 24 -2 46`} stroke="#8a5c36" strokeWidth="2" fill="none" />)}
          <path d="M 664 120 C 620 126 560 130 500 120" stroke="#b98254" strokeWidth="14" fill="none" strokeLinecap="round" /><path d="M 664 120 C 620 126 560 130 500 120" stroke="#6b4423" strokeWidth="11" fill="none" strokeLinecap="round" /><path d="M 660 117 C 620 122 560 126 504 117" stroke="#94623a" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 560 128 q -10 -24 -30 -30" stroke="#6b4423" strokeWidth="6" fill="none" strokeLinecap="round" />
          <Art.Shadow x={196} y={430} w={90} /><Art.Grass x={150} y={438} w={92} seed={4} />
          {/* the milkweed */}
          <g className="blSway">
            <rect x="191" y="148" width="10" height="284" rx="5" fill="#5d9412" /><rect x="191" y="148" width="10" height="284" rx="5" fill={Art.fill.cylinder} stroke="#bef264" strokeOpacity="0.7" strokeWidth="1.2" />
            {LEAVES.map(([x, y, r], k) => leaf(x, y, r, k))}
            <g transform="translate(196 144)">{Array.from({ length: 11 }, (_, k) => <g key={k} transform={`rotate(${-75 + k * 15})`}><path d="M 0 0 V -26" stroke="#4d7c0f" strokeWidth="2" /><circle cy="-30" r="7" fill={k % 2 ? '#f9a8d4' : '#f472b6'} stroke="#fbcfe8" strokeWidth="1.2" /><circle cy="-30" r="7" fill={Art.fill.sheen} /></g>)}</g>
          </g>
          {eggCluster}
          {/* the rose bush */}
          <g transform="translate(392 330)">
            <Art.Bush x={-34} y={80} s={1.25} /><Art.Bush x={40} y={82} s={1.3} /><g transform="translate(2 0) scale(1.05 1.3)"><Art.Bush x={0} y={64} s={1.5} /></g>
            {[[-52, 24], [20, -30], [56, 26], [-8, 42], [-30, -22]].map(([x, y], k) => <g key={k} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map(a => <circle key={a} cx={Math.cos(a * 0.01745) * 8} cy={Math.sin(a * 0.01745) * 8} r="8.5" fill="#d3163f" stroke="#fb7185" strokeWidth="1.2" />)}<circle r="9" fill="#e11d48" /><path d="M -6 -1 q 6 -8 12 0 M -4 3 q 5 4 8 -1" fill="none" stroke="#8f1033" strokeWidth="2" strokeLinecap="round" /><circle r="16" fill={Art.fill.sheen} /></g>)}
          </g>
        </g>
        {PLACES.map(z => <rect key={z} {...dnd.zone(z)} x={ZONES[z].x} y={ZONES[z].y} width={ZONES[z].w} height={ZONES[z].h} fill="transparent" />)}
        {/* the sun: tap it and a night goes by */}
        <g id="sun" onClick={day} style={{ cursor: 'pointer' }} aria-label="sun">
          <circle cx="76" cy="70" r="62" fill="url(#blSun)" />
          <Art.Sun x={76} y={70} r={36} />
        </g>
        {bug()}
        {nightKey > 0 && <g key={nightKey} className="blNight" style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} rx="14" fill="#1e1b4b" />
          <circle cx="560" cy="70" r="28" fill="#f8fafc" /><circle cx="572" cy="62" r="26" fill="#1e1b4b" />
          {[[200, 50], [320, 90], [430, 40], [480, 120], [120, 140]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="2.5" fill="#fff" />)}
        </g>}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
