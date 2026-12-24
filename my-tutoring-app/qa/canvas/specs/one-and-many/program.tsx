function Display({ params, lumina }) {
  // Two pens, each with a sign: a word tile and a place for an s tile. The child makes each sign match what is in
  // its pen: drag the s tile on, drag it off, or drag a whole word tile from the rack over the sign's word.
  // params.pens: [{ id, pic, count, word (the word on the sign at the start), s (true: the s is on at the start),
  //   one, many (the right word for one and for more than one; never drawn or put in the scene) }]
  // params.rack: whole-word tiles in the rack at the start.
  const pens = (Array.isArray(params.pens) ? params.pens : [
    { id: 'a', pic: '🐱', count: 3, word: 'cat', s: false, one: 'cat', many: 'cats' },
    { id: 'b', pic: '🐶', count: 1, word: 'dog', s: false, one: 'dog', many: 'dogs' },
  ]).slice(0, 2);
  const rack0 = Array.isArray(params.rack) ? params.rack : [];

  const [signs, setSigns] = useState(() => { const m = {}; pens.forEach(p => { m[p.id] = { word: p.word, s: !!p.s }; }); return m; });
  const [rack, setRack] = useState(rack0);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const reads = p => signs[p.id].word + (signs[p.id].s ? 's' : '');
  const goalMet = pens.every(p => reads(p) === (Number(p.count) === 1 ? p.one : p.many));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      pens: pens.map((p, i) => 'pen ' + (i + 1) + ': ' + p.count + ' in it (each one is a ' + p.one + '); its sign reads "' + reads(p) + '"'),
      rack: ['an s tile', ...rack.map(w => 'the word tile "' + w + '"')],
    });
  }, [signs, rack, goalMet]);

  const W = 680, H = 372, PW = 316, SIGN_Y = 16, SIGN_H = 76, RACK_Y = 286;
  const penX = i => 16 + i * (PW + 16);
  const wordW = w => Math.max(96, String(w).length * 22 + 28);
  const signParts = (p, i) => { const ww = wordW(signs[p.id].word), x0 = penX(i) + (PW - (ww + 6 + 50)) / 2; return { wx: x0, ww, sx: x0 + ww + 6 }; };
  const rackItems = ['__s', ...rack];
  const rackX = k => { const widths = rackItems.map(w => (w === '__s' ? 50 : wordW(w))); const total = widths.reduce((a, b) => a + b, 0) + (widths.length - 1) * 20; return (W - total) / 2 + widths.slice(0, k).reduce((a, b) => a + b + 20, 0); };

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (what, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ ...what, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), d = drag;
    setDrag(null);
    const i = pens.findIndex((_, k) => p.x >= penX(k) && p.x <= penX(k) + PW && p.y >= SIGN_Y - 10 && p.y <= SIGN_Y + SIGN_H + 30);
    const hit = i >= 0 ? pens[i].id : null;
    if (d.kind === 's') {
      setSigns(m => { const n = { ...m }; if (d.from && d.from !== hit) n[d.from] = { ...n[d.from], s: false }; if (hit) n[hit] = { ...n[hit], s: true }; return n; });
    } else if (d.kind === 'word' && hit) {
      const old = signs[hit].word;
      setSigns(m => ({ ...m, [hit]: { ...m[hit], word: d.word } }));
      setRack(r => r.map(w => (w === d.word ? old : w)));
    }
  };

  const tile = (x, y, w, text, light) => <g>
    <rect x={x} y={y} width={w} height="56" rx="10" fill={light ? '#f8fafc' : '#fde68a'} stroke={light ? '#94a3b8' : '#ca8a04'} strokeWidth="2.5" />
    <text x={x + w / 2} y={y + 30} textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="700" fill="#0f172a" style={{ pointerEvents: 'none' }}>{text}</text>
  </g>;
  const grabbable = (id, what, body) => <g key={id} id={id} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(what, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>{body}</g>;

  const penPic = (p, i) => {
    const x = penX(i), sp = signParts(p, i), n = Math.max(1, Math.min(4, Number(p.count) || 1)), heldS = drag && drag.kind === 's' && drag.from === p.id;
    return <g key={p.id}>
      <g id={'sign-' + p.id}>
        <rect x={x} y={SIGN_Y - 6} width={PW} height={SIGN_H} rx="12" fill="#78350f" stroke="#ffa26e" strokeWidth="3" />
        <rect x={x + 40} y={SIGN_Y + SIGN_H - 6} width="12" height="26" fill="#451a03" /><rect x={x + PW - 52} y={SIGN_Y + SIGN_H - 6} width="12" height="26" fill="#451a03" />
        {tile(sp.wx, SIGN_Y + 4, sp.ww, signs[p.id].word, true)}
        <rect x={sp.sx} y={SIGN_Y + 4} width="50" height="56" rx="10" fill="none" stroke="#fde68a" strokeWidth="2" strokeDasharray="6 5" />
      </g>
      {signs[p.id].s && grabbable('s-on-' + p.id, { kind: 's', from: p.id }, heldS ? tile(drag.x - 25, drag.y - 28, 50, 's') : tile(sp.sx, SIGN_Y + 4, 50, 's'))}
      <rect id={'pen-' + p.id} x={x} y={SIGN_Y + SIGN_H + 22} width={PW} height="150" rx="14" fill="#14532d" stroke="#6effa8" strokeWidth="4" strokeDasharray="14 6" />
      {Array.from({ length: n }, (_, k) => <Drawn key={k} x={x + PW / 2 + (k - (n - 1) / 2) * 72} y={SIGN_Y + SIGN_H + 100} textAnchor="middle" dominantBaseline="middle" fontSize="56">{p.pic}</Drawn>)}
    </g>;
  };
  const rackPic = (w, k) => {
    const x = rackX(k);
    if (w === '__s') { const held = drag && drag.kind === 's' && !drag.from; return grabbable('rack-s', { kind: 's', from: null }, held ? tile(drag.x - 25, drag.y - 28, 50, 's') : tile(x, RACK_Y + 12, 50, 's')); }
    const held = drag && drag.kind === 'word' && drag.word === w, ww = wordW(w);
    return grabbable('word-' + w, { kind: 'word', word: w }, held ? tile(drag.x - ww / 2, drag.y - 28, ww, w, true) : tile(x, RACK_Y + 12, ww, w, true));
  };

  return (
    <Panel title="Pen Signs" caption="Drag the s tile onto a sign or off it. Drag a word tile onto a sign to change its word.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect x="16" y={RACK_Y} width={W - 32} height="80" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {pens.map(penPic)}
        {rackItems.map(rackPic)}
      </svg>
    </Panel>
  );
}
