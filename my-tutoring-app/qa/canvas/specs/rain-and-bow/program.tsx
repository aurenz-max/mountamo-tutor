function Display({ params, lumina }) {
  // Two words, one word (ready for kindergarten): rain and bow make rainbow. A toy machine has two windows on the left for
  // the small words and one big window on the right for the word they make. One window is empty. Three picture cards lie
  // below. A tap on any picture says its name; the child drags the card that belongs into the empty window.
  // params.first, params.second, params.whole: { name, emoji }, with exactly one left out (null): the empty window.
  // params.cards: three of { name, emoji }. params.answer: the name of the card that belongs.
  const W = 680, H = 460;
  const ok = v => (v && v.name && v.emoji ? v : null);
  const given = ok(params.first) || ok(params.second) || ok(params.whole);
  const windows = given ? [ok(params.first), ok(params.second), ok(params.whole)] : [{ name: 'rain', emoji: '🌧️' }, { name: 'bow', emoji: '🎀' }, null];
  const cards = (Array.isArray(params.cards) && params.cards.length ? params.cards : [{ name: 'umbrella', emoji: '☂️' }, { name: 'rainbow', emoji: '🌈' }, { name: 'present', emoji: '🎁' }]).slice(0, 3);
  const answer = params.answer || 'rainbow';
  const gap = Math.max(0, windows.findIndex(w => !w));
  const [inside, setInside] = useState(null); // the card in the empty window
  const [drag, setDrag] = useState(null);
  const [bounce, setBounce] = useState(null); // { who, n }
  const svgRef = useRef(null);

  useEffect(() => {
    const now = k => (windows[k] ? windows[k].name : inside === null ? 'empty' : cards[inside].name);
    lumina.goal(inside !== null && cards[inside].name === answer);
    lumina.scene({ firstWindow: now(0), secondWindow: now(1), bigWindow: now(2), cardsBelow: cards.filter((c, i) => i !== inside).map(c => c.name) });
  }, [inside]);

  const WIN = [{ x: 122, y: 160, r: 62 }, { x: 286, y: 160, r: 62 }, { x: 532, y: 160, r: 88 }];
  const point = e => svgPoint(svgRef.current, e);
  const hop = who => setBounce(b => ({ who, n: (b ? b.n : 0) + 1 }));
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), i = drag.i; setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { lumina.say(cards[i].name); hop('card-' + i); return; }
    const w = WIN[gap], near = Math.hypot(p.x - w.x, p.y - w.y) < w.r + 46;
    setInside(v => (near ? i : v === i ? null : v));
  };
  const hopping = who => (bounce && bounce.who === who ? { key: who + bounce.n, className: 'rbHop' } : { key: 'still', className: '' });
  const art = (emoji, size) => <Drawn y="3" textAnchor="middle" dominantBaseline="central" fontSize={size} style={{ pointerEvents: 'none' }}>{emoji}</Drawn>;
  const card = i => {
    const held = drag && drag.i === i, home = { x: 340 + (i - (cards.length - 1) / 2) * 186, y: 382, s: 1 }, w = WIN[gap];
    const p = held ? { x: drag.x, y: drag.y, s: 1.05 } : inside === i ? { x: w.x, y: w.y, s: w.r / 72 } : home, h = hopping('card-' + i);
    return <g key={i} id={'card-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${p.s})`, transition: held ? 'none' : 'transform .3s ease-out' }}>
      <g key={h.key} className={h.className}>{inside !== i && <rect x="-54" y="-50" width="118" height="116" rx="16" fill="#000" opacity="0.2" />}<rect x="-58" y="-58" width="116" height="116" rx="16" fill="#fffdf5" stroke="#64748b" strokeWidth="3" />{art(cards[i].emoji, 76)}</g>
    </g>;
  };
  const gear = (x, y, r, c) => <g transform={`translate(${x} ${y})`}>{Array.from({ length: 8 }, (_, i) => <rect key={i} x="-5" y={-r - 7} width="10" height="14" rx="2" fill={c} stroke={Art.line(c)} strokeWidth="1.5" transform={`rotate(${i * 45})`} />)}<circle r={r} fill={c} stroke={Art.line(c)} strokeWidth="2.5" /><circle r={r * 0.36} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="2" /></g>;
  const all = cards.map((_, i) => i);

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="rbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#865227" /><stop offset="1" stopColor="#3b4e72" /></linearGradient>
          <linearGradient id="rbBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f08a6b" /><stop offset="1" stopColor="#cf5a41" /></linearGradient>
          <linearGradient id="rbBig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fa8d8" /><stop offset="1" stopColor="#2f74ab" /></linearGradient>
          <clipPath id="rbView"><rect width={W} height={H} rx="14" /></clipPath>
          <style>{`.rbHop{animation:rbHop .5s ease-out}@keyframes rbHop{0%{transform:translateY(0)}35%{transform:translateY(-20px)}70%{transform:translateY(0)}84%{transform:translateY(-6px)}100%{transform:translateY(0)}}`}</style>
        </defs>
        <g clipPath="url(#rbView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#rbWall)" />{Array.from({ length: 14 }, (_, i) => <path key={i} d={`M ${i * 52 + 4} 0 V 300`} stroke="#f3d3a0" strokeWidth="10" opacity="0.07" />)}
            <rect y="288" width={W} height="172" fill="#3e2715" /><rect y="284" width={W} height="10" fill="#543318" /><path d="M 0 346 H 680 M 0 410 H 680" stroke="#8a5526" strokeOpacity="0.4" strokeWidth="3" />
            {/* the machine: two small windows, a pipe, one big window */}
            <ellipse cx="330" cy="296" rx="310" ry="11" fill="#000" opacity="0.25" />
            {[60, 340, 440, 620].map(x => <rect key={x} x={x - 12} y="256" width="24" height="38" rx="5" fill="#475569" stroke="#6eaaff" strokeWidth="2.5" />)}
            <rect x="350" y="138" width="90" height="44" fill="#94a3b8" stroke="#6eaaff" strokeWidth="3" /><path d="M 352 148 H 438" stroke="#e2e8f0" strokeWidth="6" />
            <path d="M 38 62 L 54 46 H 384 L 370 62 Z" fill="#f7ab92" stroke="#ff926e" strokeWidth="3" strokeLinejoin="round" /><rect x="34" y="62" width="336" height="200" rx="18" fill="url(#rbBody)" stroke="#7c2d12" strokeWidth="4" />
            <rect x="424" y="48" width="216" height="222" rx="26" fill="url(#rbBig)" stroke="#1e3a5f" strokeWidth="4" />
            {[[52, 80], [352, 80], [52, 244], [352, 244]].map(([x, y]) => <circle key={x + ',' + y} cx={x} cy={y} r="5" fill="#fde1d6" stroke="#ff976e" strokeWidth="1.5" />)}
            <path d="M 204 148 V 172 M 192 160 H 216" stroke="#fff7ed" strokeWidth="7" strokeLinecap="round" />
            {gear(396, 70, 17, '#fbbf24')}{gear(396, 226, 21, '#a3b18a')}
            <path d="M 378 160 H 408 M 398 150 L 410 160 L 398 170" fill="none" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            {WIN.map((w, k) => <g key={k} transform={`translate(${w.x} ${w.y})`}><circle r={w.r + 7} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="3" /><circle r={w.r} fill={windows[k] ? '#fffdf5' : '#334155'} stroke={windows[k] ? '#64748b' : '#cbd5e1'} strokeWidth="3" strokeDasharray={windows[k] ? undefined : '10 8'} /></g>)}
          </g>
          <circle id="gap" cx={WIN[gap].x} cy={WIN[gap].y} r="10" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />
          {windows.map((w, k) => { if (!w) return null; const h = hopping('window-' + k); return <g key={k} id={'window-' + k} onClick={() => { lumina.say(w.name); hop('window-' + k); }} style={{ cursor: 'pointer' }} transform={`translate(${WIN[k].x} ${WIN[k].y})`}><circle r={WIN[k].r} fill="#fff" fillOpacity="0.001" /><g key={h.key} className={h.className}>{art(w.emoji, k === 2 ? 108 : 76)}</g></g>; })}
          {all.filter(i => !(drag && drag.i === i)).map(card)}{drag && card(drag.i)}
        </g>
      </svg>
    </Panel>
  );
}
