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
  // arms: 'down' beside the body, 'book' with one hand out to a book on the left, or 'none' when the scene draws them.
  const back = (x, hair, shirt, k = 1, arms = 'down') => <g>
    <ellipse cx={x} cy={GROUND + 1} rx={34 * k} ry={5 * k} fill="#020617" opacity="0.45" />
    {[-1, 1].map(s => <g key={s}>
      <path d={`M ${x + s * 12 * k} ${GROUND - 60 * k} V ${GROUND - 6 * k}`} stroke="#33538f" strokeWidth={17 * k} /><path d={`M ${x + s * 12 * k - 5 * k} ${GROUND - 56 * k} V ${GROUND - 8 * k}`} stroke="#86a8ea" strokeOpacity="0.7" strokeWidth="1.5" />
      <path d={`M ${x + s * 13 * k - 10 * k} ${GROUND} v ${-4 * k} q 0 ${-7 * k} ${10 * k} ${-7 * k} q ${10 * k} 0 ${10 * k} ${7 * k} v ${4 * k} z`} fill="#dbe3f0" stroke="#fff" strokeWidth="1" />
      {(arms === 'down' || (arms === 'book' && s > 0)) && <g><path d={`M ${x + s * 24 * k} ${GROUND - 110 * k} Q ${x + s * 35 * k} ${GROUND - 88 * k} ${x + s * 31 * k} ${GROUND - 66 * k}`} fill="none" stroke={shirt} strokeWidth={12 * k} strokeLinecap="round" /><circle cx={x + s * 31 * k} cy={GROUND - 60 * k} r={6 * k} fill="#f0b98d" /></g>}
    </g>)}
    {arms === 'book' && <g><path d={`M ${x - 22 * k} ${GROUND - 108 * k} L ${x - 40 * k} ${GROUND - 94 * k}`} stroke={shirt} strokeWidth={12 * k} strokeLinecap="round" /><circle cx={x - 43 * k} cy={GROUND - 92 * k} r={6 * k} fill="#f0b98d" /></g>}
    <path d={`M ${x} ${GROUND - 124 * k} v ${8 * k}`} stroke="#e0a477" strokeWidth={14 * k} />
    <rect x={x - 26 * k} y={GROUND - 120 * k} width={52 * k} height={66 * k} rx={14 * k} fill={shirt} /><rect x={x - 26 * k} y={GROUND - 120 * k} width={52 * k} height={66 * k} rx={14 * k} fill={Art.fill.shade} stroke={Art.line(shirt)} strokeWidth="1.6" />
    {[-1, 1].map(s => <circle key={'e' + s} cx={x + s * 27 * k} cy={GROUND - 138 * k} r={5 * k} fill="#f0b98d" />)}
    <circle cx={x} cy={GROUND - 142 * k} r={27 * k} fill="#f0b98d" />
    <path d={`M${x - 28 * k} ${GROUND - 140 * k} a${28 * k} ${30 * k} 0 0 1 ${56 * k} 0 q 0 ${14 * k} ${-9 * k} ${20 * k} q ${-19 * k} ${6 * k} ${-38 * k} 0 q ${-9 * k} ${-6 * k} ${-9 * k} ${-20 * k} z`} fill={hair} /><path d={`M${x - 28 * k} ${GROUND - 140 * k} a${28 * k} ${30 * k} 0 0 1 ${56 * k} 0 q 0 ${14 * k} ${-9 * k} ${20 * k} q ${-19 * k} ${6 * k} ${-38 * k} 0 q ${-9 * k} ${-6 * k} ${-9 * k} ${-20 * k} z`} fill={Art.fill.sheen} opacity="0.5" stroke={Art.line(hair)} strokeWidth="1.2" />
    {[-12, 0, 12].map(q => <path key={q} d={`M ${x + q * 0.4 * k} ${GROUND - 168 * k} Q ${x + q * 1.5 * k} ${GROUND - 144 * k} ${x + q * 1.1 * k} ${GROUND - 121 * k}`} fill="none" stroke={Art.line(hair)} strokeOpacity="0.45" strokeWidth="1.2" />)}
  </g>;
  const bubbleAt = scene === 'race' ? [[100, SY + 70], [440, SY + 70]] : scene === 'door' ? [[420, SY + 74]] : scene === 'sofa' ? [[420, SY + 70]] : [[scene === 'cookie' ? 300 : 430, SY + 70]];
  const say = (x, y, text) => <g>
    <rect x={x} y={y} width={text.length * 9.6 + 24} height="40" rx="14" fill="#1a2744" stroke="#cbd9f5" strokeWidth="2" />
    <text x={x + 12} y={y + 21} dominantBaseline="central" fontSize="17" fill="#f1f5f9">{text}</text>
  </g>;
  const doorArt = (x, y, w, h, kx) => <g><rect x={x - 8} y={y - 8} width={w + 16} height={h + 8} rx="3" fill="#22365e" stroke="#8fb4e8" strokeWidth="1.5" /><rect x={x} y={y} width={w} height={h} rx="2" fill="#8a4d24" /><rect x={x} y={y} width={w} height={h} rx="2" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="1.8" />{[0.07, 0.54].map(f => <rect key={f} x={x + w * 0.16} y={y + h * f} width={w * 0.68} height={h * 0.38} rx="3" fill="none" stroke="#5e3214" strokeWidth="3" />)}<circle cx={kx} cy={GROUND - 105} r="6.5" fill={Art.fill.gold} stroke="#ffe59a" strokeWidth="1.2" /></g>;
  const art = () => {
    if (scene === 'stomp') return <g>
      {doorArt(560, GROUND - 190, 80, 190, 574)}
      {[[120, 0], [150, 0], [135, -26], [92, 0]].map(([x, dy], i) => <Drawn key={i} x={x} y={GROUND - 12 + dy} lift fontSize="36" textAnchor="middle" transform={i === 3 ? `rotate(30 ${x} ${GROUND})` : undefined}>🧱</Drawn>)}
      {back(440, '#78350f', '#16a34a')}
      {[0, 1, 2].map(i => <path key={i} d={`M${390 - i * 16} ${GROUND - 4} l-14 -6`} stroke="#e2e8f0" strokeWidth="3" />)}
      <path d={`M 480 ${GROUND - 24} l 9 -7 M 484 ${GROUND - 14} h 12 M 480 ${GROUND - 4} l 9 5`} stroke="#ff9a8a" strokeWidth="3" strokeLinecap="round" />
    </g>;
    if (scene === 'door') return <g>
      {doorArt(250, GROUND - 230, 150, 230, 380)}
      {say(60, SY + 40, 'Nobody wants to play with me.')}
      <path d="M240 96 l14 14" stroke="#cbd9f5" strokeWidth="3" />
    </g>;
    if (scene === 'sofa') return <g>
      <rect x="40" y={GROUND - 120} width="130" height="110" rx="8" fill="#2a3850" /><rect x="40" y={GROUND - 120} width="130" height="110" rx="8" fill={Art.fill.shade} stroke="#c9d7ee" strokeWidth="2" /><rect x="50" y={GROUND - 111} width="110" height="84" rx="5" fill="#123a5e" stroke="#7fb8e8" strokeWidth="1.5" /><path d={`M 62 ${GROUND - 10} v 10 M 148 ${GROUND - 10} v 10`} stroke="#8fa3c4" strokeWidth="7" /><circle cx="150" cy={GROUND - 18} r="3" fill="#ff9a8a" />
      {/* a ghost on the screen */}
      <ellipse cx="105" cy={GROUND - 68} rx="48" ry="38" fill={Art.fill.glow} opacity="0.35" /><path d={`M 82 ${GROUND - 38} V ${GROUND - 74} a 23 25 0 0 1 46 0 v 36 l -8 -7 l -7.5 7 l -7.5 -7 l -7.5 7 l -7.5 -7 z`} fill="#eef2fa" stroke="#fff" strokeWidth="1.5" /><ellipse cx="97" cy={GROUND - 76} rx="4" ry="5.5" fill="#16223a" /><ellipse cx="113" cy={GROUND - 76} rx="4" ry="5.5" fill="#16223a" /><ellipse cx="105" cy={GROUND - 61} rx="5" ry="6.5" fill="#16223a" />
      <circle cx="420" cy={GROUND - 118} r="26" fill="#78350f" /><circle cx="420" cy={GROUND - 118} r="26" fill={Art.fill.sheen} opacity="0.5" stroke="#d09a63" strokeWidth="1.2" />{[-9, 0, 9].map(q => <path key={q} d={`M ${420 + q * 0.4} ${GROUND - 143} Q ${420 + q * 1.8} ${GROUND - 125} ${420 + q * 1.7} ${GROUND - 104}`} fill="none" stroke="#d09a63" strokeOpacity="0.55" strokeWidth="1.3" />)}
      {[290, 516].map(ax => <g key={ax}><rect x={ax} y={GROUND - 78} width="44" height="70" rx="16" fill="#6d28d9" /><rect x={ax} y={GROUND - 78} width="44" height="70" rx="16" fill={Art.fill.shade} stroke="#c4a5ff" strokeWidth="1.8" /></g>)}
      <rect x="312" y={GROUND - 102} width="226" height="78" rx="18" fill="#7c3aed" /><rect x="312" y={GROUND - 102} width="226" height="78" rx="18" fill={Art.fill.shade} stroke="#c4a5ff" strokeWidth="1.8" /><path d={`M 425 ${GROUND - 98} v 56`} stroke="#4c1d95" strokeWidth="2.5" />
      {[330, 425].map(ax => <g key={'c' + ax}><rect x={ax} y={GROUND - 46} width="94" height="30" rx="10" fill="#8b5cf6" /><rect x={ax} y={GROUND - 46} width="94" height="30" rx="10" fill={Art.fill.shade} stroke="#d3bcff" strokeWidth="1.5" /></g>)}
      <rect x="322" y={GROUND - 17} width="206" height="10" rx="4" fill="#5b21b6" />{[306, 532].map(ax => <rect key={'l' + ax} x={ax} y={GROUND - 9} width="12" height="10" rx="2" fill={Art.fill.wood} />)}
      {[400, 432].map(ax => <rect key={'f' + ax} x={ax} y={GROUND - 110} width="10" height="16" rx="5" fill="#f0b98d" stroke="#ffdcbc" strokeWidth="1" />)}
      {say(470, SY + 150, "I'm not scared!")}
    </g>;
    if (scene === 'cookie') return <g>
      {[140, 528].map(tx => <rect key={tx} x={tx} y={GROUND - 76} width="13" height="76" rx="2" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1.2" />)}
      <rect x="120" y={GROUND - 90} width="440" height="16" rx="3" fill="#a56a35" /><rect x="120" y={GROUND - 90} width="440" height="16" rx="3" fill={Art.fill.shade} stroke="#ffcf96" strokeWidth="1.8" />
      <ellipse cx="470" cy={GROUND - 94} rx="46" ry="9" fill="#dfe7f4" stroke="#fff" strokeWidth="1.5" /><ellipse cx="470" cy={GROUND - 95} rx="29" ry="5" fill="#b9c6dc" />
      <Drawn x="470" y={GROUND - 101} textAnchor="middle" lift fontSize="38">🍪</Drawn>
      {back(300, '#a16207', '#dc2626', 1, 'book')}
      <Drawn x="238" y={GROUND - 92} textAnchor="middle" lift fontSize="42">📖</Drawn>
      <path d="M330 168 q40 -30 90 0" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="6 5" fill="none" />
      <path d="M414 160 l8 9 l-12 3" stroke="#e2e8f0" strokeWidth="3" fill="none" />
    </g>;
    return <g>
      <path d={`M40 ${GROUND - 10} h600`} stroke="#f8fafc" strokeWidth="4" strokeDasharray="20 14" />
      {back(200, '#78350f', '#2563eb', 1, 'none')}
      <path d="M179 197 L 157 166 M221 197 L 243 166" stroke="#2563eb" strokeWidth="12" strokeLinecap="round" /><circle cx="154" cy="161" r="6.5" fill="#f0b98d" /><circle cx="246" cy="161" r="6.5" fill="#f0b98d" />
      <Drawn x="256" y={GROUND - 158} textAnchor="middle" lift fontSize="46">🏆</Drawn>
      <g transform={`rotate(-78 470 ${GROUND - 4})`}>{back(470, '#a16207', '#ea580c', 0.8)}</g>
      <Drawn x="420" y={GROUND - 16} fontSize="28">🩹</Drawn>
    </g>;
  };

  const optX = j => W / 2 + (j - (options.length - 1) / 2) * 104;
  return (
    <Panel title="What Are They Thinking?" caption="Tap a face or a thing, then a thought bubble.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="20" y={SY} width={W - 40} height={SH} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <g transform={`translate(20 ${SY})`}><Art.Scene w={W - 40} h={SH} place={scene === 'race' ? 'park' : 'room'} time="day" ground={GROUND - SY - 34} sun={false} clouds={0} life={false} decor={false} window={false} /></g>
        {scene === 'race' && <path d={`M 20 ${GROUND - 22} H 660 V ${GROUND + 16} H 20 Z`} fill="#7c3325" stroke="#f0a58c" strokeWidth="1.5" />}
        {art()}
        {bubbleAt.map(([x, y], i) => <g key={i} onClick={() => tapBubble(i)}>
          <ellipse style={{ cursor: 'pointer' }} id={'bubble-' + i} cx={x} cy={y} rx="58" ry="44" fill="#1c2b4d" stroke="#f8fafc" strokeWidth="2.5" strokeDasharray="7 5" />
          <circle cx={x - 22} cy={y + 56} r="8" fill="#1c2b4d" stroke="#f8fafc" strokeWidth="2" />
          <circle cx={x - 34} cy={y + 72} r="5" fill="#1c2b4d" stroke="#f8fafc" strokeWidth="2" />
          {inBubble[i] && <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="62" style={{ pointerEvents: 'none' }}>{OPT[inBubble[i]]}</Drawn>}
        </g>)}
        <rect x="20" y={TRAY_Y} width={W - 40} height={TRAY_H} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {options.map((k, j) => {
          const on = pick === k;
          return <g key={k} onClick={() => tapOpt(k)}>
            <rect style={{ cursor: 'pointer' }} id={'opt-' + k} x={optX(j) - 40} y={TRAY_Y + 12} width="80" height="80" rx="14" fill={on ? '#334155' : '#0f172a'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
            <Drawn lift x={optX(j)} y={TRAY_Y + 52} textAnchor="middle" dominantBaseline="central" fontSize="60" style={{ pointerEvents: 'none' }}>{OPT[k]}</Drawn>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
