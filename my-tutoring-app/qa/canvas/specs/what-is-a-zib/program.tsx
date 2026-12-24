function Display({ params, lumina }) {
  // Pim asks for a thing by a made-up name. Clue cards (tap to open) each show the thing in use, hidden behind a
  // question ring, with one sentence that uses the word. The child drags one thing from the shelf to Pim.
  // params.word: the made-up word. params.clues: [{ pics: [emoji or '?'], says }].
  // params.things: [{ id, pic, name, fits: [true/false per clue] }]. fits is never drawn or put in the scene.
  const word = params.word || 'zib';
  const clues = (Array.isArray(params.clues) ? params.clues : [{ pics: ['🌧️', '?', '🙂'], says: 'Rain falls. Pim is dry under the zib.' }]).slice(0, 3);
  const things = (Array.isArray(params.things) ? params.things : [
    { id: 'umbrella', pic: '☂️', name: 'umbrella', fits: [true] }, { id: 'ball', pic: '⚽', name: 'ball', fits: [false] },
  ]).slice(0, 6);

  const [open, setOpen] = useState([]);
  const [given, setGiven] = useState(null);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const fitsAll = t => clues.every((_, k) => !!(t.fits || [])[k]);
  const key = things.find(fitsAll);
  // The child who stops after the first clue brings a thing that fits it and not the rest.
  const firstOnly = things.find(t => (t.fits || [])[0] && !fitsAll(t));
  const goalMet = !!given && !!key && given === key.id;

  useEffect(() => {
    if (key) lumina.answer(key.name, firstOnly ? [{ says: firstOnly.name, because: 'fits the first clue, and the other clues were not used' }] : []);
  }, []);
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      pimAsksFor: 'the ' + word,
      clues: clues.map((c, k) => 'clue ' + (k + 1) + ': ' + (open.includes(k) ? c.says : 'not opened yet')),
      onShelf: things.filter(t => t.id !== given).map(t => t.name),
      broughtToPim: given ? things.find(t => t.id === given).name : 'nothing yet',
    });
  }, [open, given, goalMet]);

  const W = 680, H = 326, CW = 210, CH = 150, CY = 14, RING = { x: 176, y: 250, r: 40 };
  const clueX = k => (W - (clues.length * CW + (clues.length - 1) * 10)) / 2 + k * (CW + 10);
  const SHELF = { x: 244, y: 196, w: 416, h: 112 };
  const shelfXY = i => ({ x: SHELF.x + SHELF.w / 2 + (i - (things.length - 1) / 2) * 67, y: SHELF.y + 48 });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ id, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    if (Math.hypot(p.x - RING.x, p.y - RING.y) < 80 || (p.x < SHELF.x - 4 && p.y > 180)) setGiven(id);
    else if (given === id) setGiven(null);
  };

  const wrap = (s, n) => { const out = ['']; String(s).split(' ').forEach(w => { if ((out[out.length - 1] + ' ' + w).trim().length > n) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); }); return out.slice(0, 3); };
  const pic = (x, y, p, key) => p === '?'
    ? <g key={key}><circle cx={x} cy={y} r="24" fill="#0f172a" stroke="#22d3ee" strokeWidth="2.5" strokeDasharray="6 5" /><text x={x} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize="28" fontWeight="700" fill="#22d3ee">?</text></g>
    : <Drawn lift key={key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="54">{p}</Drawn>;

  const clueCard = (c, k) => {
    const x = clueX(k), isOpen = open.includes(k);
    return <g key={k} id={'clue-' + (k + 1)} style={{ cursor: 'pointer' }} onClick={() => setOpen(o => (o.includes(k) ? o : [...o, k]))}>
      <rect x={x} y={CY} width={CW} height={CH} rx="14" fill={isOpen ? '#1e293b' : '#334155'} stroke="#64748b" strokeWidth="2" />
      {!isOpen && <g>
        <Drawn x={x + CW / 2} y={CY + 70} textAnchor="middle" dominantBaseline="middle" lift fontSize="62">🔍</Drawn>
        <text x={x + CW / 2} y={CY + 126} textAnchor="middle" fontSize="16" fill="#cbd5e1">{'clue ' + (k + 1)}</text>
      </g>}
      {isOpen && <g>
        {c.pics.slice(0, 3).map((p, n) => pic(x + CW / 2 + (n - (Math.min(3, c.pics.length) - 1) / 2) * 60, CY + 42, p, n))}
        {wrap(c.says, 24).map((line, n) => <text key={n} x={x + CW / 2} y={CY + 92 + n * 20} textAnchor="middle" fontSize="16" fill="#e2e8f0">{line}</text>)}
      </g>}
    </g>;
  };
  const thingPic = (t, i) => {
    const held = drag && drag.id === t.id;
    const p = held ? drag : given === t.id ? RING : shelfXY(i);
    return <g key={t.id} id={'thing-' + t.id} transform={`translate(${p.x}, ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(t.id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <circle r="31" fill="#1a2b4c" stroke="#8fa3c4" strokeWidth="2" />
      <Drawn y="2" textAnchor="middle" dominantBaseline="middle" lift fontSize="48">{t.pic}</Drawn>
      {given !== t.id && !held && <text y="52" textAnchor="middle" fontSize="13" fill="#cbd5e1">{t.name}</text>}
    </g>;
  };
  const order = things.map((t, i) => [t, i]).sort((a, b) => (drag && drag.id === a[0].id ? 1 : drag && drag.id === b[0].id ? -1 : 0));

  return (
    <Panel title="Pim's Word" caption="Tap a clue to open it. Drag a thing from the shelf to Pim.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        {clues.map(clueCard)}
        <Drawn x="64" y="252" textAnchor="middle" dominantBaseline="middle" lift fontSize="62">🤖</Drawn>
        <text x="64" y="304" textAnchor="middle" fontSize="15" fill="#cbd5e1">Pim</text>
        <path d="M 28 182 h 196 a 10 10 0 0 1 10 10 v 0 a 10 10 0 0 1 -10 10 h -140 l -14 12 l 2 -12 h -44 a 10 10 0 0 1 -10 -10 v 0 a 10 10 0 0 1 10 -10 z" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="126" y="197" textAnchor="middle" fontSize="15" fill="#e2e8f0">Bring me the <tspan fill="#22d3ee" fontWeight="700">{word}</tspan>!</text>
        <circle id="pim-hands" cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="#475569" strokeWidth="2.5" strokeDasharray="6 5" />
        <rect id="shelf" x={SHELF.x} y={SHELF.y} width={SHELF.w} height={SHELF.h} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {order.map(([t, i]) => thingPic(t, i))}
      </svg>
    </Panel>
  );
}
