function Display({ params, lumina }) {
  // The rhyme house: a picture word stands at the door of a house. Picture cards wait in a tray: some rhyme with the
  // door word, some only start the same way or go with it in meaning. The child taps a card, then the house, to move it
  // in (tap a card in the house to send it back). The child may instead just say any word that rhymes.
  // params.word: the door word. params.cards: the tray's words. params.rhymes: which of them rhyme with the door word.
  // params.labels: false hides the words under the pictures (the child goes by the sound of the name alone).
  // Nothing shows whether a card rhymes: the lesson's Check does that.
  const PIC = {
    cat: '🐱', hat: '🎩', bat: '🦇', rat: '🐀', can: '🥫', dog: '🐶', sun: '☀️', bun: '🍞', run: '🏃', sock: '🧦',
    star: '⭐', frog: '🐸', log: '🪵', hog: '🐗', door: '🚪', duck: '🦆', pan: '🍳', fan: '🪭', van: '🚐', man: '👨',
    pie: '🥧', pot: '🍲', jet: '✈️', net: '🥅', vet: '🩺', wet: '💧', jar: '🫙', fox: '🦊', box: '📦', car: '🚗',
  };
  const word = PIC[params.word] ? params.word : 'cat';
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : ['hat', 'can', 'bat', 'dog']).filter(c => PIC[c]).slice(0, 6);
  const rhymes = new Set(Array.isArray(params.rhymes) ? params.rhymes : ['hat', 'bat']);
  const labels = params.labels !== false;

  const [inHouse, setInHouse] = useState([]);
  const [pick, setPick] = useState(null);

  const goalMet = cards.every(c => rhymes.has(c) === inHouse.includes(c));
  useEffect(() => {
    lumina.answer({ any: 'rhymes', with: word }, misrules);
  }, []);
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      doorWord: word,
      inTheHouse: inHouse.join(', ') || 'nothing',
      inTheTray: cards.filter(c => !inHouse.includes(c)).join(', ') || 'nothing',
      wordsUnderPictures: labels ? 'shown' : 'hidden',
    });
  }, [inHouse, goalMet]);
  // The wrong answers a child holding a wrong idea of rhyme says: a tray word that only starts like the door word, and
  // one that goes with it in meaning.
  const misrules = [
    ...cards.filter(c => !rhymes.has(c) && c[0] === word[0]).slice(0, 1).map(c => ({ says: c, because: `starts like ${word} but does not end the same` })),
    ...cards.filter(c => !rhymes.has(c) && c[0] !== word[0]).slice(0, 1).map(c => ({ says: c, because: `goes with ${word} in meaning, but does not sound the same at the end` })),
  ];

  // The picked card lives in a ref as well, so a tap on the house right after a tap on a card sees it before React
  // re-renders.
  const picked = useRef(null);
  const choose = c => { picked.current = c; setPick(c); };
  const tapCard = c => {
    if (inHouse.includes(c)) { setInHouse(H => H.filter(x => x !== c)); choose(null); return; }
    choose(picked.current === c ? null : c);
  };
  const tapHouse = () => {
    const c = picked.current;
    if (c) { setInHouse(H => (H.includes(c) ? H : [...H, c])); choose(null); }
  };

  const W = 680;
  const CW = 100, CH = labels ? 112 : 96;
  const DOOR_X = 40, DOOR_Y = 24;
  const HX = 230, HY = 24, HW = 410, HH = 330;
  const TRAY_Y = HY + HH + 30, TRAY_H = CH + 28;
  const H = TRAY_Y + TRAY_H + 14;
  const tray = cards.filter(c => !inHouse.includes(c));
  const trayX = j => W / 2 + (j - (tray.length - 1) / 2) * (CW + 10);
  const houseX = j => HX + 30 + (j % 3) * (CW + 22) + CW / 2;
  const houseY = j => HY + 92 + Math.floor(j / 3) * (CH - 4) + (CH - 12) / 2;

  // A word whose emoji shows something else takes its drawing by name: an empty pan, a round bun.
  const THING = { pan: 'pan', bun: 'bun' };
  const picture = (c, x, y, s) => <Drawn lift thing={THING[c]} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s} style={{ pointerEvents: 'none' }}>{PIC[c]}</Drawn>;
  const card = (c, x, y, w, h) => {
    const on = pick === c;
    return <g key={c} onClick={e => { e.stopPropagation(); tapCard(c); }} style={{ cursor: 'pointer' }}>
      <rect id={'pic-' + c} x={x - w / 2} y={y - h / 2} width={w} height={h} rx="12" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
      {picture(c, x, labels ? y - 14 : y, 52)}
      {labels && <text x={x} y={y + 36} textAnchor="middle" fontSize="18" fill="#e2e8f0" style={{ pointerEvents: 'none' }}>{c}</text>}
    </g>;
  };

  return (
    <Panel title="The Rhyme House" caption="Tap a picture, then the house to move it in. Tap a picture in the house to send it back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={HY + HH - 26} sun={false} decor={false} life={false} />
        <g>
          <rect x={DOOR_X} y={DOOR_Y + 40} width="150" height="170" rx="16" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
          {picture(word, DOOR_X + 75, DOOR_Y + 106, 90)}
          <text x={DOOR_X + 75} y={DOOR_Y + 186} textAnchor="middle" fontSize="24" fill="#f8fafc" fontWeight="600">{word}</text>
        </g>
        <g onClick={tapHouse} style={{ cursor: pick ? 'pointer' : 'default' }}>
          <path d={`M${HX - 10} ${HY + 70} L${HX + HW / 2} ${HY} L${HX + HW + 10} ${HY + 70} Z`} fill="#7c2d12" stroke="#fdba74" strokeWidth="2.5" strokeLinejoin="round" />
          {/* rows of roof tiles, then board walls */}
          <g style={{ pointerEvents: 'none' }}>{[1, 2, 3, 4].map(r => { const w = (HW + 20) * r / 5, y = HY + 14 * r, n = 3 * r + 1; return <path key={r} d={`M ${HX + HW / 2 - w / 2} ${y} H ${HX + HW / 2 + w / 2} ${Array.from({ length: n }, (_, k) => `M ${HX + HW / 2 - w / 2 + (k + 0.5) * w / n} ${y} v 14`).join(' ')}`} stroke="#c2622d" strokeWidth="2" fill="none" />; })}<path d={`M${HX - 10} ${HY + 70} L${HX + HW / 2} ${HY} L${HX + HW + 10} ${HY + 70} Z`} fill={Art.fill.shade} />
          <Art.Shadow x={HX + HW / 2} y={HY + HH + 2} w={HW} /></g>
          <rect x={HX} y={HY + 70} width={HW} height={HH - 70} rx="4" fill="#8a5a2b" stroke="#fdba74" strokeWidth="2.5" />
          <g style={{ pointerEvents: 'none' }}><path d={Array.from({ length: 12 }, (_, k) => `M ${HX + 2} ${HY + 90 + k * 20} H ${HX + HW - 2}`).join(' ')} stroke="#5b3a18" strokeWidth="2" /><rect x={HX} y={HY + 70} width={HW} height={HH - 70} rx="4" fill={Art.fill.shade} /></g>
          <rect id="house" x={HX + 14} y={HY + 82} width={HW - 28} height={HH - 94} rx="10" fill="#0f172a" stroke="#fdba74" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="6 5" />
          <circle cx={HX + HW / 2} cy={HY + 41} r="25" fill="#0f172a" stroke="#fdba74" strokeWidth="2" style={{ pointerEvents: 'none' }} />{picture(word, HX + HW / 2, HY + 40, 30)}
        </g>
        {inHouse.map((c, j) => card(c, houseX(j), houseY(j), CW, CH - 12))}
        <rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {tray.map((c, j) => card(c, trayX(j), TRAY_Y + TRAY_H / 2, CW, CH))}
      </svg>
    </Panel>
  );
}
