function Display({ params, lumina }) {
  // One story picture, a question, a clue board and an answer row. The child taps the parts of the picture that
  // answer the question (each pins to the board), then taps the answer. Nothing says which parts are clues.
  // params.setting: 'park' | 'room'. params.question: the question in words (the lesson's ask says it too).
  // params.parts: [{ id, pic, name, x, y, size, rot, body (colour of a drawn body under a face), frame, glow, label, clue }]
  //   hair: a head seen from behind, drawn as a circle of that colour (pic may be empty). splat: a spill under the part.
  //   clue is never drawn or put in the scene.
  // params.options: [{ id, pic, name }] the answer row. params.answer: the keyed option id. params.lure: the option a
  //   child picks from the wrong part of the picture. params.lureWhy: that wrong rule in a few words.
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

  const partPic = p => {
    const on = pinned.includes(p.id), s = Number(p.size) || 50, x = PX + p.x, y = PY + p.y;
    return <g key={p.id} id={'part-' + p.id} style={{ cursor: 'pointer' }} onClick={() => toggle(p.id)}>
      {p.body && <rect x={x - s * 0.42} y={y + s * 0.42} width={s * 0.84} height={s * 1.15} rx={s * 0.3} fill={p.body} />}
      {p.glow && <circle cx={x} cy={y} r={s * 0.95} fill="#fde68a" opacity="0.5" />}
      {p.splat && <ellipse cx={x} cy={y + s * 0.42} rx={s * 0.6} ry={s * 0.2} fill="#fbcfe8" />}
      {p.hair && <circle cx={x} cy={y} r={s * 0.5} fill={p.hair} />}
      {p.frame && <rect x={x - s * 0.62} y={y - s * 0.62} width={s * 1.24} height={s * 1.24} rx="6" fill="#0b1026" stroke="#a16207" strokeWidth="5" />}
      <circle cx={x} cy={p.body ? y + s * 0.5 : y} r={p.body ? s * 1.15 : Math.max(26, s * 0.62)} fill="transparent" stroke={on ? '#22d3ee' : 'none'} strokeWidth="3.5" strokeDasharray={on ? '7 5' : undefined} />
      <text x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize={s} transform={p.rot ? `rotate(${p.rot} ${x} ${y})` : undefined}>{p.pic}</text>
      {p.label && <text x={x} y={y + (p.body ? s * 1.57 : s * 0.6) + 18} textAnchor="middle" fontSize="15" fill="#f8fafc" style={{ pointerEvents: 'none' }}>{p.label}</text>}
    </g>;
  };
  const boardSlot = k => ({ x: RX + 48 + (k % 2) * 96, y: PY + 96 + Math.floor(k / 2) * 62 });
  const optX = k => RX + RW / 2 + (k - (options.length - 1) / 2) * 62;

  return (
    <Panel title="Picture Clues" caption="Tap a part of the picture to pin it as a clue. Tap it again to take it off. Then tap your answer.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <clipPath id="pc-clip"><rect x={PX} y={PY} width={PW} height={PH} rx="14" /></clipPath>
        <g clipPath="url(#pc-clip)">
          <rect x={PX} y={PY} width={PW} height={PH} fill={setting === 'room' ? '#7c5e48' : '#0e7490'} />
          <rect x={PX} y={PY + PH - 70} width={PW} height="70" fill={setting === 'room' ? '#4a3728' : '#15803d'} />
        </g>
        <rect x={PX} y={PY} width={PW} height={PH} rx="14" fill="none" stroke="#475569" strokeWidth="2" />
        {parts.map(partPic)}
        <text x={RX + RW / 2} y={PY + 20} textAnchor="middle" fontSize="16" fontWeight="700" fill="#e2e8f0">{question}</text>
        <rect id="clue-board" x={RX} y={PY + 34} width={RW} height="150" rx="14" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
        <text x={RX + 14} y={PY + 56} fontSize="14" fill="#94a3b8">📌 clues</text>
        {pinned.map((id, k) => { const p = parts.find(q => q.id === id), s = boardSlot(k); return (
          <g key={id} style={{ pointerEvents: 'none' }}>{p.hair && <g><rect x={s.x - 11} y={s.y + 6} width="22" height="22" rx="8" fill={p.body || '#94a3b8'} /><circle cx={s.x} cy={s.y - 4} r="14" fill={p.hair} /></g>}<text x={s.x} y={s.y} textAnchor="middle" dominantBaseline="middle" fontSize="38">{p.pic}</text></g>); })}
        {options.map((o, k) => (
          <g key={o.id} id={'answer-' + o.id} style={{ cursor: 'pointer' }} onClick={() => setPicked(o.id)}>
            <rect x={optX(k) - 28} y={PY + 200} width="56" height="92" rx="14" fill={picked === o.id ? '#334155' : '#1e293b'} stroke={picked === o.id ? '#22d3ee' : '#64748b'} strokeWidth={picked === o.id ? 3.5 : 2} />
            <text x={optX(k)} y={PY + 234} textAnchor="middle" dominantBaseline="middle" fontSize="36">{o.pic}</text>
            <text x={optX(k)} y={PY + 278} textAnchor="middle" fontSize="15" fill="#e2e8f0">{o.name}</text>
          </g>))}
      </svg>
    </Panel>
  );
}
