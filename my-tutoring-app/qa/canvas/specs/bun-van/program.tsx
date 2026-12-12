// Bun van (3.OA.B.5; built for mult.leftover-not-multiplied). An order is written as a fact (8 × 7) and the van already
// holds an easier fact (8 × 5). The child loads only the buns that are missing, or takes off the ones too many. The
// slip and the van's crate show the two facts and nothing else: no trays and no counts at rest. Where the baker is
// there, "Open the van" lays the van's buns out on one tray for each group and deals the child's buns onto them, so a
// load of "2 more" finishes one tray and leaves the rest short. Check judges the cart, never the opened van.
function Display({ params, lumina }) {
  const pair = (v, d) => (Array.isArray(v) && v.length === 2 ? v.map(Number) : d);
  const [orderTrays, orderEach] = pair(params.order, [8, 7]);
  const [vanTrays, vanEach] = pair(params.van, [8, 5]);
  const baker = params.baker === true;
  const need = Math.abs(orderTrays * orderEach - vanTrays * vanEach);
  const off = orderTrays * orderEach < vanTrays * vanEach; // the van holds too many
  const MAX = 40;
  const [cart, setCart] = useState(0);
  const [dealt, setDealt] = useState(-1); // buns dealt from the cart (or lifted off the trays); -1 while the van is shut
  const open = dealt >= 0;

  // Where each bun goes: tray by tray, the gaps of the first tray before the second.
  const trays = Array.from({ length: Math.max(orderTrays, vanTrays) }, (_, t) => {
    const has = t < vanTrays ? vanEach : 0, want = t < orderTrays ? orderEach : 0;
    return { has, want, change: Math.abs(want - has) };
  });
  let left = Math.max(0, dealt);
  const now = trays.map(k => { const d = Math.min(k.change, left); left -= d; return off ? k.has - d : k.has + d; });
  const moves = Math.min(cart, need);
  const done = open && dealt >= moves;

  useEffect(() => {
    const perTray = orderEach !== vanEach, gap = Math.abs(orderEach - vanEach) + Math.abs(orderTrays - vanTrays);
    const misrules = [
      { says: gap, because: perTray ? `took the ${gap} as ${gap} buns in all, not ${gap} for every group` : `took the ${gap} as ${gap} buns, not ${gap} whole groups` },
      { says: perTray ? orderTrays : orderEach, because: perTray ? 'changed every group by only one bun' : 'changed the order by only one group' },
    ].filter((m, i, all) => m.says !== need && all.findIndex(x => x.says === m.says) === i);
    lumina.answer(need, misrules);
  }, []);
  useEffect(() => {
    if (!open || dealt >= moves) return undefined;
    const id = setTimeout(() => setDealt(n => n + 1), 90);
    return () => clearTimeout(id);
  }, [dealt]);
  useEffect(() => {
    lumina.goal(cart === need);
    lumina.scene({
      orderSlip: `${orderTrays} × ${orderEach} buns`,
      crateInTheVan: `${vanTrays} × ${vanEach} buns`,
      cartIsFor: off ? 'buns taken off the van' : 'buns to add to the van',
      bunsTheChildMoved: cart,
      ...(baker ? { van: !open ? 'shut' : done ? 'open, buns laid out on trays' : 'open, buns being moved' } : {}),
      ...(done ? { bunsOnEachTray: now.join(', '), placesOnEachTray: orderEach } : {}),
    });
  }, [cart, dealt]);
  const change = d => { setDealt(-1); setCart(n => Math.max(0, Math.min(MAX, n + d))); };

  const bun = (x, y, r, k, fresh) => (
    <g key={k} pointerEvents="none">
      <ellipse cx={x} cy={y + r * 0.75} rx={r * 0.95} ry={r * 0.3} fill="#000" opacity="0.3" />
      <ellipse cx={x} cy={y + r * 0.2} rx={r} ry={r * 0.72} fill="#fcd9a0" stroke="#78350f" strokeWidth="0.8" />
      <path d={`M ${x - r} ${y + r * 0.2} Q ${x - r} ${y - r * 0.85} ${x} ${y - r * 0.85} Q ${x + r} ${y - r * 0.85} ${x + r} ${y + r * 0.2} Z`} fill={fresh ? '#b45309' : '#d97706'} stroke="#78350f" strokeWidth="0.8" />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.45} rx={r * 0.32} ry={r * 0.15} fill="#fff" opacity="0.5" />
    </g>
  );
  const onCart = off ? cart : cart - (open ? Math.min(dealt, cart) : 0);
  const at = i => ({ x: 64 + (i % 20) * 27 + Math.floor((i % 20) / 5) * 13, y: i < 20 ? 417 : 452 });

  // The opened van: one tray for each group, as long as the order needs.
  const rowH = Math.min(50, 296 / trays.length), PX = 36, r = Math.min(13, rowH * 0.34);
  const top = 26 + (296 - rowH * trays.length) / 2;
  const tray = (k, t) => {
    const y = top + t * rowH, n = now[t], x0 = 44, len = orderEach * PX;
    return (
      <g key={'t' + t}>
        <polygon points={`${x0},${y + rowH - 13} ${x0 + 8},${y + 7} ${x0 + len + 8},${y + 7} ${x0 + len},${y + rowH - 13}`} fill="#92400e" stroke="#451a03" strokeWidth="1" />
        <rect x={x0} y={y + rowH - 13} width={len} height="7" rx="1.5" fill="#b45309" stroke="#451a03" strokeWidth="1" />
        {Array.from({ length: Math.max(orderEach, n) }, (_, i) => {
          const x = x0 + PX / 2 + 4 + i * PX, cy = y + rowH / 2 - 3;
          return i < n ? bun(x, cy, r, i, !off && i >= k.has)
            : <ellipse key={i} cx={x} cy={cy} rx={r} ry={r * 0.7} fill="none" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="4 3" />;
        })}
      </g>
    );
  };
  const wheel = x => (
    <g key={x}>
      <circle cx={x} cy="304" r="29" fill="#1c1917" stroke="#44403c" strokeWidth="2" />
      <circle cx={x} cy="304" r="17" fill="#cbd5e1" /><circle cx={x} cy="304" r="17" fill="url(#shade)" />
      {[0, 60, 120].map(a => <line key={a} x1={x} y1="291" x2={x} y2="317" stroke="#475569" strokeWidth="3" transform={`rotate(${a} ${x} 304)`} />)}
      <circle cx={x} cy="304" r="5" fill="#475569" />
    </g>
  );
  const van = (
    <g>
      <ellipse cx="232" cy="332" rx="212" ry="9" fill="#000" opacity="0.4" />
      <polygon points="28,70 42,54 334,54 320,70" fill="#f1f5f9" />
      <polygon points="320,70 334,54 334,120 320,130" fill="#94a3b8" />
      <path d="M 320 128 L 366 128 Q 382 130 392 152 L 408 196 Q 430 202 432 222 L 432 300 L 320 300 Z" fill="#0e7490" stroke="#083344" strokeWidth="2" />
      <path d="M 332 142 H 362 Q 372 144 380 160 L 393 194 H 332 Z" fill="#bae6fd" stroke="#083344" strokeWidth="2" />
      <path d="M 340 190 L 356 146 H 366 L 352 190 Z" fill="#fff" opacity="0.4" />
      <rect x="28" y="70" width="292" height="230" rx="6" fill="#0891b2" stroke="#083344" strokeWidth="2" />
      <rect x="28" y="70" width="292" height="230" rx="6" fill="url(#shade)" />
      <path d="M 320 128 L 366 128 Q 382 130 392 152 L 408 196 Q 430 202 432 222 L 432 300 L 320 300 Z" fill="url(#shade)" />
      {[40, 308].map(x => [84, 120, 160, 200, 240, 284].map(y => <circle key={x + '-' + y} cx={x} cy={y} r="2" fill="#083344" />))}
      <rect x="336" y="208" width="18" height="5" rx="2" fill="#e2e8f0" />
      <circle cx="424" cy="232" r="18" fill="#fde68a" opacity="0.18" /><circle cx="424" cy="232" r="9" fill="#fde68a" stroke="#083344" strokeWidth="2" />
      <rect x="414" y="276" width="26" height="12" rx="4" fill="#64748b" />
      <rect x="24" y="286" width="404" height="16" rx="3" fill="#083344" />
      {/* the open side of the van, with the shut crate in it */}
      <rect x="56" y="96" width="236" height="166" rx="8" fill="#0f172a" stroke="#083344" strokeWidth="3" />
      <polygon points="78,142 92,128 284,128 270,142" fill="#d9a066" stroke="#451a03" strokeWidth="1" />
      <polygon points="270,142 284,128 284,240 270,254" fill="#78350f" stroke="#451a03" strokeWidth="1" />
      {[0, 1, 2, 3].map(i => <rect key={i} x="78" y={142 + i * 28} width="192" height="28" fill="#a16207" stroke="#451a03" strokeWidth="1" />)}
      <rect x="78" y="142" width="192" height="112" fill="url(#shade)" />
      <rect x="102" y="160" width="144" height="74" rx="6" fill="#f8fafc" stroke="#451a03" strokeWidth="1.5" />
      <text x="174" y="198" textAnchor="middle" fontSize="32" fontWeight="700" fill="#0f172a">{`${vanTrays} × ${vanEach}`}</text>
      <text x="174" y="222" textAnchor="middle" fontSize="16" fill="#44403c">buns</text>
      {[104, 366].map(wheel)}
    </g>
  );
  return (
    <Panel title="Bun Van" caption={off ? 'Tap the buns on the right to take them off the van. Tap the cart to put one back.' : 'Tap the buns on the right to load the cart. Tap the cart to take one off.'}>
      <svg viewBox="0 0 680 510" style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.38" /></linearGradient>
        </defs>
        <rect width="680" height="510" fill="#0f172a" />
        {open ? <g><rect x="20" y="16" width="430" height="316" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />{trays.map(tray)}</g> : van}

        {/* the order slip */}
        <g>
          <rect x="482" y="14" width="172" height="98" rx="4" fill="#000" opacity="0.35" transform="translate(4 5)" />
          <rect x="482" y="14" width="172" height="98" rx="4" fill="#fef9c3" />
          <text x="568" y="40" textAnchor="middle" fontSize="15" fill="#44403c">Order</text>
          <text x="568" y="78" textAnchor="middle" fontSize="30" fontWeight="700" fill="#0f172a">{`${orderTrays} × ${orderEach}`}</text>
          <text x="568" y="104" textAnchor="middle" fontSize="15" fill="#44403c">buns</text>
          <circle cx="568" cy="16" r="6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
        </g>
        <rect x="468" y="122" width="196" height={baker ? 222 : 160} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="566" y="148" textAnchor="middle" fontSize="16" fill="#cbd5e1">{off ? 'Take off the van' : 'From the shelf'}</text>
        <g id="one" onPointerDown={() => cart + 1 <= MAX && change(1)} style={{ cursor: 'pointer' }} opacity={cart + 1 <= MAX ? 1 : 0.4}>
          <rect x="480" y="160" width="82" height="108" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {bun(521, 208, 17, 'one')}
          <text x="521" y="257" textAnchor="middle" fontSize="15" fill="#e2e8f0">1 bun</text>
        </g>
        <g id="five" onPointerDown={() => cart + 5 <= MAX && change(5)} style={{ cursor: 'pointer' }} opacity={cart + 5 <= MAX ? 1 : 0.4}>
          <rect x="570" y="160" width="82" height="108" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
          {[[597, 192], [625, 192], [586, 218], [611, 218], [636, 218]].map(([x, y], i) => bun(x, y, 12, 'f' + i))}
          <text x="611" y="257" textAnchor="middle" fontSize="15" fill="#e2e8f0">5 buns</text>
        </g>
        {baker ? (
          <g id="open" onPointerDown={() => setDealt(0)} style={{ cursor: 'pointer' }}>
            <rect x="480" y="282" width="172" height="48" rx="10" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x="566" y="312" textAnchor="middle" fontSize="16" fill="#e2e8f0">Open the van</text>
          </g>
        ) : null}

        {/* the cart */}
        <text x="36" y="372" fontSize="16" fill="#cbd5e1">{off ? 'Buns taken off' : 'Buns to add'}</text>
        <ellipse cx="340" cy="503" rx="300" ry="5" fill="#000" opacity="0.4" />
        <polygon points="32,396 46,384 654,384 640,396" fill="#94a3b8" />
        <rect x="32" y="396" width="608" height="78" fill="#334155" />
        <polygon points="640,396 654,384 654,462 640,474" fill="#475569" />
        <g id="cart" onPointerDown={() => onCart > 0 && change(-1)} style={{ cursor: onCart > 0 ? 'pointer' : 'default' }}>
          {onCart > 0 ? <rect x="32" y="396" width="608" height="78" fill="#000" fillOpacity="0" /> : null}
          {Array.from({ length: onCart }, (_, i) => bun(at(i).x, at(i).y, 12, 'c' + i, true))}
        </g>
        <rect x="28" y="472" width="616" height="12" rx="3" fill="#94a3b8" /><rect x="28" y="472" width="616" height="12" rx="3" fill="url(#shade)" />
        {[110, 570].map(x => <g key={x}><circle cx={x} cy="493" r="10" fill="#1c1917" stroke="#64748b" strokeWidth="2" /><circle cx={x} cy="493" r="3" fill="#94a3b8" /></g>)}
      </svg>
    </Panel>
  );
}
