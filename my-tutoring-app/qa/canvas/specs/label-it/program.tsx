function Display({ params, lumina }) {
  // A drawing and word tags. Each tag has a pointer dot on a line; the child drags the dot onto the part the word
  // names. A dot left at its tag labels nothing. Nothing reacts to a right or wrong part.
  // params.picture: 'plant' | 'cat' | 'kid'. params.tags: [{ word, absent }] (absent: the word names nothing here).
  // When a tag is absent a "not here" box shows under the tags: the child drags that word's dot into it.
  // params.start: { <word>: <part id> } pointers already placed (a diagram someone else labelled).
  const picture = ['plant', 'cat', 'kid'].includes(params.picture) ? params.picture : 'plant';
  const tags = (Array.isArray(params.tags) ? params.tags : [{ word: 'pot' }, { word: 'bud' }]).slice(0, 4);
  const start = params.start && typeof params.start === 'object' ? params.start : {};

  // Each part: where a pointer may rest (circles and boxes), and the point a pre-placed pointer starts at.
  const PARTS = {
    plant: [
      { id: 'sun', part: 'sun', c: [[476, 62, 36]], at: [476, 62] },
      { id: 'bud', part: 'bud', c: [[340, 104, 30]], at: [340, 104] },
      { id: 'leaf', part: 'leaf', c: [[362, 196, 24], [402, 186, 24]], at: [384, 192] },
      { id: 'pot', part: 'pot', r: [[288, 248, 104, 76]], at: [340, 286] },
    ],
    cat: [
      { id: 'tum', part: 'tum', e: [[352, 200, 80, 44]], at: [350, 200] },
      { id: 'leg-1', part: 'leg', r: [[284, 234, 30, 72]], at: [299, 280] }, { id: 'leg-2', part: 'leg', r: [[316, 234, 30, 72]], at: [331, 280] },
      { id: 'leg-3', part: 'leg', r: [[374, 234, 30, 72]], at: [389, 280] }, { id: 'leg-4', part: 'leg', r: [[406, 234, 30, 72]], at: [421, 280] },
      { id: 'tail', part: 'tail', c: [[445, 165, 22], [462, 130, 22], [468, 106, 20]], at: [452, 150] },
      { id: 'head', part: 'head', c: [[252, 150, 42], [236, 104, 8], [272, 104, 8]], at: [252, 150] },
    ],
    kid: [
      { id: 'hat', part: 'hat', r: [[308, 26, 64, 51.5]], at: [340, 60] },
      { id: 'head', part: 'head', c: [[340, 116, 24]], at: [340, 116] },
      { id: 'top', part: 'top', r: [[302, 160, 76, 70]], at: [340, 194] },
      { id: 'leg-1', part: 'leg', r: [[306, 238, 32, 84]], at: [322, 280] }, { id: 'leg-2', part: 'leg', r: [[342, 238, 32, 84]], at: [358, 280] },
    ],
  }[picture];
  const PAD = 10; // a young hand lands near a part, not on it
  const partAt = p => {
    if (!p || p.tray) return null;
    const hit = PARTS.find(a => (a.e || []).some(q => ((p.x - q[0]) / q[2]) ** 2 + ((p.y - q[1]) / q[3]) ** 2 <= 1) || (a.c || []).some(c => Math.hypot(p.x - c[0], p.y - c[1]) <= c[2] + PAD) || (a.r || []).some(r => p.x >= r[0] - PAD && p.x <= r[0] + r[2] + PAD && p.y >= r[1] - PAD && p.y <= r[1] + r[3] + PAD));
    return hit ? hit.part : null;
  };
  const initial = {};
  Object.keys(start).forEach(w => { const a = PARTS.find(x => x.id === start[w]); if (a) initial[w] = { x: a.at[0], y: a.at[1] }; });

  const [tips, setTips] = useState(initial); // word -> { x, y } on the picture; absent key = at its tag
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const hasTray = tags.some(t => t.absent);
  const inTray = w => !!(tips[w] && tips[w].tray);
  const goalMet = tags.every(t => (t.absent ? inTray(t.word) : partAt(tips[t.word]) === t.word));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      drawing: picture === 'kid' ? 'a child in a party hat' : picture === 'cat' ? 'a cat' : 'a plant in a pot under the sun',
      tags: tags.map(t => 'the tag "' + t.word + '" ' + (inTray(t.word) ? 'is in the "not here" box' : tips[t.word] ? 'points at ' + (partAt(tips[t.word]) ? 'the ' + partAt(tips[t.word]) : 'empty space') : 'is not pointing at anything yet')),
    });
  }, [tips, goalMet]);

  const W = 680, H = 350, TX = 16, TW = 128, TH = 56;
  const tagY = k => 30 + k * 78;
  const home = k => ({ x: TX + TW + 26, y: tagY(k) + TH / 2 });
  const TRAY = { x: TX, y: 262, w: 176, h: 76 };
  const trayDot = () => ({ x: TRAY.x + 34, y: TRAY.y + 50 });
  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (w, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ w, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), w = drag.w;
    setDrag(null);
    const toTray = hasTray && p.x >= TRAY.x - PAD && p.x <= TRAY.x + TRAY.w + PAD && p.y >= TRAY.y - PAD && p.y <= TRAY.y + TRAY.h + PAD;
    setTips(m => { const n = { ...m }; if (toTray) { Object.keys(n).forEach(o => { if (n[o].tray) delete n[o]; }); n[w] = { tray: true }; } else if (p.x > 200 && p.x < W - 8 && p.y > 8 && p.y < H - 8) n[w] = { x: p.x, y: p.y }; else delete n[w]; return n; });
  };

  const plant = () => <g>
    <circle id="part-sun" cx="476" cy="62" r="30" fill="#facc15" />
    <line x1="340" y1="250" x2="340" y2="126" stroke="#16a34a" strokeWidth="8" />
    <g id="part-leaf"><path d="M 340 204 Q 372 160 424 178 Q 392 222 340 204 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2" /><line x1="340" y1="204" x2="420" y2="180" stroke="#15803d" strokeWidth="2" /></g>
    <g id="part-bud"><path d="M 340 74 Q 362 100 352 126 L 328 126 Q 318 100 340 74 Z" fill="#f472b6" stroke="#be185d" strokeWidth="3" /><path d="M 324 130 Q 328 108 340 124 Q 352 108 356 130 Z" fill="#16a34a" /></g>
    <polygon id="part-pot" points="290,250 390,250 376,322 304,322" fill="#c2410c" stroke="#7c2d12" strokeWidth="3" />
  </g>;
  const cat = () => <g>
    <polyline id="part-tail" points="424,192 445,165 462,130 468,104" fill="none" stroke="#ea580c" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
    {[290, 322, 380, 412].map((x, k) => <rect key={k} id={'part-leg-' + (k + 1)} x={x} y="224" width="18" height="78" rx="7" fill="#ea580c" />)}
    <ellipse id="part-tum" cx="352" cy="200" rx="80" ry="44" fill="#fb923c" />
    <polygon points="226,124 236,92 254,116" fill="#ea580c" /><polygon points="254,116 272,92 280,126" fill="#ea580c" />
    <circle id="part-head" cx="252" cy="150" r="38" fill="#fb923c" />
    <circle cx="240" cy="144" r="4" fill="#0f172a" /><circle cx="264" cy="144" r="4" fill="#0f172a" /><path d="M 244 160 q 8 8 16 0" fill="none" stroke="#0f172a" strokeWidth="2.5" />
  </g>;
  const kid = () => <g>
    {[312, 348].map((x, k) => <rect key={k} id={'part-leg-' + (k + 1)} x={x} y="238" width="20" height="80" rx="8" fill="#1d4ed8" />)}
    <rect x="278" y="158" width="22" height="64" rx="10" fill="#fcd34d" /><rect x="380" y="158" width="22" height="64" rx="10" fill="#fcd34d" />
    <rect id="part-top" x="302" y="150" width="76" height="90" rx="14" fill="#34d399" />
    <circle id="part-head" cx="340" cy="116" r="34" fill="#fcd34d" />
    <circle cx="328" cy="112" r="4" fill="#0f172a" /><circle cx="352" cy="112" r="4" fill="#0f172a" /><path d="M 330 128 q 10 8 20 0" fill="none" stroke="#0f172a" strokeWidth="2.5" />
    <polygon id="part-hat" points="310,86 370,86 340,28" fill="#a855f7" stroke="#6b21a8" strokeWidth="3" />
  </g>;

  const tagPic = (t, k) => {
    const held = drag && drag.w === t.word, h = home(k);
    const parked = !held && inTray(t.word);
    const p = held ? drag : parked ? trayDot() : tips[t.word] || h;
    return <g key={t.word}>
      <rect id={'tag-' + t.word} x={TX} y={tagY(k)} width={TW} height={TH} rx="12" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
      <text x={TX + TW / 2} y={tagY(k) + TH / 2 + 2} textAnchor="middle" dominantBaseline="middle" fontSize="28" fontWeight="700" fill="#0f172a">{t.word}</text>
      {parked
        ? <text x={p.x + 26} y={p.y + 1} dominantBaseline="middle" fontSize="24" fontWeight="700" fill="#f8fafc" style={{ pointerEvents: 'none' }}>{t.word}</text>
        : <line x1={TX + TW} y1={h.y} x2={p.x} y2={p.y} stroke="#22d3ee" strokeWidth="3" style={{ pointerEvents: 'none' }} />}
      <g id={'tip-' + t.word} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
        onPointerDown={e => grab(t.word, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
        <circle r="24" fill="transparent" />
        <circle r="15" fill="#22d3ee" stroke="#0f172a" strokeWidth="3" />
      </g>
    </g>;
  };
  const order = tags.map((t, k) => [t, k]).sort((a, b) => (drag && drag.w === a[0].word ? 1 : drag && drag.w === b[0].word ? -1 : 0));

  return (
    <Panel title="Label It" caption={hasTray ? "Drag a tag's blue dot onto the picture, or into the \"not here\" box. Drag it back to the tag to take it off." : "Drag a tag's blue dot onto the picture. Drag it back to the tag to take it off."}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect x="204" y="10" width={W - 220} height={H - 20} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {picture === 'plant' ? plant() : picture === 'cat' ? cat() : kid()}
        {hasTray && <g>
          <rect id="tray" x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx="12" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" strokeDasharray="8 6" />
          <text x={TRAY.x + TRAY.w / 2} y={TRAY.y + 20} textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="700" fill="#e2e8f0">not here</text>
        </g>}
        {order.map(([t, k]) => tagPic(t, k))}
      </svg>
    </Panel>
  );
}
