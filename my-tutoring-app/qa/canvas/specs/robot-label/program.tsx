// Robot Label (NBT003-02-b, -c). A warehouse order of base-ten blocks sits on a rack: slabs of 100 cubes, sticks of 10,
// single cubes. The child writes how many cubes there are by dragging digits onto a shipping label. The label has no
// slots and no place names, so nothing on screen says how many digits the number takes.
// Built to test and fix `place.zero-place-dropped` ("a zero stands for nothing, so it can be left out"): that child
// writes 25 for 2 slabs and 5 cubes. On the problems with the robot, Pack makes it pack exactly what the label says, so
// 25 comes out as 2 sticks and 5 cubes beside an order of 2 slabs and 5 cubes. The first and last problems have no robot.
// params: orders "2,0,5" or "3,0,7;0,3,7" (hundreds, tens, ones of each order), robot true | false.
function Display({ params, lumina }) {
  const orders = String(params.orders || '2,0,5').split(';').map(s => s.split(',').map(Number)).slice(0, 2);
  const robot = !!params.robot, pair = orders.length > 1;
  const total = o => o[0] * 100 + o[1] * 10 + o[2];
  const [labels, setLabels] = useState(orders.map(() => ''));
  const [packed, setPacked] = useState(orders.map(() => null));
  const [drag, setDrag] = useState(null); // { digit, from: 'tray' | row, at, x, y }
  const svgRef = useRef(null);
  const MAX = 4;

  // ---- what the child says and what is checked ----
  useEffect(() => {
    if (pair) return;
    const o = orders[0], n = total(o), digits = String(n);
    const wrong = [
      { says: Number(digits.replace(/0/g, '')), because: 'left the zero out, as if an empty place needs no digit' },
      { says: o[1] === 0 ? o[0] * 100 + o[2] * 10 : o[0] * 100 + o[1], because: 'put the zero in the wrong place' },
      { says: o[1] === 0 ? Number(`${o[0]}00${o[2]}`) : Number(`${o[0]}0${o[1]}0`), because: 'joined the numbers as they are said' },
    ].filter((m, i, all) => m.says !== n && all.findIndex(x => x.says === m.says) === i);
    lumina.answer(n, wrong);
  }, []);
  useEffect(() => {
    lumina.goal(labels.every((l, i) => l !== '' && Number(l) === total(orders[i])));
    const scene = {};
    orders.forEach((o, i) => {
      const k = pair ? (i === 0 ? 'topOrder' : 'bottomOrder') : 'order';
      scene[k] = { slabsOf100: o[0], sticksOf10: o[1], singleCubes: o[2] };
      scene[k + 'LabelReads'] = labels[i] || 'blank';
      if (robot) scene[k + 'RobotPacked'] = packed[i] ? packedWords(packed[i]) : 'nothing yet';
    });
    lumina.scene(scene);
  }, [labels, packed]);
  const partsOf = label => { const d = label.padStart(4, '0').split('').map(Number); return { k: d[0], h: d[1], t: d[2], o: d[3] }; };
  const packedWords = label => {
    const p = partsOf(label);
    return [[p.k, 'blocks of 1000'], [p.h, 'slabs of 100'], [p.t, 'sticks of 10'], [p.o, 'single cubes']].filter(x => x[0]).map(x => x.join(' ')).join(', ') || 'nothing';
  };

  // ---- layout ----
  // One order with the robot: order and pallet side by side, the label under them. Two orders: a row each.
  const under = robot && !pair, ROW_H = robot ? 126 : 158, TOP = 92, GAP = 14;
  const rows = orders.map((_, i) => {
    const y = TOP + i * (ROW_H + GAP);
    if (under) return { y, shelf: { x: 12, w: 322 }, label: { x: 244, w: 192 }, bay: { x: 346, w: 322 } };
    return robot
      ? { y, shelf: { x: 12, w: 222 }, label: { x: 244, w: 192 }, bay: { x: 446, w: 222 } }
      : { y, shelf: { x: 12, w: 420 }, label: { x: 452, w: 208 }, bay: null };
  });
  const trayY = TOP + orders.length * (ROW_H + GAP) + 6 + (under ? 108 : 0), H = trayY + 76;
  const TILE = { w: 44, h: 54 };
  const labelBox = i => ({ x: rows[i].label.x, y: under ? TOP + ROW_H + GAP + 4 : rows[i].y + ROW_H / 2 - 46, w: rows[i].label.w, h: 92 });
  // Digits fill the label from the left, so one dropped in the middle of the label goes last and one dropped between
  // two digits goes between them.
  const slotX = (i, k) => labelBox(i).x + 27 + k * 46;

  // ---- dragging a digit ----
  const grab = (d, e) => { e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); const p = svgPoint(svgRef.current, e); setDrag({ ...d, x: p.x, y: p.y }); };
  const move = e => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), next = labels.slice();
    if (drag.from !== 'tray') next[drag.from] = next[drag.from].slice(0, drag.at) + next[drag.from].slice(drag.at + 1);
    const into = rows.findIndex((_, i) => { const b = labelBox(i); return p.x > b.x - 14 && p.x < b.x + b.w + 14 && p.y > b.y - 18 && p.y < b.y + b.h + 18; });
    if (into >= 0 && next[into].length < MAX) {
      const s = next[into];
      let at = 0;
      while (at < s.length && p.x > slotX(into, at)) at += 1;
      next[into] = s.slice(0, at) + drag.digit + s.slice(at);
    }
    setDrag(null);
    if (next.some((l, i) => l !== labels[i])) {
      setPacked(packed.map((v, i) => (next[i] === labels[i] ? v : null))); // a new label has not been packed yet
      setLabels(next);
    }
  };
  const shown = i => (drag && drag.from === i ? labels[i].slice(0, drag.at) + labels[i].slice(drag.at + 1) : labels[i]);

  // ---- blocks with a front, a lighter top and a darker side; every cube of a slab or stick is drawn ----
  // One cube size for the whole picture: the largest at which every order's slabs stand clear of each other.
  const D = 6;
  const natural = (o, u) => o[0] * (10 * u + D + 7) + o[1] * (u + 7) + (o[2] > 5 ? 2 : o[2] ? 1 : 0) * (u + 8) + 26;
  const U = [9, 8, 7, 6].find(u => orders.every(o => natural(o, u) <= rows[0].shelf.w - 36)) || 6;
  const block = (x, y, cols, nr, color, depth, key) => {
    const w = cols * U, h = nr * U, d = depth || D, lines = [];
    for (let c = 1; c < cols; c += 1) lines.push(`M ${x + c * U} ${y} v ${h}`);
    for (let r = 1; r < nr; r += 1) lines.push(`M ${x} ${y + r * U} h ${w}`);
    return (
      <g key={key}>
        <path d={`M ${x} ${y} l ${d} ${-d} h ${w} l ${-d} ${d} Z`} fill={color} />
        <path d={`M ${x} ${y} l ${d} ${-d} h ${w} l ${-d} ${d} Z`} fill="#ffffff" opacity="0.35" />
        <path d={`M ${x + w} ${y} l ${d} ${-d} v ${h} l ${-d} ${d} Z`} fill={color} />
        <path d={`M ${x + w} ${y} l ${d} ${-d} v ${h} l ${-d} ${d} Z`} fill="#000000" opacity="0.4" />
        <rect x={x} y={y} width={w} height={h} fill={color} />
        <path d={lines.join(' ')} stroke="#0f172a" strokeOpacity="0.75" strokeWidth="0.9" fill="none" />
        <rect x={x} y={y} width={w} height={h} fill="url(#rlShade)" />
        <rect x={x} y={y} width={w} height={h} fill="none" stroke="#0f172a" strokeWidth="1.6" />
      </g>
    );
  };
  // Slabs, then sticks, then cubes standing on `floor`, centred between x and x + w. A kind with none takes no room.
  const blocks = (parts, x, w, floor, drops) => {
    const tall = 10 * U, big = parts.k || 0, out = [], groups = [];
    const cubeW = parts.o ? (parts.o > 5 ? 2 : 1) * (U + 8) + 2 : 0, stickW = parts.t ? parts.t * (U + 7) : 0;
    const slabN = big + parts.h, gaps = (slabN && (stickW || cubeW) ? 14 : 0) + (stickW && cubeW ? 12 : 0);
    const room = w - 20 - cubeW - stickW - gaps, slabW = tall + (big ? 34 : D);
    const step = slabN > 1 ? Math.min(slabW + 7, (room - slabW) / (slabN - 1)) : 0; // a label far from the order can overfill the pallet: its slabs overlap
    const slabSpan = slabN ? slabW + step * (slabN - 1) : 0;
    let cx = x + (w - (slabSpan + stickW + cubeW + gaps)) / 2;
    for (let j = slabN - 1; j >= 0; j -= 1) groups.push(block(cx + j * step, floor - tall, 10, 10, j < big ? '#a78bfa' : '#818cf8', j < big ? 34 : D, 's' + j));
    cx += slabSpan + (slabN && (stickW || cubeW) ? 14 : 0);
    for (let j = 0; j < parts.t; j += 1) groups.push(block(cx + j * (U + 7), floor - tall, 1, 10, '#22d3ee', 4, 't' + j));
    cx += stickW + (stickW && cubeW ? 12 : 0);
    // Single cubes stand in clear racks of five, spaced so each can be counted.
    for (let c = 0; c < Math.ceil(parts.o / 5); c += 1) groups.push(<rect key={'r' + c} x={cx + c * (U + 8) - 2} y={floor - 5 * (U + 6) - 3} width={U + 7} height={5 * (U + 6) + 3} rx="2" fill="#e2e8f0" fillOpacity="0.08" stroke="#94a3b8" strokeOpacity="0.45" strokeWidth="1" />);
    for (let j = 0; j < parts.o; j += 1) groups.push(block(cx + Math.floor(j / 5) * (U + 8), floor - U - 2 - (j % 5) * (U + 6), 1, 1, '#34d399', 4, 'o' + j));
    groups.forEach((g, i) => out.push(<g key={i} className={drops ? 'rlDrop' : undefined} style={drops ? { animationDelay: `${i * 50}ms` } : undefined}>{g}</g>));
    return out;
  };

  // ---- the warehouse ----
  const rack = (x, y, w) => {
    const floor = y + ROW_H - 16;
    return (
      <g>
        <rect x={x} y={y} width={w} height={ROW_H} rx="8" fill="#16213a" />
        <rect x={x} y={y} width={w} height={ROW_H} rx="8" fill="url(#rlWall)" />
        <path d={`M ${x + 5} ${floor} l 8 -8 h ${w - 18} l 8 8 Z`} fill="#a16207" />
        <path d={`M ${x + 5} ${floor} l 8 -8 h ${w - 18} l 8 8 Z`} fill="#ffffff" opacity="0.12" />
        <rect x={x + 2} y={floor} width={w - 4} height="11" fill="#854d0e" />
        <rect x={x + 2} y={floor} width={w - 4} height="11" fill="url(#rlShade)" />
        {[x, x + w - 9].map(px => (
          <g key={px}>
            <rect x={px} y={y - 4} width="9" height={ROW_H + 6} rx="1.5" fill="#ea580c" />
            <rect x={px} y={y - 4} width="9" height={ROW_H + 6} rx="1.5" fill="url(#rlTube)" />
            {Array.from({ length: Math.floor(ROW_H / 18) }, (_, k) => <ellipse key={k} cx={px + 4.5} cy={y + 8 + k * 18} rx="1.7" ry="3.4" fill="#431407" />)}
          </g>
        ))}
      </g>
    );
  };
  const bay = (b, y, i) => {
    const floor = y + ROW_H - 18, label = packed[i];
    return (
      <g>
        <rect x={b.x} y={y} width={b.w} height={ROW_H} rx="8" fill="#111c31" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
        <path d={`M ${b.x + 8} ${floor} l 9 -8 h ${b.w - 28} l 9 8 Z`} fill="#d6a15c" />
        {Array.from({ length: 7 }, (_, k) => <rect key={k} x={b.x + 8 + k * ((b.w - 24) / 6.45)} y={floor} width={(b.w - 24) / 7.4} height="5" fill="#b07a3a" />)}
        {[0, 1, 2].map(k => <rect key={'f' + k} x={b.x + 14 + k * ((b.w - 48) / 2)} y={floor + 5} width="20" height="8" fill="#7c4f1e" />)}
        {label !== null && blocks(partsOf(label), b.x, b.w, floor - 1, true)}
      </g>
    );
  };
  const tile = (cx, cy, digit, lift) => (
    <g transform={`translate(${cx} ${cy})`}>
      <rect x={-TILE.w / 2 + 2} y={-TILE.h / 2 + 4} width={TILE.w} height={TILE.h} rx="8" fill="#000000" opacity={lift ? 0.45 : 0.3} />
      <rect x={-TILE.w / 2} y={-TILE.h / 2} width={TILE.w} height={TILE.h} rx="8" fill={lift ? '#475569' : '#334155'} stroke="#64748b" strokeWidth="2" />
      <text y="12" textAnchor="middle" fontSize="34" fontWeight="800" fill="#f1f5f9">{digit}</text>
    </g>
  );
  const label = i => {
    const b = labelBox(i), s = shown(i);
    return (
      <g key={'l' + i}>
        <rect x={b.x + 3} y={b.y + 5} width={b.w} height={b.h} rx="6" fill="#000000" opacity="0.35" />
        <rect id={'label-' + (i + 1)} x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill="#f3ead2" stroke="#c8b98f" strokeWidth="1.5" />
        <rect x={b.x + b.w / 2 - 26} y={b.y - 8} width="52" height="15" fill="#d8c48a" opacity="0.85" />
        <path d={Array.from({ length: 22 }, (_, k) => `M ${b.x + 12 + k * 4} ${b.y + b.h - 13} v 8`).join(' ')} stroke="#3f3a2a" strokeWidth="1.6" strokeDasharray="none" opacity="0.6" />
        <path d={`M ${b.x + b.w - 60} ${b.y + b.h - 9} h 46`} stroke="#3f3a2a" strokeWidth="2.5" opacity="0.45" />
        {s.split('').map((d, k) => (
          <g key={k} id={`on-${i + 1}-${k + 1}`} onPointerDown={e => grab({ digit: d, from: i, at: k }, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
            {tile(slotX(i, k), b.y + 43, d)}
          </g>
        ))}
      </g>
    );
  };
  const PX = under ? 470 : 292, PY = under ? labelBox(0).y + 24 : 24;
  const busy = packed.some(p => p !== null), armX = robot ? (busy ? (under ? 507 : 557) : 440) : 556;
  const canPack = robot && labels.every(l => l !== '') && packed.some((p, i) => p !== labels[i]);

  return (
    <Panel title="Robot Label" caption={robot ? 'Drag digits onto the label or off it. Press Pack to start the robot.' : 'Drag digits onto the label or off it.'}>
      <svg ref={svgRef} viewBox={`0 0 680 ${H}`} onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="rlShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <linearGradient id="rlTube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.35" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.35" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></linearGradient>
          <linearGradient id="rlWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.45" /><stop offset="1" stopColor="#64748b" stopOpacity="0.15" /></linearGradient>
          <style>{`.rlDrop{animation:rlDrop .45s ease-out both}@keyframes rlDrop{0%{transform:translateY(-70px);opacity:0}100%{transform:translateY(0);opacity:1}}`}</style>
        </defs>
        <rect width="680" height={H} fill="#0f172a" />
        {/* the overhead rail and the packing robot */}
        <rect x="0" y="8" width="680" height="10" fill="#475569" /><rect x="0" y="8" width="680" height="10" fill="url(#rlShade)" />
        <path d={Array.from({ length: 34 }, (_, k) => `M ${10 + k * 20} 13 h 0.1`).join(' ')} stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
        <g style={{ transform: `translateX(${armX}px)`, transition: 'transform .5s ease-in-out', pointerEvents: 'none' }}>
          <rect x="-30" y="3" width="60" height="20" rx="4" fill="#64748b" /><rect x="-30" y="3" width="60" height="20" rx="4" fill="url(#rlShade)" />
          <circle cx="-18" cy="13" r="5" fill="#1e293b" /><circle cx="18" cy="13" r="5" fill="#1e293b" />
          <path d="M -34 34 l 6 -6 h 68 l -6 6 Z" fill="#fcd34d" />
          <rect x="-34" y="34" width="68" height="38" rx="5" fill="#f59e0b" /><rect x="-34" y="34" width="68" height="38" rx="5" fill="url(#rlShade)" />
          <rect x="-5" y="22" width="10" height="10" fill="#94a3b8" />
          <rect x="-24" y="40" width="48" height="20" rx="5" fill="#0b1120" />
          {robot
            ? <g><circle cx="-10" cy="50" r="4.5" fill="#67e8f9" /><circle cx="10" cy="50" r="4.5" fill="#67e8f9" /></g>
            : <path d="M -15 50 q 5 4 10 0 M 5 50 q 5 4 10 0" stroke="#64748b" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
          <path d="M -34 56 h -8 v 16 M -42 72 l -5 8 M -42 72 l 5 8 M 34 56 h 8 v 16 M 42 72 l -5 8 M 42 72 l 5 8" stroke="#94a3b8" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
        {robot && (
          <g id="pack" onPointerDown={canPack ? () => setPacked(labels.slice()) : undefined} style={{ cursor: canPack ? 'pointer' : 'default' }} opacity={canPack ? 1 : 0.4}>
            <rect x={PX} y={PY + 4} width="96" height="46" rx="10" fill="#7f1d1d" />
            <rect x={PX} y={PY} width="96" height="44" rx="10" fill="#dc2626" /><rect x={PX} y={PY} width="96" height="44" rx="10" fill="url(#rlShade)" />
            <text x={PX + 48} y={PY + 29} textAnchor="middle" fontSize="20" fontWeight="700" fill="#ffffff">Pack</text>
          </g>
        )}
        <text x={rows[0].shelf.x + 4} y="76" fontSize="16" fill="#cbd5e1">{pair ? 'Orders' : 'Order'}</text>
        {/* what a block holds, only for the kinds in the order: a child who takes a slab for a ten would also write 25 */}
        <text x={rows[0].shelf.x + 66} y="76" fontSize="15" fill="#94a3b8">{[orders.some(o => o[0]) && '1 slab = 100', orders.some(o => o[1]) && '1 stick = 10'].filter(Boolean).join(',  ')}</text>
        {rows.map((r, i) => (
          <g key={i}>
            {rack(r.shelf.x, r.y, r.shelf.w)}
            {blocks({ h: orders[i][0], t: orders[i][1], o: orders[i][2] }, r.shelf.x + 8, r.shelf.w - 16, r.y + ROW_H - 18, false)}
            {r.bay && bay(r.bay, r.y, i)}
          </g>
        ))}
        {rows.map((_, i) => label(i))}
        {/* the digits */}
        <rect x="12" y={trayY - 4} width="656" height="72" rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {Array.from({ length: 10 }, (_, d) => (
          <g key={d} id={'digit-' + d} onPointerDown={e => grab({ digit: String(d), from: 'tray' }, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
            {tile(52 + d * 64, trayY + 32, d)}
          </g>
        ))}
        {drag && <g style={{ pointerEvents: 'none' }}>{tile(drag.x, drag.y, drag.digit, true)}</g>}
      </svg>
    </Panel>
  );
}
