// Test bench (K science). Things wait on a tray. The child puts one on the bench, and the world tests it: a fan blows on it,
// a stream carries it, a hand pushes it, a magnet pulls, a tub floats it, a light shines on it, a block presses it, a finger
// rubs it, or it is switched on. What happens is what would really happen. Then the child sorts the thing by what it did.
// Any bin takes anything; the check is on where things end up, so a child who already knows may sort without testing.
// params.test: a key of TESTS. params.bins: 2 or 3 of that test's results. params.things: 3 to 5 keys of THINGS.
// params.bench false: no bench, the child sorts from what they learned. params.title: the Panel's title.
// params.say: the thing the spoken question is about; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, BENCH = params.bench !== false, TOP = BENCH ? 214 : 14, BINH = BENCH ? 126 : 200, TRAY = TOP + BINH + 60, H = TRAY + 62;
  // drawing, spoken name, what it does in each test (a word list; one test never shares a word with another)
  const THINGS = {
    feather: ['feather', 'feather', 'blows light-thing floats noshine nomagnet unpowered'], leaf: ['leaf', 'leaf', 'blows floats drifts noshine nomagnet'], paper: ['paper', 'sheet of paper', 'blows smooth noshine nomagnet unpowered'], balloon: ['balloon', 'balloon', 'blows drifts nomagnet'],
    rock: ['rock', 'rock', 'staysput sticksfast sinks hard rough noshine nomagnet'], brick: ['brick', 'brick', 'staysput sticksfast sinks hard rough noshine nomagnet'], pumpkin: ['pumpkin', 'pumpkin', 'staysput'],
    sailboat: ['sailboat', 'toy boat', 'blows drifts floats'], duck: ['ball', 'ball', 'rolls drifts floats blows'], log: ['log', 'log', 'staysput drifts floats hard rough noshine nomagnet'], anchor: ['key', 'key', 'sticksfast sinks'],
    wagon: ['wagon', 'wagon', 'rolls'], soccer: ['soccer-ball', 'soccer ball', 'rolls'], box: ['box', 'box', 'slides'], book: ['book', 'book', 'slides unpowered'], fridge: ['refrigerator', 'refrigerator', 'wontmove powered'], couch: ['couch', 'couch', 'wontmove soft'], car: ['car', 'toy car', 'rolls'], sled: ['sled', 'sled', 'slides'],
    nut: ['nut', 'steel nut', 'magnet sinks hard smooth shiny'], clip: ['paperclip', 'paper clip', 'magnet sinks'], spoon: ['spoon', 'metal spoon', 'magnet sinks shiny smooth hard unpowered'], sock: ['sock', 'sock', 'nomagnet noshine soft'], pencil: ['pencil', 'pencil', 'nomagnet floats unpowered noshine'], can: ['can', 'can', 'magnet'], ring: ['ring', 'gold ring', 'nomagnet'], brush: ['toothbrush', 'toothbrush', 'nomagnet'], rope: ['knot', 'rope', 'rough'],
    mirror: ['mirror', 'mirror', 'shiny smooth hard'], lid: ['lid', 'glass lid', 'shiny smooth hard'], apple: ['apple', 'apple', 'floats'], teddy: ['teddy-bear', 'teddy bear', 'noshine soft unpowered'],
    pillow: ['pillow', 'pillow', 'soft smooth'], sponge: ['sponge', 'foam', 'soft rough'], rug: ['rug', 'carpet', 'soft rough'], mat: ['mat', 'foam mat', 'soft smooth'], window: ['window', 'window glass', 'hard smooth'], door: ['door', 'painted door', 'hard smooth'],
    lamp: ['lamp', 'lamp', 'light powered'], flashlight: ['flashlight', 'flashlight', 'light powered'], bulb: ['light-bulb', 'light bulb', 'light powered'], toaster: ['toaster', 'toaster', 'heat powered'], tea: ['teacup', 'hot tea', 'heat'], soup: ['pot', 'hot soup', 'heat'], traffic: ['traffic-light', 'traffic light', 'light powered'],
    bell: ['bell', 'bell', 'sound unpowered'], drum: ['drum', 'drum', 'sound unpowered'], radio: ['radio', 'radio', 'sound powered'], trumpet: ['trumpet', 'trumpet', 'sound'], guitar: ['guitar', 'guitar', 'sound unpowered'],
    fire: ['fire', 'campfire', 'light heat sound'], candle: ['candle', 'candle', 'light heat'], sun: ['sun', 'sun', 'light heat'], tv: ['television', 'television', 'light sound powered'],
    fan: ['fan', 'fan', 'powered'], robot: ['robot', 'toy robot', 'powered'], broom: ['broom', 'broom', 'unpowered'], scissors: ['scissors', 'scissors', 'unpowered'], phone: ['phone', 'phone', 'powered'],
  };
  const TESTS = { wind: 'a fan that blows', stream: 'a stream of moving water', push: 'a hand that gives one push', magnet: 'a magnet hanging over the bench', tub: 'a tub of water', shine: 'a flashlight shining on the bench', press: 'a weight that presses down', rub: 'a finger that rubs across', give: 'a dark bench where a thing is switched on or played', power: 'a bench with a plug and a battery' };
  // bin: label, spoken name
  const BINS = { blows: ['Moves', 'moves'], staysput: ['Stays', 'stays'], drifts: ['Moves', 'moves'], sticksfast: ['Stays', 'stays'], rolls: ['Rolls', 'rolls'], slides: ['Slides', 'slides'], wontmove: ['Stays', 'stays'],
    magnet: ['Sticks', 'sticks to the magnet'], nomagnet: ['Does not stick', 'does not stick'], floats: ['Floats', 'floats'], sinks: ['Sinks', 'sinks'], shiny: ['Shines back', 'shines back'], noshine: ['No shine', 'no shine'],
    soft: ['Soft', 'soft'], hard: ['Hard', 'hard'], rough: ['Rough', 'rough'], smooth: ['Smooth', 'smooth'], light: ['Light', 'light'], heat: ['Heat', 'heat'], sound: ['Sound', 'sound'], powered: ['Needs power', 'needs power'], unpowered: ['No power', 'no power'] };
  const test = TESTS[params.test] ? params.test : 'wind';
  const asked = (Array.isArray(params.bins) ? params.bins : []).filter(b => BINS[b]).slice(0, 3), bins = asked.length >= 2 ? asked : ['blows', 'staysput'];
  const given = (Array.isArray(params.things) ? params.things : []).filter(t => THINGS[t]).slice(0, 5), things = given.length >= 2 ? given : ['feather', 'rock', 'leaf'];
  const does = (t, k) => THINGS[t][2].split(' ').includes(k);

  const svgRef = useRef(null);
  const [run, setRun] = useState(0);
  const BW = (W - 28) / bins.length, SPOT = { wind: 220, stream: 170, push: 270, magnet: 340, tub: 340, shine: 330, press: 340, rub: 340, give: 340, power: 340 }[test], FLOOR = 172;
  const ZONES = { ...(BENCH ? { bench: { x: 14, y: 14, w: W - 28, h: 188 } } : {}), ...Object.fromEntries(bins.map((b, i) => [b, { x: 14 + i * BW + 3, y: TOP, w: BW - 6, h: BINH }])) };
  const dnd = useDragDrop({ svgRef, zones: ZONES, reach: 10, onDrop: (t, z) => {
    if (z === 'bench') {
      things.forEach(o => { if (o !== t && dnd.at[o] === 'bench') dnd.move(o, null); });
      setRun(n => n + 1);
      if (test === 'wind') playSound('whoosh', { loud: 0.4 }); else if (test === 'stream' || test === 'tub') playSound('splash', { loud: 0.4 });
      else if (does(t, 'sound') && (test === 'give' || test === 'power')) { if (t === 'drum') playDrum('big'); else if (t === 'fire') [0, 130, 210, 420, 560, 640].forEach(d => setTimeout(() => playDrum('tap', { loud: 0.4 }), d)); else [0, 260, 520].forEach((d, k) => setTimeout(() => playNote(['C4', 'E4', 'G4'][k], { voice: t === 'trumpet' ? 'pipe' : 'bell' }), d)); }
      else playDrum('tap', { loud: 0.5 });
    } else if (z) playSound('pop', { loud: 0.35 });
  } });
  useEffect(() => { if (dnd.lifted) lumina.say(THINGS[dnd.lifted][1]); }, [dnd.lifted]);
  const at = t => (dnd.dragging && dnd.held === t ? null : dnd.at[t] || null), on = BENCH ? things.find(t => at(t) === 'bench') : null;

  // What the bench does to the thing on it: where it ends up, in the bench's own units, and the words for it.
  const outcome = t => {
    if (test === 'wind') return does(t, 'blows') ? { dx: 330, dy: -26, turn: 200, says: 'the wind blew it along' } : { says: 'the wind did not move it' };
    if (test === 'stream') return does(t, 'drifts') ? { dx: 380, dy: 0, says: 'the moving water carried it along' } : { dy: 24, says: 'the moving water did not move it' };
    if (test === 'push') return does(t, 'rolls') ? { dx: 320, turn: t === 'soccer' || t === 'duck' ? 540 : 0, says: 'one push and it rolled a long way' } : does(t, 'slides') ? { dx: 96, says: 'one push and it slid a little way' } : { says: 'one push did not move it' };
    if (test === 'magnet') return does(t, 'magnet') ? { dy: -34, says: 'it jumped up to the magnet' } : { says: 'the magnet did not pull it' };
    if (test === 'tub') return does(t, 'floats') ? { dy: -34, says: 'it floats on top of the water' } : { dy: 16, says: 'it sank to the bottom' };
    if (test === 'shine') return { says: does(t, 'shiny') ? 'the light bounced off it and made a bright spot on the wall' : 'no light bounced back from it' };
    if (test === 'press') return does(t, 'soft') ? { squash: 0.55, says: 'it squashed under the weight' } : { says: 'it did not squash under the weight' };
    if (test === 'rub') return { says: does(t, 'rough') ? 'the finger went bump, bump, bump' : 'the finger slid along easily' };
    if (test === 'give') return { says: ['light', 'heat', 'sound'].filter(k => does(t, k)).map(k => ({ light: 'it lights up the dark', heat: 'it melts the ice beside it', sound: 'it can be heard' })[k]).join(' and ') };
    return { says: does(t, 'powered') ? 'it came on when it got power' : 'the power changed nothing about it' };
  };
  const o = on ? outcome(on) : null;
  // Press and rub: how tall the thing on the bench is drawn, so it stands on the board and the press or the finger meets its top.
  const [tall, setTall] = useState({}), touch = test === 'press' || test === 'rub', size = tall[on] || { top: -39, foot: 39 };
  useEffect(() => {
    if (!on || !touch) return;
    const id = setInterval(() => { const im = svgRef.current && svgRef.current.querySelector('#' + on + ' image'), h = im ? Number(im.getAttribute('height')) : 0; if (h > 0) { const y = Number(im.getAttribute('y')); clearInterval(id); setTall(v => ({ ...v, [on]: { top: y, foot: y + h } })); } }, 40);
    return () => clearInterval(id);
  }, [on, run]);
  const TOPY = FLOOR - (size.foot - size.top) * (on && test === 'press' && does(on, 'soft') ? 0.55 : 1);
  const now = things.map(at).join();
  useEffect(() => {
    lumina.goal(things.every(t => at(t) && at(t) !== 'bench' && does(t, at(t))));
    lumina.scene({ ...(BENCH ? { bench: TESTS[test], onTheBench: on ? `the ${THINGS[on][1]}: ${o.says}` : 'nothing' } : {}), bins: bins.map(b => BINS[b][1]), things: things.map(t => (at(t) && at(t) !== 'bench' ? `the ${THINGS[t][1]} is in "${BINS[at(t)][1]}"` : at(t) ? `the ${THINGS[t][1]} is on the bench` : `the ${THINGS[t][1]} is on the tray`)) });
  }, [now]);
  useEffect(() => {
    const t = params.say;
    if (!t || !THINGS[t]) return;
    const right = bins.filter(b => does(t, b));
    if (right.length === 1) lumina.answer(BINS[right[0]][1], Array.isArray(params.wrong) ? params.wrong : [], bins.map(b => BINS[b][1]));
  }, []);

  const pic = (name, x, y, s, more) => <Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle" {...more}>⬜</Drawn>;
  // a horseshoe magnet with nothing hanging on it, ends down, their tips at (0, 0)
  const horseshoe = k => <g transform={`scale(${k})`}><path d="M -14 -4 V -20 A 14 14 0 0 1 14 -20 V -4" fill="none" stroke="#ef4444" strokeWidth="11" /><path d="M -14 -9 V 0 M 14 -9 V 0" stroke="#f1f5f9" strokeWidth="11" /></g>;
  const board = <g><rect x="14" y={FLOOR} width={W - 28} height="30" fill="#8a5226" /><rect x="14" y={FLOOR} width={W - 28} height="30" fill={Art.fill.shade} /><path d={`M 14 ${FLOOR} H ${W - 14}`} stroke="#f0b574" strokeWidth="3" /></g>;
  const dark = test === 'give' || test === 'shine';
  const lit = on && test === 'give' && does(on, 'light'), hot = on && test === 'give' && does(on, 'heat'), loud = on && (test === 'give' || test === 'power') && does(on, 'sound');
  const rig = {
    wind: () => <g>{board}{pic('fan', 74, 118, 120)}{(on ? [70, 100, 130] : []).map((y, k) => <path key={y + '-' + run} className="tbGust" d={`M 130 ${y} q 30 -12 60 0 t 60 0 t 60 0`} stroke="#dbeafe" strokeWidth="4" fill="none" strokeLinecap="round" style={{ animationDelay: `${k * 0.12}s` }} />)}</g>,
    stream: () => <g><rect x="14" y="112" width={W - 28} height="90" fill="#1577ad" /><path className="tbFlow" d={`M -60 114 ${'q 20 -10 40 0 t 40 0 '.repeat(11)}`} stroke="#bae6fd" strokeWidth="4" fill="none" />{[140, 162, 184].map((y, k) => <path key={y} className="tbFlow" d={`M ${-60 + k * 14} ${y} ${'m 0 0 h 34 m 46 0 '.repeat(11)}`} stroke="#8fd0ff" strokeOpacity="0.6" strokeWidth="3" />)}<path d="M 70 70 h 120 m -22 -14 l 22 14 l -22 14" stroke="#bae6fd" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>,
    push: () => <g>{board}<g key={run} className={on ? 'tbPush' : ''}><g transform="translate(290 0) scale(-1 1)"><Drawn thing="child-pushing" x={130} y={104} fontSize="140" textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g></g></g>,
    magnet: () => <g>{board}<path d={`M ${SPOT} 14 V 40`} stroke="#94a3b8" strokeWidth="5" /><g transform={`translate(${SPOT} 78)`}>{horseshoe(1.25)}</g></g>,
    tub: () => <g>{board}<path d="M 180 66 H 500 L 484 180 Q 482 190 470 190 H 210 Q 198 190 196 180 Z" fill="#dbeafe" fillOpacity="0.16" stroke="#dbeafe" strokeWidth="4" strokeLinejoin="round" /><path d="M 185 98 H 495 L 482 180 Q 481 187 470 187 H 210 Q 199 187 198 180 Z" fill="#1d8fd0" fillOpacity="0.75" /><path d="M 185 98 q 19 -8 39 0 t 39 0 t 39 0 t 39 0 t 39 0 t 39 0 t 39 0 t 38 0" stroke="#bae6fd" strokeWidth="4" fill="none" /></g>,
    shine: () => <g>{board}<g transform="rotate(16 90 74)">{pic('flashlight', 90, 74, 100, { transform: 'translate(180 0) scale(-1 1)' })}</g><path d={`M 138 84 L ${SPOT + 6} 84 L ${SPOT + 6} 158 Z`} fill="#fef3c7" opacity="0.35" />{on && does(on, 'shiny') && <g key={run} className="tbIn"><path d={`M ${SPOT} 120 L 566 34 L 612 72 Z`} fill="#fef9c3" opacity="0.6" /><ellipse cx="594" cy="54" rx="30" ry="26" fill="#fffbe0" /><Art.Glow x={594} y={54} r={60} color="#fef3c7" /></g>}</g>,
    press: () => <g>{board}<g key={run} className={on ? 'tbDown' : ''}><path d={`M ${SPOT} -60 V 34`} stroke="#94a3b8" strokeWidth="10" /><rect x={SPOT - 62} y="32" width="124" height="26" rx="6" fill="#64748b" stroke="#e2e8f0" strokeWidth="2" /><rect x={SPOT - 62} y="32" width="124" height="26" rx="6" fill={Art.fill.shade} /></g></g>,
    rub: () => <g>{board}{on && <g key={run} className={does(on, 'rough') ? 'tbBump' : 'tbSlide'}>{pic('hand-down', SPOT, TOPY - 34, 66)}</g>}{on && <g key={'t' + run} className="tbIn">{does(on, 'rough') ? [[-52, -8], [-60, 14], [-46, -26], [54, -10], [62, 12], [48, -28], [70, -8], [-70, -4]].map(([x, y]) => <path key={x} d={`M ${SPOT + x - 4} ${TOPY + y} l 5 -6 l 5 7 l -6 4 Z`} fill="#fbbf24" />) : [-58, 58].map(x => <path key={x} d={`M ${SPOT + x} ${TOPY - 24} l 4 11 l 11 4 l -11 4 l -4 11 l -4 -11 l -11 -4 l 11 -4 Z`} fill="#e0f2fe" />)}</g>}</g>,
    give: () => <g>{board}{lit && <g key={run} className="tbIn"><Art.Glow x={SPOT} y={100} r={190} color="#fef3c7" />{Array.from({ length: 10 }, (_, k) => <path key={k} d={`M ${SPOT + Math.cos(k * 0.628) * 62} ${104 + Math.sin(k * 0.628) * 62} L ${SPOT + Math.cos(k * 0.628) * 86} ${104 + Math.sin(k * 0.628) * 86}`} stroke="#fde68a" strokeWidth="5" strokeLinecap="round" />)}</g>}
      {bins.includes('heat') && <g transform="translate(500 146)"><ellipse cy="26" rx={hot ? 62 : 0} ry="8" fill="#7dd3fc" style={{ transition: 'all 1.2s' }} /><g style={{ transform: hot ? 'translateY(16px) scale(.45,.35)' : 'none', transition: 'transform 1.2s' }}>{pic('ice-cube', 0, 0, 58)}</g></g>}
      {hot && [-34, 0, 34].map(d => <path key={d} className="tbHeat" d={`M ${SPOT + 90 + d} 150 q 9 -14 0 -28 q -9 -14 0 -28`} stroke="#fb923c" strokeWidth="5" fill="none" strokeLinecap="round" />)}</g>,
    power: () => <g>{board}{pic('plug', 96, 112, 86)}{pic('battery', 582, 112, 82)}{on && does(on, 'powered') && <g key={run} className="tbIn"><Art.Glow x={SPOT} y={104} r={120} color="#fde68a" />{[-1, 1].map(s => <path key={s} d={`M ${SPOT + s * 74} 60 l ${s * -10} 22 h ${s * 14} l ${s * -12} 24`} stroke="#fde047" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />)}</g>}</g>,
  };
  // the little picture that says what a bin means, 0,0 in its middle
  const icon = b => ({
    blows: <g>{pic('wind', 0, 0, 54)}</g>, drifts: <path d="M -26 8 q 9 -8 18 0 t 18 0 t 18 0 M -20 -8 h 38 m -12 -9 l 12 9 l -12 9" stroke="#7dd3fc" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />,
    rolls: <g><circle r="17" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="3" /><path d="M 0 0 L 12 -10" stroke="#e0f2fe" strokeWidth="3" /><path d="M 24 -8 A 26 26 0 0 0 -6 -26 m 2 -7 l -3 8 l 8 3" stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" /></g>,
    slides: <g><rect x="-6" y="-16" width="30" height="28" fill="#d6a463" stroke="#fde68a" strokeWidth="2.5" /><path d="M -34 -8 h 18 M -38 2 h 22 M -32 12 h 16 M -34 18 H 34" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" /></g>,
    ...Object.fromEntries(['staysput', 'sticksfast', 'wontmove'].map(k => [k, <g key={k}><rect x="-16" y="-20" width="32" height="32" rx="4" fill="#64748b" stroke="#e2e8f0" strokeWidth="2.5" /><path d="M -32 16 H 32" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" /></g>])),
    magnet: <g><g transform="translate(0 8)">{horseshoe(0.8)}</g><rect x="-20" y="8" width="40" height="13" rx="3" fill="#94a3b8" stroke="#f1f5f9" strokeWidth="2" /></g>, nomagnet: <g><g transform="translate(0 -1)">{horseshoe(0.66)}</g><rect x="-20" y="12" width="40" height="11" rx="3" fill="#a86a30" stroke="#f0b574" strokeWidth="2" /></g>,
    floats: <g><path d="M -34 2 q 11 -8 22 0 t 23 0 t 23 0 V 20 H -34 Z" fill="#1d8fd0" /><circle cy="-6" r="11" fill="#fbbf24" stroke="#fef3c7" strokeWidth="2" /></g>, sinks: <g><path d="M -34 -14 q 11 -8 22 0 t 23 0 t 23 0 V 20 H -34 Z" fill="#1d8fd0" /><circle cy="10" r="10" fill="#fbbf24" stroke="#fef3c7" strokeWidth="2" /></g>,
    shiny: <g>{pic('mirror', 0, 0, 40)}<path d="M 20 -8 L 32 -15 M 22 2 H 36" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" /></g>, noshine: <g><circle r="17" fill="#334155" stroke="#94a3b8" strokeWidth="2.5" /></g>,
    soft: <g><path d="M -34 14 Q -34 -8 -14 -6 Q 0 10 14 -6 Q 34 -8 34 14 Z" fill="#f9a8d4" stroke="#fff1f7" strokeWidth="2.5" /><rect x="-13" y="-22" width="26" height="16" rx="3" fill="#94a3b8" stroke="#f1f5f9" strokeWidth="2" /></g>, hard: <g><rect x="-34" y="-4" width="68" height="20" rx="2" fill="#94a3b8" stroke="#f1f5f9" strokeWidth="2.5" /><rect x="-13" y="-22" width="26" height="16" rx="3" fill="#475569" stroke="#f1f5f9" strokeWidth="2" /></g>,
    rough: <path d="M -36 8 l 9 -18 l 9 18 l 9 -16 l 9 16 l 9 -20 l 9 20 l 9 -15 l 9 15" stroke="#fbbf24" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />, smooth: <path d="M -36 2 Q 0 -4 36 2" stroke="#fbbf24" strokeWidth="6" fill="none" strokeLinecap="round" />,
    light: <g><circle r="11" fill="#fde047" />{Array.from({ length: 8 }, (_, k) => <path key={k} d={`M ${Math.cos(k * 0.785) * 16} ${Math.sin(k * 0.785) * 16} L ${Math.cos(k * 0.785) * 24} ${Math.sin(k * 0.785) * 24}`} stroke="#fde047" strokeWidth="4" strokeLinecap="round" />)}</g>,
    heat: <g>{[-16, 0, 16].map(d => <path key={d} d={`M ${d} 20 q 9 -10 0 -20 q -9 -10 0 -20`} stroke="#fb923c" strokeWidth="6" fill="none" strokeLinecap="round" />)}</g>,
    sound: <g>{pic('ear', -16, 0, 40)}{[12, 22, 32].map(r => <path key={r} d={`M ${r - 4} ${-r * 0.55} Q ${r + 4} 0 ${r - 4} ${r * 0.55}`} stroke="#c4b5fd" strokeWidth="4" fill="none" strokeLinecap="round" />)}</g>,
    powered: <g>{pic('plug', -20, 0, 40)}{pic('battery', 22, 0, 36)}</g>, unpowered: <g>{pic('hand', 0, 0, 46)}</g>,
  })[b];

  const gap = Math.min(124, (W - 60) / things.length);
  const spot = (t, i) => {
    const p = at(t);
    if (!p) return { x: W / 2 + (i - (things.length - 1) / 2) * gap, y: TRAY, s: 76 };
    if (p === 'bench') return { x: SPOT, y: test === 'stream' ? 118 : test === 'tub' ? 140 : touch ? FLOOR - size.foot : FLOOR - 42, s: ['fridge', 'couch'].includes(t) ? 112 : 78 };
    const b = ZONES[p], here = dnd.inZone(p), k = Math.max(0, here.indexOf(t)), cols = bins.length === 2 ? 4 : 3, big = !BENCH;
    return { x: b.x + b.w * ((k % cols) + 0.5) / cols, y: b.y + (big ? 118 : 88) + Math.floor(k / cols) * 40, s: big ? 66 : bins.length === 2 ? 60 : 54 };
  };
  const thing = (t, i) => {
    const held = dnd.held === t, home = spot(t, i), q = dnd.pos(t, home), r = on === t ? outcome(t) : {};
    return <g key={t} {...dnd.item(t)} aria-label={THINGS[t][1]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)`, transition: held && dnd.dragging ? 'none' : 'transform .35s ease-out' }}>
      <g key={on === t ? 'run' + run : 'still'} className={on === t && (r.dx || r.dy) ? 'tbGo' : ''} style={{ '--dx': (r.dx || 0) + 'px', '--dy': (r.dy || 0) + 'px', '--turn': (r.turn || 0) + 'deg' }}>
        <circle r="42" fill="#fff" fillOpacity={held ? 0.18 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" />
        <g style={{ pointerEvents: 'none', transformBox: 'fill-box', transformOrigin: '50% 100%', transform: r.squash ? `scaleY(${r.squash})` : 'none', transition: 'transform .4s .35s' }}>{pic(THINGS[t][0], 0, 0, home.s, { lift: BENCH && dark && on === t })}</g>
      </g>
    </g>;
  };
  return (
    <Panel title={params.title || 'Test Bench'} caption={BENCH ? 'Put a thing on the bench to test it. Then drag it to a box.' : 'Drag each thing to a box. Tap a box to hear its name.'}>
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`.tbGo{animation:tbGo 1.1s .35s ease-out both}@keyframes tbGo{from{transform:none}to{transform:translate(var(--dx),var(--dy)) rotate(var(--turn))}}
.tbGust{animation:tbGust 1s ease-out both}@keyframes tbGust{from{transform:translateX(-30px);opacity:0}50%{opacity:1}to{transform:translateX(240px);opacity:.35}}
.tbFlow{animation:tbFlow 1.6s linear infinite}@keyframes tbFlow{to{transform:translateX(80px)}}
.tbPush{animation:tbPush .8s ease-out}@keyframes tbPush{40%{transform:translateX(34px)}}
.tbDown{animation:tbDown .5s .1s ease-in both}@keyframes tbDown{to{transform:translateY(${TOPY - 58}px)}}
.tbSlide{animation:tbSlide 1.2s ease-in-out both}@keyframes tbSlide{from{transform:translateX(-44px)}to{transform:translateX(40px)}}
.tbBump{animation:tbBump 1.2s linear both}@keyframes tbBump{0%{transform:translate(-44px,0)}15%{transform:translate(-32px,-12px)}30%{transform:translate(-20px,0)}45%{transform:translate(-8px,-13px)}60%{transform:translate(6px,0)}75%{transform:translate(20px,-12px)}100%{transform:translate(40px,0)}}
.tbHeat{animation:tbHeat 1s ease-in-out infinite alternate}@keyframes tbHeat{to{transform:translateY(-10px);opacity:.4}}
.tbRing{animation:tbRing 1.3s ease-out infinite}@keyframes tbRing{from{opacity:1}to{opacity:.25}}
.tbIn{animation:tbIn .5s .5s ease-out both}@keyframes tbIn{from{opacity:0}to{opacity:1}}`}</style>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {BENCH && <g><clipPath id="tbClip"><rect x="14" y="14" width={W - 28} height="188" rx="16" /></clipPath>
          <g clipPath="url(#tbClip)" style={{ pointerEvents: 'none' }}><rect x="14" y="14" width={W - 28} height="188" fill={dark ? '#141c38' : '#24477e'} /><rect x="14" y="14" width={W - 28} height="188" fill={Art.fill.shade} opacity="0.4" />{rig[test]()}
            {!on && !['stream', 'tub'].includes(test) && <ellipse cx={SPOT} cy={FLOOR + 2} rx="46" ry="10" fill="none" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="7 6" />}
            {loud && [44, 66, 88].map((r, k) => <circle key={r} className="tbRing" cx={SPOT} cy="100" r={r} fill="none" stroke="#c4b5fd" strokeWidth="4" style={{ animationDelay: `${k * 0.15}s` }} />)}</g>
          <rect x="14" y="14" width={W - 28} height="188" rx="16" fill="none" stroke={dnd.hover === 'bench' ? '#fff' : '#8fb4e8'} strokeWidth={dnd.hover === 'bench' ? 4 : 2} style={{ pointerEvents: 'none' }} /><rect {...dnd.zone('bench')} x="14" y="14" width={W - 28} height="188" fill="transparent" /></g>}
        {bins.map(b => { const z = ZONES[b], over = dnd.hover === b, p = dnd.zone(b); return <g key={b}>
          <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="14" fill="#1b2a4c" stroke={over ? '#fff' : '#8fb4e8'} strokeWidth={over ? 4 : 2} />
          <g style={{ pointerEvents: 'none' }}><g transform={`translate(${z.x + 52} ${z.y + 30})`}>{icon(b)}</g><text x={z.x + (BINS[b][0].length > 11 ? 106 : 98)} y={z.y + 36} fontSize={BINS[b][0].length > 11 ? 16 : 17} fontWeight="700" fill="#e2e8f0">{BINS[b][0]}</text><path d={`M ${z.x + 12} ${z.y + 56} H ${z.x + z.w - 12}`} stroke="#8fb4e8" strokeOpacity="0.5" strokeWidth="1.5" /></g>
          <rect {...p} onClick={e => (dnd.picked ? p.onClick(e) : lumina.say(BINS[b][1]))} x={z.x} y={z.y} width={z.w} height={z.h} rx="14" fill="transparent" style={{ cursor: 'pointer' }} /></g>; })}
        <rect x="14" y={TRAY - 50} width={W - 28} height="102" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {things.map((t, i) => (dnd.held === t ? null : thing(t, i)))}
        {things.map((t, i) => (dnd.held === t ? thing(t, i) : null))}
      </svg>
    </Panel>
  );
}
