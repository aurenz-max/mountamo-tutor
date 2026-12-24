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
    <rect x={x + 3} y={y + 5} width={w} height="56" rx="9" fill="#000" opacity="0.35" /><rect x={x} y={y + 2} width={w} height="55" rx="9" fill={light ? '#b9ad90' : '#b57a0b'} /><rect x={x} y={y} width={w} height="54" rx="9" fill={light ? '#f7f1e3' : '#fcd34d'} /><rect x={x + 1.5} y={y + 1.5} width={w - 3} height="51" rx="8" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="2" />
    <text x={x + w / 2} y={y + 30} textAnchor="middle" dominantBaseline="middle" fontSize="30" fontWeight="700" fill="#0f172a" style={{ pointerEvents: 'none' }}>{text}</text>
  </g>;
  const grabbable = (id, what, body) => <g key={id} id={id} style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(what, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>{body}</g>;

  const penPic = (p, i) => {
    const x = penX(i), sp = signParts(p, i), n = Math.max(1, Math.min(4, Number(p.count) || 1)), heldS = drag && drag.kind === 's' && drag.from === p.id;
    return <g key={p.id}>
      <g id={'sign-' + p.id}>
        {[x + 40, x + PW - 52].map(px => <g key={px}><rect x={px} y={SIGN_Y + SIGN_H - 6} width="12" height="34" fill="#7a4a22" /><rect x={px} y={SIGN_Y + SIGN_H - 6} width="12" height="34" fill={Art.fill.cylinder} /></g>)}
        <rect x={x + 4} y={SIGN_Y} width={PW} height={SIGN_H} rx="8" fill="#000" opacity="0.4" /><rect x={x} y={SIGN_Y - 6} width={PW} height={SIGN_H} rx="8" fill={Art.fill.wood} /><path d={`M ${x + 6} ${SIGN_Y + 6} q 90 -7 160 0 t 144 -1 M ${x + 6} ${SIGN_Y + 62} q 80 6 150 0 t 154 1`} fill="none" stroke="#2a180b" strokeOpacity="0.5" strokeWidth="2" /><rect x={x + 1} y={SIGN_Y - 5} width={PW - 2} height={SIGN_H - 2} rx="7" fill="none" stroke="#e8b883" strokeOpacity="0.85" strokeWidth="2" />
        {tile(sp.wx, SIGN_Y + 4, sp.ww, signs[p.id].word, true)}
        <rect x={sp.sx} y={SIGN_Y + 4} width="50" height="56" rx="10" fill="none" stroke="#fde68a" strokeWidth="2.5" strokeDasharray="6 5" />
      </g>
      {signs[p.id].s && grabbable('s-on-' + p.id, { kind: 's', from: p.id }, heldS ? tile(drag.x - 25, drag.y - 28, 50, 's') : tile(sp.sx, SIGN_Y + 4, 50, 's'))}
      <g id={'pen-' + p.id}>
        <Art.Fence x={x} y={SIGN_Y + SIGN_H + 66} w={PW} h={42} color="#b98a55" />
        <rect x={x} y={SIGN_Y + SIGN_H + 60} width={PW} height="112" rx="10" fill="#1f6b3a" /><rect x={x} y={SIGN_Y + SIGN_H + 60} width={PW} height="112" rx="10" fill={Art.fill.shade} opacity="0.7" /><path d={`M ${x + 8} ${SIGN_Y + SIGN_H + 61.5} H ${x + PW - 8}`} stroke="#8fe0a4" strokeOpacity="0.7" strokeWidth="2" />
      </g>
      {Array.from({ length: n }, (_, k) => { const ax = x + PW / 2 + (k - (n - 1) / 2) * 76; return <g key={k}><Art.Shadow x={ax} y={SIGN_Y + SIGN_H + 140} w={74} /><Drawn x={ax} y={SIGN_Y + SIGN_H + 110} textAnchor="middle" dominantBaseline="middle" fontSize="68" lift>{p.pic}</Drawn></g>; })}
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
        <Art.Scene w={W} h={H} place="meadow" ground={150} sun={false} moon={false} clouds={0} life={false} decor={false} />
        <rect x="20" y={RACK_Y + 6} width={W - 32} height="78" rx="8" fill="#000" opacity="0.4" /><rect x="16" y={RACK_Y} width={W - 32} height="80" rx="8" fill={Art.fill.wood} /><rect x="26" y={RACK_Y + 7} width={W - 52} height="66" rx="5" fill="#1b0f06" fillOpacity="0.6" /><rect x="17" y={RACK_Y + 1} width={W - 34} height="78" rx="7" fill="none" stroke="#e0ab70" strokeOpacity="0.8" strokeWidth="2" />
        {pens.map(penPic)}
        {rackItems.map(rackPic)}
      </svg>
    </Panel>
  );
}
