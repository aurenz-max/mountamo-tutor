function Display({ params, lumina }) {
  // Sentence Telescope: a short sentence grows with parts that tell where, when and how. The picture shows the scene;
  // the kernel ("The dog ran") stays fixed and each telescope section after it asks one question. The child taps a
  // phrase card (it is read aloud) and then a section to slot it there; tapping a filled section with no card picked
  // sends its phrase back to the tray. Some cards tell what the picture does not show, or answer a different question.
  // params.kernel: the fixed start. params.scene: [{ pic, x, y, size }] drawn in a 640x150 picture box.
  // params.sections: [{ q ('where' | 'when' | 'how'), want (phrase id) }] in sentence order; want is read by the goal only.
  // params.sky: the picture's background colour (a night scene passes a dark one). params.phrases: [{ id, text }] in tray order.
  const kernel = params.kernel || 'The dog ran';
  const scene = Array.isArray(params.scene) ? params.scene : [{ pic: '🐕', x: 320, y: 80, size: 60 }];
  const sections = (Array.isArray(params.sections) && params.sections.length ? params.sections : [{ q: 'where', want: 'a' }]).slice(0, 3);
  const phrases = (Array.isArray(params.phrases) ? params.phrases : [{ id: 'a', text: 'across the park' }, { id: 'b', text: 'in the house' }]).slice(0, 6);

  const [put, setPut] = useState(() => sections.map(() => null));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = id => { picked.current = id; setPick(id); };
  const byId = id => phrases.find(p => p.id === id);
  const goalMet = sections.every((s, i) => put[i] === s.want);
  const sentence = kernel + put.map(id => (id ? ' ' + byId(id).text : '')).join('') + '.';

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      sentence: kernel + put.map((id, i) => ' [' + sections[i].q + '? ' + (id ? byId(id).text : 'empty') + ']').join('') + '.',
      tray: phrases.filter(p => !put.includes(p.id)).map(p => p.text),
      picked: pick ? byId(pick).text : 'none',
    });
  }, [put, pick, goalMet]);

  const tapCard = id => { lumina.say(byId(id).text); choose(picked.current === id ? null : id); };
  const tapSection = i => {
    const id = picked.current;
    if (id === null) { if (put[i]) setPut(o => o.map((v, k) => (k === i ? null : v))); return; }
    setPut(o => o.map((v, k) => (k === i ? id : v === id ? null : v)));
    choose(null);
  };

  const W = 680, FS = 24, PIC_H = 156, ROW0 = PIC_H + 40, ROW_H = 84;
  const textW = t => t.length * FS * 0.56 + 28;
  const parts = [{ kind: 'k', w: textW(kernel) }, ...sections.map((s, i) => ({ kind: 's', i, w: Math.max(170, put[i] ? textW(byId(put[i]).text) : 0) }))];
  let x = 20, row = 0;
  const placed = parts.map(p => {
    if (x + p.w > W - 34 && x > 20) { x = 20; row += 1; }
    const at = { ...p, x, row };
    x += p.w + 10;
    return at;
  });
  const last = placed[placed.length - 1];
  const rows = row + 1;
  const TRAY_Y = ROW0 + rows * ROW_H + 10;
  const cardsLeft = phrases.filter(p => !put.includes(p.id));
  const CW = 200, CHt = 50;
  const H = TRAY_Y + Math.max(1, Math.ceil(phrases.length / 3)) * 62 + 24;
  const cardPos = k => ({ x: 20 + (k % 3) * (CW + 20) + 10, y: TRAY_Y + 14 + Math.floor(k / 3) * 62 });

  const has = e => scene.some(s => s.pic === e);
  return (
    <Panel title="Sentence Telescope" caption="Tap a phrase to hear it, then tap a section of the telescope to put it there.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {/* The place the picture is in follows from what is in it: a bed, a beach, snow, or a field. */}
        <g transform="translate(20 10)"><Art.Scene w={W - 40} h={PIC_H} place={has('🛏️') ? 'bedroom' : has('🏖️') ? 'beach' : has('☃️') ? 'snow' : 'meadow'} time={has('🌙') ? 'night' : has('🌅') ? 'dusk' : 'day'} ground={has('🛏️') ? 112 : 92} sun={false} moon={false} clouds={0} life={false} decor={false} window={false} /></g>
        {scene.map((s, k) => (s.pic === '🎶' ? <g key={k} transform={`translate(${20 + s.x}, ${10 + s.y}) scale(${(s.size || 50) / 44})`} fill="#ffe59a" stroke="#ffe59a" strokeWidth="3" strokeLinejoin="round"><path d="M -12 12 V -14 L 12 -19 V 7" fill="none" /><path d="M -12 -12 L 12 -17" strokeWidth="6" /><ellipse cx="-16.5" cy="13" rx="5" ry="3.6" transform="rotate(-18 -16.5 13)" /><ellipse cx="7.5" cy="8" rx="5" ry="3.6" transform="rotate(-18 7.5 8)" /></g> : s.pic === '🌼' ? <Art.Flower key={k} x={20 + s.x} y={10 + s.y + 16} s={0.55} color="#ffffff" /> : <Drawn key={k} x={20 + s.x} y={10 + s.y} textAnchor="middle" dominantBaseline="middle" fontSize={(s.size || 50) * 1.15}>{s.pic}</Drawn>))}
        <rect x="14" y={ROW0 - 18} width={W - 28} height={rows * ROW_H + 8} rx="14" fill="#1e1b4b" opacity="0.55" />
        {placed.map(p => {
          const y = ROW0 + p.row * ROW_H;
          if (p.kind === 'k') return <g key="k">
            <rect x={p.x} y={y + 10} width={p.w} height="54" rx="10" fill="#334155" stroke="#94a3b8" strokeWidth="2.5" />
            <text x={p.x + p.w / 2} y={y + 38} textAnchor="middle" dominantBaseline="middle" fontSize={FS} fontWeight="700" fill="#f8fafc">{kernel}</text>
          </g>;
          const id = put[p.i], s = sections[p.i];
          return <g key={'s' + p.i} id={'sec-' + p.i} onClick={() => tapSection(p.i)} style={{ cursor: 'pointer' }}>
            <text x={p.x + p.w / 2} y={y - 2} textAnchor="middle" fontSize="17" fontWeight="700" fill="#fbbf24">{s.q}?</text>
            <rect x={p.x} y={y + 10} width={p.w} height="54" rx="10" fill={id ? '#3a2a16' : '#0f172a'} stroke={id ? '#ffd98a' : '#64748b'}
              strokeWidth="2.5" strokeDasharray={id ? '' : '8 6'} />
            {id ? <text x={p.x + p.w / 2} y={y + 38} textAnchor="middle" dominantBaseline="middle" fontSize={FS} fontWeight="700" fill="#fff1d0">{byId(id).text}</text> : null}
          </g>;
        })}
        <text x={last.x + last.w + 4} y={ROW0 + last.row * ROW_H + 44} fontSize="48" fontWeight="800" fill="#f8fafc">.</text>
        {phrases.map((p, k) => {
          if (put.includes(p.id)) return null;
          const c = cardPos(k), on = pick === p.id;
          const fs = Math.min(FS, (CW - 20) / (p.text.length * 0.56));
          return <g key={p.id} id={'card-' + p.id} onClick={() => tapCard(p.id)} style={{ cursor: 'pointer' }}>
            <rect x={c.x} y={c.y} width={CW} height={CHt} rx="10" fill="#3a2a16" stroke={on ? '#38bdf8' : '#ffd98a'} strokeWidth={on ? 5 : 2} />
            <text x={c.x + CW / 2} y={c.y + CHt / 2 + 1} textAnchor="middle" dominantBaseline="middle" fontSize={fs} fontWeight="700" fill="#fff1d0">{p.text}</text>
          </g>;
        })}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
        <button id="read-sentence" type="button" onClick={() => lumina.say(sentence)} style={{ fontSize: 18, padding: '8px 18px', borderRadius: 10, background: '#334155', color: '#f8fafc', border: '1px solid #64748b' }}>🔊 Read my sentence</button>
      </div>
    </Panel>
  );
}
