function Display({ params, lumina }) {
  // Preschool. Dump trucks with long or short beds, and lumps of dirt on the ground. The child drags lumps into a bed
  // until no more fit. A lump too many sits on top, rolls off the back and goes home; nothing is lost and nothing says wrong.
  // params.trucks: [{ size, has }] size = how many lumps the bed holds (2-5), has = lumps already in it. One or two trucks.
  // params.dirt: lumps on the ground.
//ART
  const trucks = (Array.isArray(params.trucks) && params.trucks.length ? params.trucks : [{ size: 3, has: 0 }]).slice(0, 2)
    .map(k => ({ size: Math.max(2, Math.min(5, Number(k.size) || 3)), has: Math.max(0, Math.min(5, Number(k.has) || 0)) }));
  const dirt = Math.max(1, Math.min(7, Number(params.dirt) || 4));
  const W = 680, H = 430, G = 264, R = 28;
  const total = dirt + trucks.reduce((a, k) => a + k.has, 0);
  const COLORS = ['#2563eb', '#dc2626'];

  // at[i]: the beds in order of arrival hold lump ids; a lump in no bed is on the ground.
  const [beds, setBeds] = useState(() => { let id = dirt; return trucks.map(k => Array.from({ length: k.has }, () => id++)); });
  const [drag, setDrag] = useState(null); // { id, x, y }
  const [roll, setRoll] = useState(null); // { id, truck, t0 }: a lump rolling off a full bed
  const [now, setNow] = useState(0);
  const [rolledOff, setRolledOff] = useState(0);
  const svgRef = useRef(null);

  useEffect(() => {
    lumina.goal(trucks.every((k, j) => beds[j].length === k.size));
    const one = j => `${trucks[j].size <= 2 ? 'short' : trucks[j].size >= 4 ? 'long' : 'middle-sized'} bed with ${beds[j].length} lumps of dirt in it`;
    lumina.scene({ ...(trucks.length > 1 ? { blueTruck: one(0), redTruck: one(1) } : { truck: one(0) }), lumpsOnTheGround: total - beds.flat().length, lumpsThatRolledOff: rolledOff });
  }, [beds, rolledOff]);

  useEffect(() => {
    if (!roll) return;
    let id;
    const tick = () => { const t = performance.now(); setNow(t); if (t - roll.t0 < 1200) id = requestAnimationFrame(tick); else setRoll(null); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [roll]);

  // ---------- places ----------
  const PITCH = 56, GAP = 30, s0 = trucks.length > 1 ? 1 : 1.3;
  const bedW = k => k.size * PITCH + 6;
  const full = trucks.reduce((a, k) => a + MA.truckLen(bedW(k)), 0) * s0 + GAP * (trucks.length - 1);
  const S = full > W - 40 ? s0 * (W - 40) / full : s0;
  const xs = []; { let x = (W - Math.min(full, W - 40)) / 2; for (const k of trucks) { xs.push(x); x += MA.truckLen(bedW(k)) * S + GAP; } }
  const r = R * S; // a lump is as big on the ground as in the bed
  const inBed = (j, k) => ({ x: xs[j] + (8 + 3 + PITCH * (k + 0.5)) * S, y: G + 14 + (-50 - 27) * S });
  // Homes on the ground: the lumps that start there are centred, the ones that start in a bed go outside them.
  const HP = Math.min(92, 600 / (dirt + 2 * Math.ceil((total - dirt) / 2)));
  const home = id => {
    const k = id - dirt, off = k < 0 ? id - (dirt - 1) / 2 : (k % 2 ? -1 : 1) * ((dirt - 1) / 2 + 1 + Math.floor(k / 2));
    return { x: W / 2 + off * HP, y: 366 + (id % 2) * 8 };
  };
  const where = id => { for (let j = 0; j < beds.length; j++) { const k = beds[j].indexOf(id); if (k >= 0) return inBed(j, k); } return home(id); };

  // ---------- hands ----------
  const point = e => svgPoint(svgRef.current, e);
  const grab = (id, e) => { if (drag) return; if (roll && roll.id === id) setRoll(null); e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id, finger: e.pointerId, x: p.x, y: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return; // another finger or a palm
    const p = point(e), id = drag.id;
    setDrag(null);
    let j = -1;
    if (p.y < G + 34) trucks.forEach((k, i) => { const x0 = xs[i] - 24, x1 = xs[i] + MA.truckLen(bedW(k)) * S + 24; if (p.x >= x0 && p.x <= x1) j = i; });
    const cur = beds.findIndex(b => b.includes(id));
    if (j === cur && j >= 0) return;
    if (j >= 0 && beds[j].length >= trucks[j].size) {
      setBeds(bs => bs.map(b => b.filter(x => x !== id)));
      const t = performance.now();
      setNow(t); setRoll({ id, truck: j, t0: t, x: p.x, y: p.y }); setRolledOff(n => n + 1);
      return;
    }
    setBeds(bs => bs.map((b, i) => (i === j ? [...b, id] : b.filter(x => x !== id))));
  };

  const rolling = id => {
    const j = roll.truck, top = inBed(j, 0), h = home(id), t = now - roll.t0, x0 = xs[j];
    const [x, y, a] = MA.keys([[0, roll.x, roll.y, 0], [300, Math.min(roll.x, top.x + 60 * S), top.y - r * 1.7, 10], [450, top.x + 18 * S, top.y - r * 1.7, -10], [800, x0 - 16, top.y - r, -160], [960, x0 - 22, G + 26, -260], [1200, h.x, h.y, -360]], t);
    return { x: Math.max(r, x), y, a };
  };
  const lumpEl = id => {
    const mv = roll && roll.id === id ? rolling(id) : null, held = drag && drag.id === id;
    const p = mv || (held ? { x: drag.x, y: drag.y } : where(id));
    return <g key={id} id={'lump-' + id} onPointerDown={e => grab(id, e)}
      style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: mv || held ? 'none' : 'transform 0.28s ease-out' }}>
      <circle r={Math.max(r + 6, 38)} fill="transparent" />
      {!held && !mv && !beds.some(b => b.includes(id)) && <ellipse cy={r * 0.9} rx={r * 1.05} ry={r * 0.24} fill="#000" opacity="0.25" />}
      <g transform={`rotate(${mv ? mv.a : 0})`}>{MA.lump(held ? r * 1.1 : r, id * 47)}</g>
    </g>;
  };
  const ids = Array.from({ length: total }, (_, i) => i);
  const place = (j, body) => <g transform={`translate(${xs[j]} ${G + 14}) scale(${S})`}>{body}</g>;
  const look = j => ({ bw: bedW(trucks[j]), bh: 46, lip: 12, color: COLORS[j] });

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        {MA.defs()}
        {MA.site(W, H, G)}
        {trucks.map((k, j) => <g key={j} id={'truck-' + j} style={{ pointerEvents: 'none' }}>{place(j, <g>{MA.truckBase(look(j))}{MA.bedAt(0, MA.bedBack(look(j)))}</g>)}</g>)}
        {ids.map(lumpEl)}
        {trucks.map((k, j) => <g key={'f' + j} style={{ pointerEvents: 'none' }}>{place(j, MA.bedAt(0, MA.bedFront(look(j))))}</g>)}
        {drag && <g style={{ pointerEvents: 'none' }} transform={`translate(${drag.x} ${drag.y})`}>{MA.lump(r * 1.1, drag.id * 47)}</g>}
      </svg>
    </Panel>
  );
}
