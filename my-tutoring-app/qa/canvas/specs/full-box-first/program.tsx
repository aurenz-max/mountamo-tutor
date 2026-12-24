function Display({ params, lumina }) {
  // 'add': new eggs arrive in a basket; pack them. 'take': an order slip asks for eggs; send them.
  const mode = params?.mode ?? 'add';
  const inBox = params?.box ?? 8; // eggs already in the box of ten
  const loose = params?.loose ?? 0; // eggs already on the loose tray
  const arriving = params?.add ?? 3; // new eggs in the basket (add)
  const order = params?.order ?? 0; // eggs the slip asks for (take)
  const covered = params?.covered ?? false; // the basket sits under a cloth; only its tag shows

  const startEggs = () => {
    const eggs = [];
    for (let i = 0; i < inBox; i += 1) eggs.push({ id: 'b' + i, old: true, at: 'box' });
    for (let i = 0; i < loose; i += 1) eggs.push({ id: 'l' + i, old: true, at: 'tray' });
    if (mode === 'add') for (let i = 0; i < arriving; i += 1) eggs.push({ id: 'n' + i, old: false, at: 'basket' });
    return eggs;
  };
  const [eggs, setEggs] = useState(startEggs);
  const [drag, setDrag] = useState(null);
  const [typed, setTyped] = useState('');
  const svgRef = useRef(null);

  const count = (where) => eggs.filter((e) => e.at === where).length;
  const answer = mode === 'add' ? inBox + loose + arriving : inBox + loose - order;

  useEffect(() => {
    const boxN = count('box'), trayN = count('tray'), basketN = count('basket'), plateN = count('plate');
    if (mode === 'add') {
      lumina.goal(basketN === 0 && boxN === 10 && trayN === answer - 10 && typed === String(answer));
    } else {
      const takenFromTray = eggs.filter((e) => e.at === 'plate' && e.id[0] === 'l').length;
      lumina.goal(plateN === order && takenFromTray === Math.min(order, loose) && typed === String(answer));
    }
    lumina.scene({
      eggsInBoxOfTen: boxN,
      emptyCupsInBox: 10 - boxN,
      eggsOnLooseTray: trayN,
      ...(mode === 'add'
        ? (covered ? { basketIsUnderACloth: true, tagOnBasketSays: arriving, eggsStillUnderCloth: basketN } : { newEggsInBasket: basketN })
        : { orderSlipAsksFor: order, eggsOnOrderPlate: plateN }),
      numberTyped: typed,
    });
  }, [eggs, typed]);

  useEffect(() => {
    if (mode === 'add') {
      lumina.answer(answer, [
        { says: 10, because: 'filled the box and forgot the eggs left over' },
        { says: 10 + arriving, because: 'counted the box as ten and added every new egg' },
      ].filter((m) => m.says !== answer));
    } else {
      lumina.answer(answer, [
        { says: inBox, because: 'took the loose eggs and forgot the rest of the order' },
        { says: order, because: 'said how many were taken, not how many are left' },
      ].filter((m) => m.says !== answer));
    }
  }, []);

  const BOX = { x: 24, y: 44, w: 300, h: 136 };
  const TRAY = { x: 356, y: 44, w: 300, h: 136 };
  const LOW = { x: 24, y: 222, w: 300, h: 136 };
  const PLATE = { x: 356, y: 222, w: 300, h: 136 };
  const inside = (p, r) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
  const cell = (r, k) => ({ x: r.x + 34 + (k % 5) * 58, y: r.y + 38 + Math.floor(k / 5) * 62 });

  const grab = (id, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ id, x: p.x, y: p.y });
  };
  const move = (e) => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    const id = drag.id;
    setDrag(null);
    setEggs((list) => {
      const egg = list.find((x) => x.id === id);
      let to = egg.at;
      if (inside(p, BOX) && list.filter((x) => x.at === 'box' && x.id !== id).length < 10) to = 'box';
      else if (inside(p, TRAY) && list.filter((x) => x.at === 'tray' && x.id !== id).length < 10) to = 'tray';
      else if (mode === 'add' && inside(p, LOW) && !egg.old) to = 'basket';
      else if (mode === 'take' && inside(p, PLATE)) to = 'plate';
      if (to === egg.at) return list;
      return list.filter((x) => x.id !== id).concat({ ...egg, at: to });
    });
  };

  const where = (egg) => {
    if (drag && drag.id === egg.id) return { x: drag.x, y: drag.y };
    const same = eggs.filter((x) => x.at === egg.at);
    const k = same.indexOf(egg);
    if (egg.at === 'box') return cell(BOX, k);
    if (egg.at === 'tray') return cell(TRAY, k);
    if (egg.at === 'plate') return cell(PLATE, k);
    return cell(LOW, k);
  };

  const drawEgg = (egg) => {
    const p = where(egg);
    return (
      <g key={egg.id} id={'egg-' + egg.id} transform={'translate(' + p.x + ',' + p.y + ')'} onPointerDown={(e) => grab(egg.id, e)} onPointerUp={drop} style={{ cursor: 'grab', touchAction: 'none' }}>
        <rect x="-26" y="-28" width="52" height="56" fill="transparent" />
        <ellipse rx="16" ry="21" fill={egg.old ? '#b06f35' : '#f3dfb4'} stroke={egg.old ? '#fcd9a8' : '#fff7e0'} strokeWidth="1.8" />
        <ellipse rx="16" ry="21" fill={Art.fill.sheen} pointerEvents="none" />
      </g>
    );
  };

  const basketEggs = eggs.filter((e) => e.at === 'basket');
  const otherEggs = eggs.filter((e) => e.at !== 'basket' && !(drag && drag.id === e.id));
  const dragged = drag ? eggs.find((e) => e.id === drag.id) : null;

  const pressDigit = (d) => setTyped((t) => (t.length < 2 ? t + d : t));
  const erase = () => setTyped((t) => t.slice(0, -1));
  const keyStyle = { width: 50, height: 48, borderRadius: 10, border: '1px solid #475569', background: '#1e293b', color: '#e2e8f0', fontSize: 22, fontWeight: 700, cursor: 'pointer' };
  const canType = mode === 'add' ? basketEggs.length === 0 : count('plate') > 0;

  return (
    <Panel title="Egg Packing" caption={(covered && basketEggs.length ? 'Drag an egg out from under the cloth. ' : 'Drag an egg to move it. ') + (canType ? 'Tap the keys to type the number.' : '')}>
      <svg ref={svgRef} viewBox="0 0 680 372" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="372" fill="#0f172a" /><Art.Defs />

        <text x={BOX.x} y="32" fontSize="16" fill="#cbd5e1">box of ten</text>
        <g id="box">
          <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx="14" fill="#5b6478" stroke="#cbd5e1" strokeWidth="2" />
        <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx="14" fill={Art.fill.shade} pointerEvents="none" />
          {Array.from({ length: 10 }, (_, k) => { const c = cell(BOX, k); return <circle key={k} cx={c.x} cy={c.y} r="25" fill="#2b3346" stroke="#94a3b8" strokeWidth="1.5" />; })}
        </g>

        <text x={TRAY.x} y="32" fontSize="16" fill="#cbd5e1">loose tray</text>
        <rect id="tray" x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />

        {mode === 'add' ? (
          <g>
            <text x={LOW.x} y="210" fontSize="16" fill="#cbd5e1">new eggs</text>
            <rect id="basket" x={LOW.x} y={LOW.y} width={LOW.w} height={LOW.h} rx="18" fill={Art.fill.wood} stroke="#fdba74" strokeWidth="2" />
            {covered ? null : basketEggs.map(drawEgg)}
            {covered ? (
              <g id="cloth" onPointerDown={(e) => { if (basketEggs.length) grab(basketEggs[0].id, e); }} onPointerUp={drop} style={{ cursor: basketEggs.length ? 'grab' : 'default', touchAction: 'none' }}>
                <path d={'M' + (LOW.x + 6) + ' ' + (LOW.y + 30) + ' Q' + (LOW.x + 150) + ' ' + (LOW.y - 14) + ' ' + (LOW.x + 294) + ' ' + (LOW.y + 30) + ' L' + (LOW.x + 294) + ' ' + (LOW.y + 130) + ' L' + (LOW.x + 6) + ' ' + (LOW.y + 130) + ' Z'} fill="#9f1239" stroke="#fda4af" strokeWidth="2" />
                {Array.from({ length: 5 }, (_, k) => <line key={k} x1={LOW.x + 40 + k * 55} y1={LOW.y + 24} x2={LOW.x + 40 + k * 55} y2={LOW.y + 128} stroke="#fda4af" strokeWidth="3" opacity="0.5" />)}
                {basketEggs.length ? <ellipse cx={LOW.x + 262} cy={LOW.y + 112} rx="16" ry="21" fill="#f3dfb4" stroke="#fff7e0" strokeWidth="1.8" /> : null}
                <rect x={LOW.x + 110} y={LOW.y + 50} width="80" height="56" rx="8" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
                <text x={LOW.x + 150} y={LOW.y + 80} textAnchor="middle" dominantBaseline="middle" fontSize="34" fontWeight="800" fill="#0f172a">{arriving}</text>
              </g>
            ) : null}
          </g>
        ) : (
          <g>
            <rect id="order-slip" x={LOW.x + 70} y={LOW.y} width="160" height={LOW.h} rx="12" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
            <text x={LOW.x + 150} y={LOW.y + 30} textAnchor="middle" fontSize="16" fill="#475569">ORDER</text>
            <text x={LOW.x + 150} y={LOW.y + 84} textAnchor="middle" dominantBaseline="middle" fontSize="56" fontWeight="800" fill="#0f172a">{order}</text>
            <text x={PLATE.x} y="210" fontSize="16" fill="#cbd5e1">order plate</text>
            <rect id="plate" x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} rx="40" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
          </g>
        )}

        {otherEggs.map(drawEgg)}
        {dragged ? drawEgg(dragged) : null}
      </svg>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 10, opacity: canType ? 1 : 0.35, pointerEvents: canType ? 'auto' : 'none' }}>
        <div>
          <div style={{ color: '#94a3b8', fontSize: 15, marginBottom: 4, textAlign: 'center' }}>{mode === 'add' ? 'eggs now' : 'eggs left'}</div>
          <div id="typed" style={{ width: 90, height: 52, borderRadius: 12, border: '2px solid #475569', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 800, color: '#e2e8f0' }}>{typed}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 50px)', gap: 5 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
            <button key={d} id={'key-' + d} type="button" style={keyStyle} onClick={() => pressDigit(String(d))}>{d}</button>
          ))}
          <button id="key-erase" type="button" style={{ ...keyStyle, gridColumn: 'span 2', width: 105, fontSize: 16 }} onClick={erase}>Erase</button>
        </div>
      </div>
    </Panel>
  );
}
