function Display({ params, lumina }) {
  // 'build': copy the card's building from the shelf. 'apart': take the toy apart into the trays by kind.
  const mode = params?.mode ?? 'build';
  const target = params?.target ?? [{ kind: 'cube' }, { kind: 'cube' }, { kind: 'cone' }]; // bottom to top
  const shelf = params?.shelf ?? ['cube', 'cube', 'cone', 'cylinder', 'box'];
  const outlineOnly = params?.outlineOnly ?? false;
  const trays = params?.trays ?? ['cube', 'box', 'cylinder', 'cone'];

  const NAME = { cube: 'cube', box: 'box', cylinder: 'cylinder', cone: 'cone', prism: 'roof prism' };
  const SIZE = { cube: [64, 64], box: [112, 48], cylinder: [56, 80], cylinderLying: [96, 56], cone: [70, 76], prism: [112, 50] };
  const WOOD = '#d6a46c', WOOD_TOP = '#ecc896', WOOD_SIDE = '#a87440', EDGE = '#7c4f24';

  const pieces = mode === 'build'
    ? shelf.map((kind, i) => ({ id: i, kind }))
    : target.map((t, i) => ({ id: i, kind: t.kind, standing: t.standing }));

  const [stack, setStack] = useState([]); // build: piece ids bottom to top
  const [standing, setStanding] = useState(() => pieces.map((p) => (mode === 'apart' ? !!p.standing : false)));
  const [inTray, setInTray] = useState(() => pieces.map(() => null)); // apart: tray kind
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const pose = (id) => (pieces[id].kind === 'cylinder' && !standing[id] ? 'cylinderLying' : pieces[id].kind);
  const holdsNothing = (id) => ['cone', 'cylinderLying', 'prism'].includes(pose(id));

  // A piece on a cone, a roof or a cylinder on its side falls back to the shelf, with all above it.
  const settle = (ids) => {
    const out = [];
    for (const id of ids) { if (out.length && holdsNothing(out[out.length - 1])) break; out.push(id); }
    return out;
  };
  useEffect(() => { setStack((s) => { const t = settle(s); return t.length === s.length ? s : t; }); }, [standing]);

  const sameAsTarget = stack.length === target.length && stack.every((id, i) => pieces[id].kind === target[i].kind
    && (pieces[id].kind !== 'cylinder' || !!standing[id] === !!target[i].standing));

  useEffect(() => {
    const describe = (id) => (pieces[id].kind === 'cylinder' ? (standing[id] ? 'cylinder standing up' : 'cylinder on its side') : NAME[pieces[id].kind]);
    if (mode === 'build') {
      lumina.goal(sameAsTarget);
      lumina.scene({
        pictureCard: outlineOnly ? 'a dark outline of a building, no faces drawn' : target.map((t) => (t.kind === 'cylinder' ? (t.standing ? 'cylinder standing up' : 'cylinder on its side') : NAME[t.kind])),
        builtBottomToTop: stack.map(describe),
        stillOnShelf: pieces.filter((p) => !stack.includes(p.id)).map((p) => describe(p.id)),
      });
    } else {
      lumina.goal(pieces.every((p) => inTray[p.id] === p.kind));
      lumina.scene({
        trays: trays.map((t) => NAME[t]),
        piecesStillInToy: pieces.filter((p) => inTray[p.id] === null).length,
        trayContents: trays.map((t) => ({ tray: NAME[t], pieces: pieces.filter((p) => inTray[p.id] === t).length })),
      });
    }
  }, [stack, standing, inTray]);

  useEffect(() => {
    if (mode === 'build' && outlineOnly) {
      lumina.answer(target.map((t) => NAME[t.kind]).join(' and '), [
        { says: 'rectangle and triangle', because: 'named the flat shapes of the outline, not the solids' },
      ]);
    }
  }, []);

  const BUILD = { x: 240, y: 40, w: 230, h: 360, cx: 355, floor: 384 };
  const inside = (p, r) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
  const shelfSpot = (i) => ({ x: 532 + (i % 2) * 86, y: 100 + Math.floor(i / 2) * 84 });
  const trayRect = (k) => ({ x: 490, y: 16 + k * (388 / trays.length), w: 172, h: 388 / trays.length - 8 });

  const grab = (id, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ id, x: p.x, y: p.y, sx: p.x, sy: p.y });
  };
  const move = (e) => { if (drag) { const p = svgPoint(svgRef.current, e); setDrag({ ...drag, x: p.x, y: p.y }); } };
  const drop = (e) => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    const { id, sx, sy } = drag;
    setDrag(null);
    const moved = Math.hypot(p.x - sx, p.y - sy) > 8;
    if (!moved) {
      if (pieces[id].kind === 'cylinder' && mode === 'build') setStanding((s) => s.map((v, i) => (i === id ? !v : v)));
      return;
    }
    if (mode === 'build') {
      if (inside(p, BUILD)) setStack((s) => (s.includes(id) ? s : settle(s.concat(id))));
      else setStack((s) => settle(s.filter((x) => x !== id)));
    } else {
      const k = trays.findIndex((_, j) => inside(p, trayRect(j)));
      setInTray((t) => t.map((v, i) => (i === id ? (k >= 0 ? trays[k] : null) : v)));
    }
  };

  // A wooden solid with its bottom centre at (x, yb).
  const solid = (kindPose, x, yb, s, flat) => {
    const [w0, h0] = SIZE[kindPose];
    const w = w0 * s, h = h0 * s, dx = 12 * s, dy = -9 * s, ry = 9 * s;
    const f = flat ? { fill: '#64748b', stroke: 'none' } : { fill: WOOD, stroke: EDGE, strokeWidth: 1.5 };
    const top = flat ? f : { ...f, fill: WOOD_TOP };
    const side = flat ? f : { ...f, fill: WOOD_SIDE };
    const L = x - w / 2, R = x + w / 2, T = yb - h;
    if (kindPose === 'cube' || kindPose === 'box') return (
      <g>
        <polygon points={`${L},${T} ${L + dx},${T + dy} ${R + dx},${T + dy} ${R},${T}`} {...top} />
        <polygon points={`${R},${T} ${R + dx},${T + dy} ${R + dx},${yb + dy} ${R},${yb}`} {...side} />
        <rect x={L} y={T} width={w} height={h} {...f} />
      </g>);
    if (kindPose === 'cylinder') return (
      <g>
        <ellipse cx={x} cy={yb} rx={w / 2} ry={ry} {...f} />
        <rect x={L} y={T} width={w} height={h} {...f} stroke="none" />
        {flat ? null : <line x1={L} y1={T} x2={L} y2={yb} stroke={EDGE} strokeWidth="1.5" />}
        {flat ? null : <line x1={R} y1={T} x2={R} y2={yb} stroke={EDGE} strokeWidth="1.5" />}
        <ellipse cx={x} cy={T} rx={w / 2} ry={ry} {...top} />
      </g>);
    if (kindPose === 'cylinderLying') return (
      <g>
        <rect x={L} y={T} width={w} height={h} {...f} />
        {flat ? null : <rect x={L + 4} y={T + h * 0.18} width={w - 8} height={h * 0.16} fill="#f1d3a6" opacity="0.6" />}
        <ellipse cx={R} cy={T + h / 2} rx={10 * s} ry={h / 2} {...top} />
      </g>);
    if (kindPose === 'cone') return (
      <g>
        <ellipse cx={x} cy={yb} rx={w / 2} ry={ry} {...f} />
        <polygon points={`${L},${yb} ${R},${yb} ${x},${T}`} {...f} />
        {flat ? null : <polygon points={`${x},${T} ${x + w * 0.12},${yb} ${R},${yb}`} fill={WOOD_SIDE} opacity="0.55" />}
      </g>);
    return (
      <g>
        <polygon points={`${x},${T} ${x + dx},${T + dy} ${R + dx},${yb + dy} ${R},${yb}`} {...side} />
        <polygon points={`${L},${yb} ${R},${yb} ${x},${T}`} {...f} />
      </g>);
  };

  const pieceAt = (id) => {
    if (drag && drag.id === id) return { x: drag.x, yb: drag.y + 20, s: 0.8 };
    if (mode === 'build') {
      const k = stack.indexOf(id);
      if (k >= 0) {
        const yb = BUILD.floor - stack.slice(0, k).reduce((a, j) => a + SIZE[pose(j)][1], 0);
        return { x: BUILD.cx, yb, s: 1 };
      }
      const sp = shelfSpot(id);
      return { x: sp.x, yb: sp.y + 30, s: 0.62 };
    }
    if (inTray[id] !== null) {
      const k = trays.indexOf(inTray[id]); const r = trayRect(k);
      const mates = pieces.filter((p) => inTray[p.id] === inTray[id]).map((p) => p.id);
      return { x: r.x + 112 + mates.indexOf(id) * 26, yb: r.y + r.h - 12, s: 0.5 };
    }
    const yb = BUILD.floor - pieces.slice(0, id).reduce((a, p) => a + SIZE[pose(p.id)][1], 0);
    return { x: BUILD.cx, yb, s: 1 };
  };
  const hitBox = (id, q) => {
    const [w, h] = SIZE[pose(id)];
    const W = Math.max(48, w * q.s + 12), H = Math.max(48, h * q.s + 12);
    return <rect x={q.x - W / 2} y={q.yb - H + 4} width={W} height={H} fill="transparent" />;
  };
  const drawPiece = (p) => {
    const q = pieceAt(p.id);
    return (
      <g key={p.id} id={'solid-' + p.id} onPointerDown={(e) => grab(p.id, e)} onPointerUp={(e) => { e.stopPropagation(); drop(e); }} style={{ cursor: 'grab', touchAction: 'none' }}>
        {hitBox(p.id, q)}
        {solid(pose(p.id), q.x, q.yb, q.s, false)}
      </g>
    );
  };

  const targetCard = () => {
    let yb = 196;
    return (
      <g id="picture-card">
        <rect x="20" y="16" width="200" height="200" rx="12" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
        {target.map((t, i) => {
          const kp = t.kind === 'cylinder' && !t.standing ? 'cylinderLying' : t.kind;
          const g = <g key={i}>{solid(kp, 120, yb, 0.62, outlineOnly)}</g>;
          yb -= SIZE[kp][1] * 0.62;
          return g;
        })}
      </g>
    );
  };

  const order = drag ? pieces.filter((p) => p.id !== drag.id).concat(pieces.find((p) => p.id === drag.id)) : pieces;

  return (
    <Panel title="Block Copy" caption={mode === 'build' ? 'Drag a block onto the floor or back to the shelf. Tap a cylinder to stand it up or lay it down.' : 'Drag each block of the toy into a tray.'}>
      <svg ref={svgRef} viewBox="0 0 680 420" onPointerMove={move} onPointerUp={drop} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width="680" height="420" fill="#0f172a" />
        {mode === 'build' ? targetCard() : null}
        <rect id="floor" x={BUILD.x} y={BUILD.y} width={BUILD.w} height={BUILD.h} rx="14" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
        <rect x={BUILD.x + 10} y={BUILD.floor} width={BUILD.w - 20} height="8" rx="3" fill="#57534e" />
        {mode === 'build' ? (
          <g>
            <rect x="490" y="16" width="172" height="388" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />
            <text x="576" y="42" textAnchor="middle" fontSize="15" fill="#cbd5e1">shelf</text>
          </g>
        ) : trays.map((t, k) => { const r = trayRect(k); return (
          <g key={t} id={'tray-' + t}>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="12" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />
            <text x={r.x + 12} y={r.y + 24} fontSize="16" fontWeight="700" fill="#e2e8f0">{NAME[t]}</text>
            <g opacity="0.5">{solid(t, r.x + 44, r.y + r.h - 10, 0.36, false)}</g>
          </g>); })}
        {order.map(drawPiece)}
      </svg>
    </Panel>
  );
}
