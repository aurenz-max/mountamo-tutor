function Display({ params, lumina }) {
  // What is she thinking? A scene where a character acts and speaks with the face turned away or hidden. An empty
  // thought bubble floats above each character. The child taps a face (or a thing) in the tray, then a bubble, to show
  // what the character feels (or wants). The tutor reads any speech bubble.
  // params.scene: 'stomp' | 'door' | 'sofa' | 'cookie' | 'race'. params.options: the tray (feelings or things).
  // params.wants: [one key per bubble] (read by the goal only). params.ask: 'feel' | 'want'.
  // params.misread: the option a child picks from the words alone, or from what the character holds.
  // Nothing shows whether a bubble is right: the lesson's Check does that.
  const OPT = {
    happy: '😊', sad: '😢', angry: '😠', scared: '😨', worried: '😟',
    cookie: '🍪', ball: '⚽', book: '📖',
  };
  const scene = ['stomp', 'door', 'sofa', 'cookie', 'race'].includes(params.scene) ? params.scene : 'stomp';
  const options = (Array.isArray(params.options) && params.options.length ? params.options : ['happy', 'angry', 'scared']).filter(k => OPT[k]);
  const wants = Array.isArray(params.wants) && params.wants.length ? params.wants : ['angry'];
  const bubbles = scene === 'race' ? 2 : 1;
  const misread = OPT[params.misread] ? params.misread : null;

  const [inBubble, setInBubble] = useState(Array(bubbles).fill(null));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = k => { picked.current = k; setPick(k); };

  const goalMet = inBubble.every((k, i) => k === wants[i]);
  useEffect(() => {
    if (bubbles === 1) lumina.answer(wants[0], misread ? [{ says: misread, because: params.because ? String(params.because) : 'read it from the words alone' }] : [], options);
  }, []);
  const STORY = {
    stomp: 'a boy walks away from a knocked-down block tower toward a door, stamping, his back to us',
    door: 'a closed bedroom door; a voice behind it says: "Nobody wants to play with me."',
    sofa: 'a girl crouches behind the sofa, only the top of her head showing; a ghost is on the TV; she says: "I\'m not scared!"',
    cookie: 'a boy at the table holds a book and keeps looking back over his shoulder at the plate with one cookie left',
    race: 'two children at the end of a race: one holds a trophy up high; the other sits on the track holding a knee',
  };
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      story: STORY[scene],
      bubbles: inBubble.map((k, i) => `${bubbles > 1 ? (i ? 'right child' : 'left child') + "'s " : ''}thought bubble: ${k || 'empty'}`).join('; '),
      tray: options.join(', '),
    });
  }, [inBubble, goalMet]);

  const tapOpt = k => choose(picked.current === k ? null : k);
  const tapBubble = i => { const k = picked.current; if (!k) return; setInBubble(B => B.map((x, j) => (j === i ? k : x))); choose(null); };

  const W = 680, SY = 16, SH = 330, GROUND = SY + SH - 40;
  const TRAY_Y = SY + SH + 18, TRAY_H = 104, H = TRAY_Y + TRAY_H + 12;
  const back = (x, hair, shirt, k = 1) => <g>
    <rect x={x - 26 * k} y={GROUND - 120 * k} width={52 * k} height={66 * k} rx={14 * k} fill={shirt} />
    <rect x={x - 22 * k} y={GROUND - 58 * k} width={18 * k} height={58 * k} fill="#1e3a8a" />
    <rect x={x + 4 * k} y={GROUND - 58 * k} width={18 * k} height={58 * k} fill="#1e3a8a" />
    <circle cx={x} cy={GROUND - 142 * k} r={27 * k} fill="#fcd9b6" />
    <path d={`M${x - 28 * k} ${GROUND - 140 * k} a${28 * k} ${30 * k} 0 0 1 ${56 * k} 0 v${10 * k} h${-56 * k} z`} fill={hair} />
  </g>;
  const bubbleAt = scene === 'race' ? [[100, SY + 70], [440, SY + 70]] : scene === 'door' ? [[420, SY + 74]] : scene === 'sofa' ? [[420, SY + 70]] : [[scene === 'cookie' ? 300 : 430, SY + 70]];
  const say = (x, y, text) => <g>
    <rect x={x} y={y} width={text.length * 9.6 + 24} height="40" rx="14" fill="#f8fafc" />
    <text x={x + 12} y={y + 21} dominantBaseline="central" fontSize="17" fill="#0f172a">{text}</text>
  </g>;
  const art = () => {
    if (scene === 'stomp') return <g>
      <rect x="560" y={GROUND - 190} width="80" height="190" fill="#92400e" stroke="#451a03" strokeWidth="3" />
      {[[120, 0], [150, 0], [135, -26], [92, 0]].map(([x, dy], i) => <text key={i} x={x} y={GROUND - 12 + dy} fontSize="30" textAnchor="middle" transform={i === 3 ? `rotate(30 ${x} ${GROUND})` : undefined}>🧱</text>)}
      {back(440, '#78350f', '#16a34a')}
      {[0, 1, 2].map(i => <path key={i} d={`M${390 - i * 16} ${GROUND - 4} l-14 -6`} stroke="#e2e8f0" strokeWidth="3" />)}
      <text x="470" y={GROUND - 6} fontSize="22">💢</text>
    </g>;
    if (scene === 'door') return <g>
      <rect x="250" y={GROUND - 230} width="150" height="230" fill="#92400e" stroke="#451a03" strokeWidth="3" />
      <circle cx="380" cy={GROUND - 110} r="7" fill="#fbbf24" />
      {say(60, SY + 40, 'Nobody wants to play with me.')}
      <path d="M240 96 l14 14" stroke="#f8fafc" strokeWidth="3" />
    </g>;
    if (scene === 'sofa') return <g>
      <rect x="40" y={GROUND - 120} width="130" height="110" rx="8" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
      <text x="105" y={GROUND - 64} textAnchor="middle" dominantBaseline="central" fontSize="54">👻</text>
      <circle cx="420" cy={GROUND - 118} r="26" fill="#78350f" />
      <rect x="400" y={GROUND - 104} width="10" height="14" rx="5" fill="#fcd9b6" /><rect x="432" y={GROUND - 104} width="10" height="14" rx="5" fill="#fcd9b6" />
      <rect x="300" y={GROUND - 100} width="250" height="100" rx="20" fill="#7c3aed" stroke="#4c1d95" strokeWidth="3" />
      <rect x="290" y={GROUND - 70} width="270" height="40" rx="14" fill="#6d28d9" />
      {say(470, SY + 150, "I'm not scared!")}
    </g>;
    if (scene === 'cookie') return <g>
      <rect x="120" y={GROUND - 90} width="440" height="16" fill="#a16207" />
      <rect x="140" y={GROUND - 74} width="12" height="74" fill="#713f12" /><rect x="528" y={GROUND - 74} width="12" height="74" fill="#713f12" />
      <ellipse cx="470" cy={GROUND - 96} rx="46" ry="10" fill="#e2e8f0" />
      <text x="470" y={GROUND - 112} textAnchor="middle" fontSize="34">🍪</text>
      {back(300, '#a16207', '#dc2626')}
      <text x="250" y={GROUND - 92} textAnchor="middle" fontSize="34">📖</text>
      <path d="M330 168 q40 -30 90 0" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="6 5" fill="none" />
      <path d="M414 160 l8 9 l-12 3" stroke="#e2e8f0" strokeWidth="3" fill="none" />
    </g>;
    return <g>
      <path d={`M40 ${GROUND - 10} h600`} stroke="#f8fafc" strokeWidth="4" strokeDasharray="20 14" />
      {back(200, '#78350f', '#2563eb')}
      <text x="258" y={GROUND - 158} textAnchor="middle" fontSize="40">🏆</text>
      <path d="M176 196 l-20 -30 M224 196 l20 -30" stroke="#fcd9b6" strokeWidth="9" strokeLinecap="round" />
      <g transform={`rotate(-78 470 ${GROUND - 4})`}>{back(470, '#a16207', '#ea580c', 0.8)}</g>
      <text x="420" y={GROUND - 16} fontSize="24">🩹</text>
    </g>;
  };

  const optX = j => W / 2 + (j - (options.length - 1) / 2) * 104;
  return (
    <Panel title="What Are They Thinking?" caption="Tap a face or a thing, then a thought bubble.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="20" y={SY} width={W - 40} height={SH} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <rect x="22" y={GROUND} width={W - 44} height={SY + SH - GROUND - 2} fill="#334155" />
        {art()}
        {bubbleAt.map(([x, y], i) => <g key={i} onClick={() => tapBubble(i)}>
          <ellipse style={{ cursor: 'pointer' }} id={'bubble-' + i} cx={x} cy={y} rx="58" ry="44" fill="#f8fafc" fillOpacity="0.12" stroke="#f8fafc" strokeWidth="2.5" strokeDasharray="7 5" />
          <circle cx={x - 22} cy={y + 56} r="8" fill="none" stroke="#f8fafc" strokeWidth="2" />
          <circle cx={x - 34} cy={y + 72} r="5" fill="none" stroke="#f8fafc" strokeWidth="2" />
          {inBubble[i] && <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="50" style={{ pointerEvents: 'none' }}>{OPT[inBubble[i]]}</text>}
        </g>)}
        <rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {options.map((k, j) => {
          const on = pick === k;
          return <g key={k} onClick={() => tapOpt(k)}>
            <rect style={{ cursor: 'pointer' }} id={'opt-' + k} x={optX(j) - 40} y={TRAY_Y + 12} width="80" height="80" rx="14" fill={on ? '#334155' : '#0f172a'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
            <text x={optX(j)} y={TRAY_Y + 52} textAnchor="middle" dominantBaseline="central" fontSize="48" style={{ pointerEvents: 'none' }}>{OPT[k]}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
