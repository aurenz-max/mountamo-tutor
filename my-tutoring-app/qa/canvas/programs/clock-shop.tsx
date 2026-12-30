function Display({ params, lumina }) {
  // 'set': turn a customer's clock to the ticket time. The hands are geared: turning one turns the other.
  // 'order': hang the shelf clocks on the hooks, earliest time first. Up to five clocks; a clock's hour may be 0-23 so a
  //   whole day sorts by the real time, and clock.pic draws what happens then (breakfast, school, bed) under it.
  // params.heard (set mode): the ticket is blank and the time is only said in the ask.
  const mode = params?.mode ?? 'set';
  const h = params?.hour ?? 3;
  const m = params?.minute ?? 0;
  const start = params?.start ?? { hour: 10, minute: 0 };
  const ticket = params?.ticket ?? null;
  const ref = params?.ref ?? null;
  const numbers = params?.numbers ?? true;
  const clocks = params?.clocks ?? [{ hour: 10, minute: 0 }, { hour: 7, minute: 30 }, { hour: 9, minute: 30 }, { hour: 7, minute: 0 }];
  const digits = params?.digits ?? false;

  const toT = (hr, mi) => ((hr % 12) * 60 + mi) % 720;
  const target = toT(h, m);
  const [T, setT] = useState(toT(start.hour, start.minute));
  const [drag, setDrag] = useState(null);
  const [hooks, setHooks] = useState(() => Array(Math.min(5, (params?.clocks ?? [0, 0, 0, 0]).length)).fill(null));
  const [held, setHeld] = useState(null);
  const svgRef = useRef(null);

  const word = (n) => (n === 0 ? 12 : n);
  const say = (t) => {
    const hr = word(Math.floor(t / 60)), mi = t % 60;
    if (mi === 0) return hr + " o'clock";
    if (mi === 30) return 'half past ' + hr;
    return hr + ':' + String(mi).padStart(2, '0');
  };
  const shortWords = (t) => {
    const hr = Math.floor(t / 60), mi = t % 60;
    if (mi === 0) return 'on ' + word(hr);
    if (mi === 30) return 'halfway between ' + word(hr) + ' and ' + word((hr + 1) % 12);
    return 'between ' + word(hr) + ' and ' + word((hr + 1) % 12);
  };
  const longWords = (t) => (t % 60 === 0 ? '12' : String((t % 60) / 5));
  const ticketText = ticket ?? h + ':' + String(m).padStart(2, '0');
  const times = clocks.map((c) => toT(c.hour, c.minute));
  const dayT = clocks.map((c) => c.hour * 60 + c.minute); // the order of the day, not of the face
  const sorted = [...dayT].sort((a, b) => a - b);
  const N = Math.min(5, clocks.length);
  const heard = params?.heard === true;

  useEffect(() => {
    if (mode === 'set') {
      lumina.goal(T === target);
      const s = { ticketSays: heard ? 'nothing (the time is said aloud)' : ticketText, customerClockLongHandPointsAt: longWords(T), customerClockShortHandIs: shortWords(T), clockFaceHasNumbers: numbers };
      if (ref) s[ref.label + 'ClockShows'] = say(toT(ref.hour, ref.minute));
      lumina.scene(s);
    } else {
      lumina.goal(hooks.slice(0, N).every((c, j) => c !== null && dayT[c] === sorted[j]));
      const desc = (i) => (clocks[i].what ? clocks[i].what + ': ' : '') + 'long hand on ' + longWords(times[i]) + ', short hand ' + shortWords(times[i]);
      lumina.scene({
        hooksFirstToLast: hooks.slice(0, N).map((c) => (c === null ? 'empty' : desc(c))),
        clocksOnShelf: clocks.slice(0, N).map((_, i) => i).filter((i) => !hooks.includes(i)).map(desc),
      });
    }
  }, [T, hooks]);

  useEffect(() => {
    if (mode === 'set' && ref) {
      lumina.answer(say(target), [
        { says: say(toT(ref.hour, ref.minute)), because: 'set the ' + ref.label + ' time itself' },
        { says: say((toT(ref.hour, ref.minute) + 30) % 720), because: 'took one hour as half an hour' },
      ]);
    }
  }, []);

  const C = { x: 478, y: 206 }, R = 160;
  const tip = (cx, cy, a, r) => ({ x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) });
  const angleOf = (p, cx, cy) => { let a = Math.atan2(p.x - cx, -(p.y - cy)); if (a < 0) a += 2 * Math.PI; return a; };

  // Turning a hand moves the whole time. The long hand moves in 5-minute steps and carries the hour past 12;
  // the short hand snaps to each hour and each half hour.
  const turn = (which, e) => {
    const a = angleOf(svgPoint(svgRef.current, e), C.x, C.y);
    if (which === 'hour') { setT((Math.round(a / (Math.PI / 12)) % 24) * 30); return; }
    setT((t) => {
      const mm = (Math.round(a / (Math.PI / 6)) % 12) * 5;
      let d = mm - (t % 60);
      if (d > 30) d -= 60;
      if (d <= -30) d += 60;
      return (t + d + 720) % 720;
    });
  };
  const grabHand = (which, e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ which }); };

  const STEP = N > 4 ? 126 : 150, X0 = N > 4 ? 88 : 116;
  const HOOK = (j) => ({ x: X0 + j * STEP, y: 120 });
  const SHELF = (i) => ({ x: X0 + i * STEP, y: 298 });
  const grabClock = (i, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setHeld({ i, x: p.x, y: p.y });
  };

  const move = (e) => {
    if (drag) turn(drag.which, e);
    if (held) { const p = svgPoint(svgRef.current, e); setHeld({ ...held, x: p.x, y: p.y }); }
  };
  const drop = (e) => {
    if (drag) { turn(drag.which, e); setDrag(null); }
    if (held) {
      const p = svgPoint(svgRef.current, e);
      let best = -1, dist = 1e9;
      for (let j = 0; j < N; j++) { const q = HOOK(j); const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < dist) { dist = d; best = j; } }
      setHooks((hs) => {
        const next = hs.map((c) => (c === held.i ? null : c));
        if (dist < 80) { const from = hs.indexOf(held.i); if (from >= 0 && next[best] !== null) next[from] = next[best]; next[best] = held.i; }
        return next;
      });
      setHeld(null);
    }
  };

  const face = (cx, cy, r, t, withNumbers, opts) => {
    const minA = ((t % 60) / 60) * 2 * Math.PI;
    const hourA = (t / 720) * 2 * Math.PI;
    const hand = (which, a, len, width, color) => {
      const q = tip(cx, cy, a, len);
      const live = opts && opts.live;
      return (
        <g id={live ? 'hand-' + which : undefined} onPointerDown={live ? (e) => grabHand(which, e) : undefined} style={{ cursor: live ? 'grab' : 'inherit', touchAction: 'none' }}>
          {live ? <line x1={cx} y1={cy} x2={q.x} y2={q.y} stroke="transparent" strokeWidth="30" strokeLinecap="round" /> : null}
          <line x1={cx} y1={cy} x2={q.x} y2={q.y} stroke={color} strokeWidth={width} strokeLinecap="round" />
          {live ? <circle cx={q.x} cy={q.y} r="22" fill="transparent" /> : null}
        </g>
      );
    };
    return (
      <g>
        <circle cx={cx} cy={cy + r * 0.04} r={r + r * 0.05} fill="#020617" opacity="0.6" />
        <circle cx={cx} cy={cy} r={r + r * 0.05} fill={opts && opts.rim ? opts.rim : Art.fill.wood} />
        <circle cx={cx} cy={cy} r={r} fill="#f8fafc" stroke="#d6d3d1" strokeWidth="2" />
        {Array.from({ length: 60 }, (_, k) => {
          const a = (k * Math.PI) / 30, big = k % 5 === 0;
          if (r < 80 && !big) return null;
          const p1 = tip(cx, cy, a, r - r * 0.03), p2 = tip(cx, cy, a, r - r * (big ? (r < 100 ? 0.09 : 0.12) : 0.06));
          return <line key={k} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#334155" strokeWidth={big ? Math.max(2, r * 0.02) : 1.2} />;
        })}
        {withNumbers ? Array.from({ length: 12 }, (_, k) => { const p = tip(cx, cy, ((k + 1) * Math.PI) / 6, r < 100 ? r * 0.66 : r * 0.76); return <text key={k} x={p.x} y={p.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize={r < 100 ? Math.max(12, r * 0.2) : r * 0.15} fontWeight="700" fill="#0f172a">{k + 1}</text>; }) : null}
        {hand('hour', hourA, r * 0.42, Math.max(5, r * 0.065), '#1e293b')}
        {hand('min', minA, r * 0.6, Math.max(3, r * 0.032), '#0891b2')}
        <circle cx={cx} cy={cy} r={Math.max(4, r * 0.055)} fill="#1e293b" />
      </g>
    );
  };

  if (mode === 'order') {
    const clockAt = (i, x, y) => (
      <g key={'c' + i} id={'clock-' + i} onPointerDown={(e) => grabClock(i, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
        {face(x, y, 54, times[i], numbers, { rim: '#475569' })}
        {clocks[i].pic ? <g><circle cx={x + 44} cy={y + 44} r="21" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" /><Drawn x={x + 44} y={y + 45} textAnchor="middle" dominantBaseline="middle" fontSize="26">{clocks[i].pic}</Drawn></g> : null}
        {digits ? <text x={x} y={y + 76} textAnchor="middle" fontSize="18" fontWeight="700" fill="#fbbf24" fontFamily="monospace">{Math.floor(times[i] / 60) === 0 ? 12 : Math.floor(times[i] / 60)}:{String(times[i] % 60).padStart(2, '0')}</text> : null}
      </g>
    );
    return (
      <Panel title="Clock Shop" caption="Drag each clock up onto a hook.">
        <svg ref={svgRef} viewBox="0 0 680 400" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
          <rect width="680" height="400" fill="#0f172a" /><Art.Defs />
          <rect x="16" y="16" width="648" height="210" rx="14" fill="#1e293b" stroke="#334155" />
          <text x="40" y="44" fontSize="16" fill="#cbd5e1">{params?.firstWord ?? 'morning'}</text>
          <text x="640" y="44" textAnchor="end" fontSize="16" fill="#cbd5e1">{params?.lastWord ?? 'lunch'}</text>
          <line x1="150" y1="40" x2="530" y2="40" stroke="#64748b" strokeWidth="2" />
          <path d="M530 34 L542 40 L530 46" fill="#64748b" />
          {Array.from({ length: N }, (_, j) => j).map((j) => { const q = HOOK(j); return (
            <g key={'h' + j} id={'hook-' + j}>
              <circle cx={q.x} cy={q.y} r="60" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 6" />
              <circle cx={q.x} cy={q.y - 66} r="5" fill="#94a3b8" />
            </g>
          ); })}
          <rect x="16" y="358" width="648" height="10" rx="4" fill={Art.fill.wood} stroke="#fdba74" strokeWidth="1.5" />
          {Array.from({ length: N }, (_, i) => i).map((i) => {
            if (held && held.i === i) return null;
            const j = hooks.indexOf(i);
            const p = j >= 0 ? HOOK(j) : SHELF(i);
            return clockAt(i, p.x, p.y);
          })}
          {held ? clockAt(held.i, held.x, held.y) : null}
        </svg>
      </Panel>
    );
  }

  return (
    <Panel title="Clock Shop" caption="Drag a hand to turn it. The two hands turn together.">
      <svg ref={svgRef} viewBox="0 0 680 400" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="400" fill="#0f172a" /><Art.Defs />
        {heard ? null : <g id="ticket">
          <rect x="24" y="28" width="230" height={ticket ? 112 : 104} rx="10" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
          <circle cx="44" cy="48" r="6" fill="#0f172a" />
          <text x="60" y="54" fontSize="15" fill="#78350f">set this clock to</text>
          {ticket
            ? ticket.split('\n').map((line, k) => <text key={k} x="139" y={92 + k * 30} textAnchor="middle" fontSize="24" fontWeight="800" fill="#1c1917">{line}</text>)
            : <text x="139" y="104" textAnchor="middle" fontSize="44" fontWeight="800" fill="#1c1917" fontFamily="monospace">{ticketText}</text>}
        </g>}
        {ref ? (
          <g id="ref-clock">
            {face(139, 270, 70, toT(ref.hour, ref.minute), true, { rim: '#475569' })}
            <text x="139" y="372" textAnchor="middle" fontSize="18" fill="#cbd5e1">{ref.label}</text>
          </g>
        ) : null}
        <g id="customer-clock">{face(C.x, C.y, R, T, numbers, { live: true })}</g>
        {Array.from({ length: 12 }, (_, k) => { const p = tip(C.x, C.y, (k * Math.PI) / 6, R * 0.76); return <circle key={'m' + k} id={'min-spot-' + k} cx={p.x} cy={p.y} r="2" fill="transparent" pointerEvents="none" />; })}
        {Array.from({ length: 24 }, (_, k) => { const p = tip(C.x, C.y, (k * Math.PI) / 12, R * 0.76); return <circle key={'h' + k} id={'hour-spot-' + k} cx={p.x} cy={p.y} r="2" fill="transparent" pointerEvents="none" />; })}
      </svg>
    </Panel>
  );
}
