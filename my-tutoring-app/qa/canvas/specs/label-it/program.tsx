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
    <circle id="part-sun" cx="476" cy="62" r="30" fill="transparent" /><Art.Sun x={476} y={62} r={27} />
    <Art.Shadow x={340} y={322} w={92} />
    <rect x="336" y="124" width="8" height="130" fill="#1f9a45" /><rect x="336" y="124" width="8" height="130" fill={Art.fill.cylinder} stroke="#86efac" strokeOpacity="0.6" strokeWidth="1" />
    <g id="part-leaf"><path d="M 340 204 Q 372 160 424 178 Q 392 222 340 204 Z" fill="#22a94f" /><path d="M 340 204 Q 372 160 424 178 Q 392 222 340 204 Z" fill={Art.fill.shade} stroke="#8ff0ae" strokeWidth="1.8" /><path d="M 340 204 Q 380 194 418 180 M 362 199 l 6 -17 M 382 193 l 7 -17 M 364 199 l 14 8 M 384 193 l 12 6" stroke="#0f5c2b" strokeWidth="1.6" fill="none" /></g>
    <g id="part-bud"><path d="M 340 74 Q 362 100 352 126 L 328 126 Q 318 100 340 74 Z" fill="#e85fa6" /><path d="M 340 74 Q 326 100 336 126 M 340 74 Q 356 100 346 126" stroke="#a92a6c" strokeWidth="1.8" fill="none" /><path d="M 340 74 Q 362 100 352 126 L 328 126 Q 318 100 340 74 Z" fill={Art.fill.sheen} stroke="#ffb3da" strokeWidth="1.8" /><path d="M 324 130 Q 328 108 340 124 Q 352 108 356 130 Z" fill="#1f9a45" /><path d="M 324 130 Q 328 108 340 124 Q 352 108 356 130 Z" fill={Art.fill.shade} stroke="#8ff0ae" strokeWidth="1.2" /></g>
    <rect id="part-pot" x="290" y="250" width="100" height="72" fill="transparent" /><Drawn thing="plant-pot" x={340} y={280} textAnchor="middle" dominantBaseline="middle" fontSize="92" style={{ pointerEvents: 'none' }} />
  </g>;
  const cat = () => <g>
    <Art.Shadow x={352} y={302} w={170} />
    {[['#ffc08a', 18], ['#c2560f', 15], ['#e87722', 8]].map(([c, w], i) => <polyline key={c} id={i ? undefined : 'part-tail'} points="424,192 445,165 462,130 468,104" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />)}
    {[290, 322, 380, 412].map((x, k) => <g key={k} id={'part-leg-' + (k + 1)}><rect x={x} y="224" width="18" height="78" rx="7" fill="#d9661a" /><rect x={x} y="224" width="18" height="78" rx="7" fill={Art.fill.cylinder} stroke="#ffc08a" strokeWidth="1.4" /><rect x={x + 1} y="288" width="16" height="13" rx="6" fill="#fff3e2" /></g>)}
    <path d="M 262 168 Q 292 172 318 186" stroke="#ffc08a" strokeWidth="38" fill="none" /><path d="M 262 168 Q 292 172 318 186" stroke="#e87722" strokeWidth="35" fill="none" /><g id="part-tum"><ellipse cx="352" cy="200" rx="80" ry="44" fill="#ee8130" /><path d="M 318 162 q 7 16 1 32 M 344 157 q 7 18 1 36 M 370 158 q 7 17 1 34 M 395 164 q 6 14 1 28" stroke="#b34d0c" strokeWidth="5" fill="none" strokeLinecap="round" /><ellipse cx="352" cy="200" rx="80" ry="44" fill={Art.fill.sheen} stroke="#ffc08a" strokeWidth="1.8" /></g>
    {['226,124 236,92 254,116', '254,116 272,92 280,126'].map(p => <g key={p}><polygon points={p} fill="#d9661a" stroke="#ffc08a" strokeWidth="1.8" strokeLinejoin="round" /></g>)}<path d="M 233 116 L 237 102 L 246 114 Z M 260 114 L 270 102 L 274 117 Z" fill="#fda4af" />
    <circle id="part-head" cx="252" cy="150" r="38" fill="#ee8130" /><path d="M 252 113 v 13 M 241 115 l 2 11 M 263 115 l -2 11" stroke="#b34d0c" strokeWidth="4" strokeLinecap="round" /><ellipse cx="252" cy="163" rx="17" ry="12" fill="#fff3e2" /><circle cx="252" cy="150" r="38" fill={Art.fill.sheen} stroke="#ffc08a" strokeWidth="1.8" />
    {[238, 266].map(x => <g key={x}><ellipse cx={x} cy="145" rx="6" ry="7" fill="#a3e635" /><ellipse cx={x} cy="145" rx="2.4" ry="6" fill="#0f172a" /><circle cx={x - 1.5} cy="142" r="1.5" fill="#fff" /></g>)}<path d="M 248 156 h 8 l -4 5 Z" fill="#e0567c" /><path d="M 252 161 v 3 q -5 5 -9 1 M 252 164 q 5 5 9 1" fill="none" stroke="#5b2a10" strokeWidth="1.8" strokeLinecap="round" /><path d="M 236 161 l -21 -4 M 236 165 l -21 3 M 268 161 l 21 -4 M 268 165 l 21 3" stroke="#fff3e2" strokeWidth="1.4" strokeLinecap="round" />
  </g>;
  const kid = () => <g>
    <Art.Shadow x={340} y={320} w={100} />
    {[312, 348].map((x, k) => <g key={k} id={'part-leg-' + (k + 1)}><rect x={x} y="238" width="20" height="80" rx="8" fill="#2453c7" /><rect x={x} y="238" width="20" height="80" rx="8" fill={Art.fill.cylinder} stroke="#93b4ff" strokeWidth="1.4" /><path d={`M ${x - 3 + k * 2} 318 v -7 q 11 -8 24 0 v 7 Z`} fill="#e2e8f0" stroke="#fff" strokeWidth="1" /></g>)}
    {[[278, 1], [380, -1]].map(([x]) => <g key={x}><rect x={x} y="158" width="22" height="64" rx="10" fill="#c98556" /><rect x={x} y="158" width="22" height="64" rx="10" fill={Art.fill.cylinder} stroke="#f3c49c" strokeWidth="1.4" /><path d={`M ${x} 184 V 168 Q ${x} 157 ${x + 11} 157 Q ${x + 22} 157 ${x + 22} 168 V 184 Z`} fill="#1f9d6d" stroke="#8af0c6" strokeWidth="1.4" /></g>)}
    <rect id="part-top" x="302" y="150" width="76" height="90" rx="14" fill="#25b17c" /><path d="M 303 182 H 377 M 303 208 H 377" stroke="#e6fff5" strokeOpacity="0.75" strokeWidth="6" /><rect x="302" y="150" width="76" height="90" rx="14" fill={Art.fill.cylinder} opacity="0.8" stroke="#8af0c6" strokeWidth="1.8" />
    <path d="M 304 118 Q 300 80 340 78 Q 380 80 376 118 Q 372 130 366 128 V 108 H 314 V 128 Q 308 130 304 118 Z" fill="#4a2b18" stroke="#a5754a" strokeWidth="1.4" />
    <circle id="part-head" cx="340" cy="116" r="34" fill="#d99566" /><path d="M 307 110 Q 312 84 340 82 Q 368 84 373 110 Q 356 98 340 98 Q 322 98 307 110 Z" fill="#4a2b18" /><circle cx="340" cy="116" r="34" fill={Art.fill.sheen} opacity="0.8" stroke="#f3c49c" strokeWidth="1.4" />
    {[328, 352].map(x => <g key={x}><ellipse cx={x} cy="114" rx="5" ry="5.6" fill="#fff" /><circle cx={x} cy="114.5" r="3.4" fill="#3b2314" /><circle cx={x - 1} cy="113" r="1.1" fill="#fff" /><ellipse cx={x + (x < 340 ? -5 : 5)} cy="126" rx="5" ry="3" fill="#f0716b" opacity="0.4" /></g>)}<path d="M 338 121 q 3 3 5 0" fill="none" stroke="#8f5531" strokeWidth="1.6" strokeLinecap="round" /><path d="M 330 129 q 10 9 20 0 Z" fill="#7f1d1d" stroke="#5b2412" strokeWidth="1.6" strokeLinejoin="round" />
    <polygon id="part-hat" points="310,86 370,86 340,28" fill="#8b3fe0" /><path d="M 331 45 L 350 48 M 322 63 L 359 67 M 313 80 L 366 84" stroke="#fde047" strokeWidth="5" /><polygon points="310,86 370,86 340,28" fill={Art.fill.cylinder} stroke="#d9b8ff" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="340" cy="30" r="6" fill="#fde047" /><circle cx="340" cy="30" r="6" fill={Art.fill.sheen} />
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
        <circle r="15" fill="#22d3ee" stroke="#6eecff" strokeWidth="3" />
      </g>
    </g>;
  };
  const order = tags.map((t, k) => [t, k]).sort((a, b) => (drag && drag.w === a[0].word ? 1 : drag && drag.w === b[0].word ? -1 : 0));

  return (
    <Panel title="Label It" caption={hasTray ? "Drag a tag's blue dot onto the picture, or into the \"not here\" box. Drag it back to the tag to take it off." : "Drag a tag's blue dot onto the picture. Drag it back to the tag to take it off."}>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <svg x="204" y="10" width={W - 220} height={H - 20} viewBox={`0 0 ${W - 220} ${H - 20}`} style={{ pointerEvents: 'none' }}><Art.Scene w={W - 220} h={H - 20} place="meadow" ground={picture === 'plant' ? 276 : 256} sun={false} clouds={0} decor={false} life={false} /></svg>
        <rect x="204" y="10" width={W - 220} height={H - 20} rx="14" fill="none" stroke="#5fd6a4" strokeOpacity="0.6" strokeWidth="1.8" />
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
