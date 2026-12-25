function Display({ params, lumina }) {
  const heights = params?.heights ?? [2, 4];
  const answer = params?.answer ?? 'record';
  const nibbleDay = params?.nibbleDay ?? -1;
  const starWord = params?.starWord ?? 'Tallest';

  const days = heights.length;
  // Two spare places above the tallest bean; the cubes are as big as that leaves room for.
  const SLOTS = Math.min(8, Math.max(...heights) + 2);
  const CUBE = Math.min(48, Math.floor(300 / SLOTS));
  const B = CUBE / 30; // the bean is drawn to the size of the cubes
  const SCENE_W = 346;
  const SOIL = SLOTS * CUBE + 24;
  const SCENE_H = SOIL + 44;
  const STEM = 92;
  const COL_X = STEM + Math.round(28 * B);
  const CH = CUBE - 4;

  const [day, setDay] = useState(0);
  const [cubes, setCubes] = useState([]);
  const [recorded, setRecorded] = useState([]);
  const [drag, setDrag] = useState(null);
  const [star, setStar] = useState(null);
  const [starDrag, setStarDrag] = useState(null);
  const [marked, setMarked] = useState([]);
  const sceneRef = useRef(null);
  const worldRef = useRef(null);
  const barRefs = useRef({});

  const allMeasured = recorded.length === days;
  const shownDay = allMeasured ? days - 1 : day;
  const h = heights[shownDay];

  const sorted = cubes.slice().sort((a, b) => a - b);
  const nextSlot = cubes.length ? sorted[sorted.length - 1] + 1 : 0;
  const facts = JSON.stringify({ day, cubes: sorted, recorded, star, marked });

  useEffect(() => {
    const tower = (list, n) => list.length === n && list.every((k, i) => k === i);
    const measuredRight = allMeasured && recorded.every((list, d) => tower(list, heights[d]));
    let met = measuredRight;
    if (answer === 'tallest') {
      let best = 0;
      heights.forEach((v, d) => { if (v > heights[best]) best = d; });
      met = measuredRight && star === best;
    } else if (answer === 'nogrowth') {
      met = measuredRight && star != null && star > 0 && heights[star] === heights[star - 1];
    } else if (answer === 'grew') {
      const grew = heights[days - 1] - heights[0];
      met = measuredRight && marked.length === grew && marked.every((m) => m.startsWith((days - 1) + '-') && Number(m.split('-')[1]) >= heights[0]);
    }
    lumina.goal(met);
    const scene = {
      plant: 'one bean plant in a planter, measured with cubes',
      dayShown: allMeasured ? 'all days measured' : 'day ' + (day + 1) + ' of ' + days,
      cubesStackedBesidePlant: allMeasured ? null : cubes.length,
      lowestCubeSitsOnTheSoil: cubes.length ? sorted[0] === 0 : null,
      gapInTheCubeStack: cubes.length ? sorted.some((k, i) => k !== sorted[0] + i) : null,
      chartCubesPerDay: recorded.map((list) => list.length),
      question: { record: 'record each day on the chart', tallest: 'which day was the plant tallest', nogrowth: 'which day the plant did not grow', grew: 'how many cubes the plant grew from the first day to the last' }[answer],
    };
    if (nibbleDay >= 0) scene.note = 'a rabbit nibbled the top of the bean on one night';
    if (answer === 'tallest' || answer === 'nogrowth') scene.starOn = star == null ? null : 'day ' + (star + 1);
    if (answer === 'grew') scene.cubesMarkedOnChart = marked.length;
    lumina.scene(scene);
  }, [facts]);

  // Cubes: drag one from the bin; it lands in the spot beside the stem under the pointer. Tap a cube to take it off.
  const local = (e, ref) => {
    const b = ref.current.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const slotAt = (p) => {
    if (p.x < COL_X - 30 || p.x > COL_X + CUBE + 30) return -1;
    const k = Math.floor((SOIL - p.y) / CUBE);
    return k >= 0 && k < SLOTS ? k : -1;
  };
  const onBinDown = (e) => { if (allMeasured) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag(local(e, sceneRef)); };
  const onBinMove = (e) => { if (drag) setDrag(local(e, sceneRef)); };
  const onBinUp = (e) => {
    if (!drag) return;
    setDrag(null);
    // A drop within one cube of the next free place lands on it; a drop well clear of the stack still leaves a gap,
    // so a stack that does not start at the soil stays something the child can do (and the chart will show).
    let k = slotAt(local(e, sceneRef));
    if (k >= 0 && Math.abs(k - nextSlot) <= 1 && nextSlot < SLOTS) k = nextSlot;
    if (k >= 0 && !cubes.includes(k)) setCubes((c) => c.concat([k]));
  };
  const takeOff = (k) => setCubes((c) => c.filter((x) => x !== k));

  const record = () => {
    if (!cubes.length || allMeasured) return;
    setRecorded((r) => r.concat([sorted]));
    setCubes([]);
    setDay((d) => Math.min(days - 1, d + 1));
  };

  // The newest day can come back off the chart, its cubes standing beside the bean again, so one wrong stack is
  // redone without starting over. Shown only when nothing else would be lost (no new cubes, no star, no marks).
  const canTakeBack = recorded.length > 0 && cubes.length === 0 && star == null && marked.length === 0;
  const takeBack = () => {
    if (!canTakeBack) return;
    const last = recorded[recorded.length - 1];
    setRecorded((r) => r.slice(0, -1));
    setCubes(last);
    setDay(recorded.length - 1);
  };

  // The star: drag it onto a day on the chart.
  const onStarDown = (e) => { e.currentTarget.setPointerCapture(e.pointerId); setStarDrag(local(e, worldRef)); };
  const onStarMove = (e) => { if (starDrag) setStarDrag(local(e, worldRef)); };
  const onStarUp = (e) => {
    if (!starDrag) return;
    setStarDrag(null);
    let hit = null;
    Object.keys(barRefs.current).forEach((d) => {
      const el = barRefs.current[d];
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) hit = Number(d);
    });
    setStar(hit);
  };
  const toggleMark = (key) => {
    if (answer !== 'grew' || !allMeasured) return;
    setMarked((m) => (m.includes(key) ? m.filter((x) => x !== key) : m.concat([key])));
  };

  // A bean leaf, broad at the stalk and pointed at the tip, growing left from (x, y).
  const leaf = (x, y, s, turn) => (
    <g transform={'translate(' + x + ' ' + y + ') rotate(' + turn + ') scale(' + s + ')'} strokeLinejoin="round">
      <path d="M 0 0 C -3 -9 -12 -12 -18 -7 C -22 -4 -25 -1 -28 3 C -22 7 -14 10 -8 8 C -4 7 -1 4 0 0 Z" fill="#3fae4f" stroke="#a7f3a0" strokeWidth="1.5" />
      <path d="M 0 0 Q -12 -1 -24 2.5 M -8 -0.5 L -12 -6 M -14 0 L -18 -4 M -9 0 L -12 5" fill="none" stroke="#c9f7c0" strokeOpacity="0.75" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
  const plant = () => {
    const top = SOIL - h * CUBE;
    const nibbled = shownDay === nibbleDay;
    const leaves = [];
    for (let k = 1; k < h; k += 1) {
      const y = SOIL - k * CUBE + 8 * B;
      const rx = (k % 2 === 1 ? 16 : 12) * B;
      leaves.push(<g key={k}>{leaf(STEM, y - 4, (rx * 2) / 26, -14)}</g>);
    }
    return (
      <g>
        <line x1={STEM} y1={SOIL} x2={STEM} y2={top} stroke="#2f8f3f" strokeWidth={7 * B} /><line x1={STEM - 1.5} y1={SOIL} x2={STEM - 1.5} y2={top} stroke="#a7f3a0" strokeWidth="2" />
        {leaves}
        {nibbled ? (
          <g>
            <rect x={STEM - 5} y={top - 1} width="10" height="4" fill="#c9a24a" />
            <circle cx={STEM - 12} cy={top + 10} r="2" fill="#3fae4f" />
            <circle cx={STEM + 10} cy={top + 16} r="2" fill="#3fae4f" />
          </g>
        ) : (
          <g>
            {leaf(STEM, top + 1, 0.86 * B, -26)}<g transform={'translate(' + 2 * STEM + ' 0) scale(-1 1)'}>{leaf(STEM, top + 1, 0.86 * B, -26)}</g>
          </g>
        )}
      </g>
    );
  };

  const cubeStyle = (extra) => ({ position: 'absolute', width: CUBE - 2, height: CUBE - 2, borderRadius: 4, background: 'linear-gradient(140deg, #93c5fd, #3b82f6 55%, #2563eb)', border: '1.5px solid #bfdbfe', boxSizing: 'border-box', ...extra });

  const sceneBox = (
    <div ref={sceneRef} style={{ position: 'relative', width: SCENE_W, height: SCENE_H, flex: '0 0 auto', opacity: allMeasured ? 0.35 : 1, touchAction: 'none', userSelect: 'none' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, fontSize: 20, fontWeight: 800, color: '#f1f5f9' }}>{allMeasured ? 'All days measured' : 'Day ' + (day + 1)}</div>
      <svg width={SCENE_W} height={SCENE_H} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
        <Art.Defs />
        <rect x="26" y={SOIL} width="188" height="14" fill={Art.fill.soil} />{[40, 62, 84, 134, 158, 184, 202].map((x, k) => <circle key={x} cx={x} cy={SOIL + 3 + (k % 2) * 2} r="1.8" fill="#c08552" />)}
        <rect x="20" y={SOIL + 7} width="200" height={SCENE_H - SOIL - 8} rx="4" fill={Art.fill.wood} stroke="#e0a26a" strokeWidth="1.6" /><path d={'M 30 ' + (SOIL + 18) + ' H 120 M 140 ' + (SOIL + 24) + ' H 208'} stroke="#e0a26a" strokeOpacity="0.4" strokeWidth="1.3" />
        {plant()}
      </svg>
      {Array.from({ length: SLOTS }, (_, k) => (
        <div key={'s' + k} id={'slot-' + k} style={{ position: 'absolute', left: COL_X, top: SOIL - (k + 1) * CUBE, width: CUBE, height: CUBE, pointerEvents: 'none' }} />
      ))}
      {!allMeasured && nextSlot < SLOTS ? (
        <div id="next-place" style={{ position: 'absolute', left: COL_X + 1, top: SOIL - (nextSlot + 1) * CUBE + 1, width: CUBE - 2, height: CUBE - 2, borderRadius: 4, border: '2px dashed #94a3b8', boxSizing: 'border-box', pointerEvents: 'none' }} />
      ) : null}
      {cubes.map((k) => (
        <div key={'c' + k} id={'cube-' + k} onClick={() => takeOff(k)} style={cubeStyle({ left: COL_X + 1, top: SOIL - (k + 1) * CUBE + 1, cursor: 'pointer' })} />
      ))}
      {!allMeasured ? (
        <div id="bin" onPointerDown={onBinDown} onPointerMove={onBinMove} onPointerUp={onBinUp}
          style={{ position: 'absolute', left: 244, top: SOIL - 88, width: 98, height: 86, borderRadius: 10, border: '2px solid #475569', background: '#1e293b', cursor: 'grab', display: 'flex', flexWrap: 'wrap', gap: 5, padding: 8, boxSizing: 'border-box', alignContent: 'flex-start' }}>
          {Array.from({ length: 6 }, (_, k) => <div key={k} style={{ width: 21, height: 21, borderRadius: 4, background: 'linear-gradient(140deg, #93c5fd, #3b82f6 55%, #2563eb)', boxShadow: 'inset 0 0 0 1px #bfdbfe' }} />)}
          <div style={{ width: '100%', textAlign: 'center', color: '#cbd5e1', fontSize: 15, marginTop: 0 }}>cubes</div>
        </div>
      ) : null}
      {drag ? <div style={cubeStyle({ left: drag.x - CUBE / 2, top: drag.y - CUBE / 2, opacity: 0.8, pointerEvents: 'none' })} /> : null}
    </div>
  );

  const BAR_W = 64;
  const chart = (
    <div style={{ flex: '0 0 auto' }}>
      <div style={{ color: '#cbd5e1', fontSize: 15, marginBottom: 6, textAlign: 'center' }}>Bean chart: cubes tall</div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', padding: '8px 10px 0', borderBottom: '2px solid #64748b', minHeight: SLOTS * CH + 20 }}>
        {heights.map((_, d) => {
          const list = recorded[d] || [];
          return (
            <div key={d} id={'bar-' + d} ref={(el) => { barRefs.current[d] = el; }}
              style={{ width: BAR_W, height: SLOTS * CH + 20, display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', gap: 1, position: 'relative' }}>
              {list.map((_, k) => {
                const key = d + '-' + k;
                const on = marked.includes(key);
                return <div key={key} id={'chart-' + key} onClick={() => toggleMark(key)} style={{ width: 54, height: CH - 1, borderRadius: 4, background: on ? 'linear-gradient(140deg, #fbcfe8, #ec4899 60%, #db2777)' : 'linear-gradient(140deg, #93c5fd, #3b82f6 55%, #2563eb)', border: '1.5px solid ' + (on ? '#fce7f3' : '#bfdbfe'), boxSizing: 'border-box', cursor: answer === 'grew' && allMeasured ? 'pointer' : 'default' }} />;
              })}
              {star === d ? starChip(false, true) : null}
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 10, padding: '4px 10px 0' }}>
        {heights.map((_, d) => (
          <div key={d} style={{ width: BAR_W, textAlign: 'center', fontSize: 15, fontWeight: d === day && !allMeasured ? 800 : 500, color: d === day && !allMeasured ? '#fbbf24' : '#cbd5e1' }}>Day {d + 1}</div>
        ))}
      </div>
    </div>
  );

  function starChip(ghost, placed) {
    if (placed) {
      return <div id="star" onPointerDown={onStarDown} onPointerMove={onStarMove} onPointerUp={onStarUp} style={{ fontSize: 30, lineHeight: '36px', cursor: 'grab', touchAction: 'none', userSelect: 'none', opacity: starDrag ? 0.25 : 1 }}><svg width="36" height="36" viewBox="0 0 36 36" style={{ display: 'block' }}><Drawn x="18" y="18" fontSize="31" textAnchor="middle" dominantBaseline="middle">⭐</Drawn></svg></div>;
    }
    return (
      <div id={ghost ? undefined : 'star'} onPointerDown={ghost ? undefined : onStarDown} onPointerMove={ghost ? undefined : onStarMove} onPointerUp={ghost ? undefined : onStarUp}
        style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px', minHeight: 40, borderRadius: 20, background: '#1e293b', border: '2px solid #fbbf24', color: '#f8fafc', fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', cursor: 'grab', touchAction: 'none', userSelect: 'none', opacity: starDrag && !ghost ? 0.25 : 1, boxShadow: '0 2px 8px rgba(0,0,0,.4)' }}>
        <svg width="28" height="28" viewBox="0 0 28 28"><Drawn x="14" y="14" fontSize="24" textAnchor="middle" dominantBaseline="middle">⭐</Drawn></svg>{starWord}
      </div>
    );
  }

  const usesStar = answer === 'tallest' || answer === 'nogrowth';
  const btn = (active) => ({ minHeight: 48, padding: '0 22px', borderRadius: 12, border: '2px solid ' + (active ? '#fbbf24' : '#475569'), background: '#1e293b', color: '#f1f5f9', fontSize: 18, fontWeight: 800, cursor: active ? 'pointer' : 'default', opacity: active ? 1 : 0.35 });

  return (
    <Panel title="Growing Bean" caption={allMeasured ? (answer === 'grew' ? 'Tap cubes on the chart to mark them. Tap again to unmark.' : usesStar ? 'Drag the star onto a day on the chart.' : 'Every day is on the chart.') : 'Drag cubes from the box to stand beside the bean. Tap a cube to take it off. Put the day on the chart when you are done.'}>
      <div ref={worldRef} style={{ position: 'relative', display: 'flex', gap: 16, alignItems: 'flex-start', justifyContent: 'center' }}>
        <Stack gap={10}>
          {sceneBox}
          {!allMeasured ? (
            <button id="record" type="button" style={btn(cubes.length > 0)} onClick={record}>Put Day {day + 1} on the chart</button>
          ) : null}
        </Stack>
        <Stack gap={14}>
          {chart}
          {usesStar && allMeasured && star == null ? <div style={{ display: 'flex', justifyContent: 'center' }}>{starChip(false)}</div> : null}
          {canTakeBack ? (
            <button id="take-back" type="button" onClick={takeBack} style={{ alignSelf: 'center', minHeight: 44, padding: '0 16px', borderRadius: 12, border: '2px solid #475569', background: '#1e293b', color: '#cbd5e1', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Take Day {recorded.length} off the chart</button>
          ) : null}
        </Stack>
        {starDrag ? <div style={{ position: 'absolute', left: starDrag.x - 50, top: starDrag.y - 20, pointerEvents: 'none', zIndex: 5 }}>{starChip(true)}</div> : null}
      </div>
    </Panel>
  );
}
