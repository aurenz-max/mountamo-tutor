function Display({ params, lumina }) {
  // Word tags wait in a tray on the right. A meter stands on the left with one hook per word, the weakest at the bottom
  // and the strongest at the top. Drag a tag onto a hook. Dropping on a full hook slides the hung tags toward the
  // nearest empty hook to make room; dragging a tag off the meter puts it back in the tray. A short tap reads the word.
  // params.items: [{ id, word }] weakest to strongest (the key, for code only). params.extra: tags that are not on this
  // scale. params.tray: ids in tray order. params.hung: [{ id, at }] tags already on the meter when the problem opens.
  // params.low / params.high: a picture for each end. params.scale: what the meter measures, for the tutor.
  const items = (Array.isArray(params.items) ? params.items : [
    { id: 'c', word: 'cold' }, { id: 'w', word: 'warm' }, { id: 'h', word: 'hot' },
  ]).slice(0, 5);
  const extra = (Array.isArray(params.extra) ? params.extra : []).slice(0, 2);
  const all = [...items, ...extra];
  const hung0 = Array.isArray(params.hung) ? params.hung : [];
  const trayIds = (Array.isArray(params.tray) ? params.tray : all.map(i => i.id).reverse())
    .filter(id => all.some(i => i.id === id) && !hung0.some(h => h.id === id));
  const N = items.length, W = 680, H = 470;
  const low = params.low || '🧊', high = params.high || '🔥';
  const scaleName = params.scale || 'weakest to strongest';
  const lowColor = params.lowColor || '#38bdf8', highColor = params.highColor || '#f87171';

  const [slots, setSlots] = useState(() => {
    const s = Array(N).fill(null);
    hung0.forEach(h => { if (h.at >= 0 && h.at < N) s[h.at] = h.id; });
    return s;
  });
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const byId = id => all.find(i => i.id === id);
  const goalMet = slots.every((s, i) => s === items[i].id);

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      meterMeasures: scaleName,
      hooksBottomToTop: slots.map((s, i) => (i + 1) + ': ' + (s ? byId(s).word : 'empty')),
      tray: trayIds.filter(id => !slots.includes(id)).map(id => byId(id).word),
    });
  }, [slots, goalMet]);

  const BOT = 386, step = N > 1 ? Math.min(70, 290 / (N - 1)) : 0;
  const slotY = i => BOT - i * step;
  const SX = 290, TX = 540, TW = 196, TH = 54;
  const trayY = k => 80 + k * Math.min(66, 340 / Math.max(1, trayIds.length - 1));
  const posOf = id => {
    const s = slots.indexOf(id);
    if (s >= 0) return { x: SX, y: slotY(s) };
    return { x: TX, y: trayY(trayIds.indexOf(id)) };
  };

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => {
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointOf(e); setDrag({ id, x0: p.x, y0: p.y });
  };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const hang = (id, i) => setSlots(s => {
    const n = s.map(v => (v === id ? null : v));
    if (n[i] !== null) {
      let e = -1;
      for (let d = 1; d < N && e < 0; d++) {
        if (i - d >= 0 && n[i - d] === null) e = i - d;
        else if (i + d < N && n[i + d] === null) e = i + d;
      }
      if (e < 0) return s.map(v => (v === id ? null : v)).map((v, k) => (k === i ? id : v));
      if (e > i) for (let k = e; k > i; k--) n[k] = n[k - 1];
      else for (let k = e; k < i; k++) n[k] = n[k + 1];
    }
    n[i] = id;
    return n;
  });
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), id = drag.id;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { lumina.say(byId(id).word); return; }
    if (Math.abs(p.x - SX) < 150 && p.y > slotY(N - 1) - step / 2 - 30 && p.y < BOT + 40) {
      let best = 0;
      for (let i = 1; i < N; i++) if (Math.abs(p.y - slotY(i)) < Math.abs(p.y - slotY(best))) best = i;
      if (slots[best] !== id) hang(id, best);
    } else setSlots(s => s.map(v => (v === id ? null : v)));
  };

  const tag = id => {
    const it = byId(id);
    const held = drag && drag.id === id && drag.x !== undefined;
    const p = held ? { x: drag.x, y: drag.y } : posOf(id);
    const fs = Math.min(30, 300 / Math.max(4, it.word.length));
    return <g key={id} id={'card-' + id} transform={`translate(${p.x}, ${p.y}) scale(${held ? 1.06 : 1})`}
      style={{ cursor: 'grab', touchAction: 'none' }} onPointerDown={e => grab(id, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect x={-TW / 2} y={-TH / 2} width={TW} height={TH} rx="12" fill="#fef3c7" stroke="#b45309" strokeWidth="2" /><rect x={-TW / 2} y={-TH / 2} width={TW} height={TH} rx="12" fill={Art.fill.shade} opacity="0.45" />
      <circle cx={-TW / 2 + 14} cy="0" r="5" fill="#b45309" />
      <text x="6" y="2" textAnchor="middle" dominantBaseline="middle" fontSize={fs} fontWeight="700" fill="#1c1917">{it.word}</text>
    </g>;
  };

  const tubeTop = slotY(N - 1) - 40;
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Defs /><rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <defs><linearGradient id="wt-grad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={lowColor} /><stop offset="1" stopColor={highColor} /></linearGradient></defs>
        <rect x="92" y={tubeTop} width="36" height={BOT + 30 - tubeTop} rx="18" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
        <rect x="102" y={tubeTop + 10} width="16" height={BOT + 30 - tubeTop - 10} rx="8" fill="url(#wt-grad)" />
        <path d={`M 98 ${tubeTop + 18} V ${BOT + 8}`} stroke="#fff" strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" />
        <circle cx="110" cy={BOT + 42} r="28" fill={lowColor} stroke="#94a3b8" strokeWidth="3" /><circle cx="110" cy={BOT + 42} r="26" fill={Art.fill.sheen} />
        <Drawn lift x="42" y={BOT + 42} textAnchor="middle" dominantBaseline="middle" fontSize="50">{low}</Drawn>
        <Drawn lift x="42" y={tubeTop + 10} textAnchor="middle" dominantBaseline="middle" fontSize="50">{high}</Drawn>
        {slots.map((s, i) => <g key={i}>
          <line x1="128" y1={slotY(i)} x2={SX - TW / 2} y2={slotY(i)} stroke="#94a3b8" strokeWidth="3" />
          <rect id={'box-' + i} x={SX - TW / 2 - 4} y={slotY(i) - TH / 2 - 4} width={TW + 8} height={TH + 8} rx="14"
            fill="none" stroke="#475569" strokeWidth="2.5" strokeDasharray="8 6" />
        </g>)}
        <rect x={TX - TW / 2 - 16} y="36" width={TW + 32} height={H - 60} rx="18" fill="#1e1b4b" opacity="0.6" />
        {all.map(i => i.id).filter(id => !(drag && drag.id === id) && (slots.includes(id) || trayIds.includes(id))).map(tag)}
        {drag ? tag(drag.id) : null}
      </svg>
    </Panel>
  );
}
