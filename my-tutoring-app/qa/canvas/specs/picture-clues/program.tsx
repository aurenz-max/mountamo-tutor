function Display({ params, lumina }) {
  // One story picture, a question, a clue board and an answer row. The child taps the parts of the picture that
  // answer the question (each pins to the board), then taps the answer. Nothing says which parts are clues.
  // params.setting: 'park' | 'room'. params.question: the question in words (the lesson's ask says it too).
  // params.parts: [{ id, pic, name, x, y, size, rot, body (colour of a drawn body under a face), frame, glow, label, clue }]
  //   hair: a head seen from behind, drawn as a circle of that colour (pic may be empty). splat: a spill under the part.
  //   clue is never drawn or put in the scene.
  // params.options: [{ id, pic, name }] the answer row. params.answer: the keyed option id. params.lure: the option a
  //   child picks from the wrong part of the picture. params.lureWhy: that wrong rule in a few words.
  // Each named child has a face of their own; the answer row stays one child, so only the feeling differs there.
  const KIDS = { Mia: { art: 'girl-medium', skin: '#f58e40' }, Sam: { art: 'boy-light', skin: '#ffa468' }, Ben: { art: 'boy-medium-dark', skin: '#c9683a' } };
  const FEEL = { '😀': 'happy-', '😄': 'laughing-', '😢': 'sad-', '😞': 'disappointed-', '😠': 'angry-', '😨': 'scared-', '😮': 'surprised-', '😟': 'worried-', '🧒': '' };
  const kidArt = p => (KIDS[p.label] && FEEL[p.pic] !== undefined ? FEEL[p.pic] + KIDS[p.label].art : undefined);
  const skinOf = p => (KIDS[p.label] || { skin: '#e8955a' }).skin;
  const setting = params.setting === 'room' ? 'room' : 'park';
  const question = params.question || 'How does Mia feel?';
  const parts = Array.isArray(params.parts) ? params.parts : [
    { id: 'face', pic: '😢', name: "Mia's face", x: 200, y: 150, size: 60, body: '#f472b6', label: 'Mia', clue: true },
    { id: 'balloon', pic: '🎈', name: 'balloon', x: 330, y: 110, size: 54, clue: false },
  ];
  const options = Array.isArray(params.options) ? params.options : [{ id: 'happy', pic: '😀', name: 'happy' }, { id: 'sad', pic: '😢', name: 'sad' }];
  const answer = params.answer || 'sad';
  const lure = params.lure || '';
  const lureWhy = params.lureWhy || 'read the answer from the wrong part of the picture';

  const [pinned, setPinned] = useState([]);
  const [picked, setPicked] = useState(null);

  const clueIds = parts.filter(p => p.clue).map(p => p.id);
  const goalMet = picked === answer && pinned.length > 0 && pinned.every(id => clueIds.includes(id));
  const nameOf = id => (options.find(o => o.id === id) || {}).name;

  useEffect(() => {
    const names = options.map(o => o.name);
    const mis = lure && lure !== answer && nameOf(lure) ? [{ says: nameOf(lure), because: lureWhy }] : [];
    lumina.answer(nameOf(answer), mis, names);
  }, []);
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      question,
      inThePicture: parts.map(p => p.name),
      pinnedToClueBoard: pinned.map(id => parts.find(p => p.id === id).name),
      choicesToTap: options.map(o => o.name),
      tapped: picked ? nameOf(picked) : 'none yet',
    });
  }, [pinned, picked, goalMet]);

  const W = 680, H = 330, PX = 16, PY = 14, PW = 440, PH = 302, RX = 472, RW = 192;
  const toggle = id => setPinned(ps => (ps.includes(id) ? ps.filter(x => x !== id) : ps.length < 4 ? [...ps, id] : ps));

  // A child's head from behind: only hair, a neck and the tips of the ears.
  const backHead = (x, y, s, hair, skin) => <g><circle cx={x - s * 0.42} cy={y + s * 0.06} r={s * 0.08} fill={skin} /><circle cx={x + s * 0.42} cy={y + s * 0.06} r={s * 0.08} fill={skin} /><path d={`M ${x - s * 0.46} ${y} A ${s * 0.46} ${s * 0.47} 0 0 1 ${x + s * 0.46} ${y} Q ${x + s * 0.5} ${y + s * 0.42} ${x + s * 0.24} ${y + s * 0.46} H ${x - s * 0.24} Q ${x - s * 0.5} ${y + s * 0.42} ${x - s * 0.46} ${y} Z`} fill={hair} /><path d={`M ${x - s * 0.46} ${y} A ${s * 0.46} ${s * 0.47} 0 0 1 ${x + s * 0.46} ${y} Q ${x + s * 0.5} ${y + s * 0.42} ${x + s * 0.24} ${y + s * 0.46} H ${x - s * 0.24} Q ${x - s * 0.5} ${y + s * 0.42} ${x - s * 0.46} ${y} Z`} fill={Art.fill.sheen} opacity="0.5" />{[-0.2, 0, 0.2].map(d => <path key={d} d={`M ${x + s * d * 0.5} ${y - s * 0.4} Q ${x + s * d * 1.6} ${y} ${x + s * d * 1.3} ${y + s * 0.4}`} fill="none" stroke={Art.line(hair)} strokeOpacity="0.6" strokeWidth="1.3" />)}</g>;
  const hairOf = p => (p.label === 'Mia' ? '#3a1d14' : p.hair);
  const nightWindow = (x, y, s) => <g><rect x={x - s * 0.62} y={y - s * 0.62} width={s * 1.24} height={s * 1.24} rx="4" fill="#0a1230" stroke="#c98a4b" strokeWidth={s * 0.08} />{[[-0.4, -0.35], [-0.18, 0.12], [0.12, -0.42], [0.42, 0.05], [-0.42, 0.36], [0.2, 0.4]].map(([a, b]) => <circle key={a} cx={x + a * s} cy={y + b * s} r={s * 0.032} fill="#f1f5ff" />)}<path d={`M ${x + s * 0.34} ${y - s * 0.42} a ${s * 0.17} ${s * 0.17} 0 1 0 ${s * 0.1} ${s * 0.27} a ${s * 0.14} ${s * 0.14} 0 0 1 ${-s * 0.1} ${-s * 0.27} z`} fill="#f3ecc8" /><path d={`M ${x} ${y - s * 0.6} V ${y + s * 0.6} M ${x - s * 0.6} ${y} H ${x + s * 0.6}`} stroke="#c98a4b" strokeWidth={s * 0.05} /></g>;
  const partPic = p => {
    const on = pinned.includes(p.id), s = Number(p.size) || 50, x = PX + p.x, y = PY + p.y;
    return <g key={p.id} id={'part-' + p.id} style={{ cursor: 'pointer' }} onClick={() => toggle(p.id)}>
      {p.body && <g><ellipse cx={x} cy={y + s * 1.58} rx={s * 0.5} ry={s * 0.08} fill="#020617" opacity="0.5" />
        {[-1, 1].map(d => <g key={d}><path d={`M ${x + d * s * 0.16} ${y + s} V ${y + s * 1.5}`} stroke="#3b5a9a" strokeWidth={s * 0.2} /><ellipse cx={x + d * s * 0.19} cy={y + s * 1.53} rx={s * 0.15} ry={s * 0.07} fill="#e8edf6" />
          <path d={`M ${x + d * s * 0.3} ${y + s * 0.56} Q ${x + d * s * 0.46} ${y + s * 0.74} ${x + d * s * 0.42} ${y + s * 0.98}`} fill="none" stroke={p.body} strokeWidth={s * 0.15} strokeLinecap="round" /><circle cx={x + d * s * 0.42} cy={y + s * 1.03} r={s * 0.075} fill={skinOf(p)} /></g>)}
        <rect x={x - s * 0.32} y={y + s * 0.42} width={s * 0.64} height={s * 0.7} rx={s * 0.18} fill={p.body} /><rect x={x - s * 0.32} y={y + s * 0.42} width={s * 0.64} height={s * 0.7} rx={s * 0.18} fill={Art.fill.shade} stroke={Art.line(p.body)} strokeWidth="1.5" /></g>}
      {p.glow && <circle cx={x} cy={y} r={s * 0.95} fill={Art.fill.glow} opacity="0.75" />}
      {p.splat && <ellipse cx={x} cy={y + s * 0.42} rx={s * 0.6} ry={s * 0.2} fill="#f3a9cf" stroke="#ffe0f0" strokeWidth="1.5" />}
      {p.hair && backHead(x, y, s, hairOf(p), skinOf(p))}
      {p.frame && <rect x={x - s * 0.62} y={y - s * 0.62} width={s * 1.24} height={s * 1.24} rx="6" fill="#0b1026" stroke="#a16207" strokeWidth="5" />}{p.pic === '🌃' && nightWindow(x, y, s)}
      <circle cx={x} cy={p.body ? y + s * 0.5 : y} r={p.body ? s * 1.15 : Math.max(26, s * 0.62)} fill="transparent" stroke={on ? '#22d3ee' : 'none'} strokeWidth="3.5" strokeDasharray={on ? '7 5' : undefined} />
      {p.pic === '🌼' ? <Art.Flower x={x} y={y + s * 0.5} s={s / 46} color="#ffffff" sway={false} /> : p.pic && p.pic !== '🌃' && <g clipPath={p.body ? `url(#neck-${p.id})` : undefined}>{p.body && <clipPath id={'neck-' + p.id}><path transform={`translate(${x} ${y}) scale(${s / 86})`} d="M -62 -62 H 62 V 6 Q 48 20 23 27 Q 17 33 15 40 V 51 H -15 V 40 Q -17 33 -23 27 Q -48 20 -62 6 Z" /></clipPath>}<Drawn thing={kidArt(p)} x={x} y={y + (p.body ? s * 0.2 : 1)} textAnchor="middle" dominantBaseline="middle" fontSize={s * (p.body ? 1.3 : 1.2)} transform={p.rot ? `rotate(${p.rot} ${x} ${y})` : undefined}>{p.pic}</Drawn></g>}
      {p.label && <text x={x} y={y + (p.body ? s * 1.57 : s * 0.6) + 18} textAnchor="middle" fontSize="15" fill="#f8fafc" style={{ pointerEvents: 'none' }}>{p.label}</text>}
    </g>;
  };
  const boardPic = (p, x, y) => (p.pic === '🌼' ? <Art.Flower x={x} y={y + 20} s={0.7} color="#ffffff" sway={false} /> : p.pic === '🌃' ? nightWindow(x, y, 36) : p.pic ? <Drawn thing={kidArt(p)} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="46">{p.pic}</Drawn> : null);
  const boardSlot = k => ({ x: RX + 48 + (k % 2) * 96, y: PY + 96 + Math.floor(k / 2) * 62 });
  const optX = k => RX + RW / 2 + (k - (options.length - 1) / 2) * 62;

  return (
    <Panel title="Picture Clues" caption="Tap a part of the picture to pin it as a clue. Tap it again to take it off. Then tap your answer.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <clipPath id="pc-clip"><rect x={PX} y={PY} width={PW} height={PH} rx="14" /></clipPath>
        <g clipPath="url(#pc-clip)">
          <g transform={`translate(${PX} ${PY})`}><Art.Scene w={PW} h={PH} place={setting === 'room' ? 'room' : 'meadow'} time="day" ground={PH - 86} sun={false} clouds={1} life={false} decor={false} window={false} /></g>
        </g>
        <rect x={PX} y={PY} width={PW} height={PH} rx="14" fill="none" stroke="#475569" strokeWidth="2" />
        {parts.map(partPic)}
        <text x={RX + RW / 2} y={PY + 20} textAnchor="middle" fontSize="16" fontWeight="700" fill="#e2e8f0">{question}</text>
        <rect id="clue-board" x={RX} y={PY + 34} width={RW} height="150" rx="14" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
        <text x={RX + 14} y={PY + 56} fontSize="14" fill="#94a3b8">clues</text>
        {pinned.map((id, k) => { const p = parts.find(q => q.id === id), s = boardSlot(k); return (
          <g key={id} style={{ pointerEvents: 'none' }}>{p.hair && <g><rect x={s.x - 11} y={s.y + 6} width="22" height="22" rx="8" fill={p.body || '#94a3b8'} />{backHead(s.x, s.y - 4, 30, hairOf(p), skinOf(p))}</g>}{boardPic(p, s.x, s.y)}</g>); })}
        {options.map((o, k) => (
          <g key={o.id} id={'answer-' + o.id} style={{ cursor: 'pointer' }} onClick={() => setPicked(o.id)}>
            <rect x={optX(k) - 28} y={PY + 200} width="56" height="92" rx="14" fill={picked === o.id ? '#334155' : '#1e293b'} stroke={picked === o.id ? '#22d3ee' : '#64748b'} strokeWidth={picked === o.id ? 3.5 : 2} />
            <Drawn x={optX(k)} y={PY + 234} textAnchor="middle" dominantBaseline="middle" fontSize="46">{o.pic}</Drawn>
            <text x={optX(k)} y={PY + 278} textAnchor="middle" fontSize="15" fill="#e2e8f0">{o.name}</text>
          </g>))}
      </svg>
    </Panel>
  );
}
