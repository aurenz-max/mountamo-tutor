function Display({ params, lumina }) {
  // A play corner with one or two problems between children, and a tray of fixes. The child drags a fix onto a
  // problem; the corner then shows what each child has. Faces never change and nothing says whether the fix is fair.
  // params.spots: [{ id, kind: 'single' | 'pile' | 'broken' | 'leftout', thing (emoji), thingName, kids: [{ pic, name }] }]
  // params.tray: fix ids offered, in order.
  const FIXES = {
    turns: { pic: '⏳', name: 'take turns' },
    share: { pic: '🤲', name: 'share it out' },
    one: { pic: '👉', name: 'one keeps it' },
    away: { pic: '🚫', name: 'take it away' },
    rebuild: { pic: '🧱', name: 'fix it together' },
    room: { pic: '🪑', name: 'make room' },
    leave: { pic: '🚶', name: 'walk away' },
  };
  // Which fixes leave every child in a problem of this kind with what they came for.
  const FITS = { single: ['turns'], pile: ['share', 'turns'], broken: ['rebuild'], leftout: ['room'] };
  const spots = (Array.isArray(params.spots) ? params.spots : [
    { id: 'ball', kind: 'single', thing: '⚽', thingName: 'ball', kids: [{ pic: '👧', name: 'Ana' }, { pic: '👦', name: 'Ben' }] },
  ]).slice(0, 2);
  const tray = (Array.isArray(params.tray) ? params.tray : ['turns', 'one']).filter(f => FIXES[f]).slice(0, 4);

  const [fixes, setFixes] = useState({}); // spot id -> fix id
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const settled = s => (FITS[s.kind] || []).includes(fixes[s.id]);
  const goalMet = spots.every(settled);

  // What the corner shows for a problem after a fix, in words (for the tutor) — facts on screen, never fairness.
  const nowWords = s => {
    const f = fixes[s.id], a = s.kids[0].name, b = s.kids[1].name, c = s.kids[2] ? s.kids[2].name : '', t = s.thingName || 'thing';
    if (s.kind === 'single' || s.kind === 'pile') {
      const all = s.kind === 'pile' ? 'all the ' + t : 'the ' + t;
      if (f === 'turns') return a + ' has ' + all + ' first, then the timer passes it to ' + b;
      if (f === 'share') return s.kind === 'pile' ? a + ' and ' + b + ' each have half of the ' + t : 'the ' + t + ' cannot be split; it is still between them';
      if (f === 'one') return a + ' has ' + all + '; ' + b + ' has nothing';
      if (f === 'away') return 'the ' + t + ' is up on the shelf; nobody has it';
      return 'the ' + t + ' is between ' + a + ' and ' + b + '; both are reaching for it';
    }
    if (s.kind === 'broken') {
      if (f === 'rebuild') return a + ' and ' + b + ' have stacked the tower up again together';
      if (f === 'leave') return b + ' has walked away; the tower is still knocked down';
      return a + "'s tower is knocked down; " + b + ' knocked it over';
    }
    if (f === 'room') return 'there are three chairs; ' + a + ', ' + b + ' and ' + c + ' all sit at the table';
    if (f === 'leave') return c + ' has walked away; ' + a + ' and ' + b + ' sit at the table';
    if (f === 'away') return 'the chairs are gone; all three children stand';
    return a + ' and ' + b + ' sit on the two chairs; ' + c + ' stands with no chair';
  };

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      fixesOnTray: tray.map(f => FIXES[f].name),
      corner: spots.map(s => ({
        children: s.kids.map(k => k.name).join(', '),
        fixPlaced: fixes[s.id] ? FIXES[fixes[s.id]].name : 'none yet',
        now: nowWords(s),
      })),
    });
  }, [fixes, goalMet]);

  const W = 680, TOP = 14, SH = 236, TRAY_Y = 268, TW = 136, TH = 104, H = 388;
  const sw = spots.length === 1 ? 640 : 312;
  const spotBox = i => ({ x: 20 + i * (sw + 16), y: TOP, w: sw, h: SH });
  const trayAt = k => ({ x: (W - (tray.length * TW + (tray.length - 1) * 16)) / 2 + k * (TW + 16), y: TRAY_Y });

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (f, e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = pointOf(e); setDrag({ f, x: p.x, y: p.y }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const p = pointOf(e), f = drag.f;
    setDrag(null);
    const hit = spots.findIndex((s, i) => { const b = spotBox(i); return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; });
    if (hit >= 0) setFixes(m => ({ ...m, [spots[hit].id]: f }));
  };

  const em = (x, y, pic, size, key, opacity) => SIGN[pic] ? sign(pic, x, y, size) : (
    <Drawn key={key} x={x} y={y} lift={pic === '⚽' || pic === '🪑' || undefined} textAnchor="middle" dominantBaseline="middle" fontSize={size} opacity={opacity || 1}>{pic}</Drawn>
  );
  // The children are drawn whole: on the rug, on a chair or standing.
  const WHO = { '👧': 'girl', '👦': 'boy', '🧒': 'child', '👧🏽': 'mia', '👦🏻': 'sam' };
  const kid = (x, foot, h, pic, how, key) => <Drawn key={key} thing={`${WHO[pic] || 'child'}-${how}`} x={x} y={foot - h * 0.154} textAnchor="middle" fontSize={h / 1.3} />;
  const nameTag = (x, y, name, key) => <text key={key} x={x} y={y} textAnchor="middle" fontSize="15" fill="#cbd5e1">{name}</text>;
  const passArrow = (x1, x2, y) => (
    <g>
      <line x1={x1} y1={y} x2={x2 - 8} y2={y} stroke="#94a3b8" strokeWidth="3" strokeDasharray="6 5" />
      <path d={`M ${x2 - 14} ${y - 8} L ${x2} ${y} L ${x2 - 14} ${y + 8}`} fill="none" stroke="#94a3b8" strokeWidth="3" />
      {sign('⏳', (x1 + x2) / 2, y - 24, 28)}
    </g>
  );
  const shelf = (cx, y, pic, n) => (
    <g>
      <rect x={cx - 60} y={y + 20} width="120" height="9" rx="3" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1.5" />
      {em(cx, y, pic, n > 1 ? 30 : 38, 'sh')}
      {n > 1 && em(cx + 28, y, pic, 30, 'sh2')}
    </g>
  );
  const crayons = (cx, cy, n, key) => Array.from({ length: n }, (_, k) => em(cx + ((k % 3) - 1) * 26, cy + (Math.floor(k / 3) - (n > 3 ? 0.5 : 0)) * 34, '🖍️', 30, key + k));
  const BLOCKS = ['#ef4444', '#3b82f6', '#eab308', '#22c55e'];
  // The cards for an idea, not a thing, carry a plain sign: an hourglass, a hand-over arrow to one side, a crossed ring.
  const SIGN = { '⏳': 1, '👉': 1, '🚫': 1 };
  const sign = (pic, x, y, s) => <g transform={`translate(${x}, ${y}) scale(${s / 46})`} fill="none" stroke="#cfe0fb" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'none' }}>
    {pic === '⏳' ? <g><path d="M -13 -18 C -13 -5 -3 -4 -3 0 C -3 4 -13 5 -13 18 H 13 C 13 5 3 4 3 0 C 3 -4 13 -5 13 -18 Z" fill="#16305a" strokeWidth="3" /><path d="M -8 -9 H 8 L 0 -1 Z M -10 16 Q 0 3 10 16 Z" fill="#f3c969" stroke="none" /><path d="M -17 -20 H 17 M -17 20 H 17" stroke="#d69a62" strokeWidth="5" /></g>
      : pic === '👉' ? <path d="M -20 0 H 17 M 5 -13 L 19 0 L 5 13" /> : <path d="M 18 0 A 18 18 0 1 1 -18 0 A 18 18 0 1 1 18 0 M -12.5 -12.5 L 12.5 12.5" />}</g>;
  const block = (k, c, x, y, turn) => <g key={k} transform={turn}><rect x={x} y={y} width="44" height="32" rx="5" fill={c} /><rect x={x} y={y} width="44" height="32" rx="5" fill={Art.fill.shade} stroke={Art.line(c)} strokeWidth="2" /></g>;
  const tower = (cx, base, up) => BLOCKS.map((c, k) => up
    ? block(k, c, cx - 22, base - 34 - k * 34)
    : block(k, c, cx - 80 + k * 42 + (k % 2) * 6, base - 30 + (k % 2) * 6, `rotate(${[-18, 12, -8, 22][k]} ${cx - 58 + k * 42} ${base - 14})`));

  const spotPic = (s, i) => {
    const b = spotBox(i), f = fixes[s.id], cx = b.x + b.w / 2, ax = b.x + 54, bx = b.x + b.w - 54, ky = b.y + 120, ny = b.y + 166;
    const kidA = s.kids[0], kidB = s.kids[1], kidC = s.kids[2];
    let inner = null;
    if (s.kind === 'single' || s.kind === 'pile') {
      const pile = s.kind === 'pile';
      const thingAt = (x, y, n, key) => (pile ? crayons(x, y, n, key) : em(x, y, s.thing, 46, key));
      const nearA = ax + (pile ? 84 : 62), nearB = bx - (pile ? 84 : 62);
      inner = <g>
        {kid(ax, ny - 14, 96, kidA.pic, 'sitting', 'a')}{nameTag(ax, ny, kidA.name, 'an')}
        {kid(bx, ny - 14, 96, kidB.pic, 'sitting', 'b')}{nameTag(bx, ny, kidB.name, 'bn')}
        {f === 'turns' && <g>{thingAt(nearA, ky, 6, 't')}{passArrow(nearA + (pile ? 50 : 34), nearB + 10, ky)}</g>}
        {f === 'share' && pile && <g>{thingAt(nearA, ky, 3, 'l')}{thingAt(nearB, ky, 3, 'r')}</g>}
        {f === 'one' && thingAt(nearA, ky, 6, 't')}
        {f === 'away' && shelf(cx, b.y + 44, pile ? '🖍️' : s.thing, pile ? 2 : 1)}
        {(!f || (f === 'share' && !pile) || f === 'rebuild' || f === 'room' || f === 'leave') && thingAt(cx, ky, 6, 't')}
      </g>;
    } else if (s.kind === 'broken') {
      const gone = f === 'leave';
      inner = <g>
        {kid(ax, ny - 14, 96, kidA.pic, 'sitting', 'a')}{nameTag(ax, ny, kidA.name, 'an')}
        {gone ? em(bx, ky, '🚶', 80, 'b', 0.55) : kid(bx, ny - 14, 96, kidB.pic, 'sitting', 'b')}{nameTag(bx, ny, kidB.name, 'bn')}
        {tower(cx, f === 'rebuild' ? b.y + 176 : b.y + 218, f === 'rebuild')}
      </g>;
    } else {
      const xs = [b.x + b.w * 0.2, b.x + b.w * 0.42, b.x + b.w * 0.8];
      const chairs = f === 'away' ? 0 : f === 'room' ? 3 : 2, gone = f === 'leave';
      inner = <g>
        {em(b.x + b.w * 0.31, b.y + 56, '🍎', 30, 'sn')}
        <rect x={b.x + b.w * 0.12} y={b.y + 74} width={b.w * (f === 'room' ? 0.76 : 0.38)} height="10" rx="3" fill={Art.fill.wood} stroke="#ffcf96" strokeWidth="1.5" />
        {[kidA, kidB, kidC].map((k, n) => <g key={n}>
          {gone && n === 2 ? em(xs[n], ky + 30, '🚶', 84, 'k' + n, 0.55) : kid(xs[n], b.y + 206, 116, k.pic, n < chairs ? 'on-chair' : 'standing', 'k' + n)}
          {nameTag(xs[n], b.y + 222, k.name, 'n' + n)}
        </g>)}
      </g>;
    }
    return <g key={s.id} id={'spot-' + s.id}>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="16" fill="#0f172a" fillOpacity="0.35" stroke="#7b8fb5" strokeWidth="2" strokeDasharray="6 5" />
      <Art.Rug x={cx} y={ky + 34} rx={b.w * 0.43} ry={56} color={i ? '#5eead4' : '#a78bfa'} />
      {inner}
      {f && <g>
        <circle cx={b.x + 36} cy={b.y + 36} r="24" fill="#334155" stroke="#22d3ee" strokeWidth="2.5" />
        {em(b.x + 36, b.y + 37, FIXES[f].pic, 26, 'badge')}
      </g>}
    </g>;
  };

  const fixCard = (f, k) => {
    const held = drag && drag.f === f, t = trayAt(k);
    const x = held ? drag.x - TW / 2 : t.x, y = held ? drag.y - TH / 2 : t.y;
    return <g key={f} id={'fix-' + f} transform={`translate(${x}, ${y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(f, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      <rect width={TW} height={TH} rx="14" fill={held ? '#334155' : '#1e293b'} stroke="#64748b" strokeWidth="2" />
      {SIGN[FIXES[f].pic] ? sign(FIXES[f].pic, TW / 2, 44, 46) : <Drawn x={TW / 2} y="44" textAnchor="middle" dominantBaseline="middle" fontSize="52" lift>{FIXES[f].pic}</Drawn>}
      <text x={TW / 2} y="90" textAnchor="middle" fontSize="16" fill="#e2e8f0">{FIXES[f].name}</text>
    </g>;
  };
  const order = tray.map((f, k) => [f, k]).sort((a, b) => (drag && drag.f === a[0] ? 1 : drag && drag.f === b[0] ? -1 : 0));

  return (
    <Panel title="Play Corner" caption="Drag a card onto the children to try it. Drag another card to change it.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="room" ground={150} window={false} decor={false} />
        {spots.map(spotPic)}
        {order.map(([f, k]) => fixCard(f, k))}
      </svg>
    </Panel>
  );
}
