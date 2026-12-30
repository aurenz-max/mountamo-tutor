// Picture sort (K science). Pictures wait on a tray; the child drags each one to the place it belongs. The places are drawn,
// not written: a patch of real fur beside a patch of feathers, dark space above Earth, a sky, a road and a pond. A tap on a
// picture or on a place says its name. Any place takes any picture and a picture can be moved again.
// params.places: 2 to 4 keys of PLACES, left to right. 'space' and 'earth' together make one picture, space on top.
// params.things: 3 to 6 keys of THINGS. Each thing knows every place it fits, so some fit two.
// params.say: the thing the spoken question is about (it must fit one place); params.wrong: [{ says, because }] for it.
// params.moreThings: { key: [emoji or ':drawing', spoken name, 'places it fits'] } and params.morePlaces: { key: [label, spoken name, [one or two emoji
// or ':drawing' for the picture at its top]] } bring a problem's own things and places; a label is 11 letters or fewer.
// params.title: the Panel's title.
function Display({ params, lumina }) {
  const W = 680, H = 470, TOP = 14, BOT = 322;
  // emoji (or a drawing's name), spoken name, every place it fits
  const OWN = (o, n) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => Array.isArray(v) && v.length >= n));
  const THINGS = {
    // animals: body covering, ways to move, food
    cat: ['🐈', 'cat', 'fur walk meat'], bear: ['🐻', 'bear', 'fur walk both forest'], rabbit: ['🐇', 'rabbit', 'fur walk plants'], bat: ['🦇', 'bat', 'fur fly'],
    squirrel: ['🐿️', 'squirrel', 'fur walk forest'], fox: ['🦊', 'fox', 'fur walk'], horse: ['🐎', 'horse', 'fur walk plants'], cow: ['🐄', 'cow', 'fur walk plants'], lion: ['🦁', 'lion', 'fur walk meat grass'], zebra: ['🦓', 'zebra', 'fur walk plants grass'],
    bird: ['🐦', 'bird', 'feathers fly walk'], owl: ['🦉', 'owl', 'feathers fly meat forest'], duck: ['🦆', 'duck', 'feathers fly swim walk'], hen: ['🐔', 'hen', 'feathers walk both'],
    penguin: ['🐧', 'penguin', 'feathers swim walk'], eagle: ['🦅', 'eagle', 'feathers fly meat'], parrot: ['🦜', 'parrot', 'feathers fly'],
    fish: ['🐟', 'fish', 'scales swim'], snake: ['🐍', 'snake', 'scales walk meat'], lizard: ['🦎', 'lizard', 'scales walk'], crocodile: ['🐊', 'crocodile', 'scales swim walk meat'],
    whale: ['🐋', 'whale', 'swim ocean'], butterfly: ['🦋', 'butterfly', 'fly'], bee: ['🐝', 'bee', 'fly'], giraffe: ['🦒', 'giraffe', 'fur walk plants grass'], deer: ['🦌', 'deer', 'fur walk plants forest grass'],
    wolf: ['🐺', 'wolf', 'fur walk meat'], pig: ['🐖', 'pig', 'walk both'], elephant: ['🐘', 'elephant', 'walk plants grass'], octopus: ['🐙', 'octopus', 'swim ocean'], goat: ['🐐', 'goat', 'fur walk plants'],
    // space or Earth
    sun: ['☀️', 'sun', 'space'], moon: ['🌙', 'moon', 'space'], star: ['⭐', 'star', 'space'], saturn: ['🪐', 'planet with rings', 'space'],
    tree: ['🌳', 'tree', 'earth'], house: ['🏠', 'house', 'earth'], mountain: ['⛰️', 'mountain', 'earth'], cloud: ['☁️', 'cloud', 'earth high'], rainbow: ['🌈', 'rainbow', 'earth high'], flower: ['🌷', 'flower', 'earth'],
    jet: ['✈️', 'airplane', 'earth high'], kite: ['🪁', 'kite', 'earth high'], rock: ['🪨', 'rock', 'earth'],
    // tools by the job they do
    ruler: ['📏', 'ruler', 'measure'], thermometer: ['🌡️', 'thermometer', 'measure'], clock: ['⏰', 'clock', 'measure'], setsquare: ['📐', 'corner ruler', 'measure'],
    scissors: ['✂️', 'scissors', 'cut'], saw: ['🪚', 'saw', 'cut'], axe: ['🪓', 'axe', 'cut'], knife: ['🔪', 'kitchen knife', 'cut'],
    hammer: ['🔨', 'hammer', 'build'], wrench: ['🔧', 'wrench', 'build'], 
    computer: ['💻', 'computer', 'digital'], phone: ['📱', 'phone', 'digital'], camera: ['📷', 'camera', 'digital'], mouse: ['🖱️', 'computer mouse', 'digital'],
    // what a thing is made of
    log: ['🪵', 'log', 'wood'], pencil: ['✏️', 'pencil', 'wood'], chair: ['🪑', 'chair', 'wood'], ladder: ['🪜', 'ladder', 'wood'],
    spoon: ['🥄', 'spoon', 'metal'], key: ['🔑', 'key', 'metal'], can: ['🥫', 'can', 'metal'], wrench2: ['🔧', 'wrench', 'metal'], clip: ['📎', 'paper clip', 'metal'],
    sock: ['🧦', 'sock', 'cloth'], shirt: ['👕', 'shirt', 'cloth'], scarf: ['🧣', 'scarf', 'cloth'], jeans: ['👖', 'jeans', 'cloth'], dress: ['👗', 'dress', 'cloth'],
    frisbee: [':frisbee', 'frisbee', 'plastic'], table: [':picnic-table', 'picnic table', 'wood'], bottle: ['🧴', 'lotion bottle', 'plastic'], brush: ['🪥', 'toothbrush', 'plastic'], pen: ['🖊️', 'pen', 'plastic'],
    // seasons
    sled: ['🛷', 'sled', 'winter'], snowman: ['⛄', 'snowman', 'winter'], glove: ['🧤', 'warm glove', 'winter'], swimsuit: ['🩱', 'swimsuit', 'summer'], icecream: ['🍦', 'ice cream', 'summer'], sunglasses: ['🕶️', 'sunglasses', 'summer'],
    pumpkin: ['🎃', 'pumpkin', 'fall'], leaves: ['🍂', 'orange leaves', 'fall'], acorn: ['🌰', 'acorn', 'fall'], seedling: ['🌱', 'new little plant', 'spring'], blossom: ['🌸', 'blossom', 'spring'], nest: ['🪺', 'nest with eggs', 'spring'], sunflower: ['🌻', 'tall sunflower', 'summer'], chick: ['🐤', 'baby chick', 'spring'],
    ...OWN(params.moreThings, 3),
  };
  const ownPlaces = OWN(params.morePlaces, 3), PLACES = {
    fur: ['Fur', 'fur'], feathers: ['Feathers', 'feathers'], scales: ['Scales', 'scales'], walk: ['Land', 'land'], fly: ['Air', 'air'], swim: ['Water', 'water'],
    plants: ['Plants', 'plants'], meat: ['Meat', 'meat'], both: ['Both', 'both'], space: ['Space', 'space'], earth: ['Earth', 'Earth'],
    measure: ['Measure', 'measuring'], cut: ['Cut', 'cutting'], build: ['Build', 'building'], digital: ['Digital', 'digital'],
    wood: ['Wood', 'wood'], metal: ['Metal', 'metal'], plastic: ['Plastic', 'plastic'], cloth: ['Cloth', 'cloth'],
    forest: ['Forest', 'the forest'], grass: ['Grassland', 'the grassland'], ocean: ['Ocean', 'the ocean'],
    winter: ['Winter', 'winter'], spring: ['Spring', 'spring'], summer: ['Summer', 'summer'], fall: ['Fall', 'fall'],
    ...ownPlaces,
  };
  const asked = (Array.isArray(params.places) ? params.places : []).filter(p => PLACES[p]).slice(0, 4);
  const places = asked.length >= 2 ? asked : ['fur', 'feathers'];
  const given = (Array.isArray(params.things) ? params.things : []).filter(t => THINGS[t]).slice(0, 6);
  const things = given.length >= 2 ? given : ['cat', 'bird', 'rabbit'];
  const fits = (t, p) => THINGS[t][2].split(' ').includes(p);
  const stacked = places.includes('space') && places.includes('earth') && places.length === 2;

  const COL = (W - 28) / places.length;
  const box = i => (stacked ? { x: 14, y: places[i] === 'space' ? TOP : TOP + 158, w: W - 28, h: 150 } : { x: 14 + i * COL + 3, y: TOP, w: COL - 6, h: BOT - TOP });
  const ZONES = Object.fromEntries(places.map((p, i) => [p, box(i)]));
  const svgRef = useRef(null);
  const [landed, setLanded] = useState({ who: null, n: 0 });
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 14, onDrop: (t, z) => { setLanded(l => ({ who: t, n: l.n + 1 })); if (z) playSound(z === 'swim' ? 'splash' : 'pop', { loud: 0.4 }); } });
  useEffect(() => { if (dnd.lifted) lumina.say(THINGS[dnd.lifted][1]); }, [dnd.lifted]);

  const at = t => (dnd.dragging && dnd.held === t ? null : dnd.at[t] || null);
  const now = things.map(at).join();
  useEffect(() => {
    lumina.goal(things.every(t => at(t) && fits(t, at(t))));
    lumina.scene({ places: places.map(p => PLACES[p][1]), pictures: things.map(t => (at(t) ? `the ${THINGS[t][1]} is at ${PLACES[at(t)][1]}` : `the ${THINGS[t][1]} is on the tray`)) });
  }, [now]);
  useEffect(() => {
    const t = params.say;
    if (!t || !THINGS[t]) return;
    const right = places.filter(p => fits(t, p));
    if (right.length === 1) lumina.answer(PLACES[right[0]][1], Array.isArray(params.wrong) ? params.wrong : [], places.map(p => PLACES[p][1]));
  }, []);

  // ---- the places ----
  const grid = (w, h, sx, sy, f) => { const out = []; for (let r = 0; r * sy < h + sy; r++) for (let c = 0; c * sx < w + sx; c++) out.push(f(c * sx + (r % 2 ? sx / 2 : 0), r * sy, r * 31 + c)); return out; };
  const patch = { // a close look at a material, w by h
    fur: (w, h) => <g><rect width={w} height={h} fill="#8a5226" />{grid(w, h, 13, 11, (x, y, k) => <path key={k} d={`M ${x} ${y} q ${3 + (k % 3)} 9 ${(k % 5) - 1} 19`} stroke={['#c98a4c', '#5f3413', '#e3ad70', '#a5672f'][k % 4]} strokeWidth="2.6" fill="none" strokeLinecap="round" />)}</g>,
    feathers: (w, h) => <g><rect width={w} height={h} fill="#123a6b" />{grid(w, h, 40, 24, (x, y, k) => <g key={k} transform={`translate(${x} ${y - 14})`}><path d="M 0 0 C 22 6 22 34 0 48 C -22 34 -22 6 0 0 Z" fill={['#2f7fd0', '#256bb5', '#4a98e0'][k % 3]} stroke="#a9d6ff" strokeWidth="1.3" /><path d="M 0 2 V 47 M 0 16 L 12 24 M 0 16 L -12 24 M 0 26 L 11 34 M 0 26 L -11 34" stroke="#d9eeff" strokeOpacity="0.75" strokeWidth="1.2" fill="none" /></g>)}</g>,
    scales: (w, h) => <g><rect width={w} height={h} fill="#0d4a3a" />{grid(w, h, 34, 17, (x, y, k) => <g key={k}><path d={`M ${x - 17} ${y - 24} V ${y - 6} Q ${x - 15} ${y + 12} ${x} ${y + 18} Q ${x + 15} ${y + 12} ${x + 17} ${y - 6} V ${y - 24} Z`} fill={['#1f9d78', '#198364', '#2bb58c'][k % 3]} stroke="#a7f3d0" strokeWidth="1.5" /><path d={`M ${x - 9} ${y} q 3 8 8 11`} stroke="#d9fff0" strokeOpacity="0.8" strokeWidth="2" fill="none" strokeLinecap="round" /></g>).reverse()}</g>,
    wood: (w, h) => <g><rect width={w} height={h} fill="#8f5524" />{[0, 1, 2].map(r => <g key={r}><rect y={r * h / 3} width={w} height={h / 3 - 3} fill={['#a86a30', '#96592a', '#b27638'][r]} stroke="#f0b574" strokeOpacity="0.6" />{[0.25, 0.5, 0.75].map(f => <path key={f} d={`M 4 ${(r + f) * h / 3} q ${w * 0.25} ${-7 + r * 5} ${w * 0.5} 0 t ${w * 0.47} 0`} stroke="#5f3413" strokeOpacity="0.75" strokeWidth="2" fill="none" />)}<ellipse cx={w * (0.25 + r * 0.24)} cy={(r + 0.5) * h / 3} rx="11" ry="6" fill="#6b3d17" stroke="#4e270b" strokeWidth="2" /></g>)}</g>,
    metal: (w, h) => <g><rect width={w} height={h} fill="#8fa1ba" /><rect width={w} height={h} fill={Art.fill.metal} />{[0.2, 0.45, 0.7].map(f => <path key={f} d={`M ${w * f} 0 L ${w * f - 40} ${h}`} stroke="#fff" strokeOpacity="0.65" strokeWidth={f === 0.45 ? 16 : 7} />)}{[[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]].map(([x, y]) => <g key={x + '-' + y}><circle cx={x} cy={y} r="6" fill="#64748b" stroke="#f1f5f9" strokeWidth="1.5" /><circle cx={x - 2} cy={y - 2} r="1.8" fill="#fff" /></g>)}</g>,
    plastic: (w, h) => <g><rect width={w} height={h} fill="#14244a" />{[0, 1].map(row => { const n = w < 180 ? 2 : 3, bw = (w - 8) / n - 8; return Array.from({ length: n }, (_, c) => { const x = 8 + c * (bw + 8), y = 18 + row * 52, k = ['#ef4444', '#2f7fd0', '#facc15'][(row * 2 + c) % 3]; return <g key={row + '-' + c}>{[0.2, 0.5, 0.8].map(f => <rect key={f} x={x + bw * f - 7} y={y - 9} width="14" height="12" rx="3" fill={k} stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />)}<rect x={x} y={y} width={bw} height="34" rx="4" fill={k} stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" /><rect x={x + 6} y={y + 5} width={bw * 0.55} height="6" rx="3" fill="#fff" opacity="0.75" /></g>; }); })}</g>,
    cloth: (w, h) => <g><rect width={w} height={h} fill="#4338ca" />{grid(w, h, 14, 14, (x, y, k) => <path key={k} d={k % 2 ? `M ${x - 6} ${y} h 12` : `M ${x} ${y - 6} v 12`} stroke={k % 2 ? '#a5b4fc' : '#818cf8'} strokeWidth="5" strokeLinecap="round" />)}<path d={`M 0 9 H ${w}`} stroke="#fef3c7" strokeWidth="2.5" strokeDasharray="9 6" /></g>,
  };
  const pic = (e, x, y, s) => (e[0] === ':' ? <Drawn thing={e.slice(1)} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">🧱</Drawn> : <Drawn x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">{e}</Drawn>);
  const tree = (x, y, leaves, more) => <g transform={`translate(${x} ${y})`}><path d="M -8 0 Q -4 -40 -6 -66 L -30 -92 M -5 -60 L 6 -98 M -3 -50 Q 10 -66 30 -84 M 8 0 Q 3 -30 4 -52" stroke="#8a5226" strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M -8 0 H 8 L 4 -50 H -6 Z" fill="#8a5226" />{leaves && [[-28, -92, 24], [4, -108, 28], [30, -86, 24], [0, -80, 26]].map(([a, b, r], k) => <circle key={k} cx={a} cy={b} r={r} fill={leaves[k % leaves.length]} stroke={leaves[2] || leaves[0]} strokeWidth="1.5" />)}{more}</g>;
  const season = { // one tree, one yard, four times of the year
    winter: (w, h) => <g><rect width={w} height={h} fill="#28466f" /><rect y={h - 90} width={w} height="90" fill="#dbeafe" /><path d={`M 0 ${h - 88} Q ${w / 2} ${h - 108} ${w} ${h - 88} V ${h} H 0 Z`} fill="#f1f8ff" />{tree(w / 2, h - 88)}<path transform={`translate(${w / 2} ${h - 88})`} d="M -36 -96 q 8 -6 16 2 M 0 -104 q 6 -6 12 0 M 24 -88 q 8 -6 14 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />{Array.from({ length: 14 }, (_, k) => <circle key={k} className="psFall" cx={(k * 47) % w} cy="0" r={2 + (k % 3)} fill="#fff" style={{ animationDelay: `-${k * 0.6}s` }} />)}</g>,
    spring: (w, h) => <g><rect width={w} height={h} fill="#2a7ab8" /><rect y={h - 94} width={w} height="94" fill="#3f9a4f" />{tree(w / 2, h - 88, ['#f9a8d4', '#fbcfe8', '#fff1f7'])}{[0.12, 0.3, 0.7, 0.88].map((f, k) => <Art.Flower key={f} x={w * f} y={h - 66 + (k % 2) * 40} s={0.6} color={['#facc15', '#f472b6'][k % 2]} kind="tulip" />)}</g>,
    summer: (w, h) => <g><rect width={w} height={h} fill="#1677c9" /><Art.Sun x={w - 34} y={72} r={20} /><rect y={h - 94} width={w} height="94" fill="#2f8f3a" />{tree(w / 2 - 14, h - 88, ['#2f9e44', '#37b24d', '#8ce99a'])}</g>,
    fall: (w, h) => <g><rect width={w} height={h} fill="#4b5f86" /><rect y={h - 94} width={w} height="94" fill="#8a7a35" />{tree(w / 2, h - 88, ['#ea580c', '#f59e0b', '#fde68a'])}{Array.from({ length: 9 }, (_, k) => <path key={k} className="psFall" d={`M ${(k * 53) % w} 90 q 8 -9 15 0 q -7 8 -15 0`} fill={['#f97316', '#facc15', '#dc2626'][k % 3]} style={{ animationDelay: `-${k * 0.9}s` }} />)}{[0.15, 0.4, 0.68, 0.86].map((f, k) => <path key={f} d={`M ${w * f} ${h - 70 + (k % 2) * 34} q 8 -9 15 0 q -7 8 -15 0`} fill={['#f97316', '#dc2626'][k % 2]} />)}</g>,
  };
  const world = {
    ...season,
    walk: (w, h) => <g><rect width={w} height={h} fill="#1f6fb2" /><path d={`M 0 110 Q ${w * 0.3} 70 ${w * 0.6} 104 T ${w} 90 V ${h} H 0 Z`} fill="#1f7a45" /><path d={`M 0 140 Q ${w / 2} 122 ${w} 140 V ${h} H 0 Z`} fill="#3f9a4f" stroke="#8ce99a" strokeWidth="2" /><path d={`M ${w * 0.3} ${h} Q ${w * 0.2} 220 ${w * 0.52} 134 L ${w * 0.6} 134 Q ${w * 0.6} 220 ${w * 0.85} ${h} Z`} fill="#b98c4a" stroke="#ffe0a8" strokeWidth="2" /></g>,
    fly: (w, h) => <g><rect width={w} height={h} fill="#2b86d1" /><rect width={w} height={h} fill={Art.fill.shade} opacity="0.6" /><Art.Cloud x={w * 0.28} y={92} s={0.6} /><Art.Cloud x={w * 0.72} y={190} s={0.7} /><Art.Cloud x={w * 0.3} y={278} s={0.6} /></g>,
    swim: (w, h) => <g><rect width={w} height={h} fill="#0f5fa0" /><rect y={h * 0.5} width={w} height={h * 0.5} fill="#0b2f6b" opacity="0.6" /><path className="psWave" d={`M -40 58 ${'q 20 -12 40 0 t 40 0 '.repeat(Math.ceil(w / 80) + 1)}`} stroke="#bae6fd" strokeWidth="4" fill="none" />{[0.2, 0.55, 0.8].map(f => <path key={f} d={`M ${w * f} 60 L ${w * f - 30} ${h} H ${w * f} Z`} fill="#bfe6ff" opacity="0.1" />)}<path d={`M 0 ${h - 22} Q ${w / 2} ${h - 40} ${w} ${h - 20} V ${h} H 0 Z`} fill="#b98c4a" stroke="#ffe0a8" strokeWidth="2" />{[0.14, 0.9].map(f => <path key={f} d={`M ${w * f} ${h - 22} q -12 -26 0 -52 q 12 -26 0 -52`} stroke="#2fae63" strokeWidth="7" fill="none" strokeLinecap="round" />)}{Array.from({ length: 5 }, (_, k) => <circle key={k} className="psRise" cx={20 + (k * 53) % (w - 30)} cy={h} r={3 + (k % 3) * 2} fill="none" stroke="#e0f2fe" strokeWidth="2" style={{ animationDelay: `-${k * 0.8}s` }} />)}</g>,
    space: (w, h) => <g><rect width={w} height={h} fill="#0a0f2e" /><rect width={w} height={h} fill="#4c1d95" opacity="0.25" />{Array.from({ length: 46 }, (_, k) => <circle key={k} cx={(k * 97) % w} cy={(k * 41) % h} r={0.8 + (k % 3) * 0.6} fill="#fff" opacity={0.5 + (k % 4) * 0.12} />)}</g>,
    earth: (w, h) => <g><rect width={w} height={h} fill="#2b86d1" /><path d={`M 0 82 Q ${w / 2} 34 ${w} 82 V ${h} H 0 Z`} fill="#3f9a4f" stroke="#8ce99a" strokeWidth="2.5" /><path d={`M ${w * 0.66} 60 Q ${w * 0.74} 96 ${w * 0.7} ${h} H ${w * 0.9} Q ${w * 0.84} 96 ${w * 0.72} 60 Z`} fill="#2b86d1" stroke="#bae6fd" strokeWidth="2" /></g>,
  };
  world.ocean = world.swim;
  world.forest = (w, h) => <g><rect width={w} height={h} fill="#123c3a" />{[0.05, 0.3, 0.55, 0.8, 1].map((f, k) => <g key={f}><Art.Tree x={w * f} y={190 + (k % 2) * 16} s={0.9} kind={k % 2 ? 'round' : 'pine'} /></g>)}<path d={`M 0 188 Q ${w / 2} 172 ${w} 190 V ${h} H 0 Z`} fill="#1c5c3c" stroke="#7be38f" strokeWidth="2" />{[0.15, 0.5, 0.86].map(f => <path key={f} d={`M ${w * f} ${h - 14} q -14 -20 -20 -22 M ${w * f} ${h - 14} q 0 -22 2 -30 M ${w * f} ${h - 14} q 12 -20 20 -20`} stroke="#4ade80" strokeWidth="4" fill="none" strokeLinecap="round" />)}</g>;
  world.grass = (w, h) => <g><rect width={w} height={h} fill="#b45a2b" /><Art.Sun x={w * 0.72} y={82} r={20} /><path d={`M 0 158 Q ${w / 2} 140 ${w} 158 V ${h} H 0 Z`} fill="#c99a3a" stroke="#ffe0a8" strokeWidth="2" /><g transform={`translate(${w * 0.26} 160)`}><path d="M 0 0 Q 6 -30 -4 -52 M 1 -30 L 16 -50" stroke="#4e270b" strokeWidth="6" fill="none" /><path d="M -44 -52 Q -24 -76 4 -68 Q 34 -74 46 -50 Q 0 -40 -44 -52 Z" fill="#5f8a2e" stroke="#b7d978" strokeWidth="1.5" /></g>{Array.from({ length: 14 }, (_, k) => <path key={k} d={`M ${(k * 37) % w} ${190 + (k * 29) % 110} l -5 -16 m 5 16 l 0 -20 m 0 20 l 6 -15`} stroke="#ffe9a8" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />)}</g>;
  const food = { plants: [['🥬', 0.3], ['🍎', 0.7]], meat: [['🥩', 0.3], ['🐟', 0.7]], both: [['🥬', 0.27], ['🥩', 0.73]] };
  const job = {
    measure: w => <g><rect x={w / 2 - 50} y="58" width="100" height="26" rx="4" fill="#f59e0b" stroke="#fde68a" strokeWidth="1.5" /><path d={`M ${w / 2 - 50} 100 H ${w / 2 + 50} M ${w / 2 - 50} 90 V 110 M ${w / 2 + 50} 90 V 110 ${[-30, -10, 10, 30].map(d => `M ${w / 2 + d} 95 V 105`).join(' ')}`} stroke="#e2e8f0" strokeWidth="3" /></g>,
    cut: w => <g><path d={`M ${w / 2 - 48} 54 H ${w / 2 - 6} L ${w / 2 + 2} 64 L ${w / 2 - 8} 74 L ${w / 2 + 2} 84 L ${w / 2 - 8} 94 L ${w / 2 - 2} 108 H ${w / 2 - 48} Z`} fill="#fef9c3" stroke="#fff" /><path d={`M ${w / 2 + 6} 50 H ${w / 2 + 52} V 104 H ${w / 2 + 10} L ${w / 2 + 4} 90 L ${w / 2 + 14} 80 L ${w / 2 + 4} 70 L ${w / 2 + 14} 60 Z`} fill="#fef9c3" stroke="#fff" transform={`rotate(7 ${w / 2} 80)`} /></g>,
    build: w => <g><path d={`M ${w / 2 - 44} 112 V 74 L ${w / 2} 46 L ${w / 2 + 44} 74 V 112 Z`} fill="#a86a30" stroke="#f0b574" strokeWidth="2" /><path d={`M ${w / 2 - 44} 86 H ${w / 2 + 44} M ${w / 2 - 44} 99 H ${w / 2 + 44}`} stroke="#5f3413" strokeWidth="2" /><rect x={w / 2 - 10} y="86" width="20" height="26" fill="#3b2110" />{[-36, 36].map(d => <circle key={d} cx={w / 2 + d} cy="80" r="3" fill="#e2e8f0" />)}</g>,
    digital: w => <g><rect x={w / 2 - 48} y="52" width="96" height="60" rx="8" fill="#0f172a" stroke="#7dd3fc" strokeWidth="3" /><rect x={w / 2 - 40} y="60" width="80" height="44" fill="#0e7490" /><path d={`M ${w / 2 - 32} 72 h 30 M ${w / 2 - 32} 82 h 46 M ${w / 2 - 32} 92 h 22`} stroke="#cffafe" strokeWidth="4" strokeLinecap="round" /><circle cx={w / 2 + 26} cy="72" r="5" fill="#fbbf24" /></g>,
  };
  const HEAD = 116; // how tall the picture at the top of a shelf place is
  const place = (p, i) => {
    const b = box(i), over = dnd.hover === p, z = dnd.zone(p);
    const own = ownPlaces[p] && ownPlaces[p][2], art = world[p] && !own ? world[p](b.w, b.h)
      : <g><rect width={b.w} height={b.h} fill="#1b2a4c" />
        {own ? <g>{[].concat(own).slice(0, 2).map((e, k, a) => <g key={k}>{pic(e, b.w / 2 + (k - (a.length - 1) / 2) * Math.min(76, b.w * 0.42), 74, Math.min(60, b.w * 0.42))}</g>)}</g> : patch[p] ? <svg width={b.w} height={HEAD}>{patch[p](b.w, HEAD)}<rect width={b.w} height={HEAD} fill={Art.fill.shade} opacity="0.5" /></svg>
          : food[p] ? <g><ellipse cx={b.w / 2} cy="88" rx={Math.min(92, b.w * 0.45)} ry="24" fill="#e2e8f0" /><ellipse cx={b.w / 2} cy="84" rx={Math.min(76, b.w * 0.37)} ry="17" fill="#b8c6da" />{food[p].map(([e, f]) => <g key={e}>{pic(e, b.w / 2 + (f - 0.5) * Math.min(150, b.w * 0.8), 72, 50)}</g>)}</g>
            : job[p] ? job[p](b.w) : null}
        <path d={`M 0 ${HEAD + 3} H ${b.w}`} stroke="#8fb4e8" strokeWidth="2" strokeOpacity="0.7" /></g>;
    return <g key={p} transform={`translate(${b.x} ${b.y})`}>
      <clipPath id={'psClip' + i}><rect width={b.w} height={b.h} rx="14" /></clipPath>
      <g clipPath={`url(#psClip${i})`} style={{ pointerEvents: 'none' }}>{art}</g>
      <rect width={b.w} height={b.h} rx="14" fill="none" stroke={over ? '#ffffff' : '#8fb4e8'} strokeWidth={over ? 4 : 2} style={{ pointerEvents: 'none' }} />
      <rect {...z} onClick={e => (dnd.picked ? z.onClick(e) : lumina.say(PLACES[p][1]))} width={b.w} height={b.h} fill="transparent" style={{ cursor: 'pointer' }} />
      <g style={{ pointerEvents: 'none' }}><rect x={stacked ? 12 : b.w / 2 - Math.max(46, PLACES[p][0].length * 5 + 9)} y="8" width={stacked ? 92 : 2 * Math.max(46, PLACES[p][0].length * 5 + 9)} height="26" rx="13" fill="#0f172a" opacity="0.8" /><text x={stacked ? 58 : b.w / 2} y="26" textAnchor="middle" fontSize="16" fontWeight="700" fill="#e2e8f0">{PLACES[p][0]}</text></g>
    </g>;
  };

  // ---- the pictures ----
  const TRAY = 392, gap = Math.min(110, (W - 60) / things.length);
  const spot = (t, i) => {
    const p = at(t);
    if (!p) return { x: W / 2 + (i - (things.length - 1) / 2) * gap, y: TRAY, s: 78 };
    const b = ZONES[p], here = dnd.inZone(p), k = Math.max(0, here.indexOf(t));
    if (stacked) return { x: b.x + 140 + (k % 6) * 96, y: b.y + (p === 'space' ? 78 : fits(t, 'high') ? 46 : 100), s: p === 'earth' && fits(t, 'high') ? 64 : 74 };
    const cols = b.w > 280 ? 3 : 2, x = b.x + b.w * ((k % cols) + 0.5) / cols, row = Math.floor(k / cols);
    if (world[p]) return { x, y: b.y + (['fly', 'swim', 'ocean'].includes(p) ? 92 : 170) + row * (['fly', 'swim', 'ocean'].includes(p) ? 86 : 68) + (p === 'fly' && k % 2 ? 26 : 0), s: b.w < 180 ? 62 : 72 };
    return { x, y: b.y + HEAD + 52 + row * 60, s: b.w < 180 ? 60 : 68 };
  };
  const moves = { fly: 'psFly', swim: 'psSwim', ocean: 'psSwim', walk: 'psWalk' };
  const picture = (t, i) => {
    const held = dnd.held === t, p = at(t), home = spot(t, i), q = dnd.pos(t, home), e = THINGS[t][0], can = p && moves[p] && fits(t, p);
    // In the air or the water an animal that cannot move that way comes down to the bottom and stays there.
    const drop = p && (p === 'fly' || p === 'swim' || p === 'ocean') && !fits(t, p) ? ZONES[p].y + ZONES[p].h - 40 - home.y : 0;
    return <g key={t} {...dnd.item(t)} aria-label={THINGS[t][1]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y + (held && dnd.dragging ? 0 : drop)}px)`, transition: dnd.dragging && held ? 'none' : 'transform .45s ease-out' }}>
      <circle r="42" fill="#fff" fillOpacity={held ? 0.18 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" />
      <g style={{ pointerEvents: 'none' }}><Art.Bounce play={landed.who === t ? landed.n : 0} kind="squash"><g className={can ? moves[p] : ''}>{pic(e, 0, 0, held && dnd.dragging ? 84 : home.s)}</g></Art.Bounce></g>
    </g>;
  };

  return (
    <Panel title={params.title || 'Picture Sort'} caption="Drag each picture to a place. Tap a picture or a place to hear its name.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`.psFall{animation:psFall 7s linear infinite}@keyframes psFall{from{transform:translateY(-20px)}to{transform:translateY(320px)}}
.psRise{animation:psRise 5s linear infinite}@keyframes psRise{to{transform:translateY(-250px);opacity:0}}
.psWave{animation:psWave 3s linear infinite}@keyframes psWave{to{transform:translateX(40px)}}
.psFly{animation:psFly 1.3s ease-in-out infinite alternate}@keyframes psFly{from{transform:translateY(6px) rotate(-3deg)}to{transform:translateY(-10px) rotate(4deg)}}
.psSwim{animation:psSwim 1.8s ease-in-out infinite alternate}@keyframes psSwim{from{transform:translateX(-9px)}to{transform:translateX(9px) rotate(3deg)}}
.psWalk{animation:psWalk .5s ease-in-out infinite alternate}@keyframes psWalk{from{transform:rotate(-2deg)}to{transform:translateY(-4px) rotate(2deg)}}`}</style>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {places.map(place)}
        <rect x="14" y={TRAY - 58} width={W - 28} height="122" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {things.map((t, i) => (dnd.held === t ? null : picture(t, i)))}
        {things.map((t, i) => (dnd.held === t ? picture(t, i) : null))}
      </svg>
    </Panel>
  );
}
