function Display({ params, lumina }) {
  // Ring around the duck (preschool, age 3): the round line that closes, drawn with one finger. A pond from above; the
  // finger lays a rope of floats. The rope does not go over an animal. Lifting the finger keeps the rope and the child
  // can go on from anywhere, so a ring may take several strokes. The canvas asks only that the rope goes all the way round.
  // params.animals: [{ who: 'duck' | 'frog' | 'fish' | 'turtle', x, y, ring }]; ring: true for those that must be inside.
  // params.guide: true draws pale stones round the first animal to follow.
  // It stands in the kit's Art.Scene (a lawn seen from above, with the pond on it); every touch of the water splashes, and
  // the finger going over an animal splashes there too. The animals bob gently on the water.
  const W = 680, H = 450, CLEAR = 46, SECTORS = 12; // SECTORS: slices round an animal, for the tutor's 'most of the way'
  const PIC = { duck: '🦆', frog: '🐸', fish: '🐠', turtle: '🐢' };
  const animals = (Array.isArray(params.animals) && params.animals.length ? params.animals : [{ who: 'duck', x: 340, y: 225, ring: true }]).slice(0, 3);
  const [strokes, setStrokes] = useState([]); // each a list of [x, y]
  const [finger, setFinger] = useState(null); // { id, skip } skip: the finger is over an animal, so the next point starts a new piece
  const [dive, setDive] = useState(null);     // { i, n } the animal the finger went over
  const [touch, setTouch] = useState(null);   // { n, x, y }: where the finger last came down, for a splash
  const svgRef = useRef(null);

  // How far round an animal the rope goes: the slices of the circle about it that hold some rope.
  const round = a => {
    const hit = new Set();
    for (const s of strokes) for (const [x, y] of s) hit.add(Math.floor(((Math.atan2(y - a.y, x - a.x) + Math.PI) / (2 * Math.PI)) * SECTORS) % SECTORS);
    return hit.size;
  };
  // Whether the rope shuts an animal in: the rope as a wall on a grid, thickened by GAP so one small gap is forgiven,
  // and a flood from the animal that cannot reach the edge of the picture. Lines above and below, or a scribble
  // beside it, do not shut it in, however many sides of it they touch.
  const GAP = 22, CELL = 6;
  const shut = useMemo(() => {
    const gw = Math.ceil(W / CELL), gh = Math.ceil(H / CELL), wall = new Uint8Array(gw * gh), rc = Math.ceil(GAP / CELL);
    for (const st of strokes) for (const [x, y] of st) {
      const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL);
      for (let dy = -rc; dy <= rc; dy++) for (let dx = -rc; dx <= rc; dx++) {
        const X = gx + dx, Y = gy + dy;
        if (X >= 0 && Y >= 0 && X < gw && Y < gh && (dx * dx + dy * dy) * CELL * CELL <= GAP * GAP) wall[Y * gw + X] = 1;
      }
    }
    return animals.map(a => {
      const seen = new Uint8Array(gw * gh), start = Math.floor(a.y / CELL) * gw + Math.floor(a.x / CELL), todo = [start];
      if (wall[start]) return false;
      seen[start] = 1;
      while (todo.length) {
        const c = todo.pop(), x = c % gw, y = (c - x) / gw;
        if (x === 0 || y === 0 || x === gw - 1 || y === gh - 1) return false;
        for (const n of [c - 1, c + 1, c - gw, c + gw]) if (!seen[n] && !wall[n]) { seen[n] = 1; todo.push(n); }
      }
      return true;
    });
  }, [strokes]);
  useEffect(() => {
    lumina.goal(animals.every((a, i) => !!a.ring === shut[i]));
    lumina.scene({
      onThePond: animals.map(a => a.who), rope: strokes.length ? 'some rope is on the water' : 'no rope yet',
      ropeGoesRound: animals.map((a, i) => { const r = round(a); return `${a.who}: ${shut[i] ? 'all the way round' : r > 7 ? 'most of the way' : r ? 'part of the way' : 'not at all'}`; }),
    });
  }, [strokes]);

  const point = e => svgPoint(svgRef.current, e);
  const add = (p, fresh) => {
    const o = animals.findIndex(a => Math.hypot(p.x - a.x, p.y - a.y) < CLEAR);
    if (o >= 0) { if (!finger || !finger.skip) setDive(d => ({ i: o, n: (d ? d.n : 0) + 1 })); return true; }
    const q = [Math.max(14, Math.min(W - 14, p.x)), Math.max(14, Math.min(H - 14, p.y))];
    setStrokes(all => {
      if (fresh || !all.length) return [...all, [q]];
      const last = all[all.length - 1], z = last[last.length - 1], d = Math.hypot(q[0] - z[0], q[1] - z[1]);
      if (d < 5) return all;
      const n = Math.ceil(d / 6), mid = Array.from({ length: n }, (_, k) => [z[0] + (q[0] - z[0]) * (k + 1) / n, z[1] + (q[1] - z[1]) * (k + 1) / n]);
      return [...all.slice(0, -1), [...last, ...mid]];
    });
    return false;
  };
  const down = e => { if (finger) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e), skip = add(p, true); setFinger({ id: e.pointerId, skip }); if (!skip) setTouch(t => ({ n: (t ? t.n : 0) + 1, x: p.x, y: p.y })); };
  const move = e => { if (!finger || e.pointerId !== finger.id) return; const skip = add(point(e), finger.skip); if (skip !== finger.skip) setFinger({ id: finger.id, skip }); };
  const up = e => {
    if (!finger || e.pointerId !== finger.id) return;
    setFinger(null);
    setStrokes(all => all.filter(s => s.length > 3)); // a tap leaves no rope
  };

  // Points round the animals to ring, ids only, so a play can aim its strokes. Never drawn.
  const mine = animals.filter(a => a.ring), cx = mine.reduce((s, a) => s + a.x, 0) / (mine.length || 1), cy = mine.reduce((s, a) => s + a.y, 0) / (mine.length || 1);
  const spread = Math.max(0, ...mine.map(a => Math.abs(a.x - cx)));
  const marks = Array.from({ length: 8 }, (_, k) => [cx + Math.cos(k * Math.PI / 4) * (112 + spread), cy + Math.sin(k * Math.PI / 4) * 130]);

  return (
    <Panel>
      <svg ref={svgRef} id="pond" viewBox={`0 0 ${W} ${H}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none', cursor: 'pointer' }}>
        <defs>
          <radialGradient id="raWater" cx="0.5" cy="0.45" r="0.7"><stop offset="0" stopColor="#67c9ea" /><stop offset="1" stopColor="#1f7fb5" /></radialGradient>
                    <style>{`.raDive{animation:raDive .6s ease-in-out}@keyframes raDive{40%{transform:translateY(12px) scale(.82)}100%{transform:translateY(0) scale(1)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="lawn">
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 60 34 Q 340 -18 618 34 Q 690 220 622 414 Q 340 470 58 416 Q -10 220 60 34 Z" fill="#0f172a" opacity="0.25" filter={Art.filter.soft} transform="translate(4 8)" />
          <path d="M 60 34 Q 340 -18 618 34 Q 690 220 622 414 Q 340 470 58 416 Q -10 220 60 34 Z" fill="#b08a52" /><path d="M 60 34 Q 340 -18 618 34 Q 690 220 622 414 Q 340 470 58 416 Q -10 220 60 34 Z" fill={Art.fill.shade} /><path d="M 70 44 Q 340 -6 608 44 Q 676 220 612 404 Q 340 458 68 406 Q 4 220 70 44 Z" fill="url(#raWater)" /><ellipse cx="240" cy="110" rx="170" ry="50" fill="#fff" opacity="0.08" filter={Art.filter.soft} />
          {[[130, 90], [520, 80], [570, 330], [100, 350], [330, 50], [350, 410]].map(([x, y], i) => <path key={i} d={`M ${x - 30} ${y} q 15 -9 30 0 t 30 0`} fill="none" stroke="#e0f2fe" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" />)}
          {params.guide && animals[0] && Array.from({ length: 20 }, (_, k) => { const a = k * Math.PI / 10; return <ellipse key={k} cx={animals[0].x + Math.cos(a) * 112} cy={animals[0].y + Math.sin(a) * 124} rx="11" ry="8" fill="#e0f2fe" opacity="0.7" />; })}
          {marks.map(([x, y], k) => <circle key={k} id={'mark-' + k} cx={x} cy={y} r="3" fill="#fff" fillOpacity="0.01" />)}
          {strokes.map((s, i) => { const d = 'M ' + s.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L '); return <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#0c4a6e" strokeOpacity="0.35" strokeWidth="18" transform="translate(3 6)" /><path d={d} stroke="#fff7ed" strokeWidth="17" /><path d={d} stroke="#f97316" strokeWidth="17" strokeDasharray="22 26" strokeLinecap="butt" /></g>; })}
          {animals.map((a, i) => <g key={i} id={'animal-' + i} transform={`translate(${a.x} ${a.y})`}>
            <ellipse cy="30" rx="46" ry="13" fill="#0c4a6e" opacity="0.28" /><ellipse cy="28" rx="56" ry="17" fill="none" stroke="#e0f2fe" strokeOpacity="0.5" strokeWidth="3" />
            <Art.Float amp={3} s={3 + i * 0.4}><g key={dive && dive.i === i ? 'd' + dive.n : 's'} className={dive && dive.i === i ? 'raDive' : ''}><Drawn textAnchor="middle" dominantBaseline="central" fontSize="80">{PIC[a.who] || PIC.duck}</Drawn></g></Art.Float>
            <Art.Burst x={0} y={20} kind="splash" play={dive && dive.i === i ? dive.n : null} />
          </g>)}
          {touch && <Art.Burst x={touch.x} y={touch.y} kind="splash" play={touch.n} size={0.7} />}
        </g>
        </Art.Scene>
      </svg>
    </Panel>
  );
}
