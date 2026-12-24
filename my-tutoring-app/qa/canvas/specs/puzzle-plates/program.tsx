function Display({ params, lumina }) {
  // 'rebuild': put the pieces back on plates as whole pies and tag each plate. 'bear': give the bear the piece that is more pie.
  const mode = params?.mode ?? 'rebuild';
  const pies = params?.pies ?? [{ shape: 'round', parts: 2, kind: 'cherry' }];
  const bigPlate = params?.bigPlate ?? false; // bear: the fourths sit on a bigger plate
  const wants = params?.wants ?? 'more'; // bear: 'more' pie (a half) or 'less' pie (a fourth)
  const wantParts = wants === 'less' ? 4 : 2;

  const FILL = { cherry: '#e11d48', berry: '#6366f1', pizza: '#f59e0b' };
  const CRUST = { cherry: '#fda4af', berry: '#a5b4fc', pizza: '#fde68a' };
  const R = 50;

  // Every piece: which pie, which slot.
  const pieces = [];
  pies.forEach((p, i) => { for (let k = 0; k < p.parts; k += 1) pieces.push({ id: i + '-' + k, pie: i, slot: k }); });
  // Lay them out of order on the counter.
  const counterOrder = pieces.map((_, j) => j).sort((a, b) => ((a * 7 + 3) % 11) - ((b * 7 + 3) % 11));

  const [at, setAt] = useState(() => pieces.map(() => (mode === 'bear' ? 'home' : 'counter'))); // 'counter' | plate index | 'home' | 'bear'
  const [tags, setTags] = useState(() => pies.map(() => null));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const plateCount = mode === 'rebuild' ? pies.length : 0;
  const plateX = (i) => 680 * 0.42 / Math.max(1, plateCount) * (2 * i + 1) + 10;
  const PLATE_Y = 108;

  useEffect(() => {
    if (mode === 'rebuild') {
      const plateOk = (pl) => {
        const here = pieces.filter((p, j) => at[j] === pl);
        if (!here.length) return false;
        const kinds = new Set(here.map((p) => pies[p.pie].kind + '/' + pies[p.pie].parts + '/' + pies[p.pie].shape));
        if (kinds.size !== 1) return false;
        const parts = pies[here[0].pie].parts;
        const slots = new Set(here.map((p) => p.slot));
        return here.length === parts && slots.size === parts && tags[pl] === (parts === 2 ? 'half' : 'fourth');
      };
      lumina.goal(pies.every((_, pl) => plateOk(pl)) && at.every((a) => a !== 'counter'));
      lumina.scene({
        plates: pies.map((_, pl) => ({ plate: pl + 1, piecesOnIt: pieces.filter((p, j) => at[j] === pl).map((p) => pies[p.pie].kind + ' ' + pies[p.pie].shape + ' piece'), tag: tags[pl] ?? 'no tag' })),
        piecesStillOnCounter: at.filter((a) => a === 'counter').length,
      });
    } else {
      const given = pieces.filter((p, j) => at[j] === 'bear');
      lumina.goal(given.length === 1 && pies[given[0].pie].parts === wantParts);
      lumina.scene({
        twoPlatesOfTheSamePie: pies.map((p) => ({ cutInto: p.parts + ' equal pieces', plate: bigPlate && p.parts === 4 ? 'big plate' : 'small plate' })),
        bearHas: given.length ? 'a piece from the pie cut into ' + pies[given[0].pie].parts : 'nothing yet',
      });
    }
  }, [at, tags]);

  useEffect(() => {
    if (mode === 'bear') {
      if (wants === 'less') lumina.answer('fourth', [{ says: 'half', because: 'thought two is less than four, so a half is smaller' }], ['half', 'fourth']);
      else lumina.answer('half', [{ says: 'fourth', because: 'thought four is more than two, so a fourth is bigger' }], ['half', 'fourth']);
    }
  }, []);

  // Piece shape drawn around its pie's centre (0, 0).
  const piecePath = (p) => {
    const pie = pies[p.pie];
    if (pie.shape === 'square') {
      const s = R * 1.8;
      if (pie.parts === 2) return p.slot === 0 ? `M${-s / 2} ${-s / 2} H0 V${s / 2} H${-s / 2} Z` : `M0 ${-s / 2} H${s / 2} V${s / 2} H0 Z`;
      const qx = p.slot % 2 === 0 ? -1 : 1, qy = p.slot < 2 ? -1 : 1;
      return `M0 0 H${qx * s / 2} V${qy * s / 2} H0 Z`;
    }
    const a0 = -Math.PI / 2 + (p.slot * 2 * Math.PI) / pie.parts, a1 = a0 + (2 * Math.PI) / pie.parts;
    return `M0 0 L${R * Math.cos(a0)} ${R * Math.sin(a0)} A${R} ${R} 0 0 1 ${R * Math.cos(a1)} ${R * Math.sin(a1)} Z`;
  };
  // The quarters of the plate a piece covers (TL, TR, BL, BR).
  const cells = (p) => {
    const pie = pies[p.pie];
    if (pie.shape === 'square') return pie.parts === 2 ? (p.slot === 0 ? ['TL', 'BL'] : ['TR', 'BR']) : [['TL', 'TR', 'BL', 'BR'][p.slot]];
    return pie.parts === 2 ? (p.slot === 0 ? ['TR', 'BR'] : ['BL', 'TL']) : [['TR', 'BR', 'BL', 'TL'][p.slot]];
  };
  // Where the piece's middle sits from its pie's centre.
  const pieceMid = (p) => {
    const pie = pies[p.pie];
    if (pie.shape === 'square') {
      const s = R * 1.8;
      if (pie.parts === 2) return { x: p.slot === 0 ? -s / 4 : s / 4, y: 0 };
      return { x: (p.slot % 2 === 0 ? -1 : 1) * s / 4, y: (p.slot < 2 ? -1 : 1) * s / 4 };
    }
    const am = -Math.PI / 2 + ((p.slot + 0.5) * 2 * Math.PI) / pie.parts;
    const d = pie.parts === 2 ? R * 0.42 : R * 0.55;
    return { x: d * Math.cos(am), y: d * Math.sin(am) };
  };

  const counterSpot = (j) => { const k = counterOrder.indexOf(j); return { x: 70 + (k % 5) * 108, y: 294 + Math.floor(k / 5) * 80 }; };
  const homeCentre = (pieIdx) => ({ x: pieIdx === 0 ? 150 : 530, y: 140 });
  const BEAR = { x: 340, y: 330 };

  // Centre of the pie a piece is drawn around, for where it is now.
  const pieCentre = (j) => {
    const p = pieces[j], m = pieceMid(p);
    if (drag && drag.j === j) return { x: drag.x - m.x, y: drag.y - m.y };
    const a = at[j];
    if (a === 'counter') { const s = counterSpot(j); return { x: s.x - m.x, y: s.y - m.y }; }
    if (a === 'home') return homeCentre(p.pie);
    if (a === 'bear') return { x: BEAR.x + 120 - m.x, y: BEAR.y + 10 - m.y };
    return { x: plateX(a), y: PLATE_Y };
  };

  const grab = (j, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ kind: 'piece', j, x: p.x, y: p.y });
  };
  const grabTag = (word, e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ kind: 'tag', word, x: p.x, y: p.y });
  };
  const move = (e) => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    const d = drag;
    setDrag(null);
    if (d.kind === 'tag') {
      const pl = pies.findIndex((_, i) => Math.abs(p.x - plateX(i)) < 70 && p.y > PLATE_Y + 60 && p.y < PLATE_Y + 130);
      if (pl >= 0) setTags((t) => t.map((v, i) => (i === pl ? d.word : v)));
      return;
    }
    let to = mode === 'bear' ? 'home' : 'counter';
    if (mode === 'rebuild') {
      const pl = pies.findIndex((_, i) => Math.hypot(p.x - plateX(i), p.y - PLATE_Y) < 80);
      // A piece that would lie on top of one already on the plate goes back to the counter, so none hides under another.
      const taken = pl >= 0 && pieces.some((q, k) => k !== d.j && at[k] === pl && cells(q).some((c) => cells(pieces[d.j]).includes(c)));
      if (pl >= 0 && !taken) to = pl;
    } else if (Math.hypot(p.x - (BEAR.x + 120), p.y - (BEAR.y + 10)) < 80) to = 'bear';
    setAt((a) => a.map((v, j) => (j === d.j ? to : to === 'bear' && v === 'bear' ? 'home' : v)));
  };

  const drawPiece = (j) => {
    const p = pieces[j], c = pieCentre(j), m = pieceMid(p), kind = pies[p.pie].kind;
    return (
      <g key={p.id} id={'piece-' + p.id} transform={'translate(' + c.x + ',' + c.y + ')'} onPointerDown={(e) => grab(j, e)} onPointerUp={(e) => { e.stopPropagation(); drop(e); }} style={{ cursor: 'grab', touchAction: 'none' }}>
        <rect x={m.x - 26} y={m.y - 24} width="52" height="48" fill="transparent" />
        <path d={piecePath(p)} fill={FILL[kind]} stroke={CRUST[kind]} strokeWidth="5" strokeLinejoin="round" />
        <path d={piecePath(p)} fill="none" stroke="#fff1f2" strokeWidth="1.3" strokeLinejoin="round" />
      </g>
    );
  };

  const plate = (x, y, r, id) => (
    <g id={id}>
      <ellipse cx={x} cy={y + 6} rx={r} ry={r} fill="#0b1220" opacity="0.6" />
      <circle cx={x} cy={y} r={r} fill="#dbe4f0" stroke="#f8fafc" strokeWidth="2" />
      <circle cx={x} cy={y} r={r} fill={Art.fill.shade} opacity="0.6" />
      <circle cx={x} cy={y} r={r - 12} fill="none" stroke="#93c5fd" strokeWidth="1.5" />
    </g>
  );

  const tagCard = (word, x, y, id, onDown) => (
    <g id={id} onPointerDown={onDown} onPointerUp={(e) => { e.stopPropagation(); drop(e); }} style={{ cursor: onDown ? 'grab' : 'default', touchAction: 'none' }}>
      <rect x={x - 46} y={y - 22} width="92" height="44" rx="10" fill="#fef3c7" stroke="#a16207" strokeWidth="2" />
      <circle cx={x - 34} cy={y} r="4" fill="#a16207" />
      <text x={x + 6} y={y + 1} textAnchor="middle" dominantBaseline="middle" fontSize="20" fontWeight="700" fill="#422006">{word}</text>
    </g>
  );

  const order = drag && drag.kind === 'piece' ? pieces.map((_, j) => j).filter((j) => j !== drag.j).concat(drag.j) : pieces.map((_, j) => j);

  if (mode === 'bear') {
    return (
      <Panel title="Puzzle Plates" caption="Drag one piece to the bear's plate. Drag it back to change your mind.">
        <svg ref={svgRef} viewBox="0 0 680 430" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
          <rect width="680" height="430" fill="#0f172a" /><Art.Defs />
          {pies.map((p, i) => { const c = homeCentre(i); return <g key={i}>{plate(c.x, c.y, bigPlate && p.parts === 4 ? 104 : 72, 'plate-' + i)}</g>; })}
          <Drawn x={BEAR.x - 60} y={BEAR.y + 30} textAnchor="middle" dominantBaseline="middle" fontSize="110" lift>🐻</Drawn>
          <g id="bear-plate">{plate(BEAR.x + 120, BEAR.y + 10, 64, 'bear-plate-dish')}</g>
          {order.map(drawPiece)}
        </svg>
      </Panel>
    );
  }

  return (
    <Panel title="Puzzle Plates" caption="Drag the pieces onto the plates. Drag a tag under a plate.">
      <svg ref={svgRef} viewBox="0 0 680 430" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="430" fill="#0f172a" /><Art.Defs />
        {pies.map((_, i) => (
          <g key={i}>
            {plate(plateX(i), PLATE_Y, 76, 'plate-' + i)}
            <rect id={'tag-place-' + i} x={plateX(i) - 50} y={PLATE_Y + 72} width="100" height="50" rx="10" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
            {tags[i] ? tagCard(tags[i], plateX(i), PLATE_Y + 97, 'tag-on-' + i, null) : null}
          </g>
        ))}
        <rect x="16" y="238" width="540" height="188" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="30" y="258" fontSize="15" fill="#cbd5e1">counter</text>
        <rect x="566" y="16" width="104" height="406" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        <text x="618" y="42" textAnchor="middle" fontSize="15" fill="#cbd5e1">tags</text>
        <g transform="translate(-10,0)">
          {tagCard('half', 628, 84, 'tag-half', (e) => grabTag('half', e))}
          {tagCard('fourth', 628, 144, 'tag-fourth', (e) => grabTag('fourth', e))}
        </g>
        {order.map(drawPiece)}
        {drag && drag.kind === 'tag' ? <g pointerEvents="none">{tagCard(drag.word, drag.x, drag.y, 'tag-moving', null)}</g> : null}
      </svg>
    </Panel>
  );
}
