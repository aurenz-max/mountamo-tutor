function Display({ params, lumina }) {
  const mode = params?.mode ?? 'read';
  const zones = params?.zones ?? 2;
  const levels = params?.levels ?? [18];
  const days = params?.days ?? ['cold', 'hot'];
  const target = params?.target ?? 'cold';
  const start = params?.start ?? 50;
  const showPictures = params?.showPictures ?? true;

  const W = 670;
  const H = 440;
  const TUBE_TOP = 10;
  const TUBE_ZERO = 280;
  const PER = (TUBE_ZERO - TUBE_TOP) / 100;
  const yOf = (level) => TUBE_ZERO - level * PER;
  const zoneOf = (level) => (zones === 2 ? (level >= 50 ? 'hot' : 'cold') : level < 34 ? 'cold' : level < 67 ? 'warm' : 'hot');
  const DAY_WORDS = { cold: 'a snowy day', warm: 'a spring day with flowers', hot: 'a sunny day at the beach' };
  const marksOf = (level) => Math.round(level / 10);

  const [hung, setHung] = useState(() => levels.map(() => null));
  const [level, setLevel] = useState(start);
  const [sunOn, setSunOn] = useState(null);
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const svgRef = useRef(null);

  useEffect(() => {
    let met = false;
    if (mode === 'read') met = levels.every((lv, i) => hung[i] === zoneOf(lv));
    else if (mode === 'set') met = zoneOf(level) === target;
    else met = sunOn != null && levels.every((lv, i) => i === sunOn || lv < levels[sunOn]);
    lumina.goal(met);
    const zoneFacts = { zoneLines: zones === 2 ? 'one line across the middle of the thermometer' : 'two lines that cut the thermometer into three parts', zonePicturesBesideThermometer: showPictures ? (zones === 2 ? 'a sun at the top, a snowflake at the bottom' : 'a sun at the top, a flower in the middle, a snowflake at the bottom') : 'none' };
    if (mode === 'read') {
      lumina.scene({ task: 'hang each thermometer by the window of its day', windows: days.map((d) => DAY_WORDS[d]), thermometers: levels.map((lv, i) => ({ redLiquidUpTo: 'about ' + marksOf(lv) + ' of 10 marks', hungBy: hung[i] ? DAY_WORDS[hung[i]] : 'not hung yet' })), ...zoneFacts });
    } else if (mode === 'set') {
      lumina.scene({ task: 'move the red liquid to show the day in the window', window: DAY_WORDS[target], redLiquidUpTo: 'about ' + marksOf(level) + ' of 10 marks', ...zoneFacts });
    } else {
      lumina.scene({ task: 'put the sun on the warmer day', windows: days.map((d, i) => 'day ' + (i + 1) + ': ' + DAY_WORDS[d]), thermometers: levels.map((lv, i) => ({ day: i + 1, redLiquidUpTo: 'about ' + marksOf(lv) + ' of 10 marks' })), sunIsOn: sunOn == null ? 'not placed yet' : 'day ' + (sunOn + 1), ...zoneFacts });
    }
  }, [hung, level, sunOn]);

  // ---- layout ----
  const nWin = days.length;
  const WIN_W = nWin === 3 ? 154 : 226;
  const WIN_GAP = nWin === 3 ? 8 : 14;
  const WIN_X0 = W - 16 - (nWin * WIN_W + (nWin - 1) * WIN_GAP);
  const winX = (j) => WIN_X0 + j * (WIN_W + WIN_GAP);
  const WIN_Y = 24;
  const WIN_H = nWin === 3 ? 126 : 150;
  const homeX = (i) => 56 + i * 110;
  const SET_X = 146;
  const SET_TOP = 14;
  const SET_BIG = 1.24; // the one thermometer the child sets is drawn this much bigger
  // Compare: each day is one framed unit, its picture above its thermometer and its name under it.
  const CMP_U = levels.length >= 3 ? [95, 275, 455] : [170, 400];
  const UNIT_HALF = levels.length >= 3 ? 85 : 90;
  const SUN_HOME = { x: levels.length >= 3 ? 615 : 600, y: 330 };

  const local = (e) => {
    const box = svgRef.current.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const begin = (e, what, from) => {
    e.stopPropagation();
    svgRef.current.setPointerCapture(e.pointerId);
    const p = local(e);
    const d = { what, p, off: { x: from.x - p.x, y: from.y - p.y }, startLevel: level, startY: p.y };
    dragRef.current = d;
    setDrag(d);
  };
  // The liquid moves by how far the child drags, so a tap on the thermometer leaves it where it is.
  const levelAt = (d, p) => Math.round(Math.max(0, Math.min(100, d.startLevel + (d.startY - p.y) / (PER * SET_BIG))));
  const onMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const p = local(e);
    const next = { ...d, p };
    dragRef.current = next;
    setDrag(next);
    if (d.what === 'level') setLevel(levelAt(d, p));
  };
  const onUp = (e) => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d) return;
    const p = local(e);
    if (typeof d.what === 'number') {
      let to = null;
      for (let j = 0; j < nWin; j += 1) if (p.x >= winX(j) - 6 && p.x <= winX(j) + WIN_W + 6) to = days[j];
      setHung((h) => h.map((v, i) => (i === d.what ? to : v)));
    } else if (d.what === 'sun') {
      const k = CMP_U.findIndex((u) => Math.abs(p.x - u) <= UNIT_HALF && p.y >= 8 && p.y <= 432);
      setSunOn(k >= 0 ? k : null);
    }
  };

  // ---- drawing ----
  const sunIcon = (x, y, r) => <Drawn thing="sun" x={x} y={y} fontSize={r * 2.5} textAnchor="middle" dominantBaseline="middle" />;
  const flakeIcon = (x, y, r) => <Drawn thing="snowflake" x={x} y={y} fontSize={r * 2.3} textAnchor="middle" dominantBaseline="middle" lift />;
  const flowerIcon = (x, y, r) => <Art.Flower x={x} y={y + r * 1.9} s={r * 0.062} color="#f472b6" sway={false} />;

  // A thermometer whose tube top is at (x, top); the bulb hangs below. Nothing on it changes colour with the answer.
  const thermo = (key, x, top, lv, scale, extra) => {
    const bounds = zones === 2 ? [50] : [34, 67];
    const centres = zones === 2 ? { hot: 75, cold: 25 } : { hot: 84, warm: 50, cold: 17 };
    return (
      <g key={key} transform={`translate(${x} ${top}) scale(${scale})`}>
        <rect x={-34} y={-6} width={110} height={TUBE_ZERO + 50} rx={14} fill="#1e293b" stroke="#475569" strokeWidth={1.5} />
        {Array.from({ length: 11 }, (_, k) => <line key={'t' + k} x1={-24} y1={yOf(k * 10)} x2={-14} y2={yOf(k * 10)} stroke="#94a3b8" strokeWidth={2} />)}
        <rect x={-12} y={TUBE_TOP - 6} width={24} height={TUBE_ZERO - TUBE_TOP + 20} rx={12} fill="#0f172a" stroke="#dbeafe" strokeWidth={2} />
        <rect x={-6} y={yOf(lv)} width={12} height={TUBE_ZERO + 14 - yOf(lv)} fill="#ef4444" />
        <circle cx={0} cy={TUBE_ZERO + 22} r={20} fill="#ef4444" stroke="#dbeafe" strokeWidth={2} /><circle cx={0} cy={TUBE_ZERO + 22} r={19} fill={Art.fill.sheen} opacity={0.7} /><rect x={-9.5} y={TUBE_TOP} width={2.6} height={TUBE_ZERO - TUBE_TOP} rx={1.3} fill="#fff" opacity={0.35} />
        {bounds.map((b) => <line key={'z' + b} x1={-28} y1={yOf(b)} x2={30} y2={yOf(b)} stroke="#e2e8f0" strokeWidth={2.5} strokeDasharray="6 4" />)}
        {showPictures ? (
          <g>
            {sunIcon(50, yOf(centres.hot), 9)}
            {zones === 3 ? flowerIcon(50, yOf(centres.warm) - 6, 10) : null}
            {flakeIcon(50, yOf(centres.cold), 11)}
          </g>
        ) : null}
        {extra}
      </g>
    );
  };

  const scenePic = (kind, x, y, w, h, id) => {
    const place = { cold: 'snow', warm: 'garden', hot: 'beach' }[kind] || 'beach';
    // The view through the window is a kit place, wide enough to fill the panes.
    const sw = 560, sh = (sw * h) / w, g = sh * 0.7;
    return (
      <g key={id}>
        <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${sw} ${sh}`} preserveAspectRatio="none">
          <Art.Scene w={sw} h={sh} place={place} time="day" ground={g} clouds={kind === 'warm' ? 2 : 0} life={kind === 'cold'} sun={kind === 'cold' ? false : kind === 'warm' ? { x: 110, y: sh * 0.24 } : { x: 425, y: sh * 0.27 }}>
            {kind === 'cold' ? <Drawn thing="snowman" x={405} y={g + 24} fontSize={150} textAnchor="middle" />
              : kind === 'warm' ? [60, 190, 370, 500].map((fx) => <Art.Flower key={fx} x={fx} y={g + 62} s={1.5} color="#f472b6" sway={false} />)
              : <Drawn thing="umbrella" x={130} y={g + 40} fontSize={165} textAnchor="middle" />}
          </Art.Scene>
        </svg>
        <rect id={id} x={x} y={y} width={w} height={h} rx={10} fill="none" stroke="#8fb4e8" strokeWidth={7} /><rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke="#22365e" strokeWidth={4} />
        <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke="#8fb4e8" strokeWidth={5} /><line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke="#22365e" strokeWidth={2.6} />
      </g>
    );
  };

  const caption = mode === 'read' ? 'Drag a thermometer to hang it under a window.' : mode === 'set' ? 'Drag the handle up or down to move the red liquid.' : 'Drag the sun onto one of the days.';
  let body = null;

  if (mode === 'read') {
    const drawn = levels.map((lv, i) => {
      const isDrag = drag && drag.what === i;
      if (isDrag) return null;
      let x = homeX(i);
      let top = 34;
      let scale = 1.18;
      if (hung[i]) {
        const j = days.indexOf(hung[i]);
        const mates = levels.map((_, k) => k).filter((k) => hung[k] === hung[i]);
        const m = mates.indexOf(i);
        x = winX(j) + WIN_W / 2 - 8 + (m - (mates.length - 1) / 2) * 44;
        top = WIN_Y + WIN_H + 24;
        scale = 0.7;
      }
      return (
        <g key={'th' + i} id={'thermo-' + i} style={{ cursor: 'grab' }} onPointerDown={(e) => begin(e, i, { x, y: top })}>
          {thermo('t', x, top, lv, scale, null)}
        </g>
      );
    });
    const dragged = drag && typeof drag.what === 'number' ? thermo('drag', drag.p.x + drag.off.x, drag.p.y + drag.off.y, levels[drag.what], 0.85, null) : null;
    body = (
      <g>
        {days.map((d, j) => (
          <g key={d}>
            {scenePic(d, winX(j), WIN_Y, WIN_W, WIN_H, 'day-' + d)}
            <line x1={winX(j) + WIN_W / 2} y1={WIN_Y + WIN_H} x2={winX(j) + WIN_W / 2} y2={WIN_Y + WIN_H + 16} stroke="#94a3b8" strokeWidth={3} />
            <circle cx={winX(j) + WIN_W / 2} cy={WIN_Y + WIN_H + 18} r={5} fill="none" stroke="#94a3b8" strokeWidth={3} />
          </g>
        ))}
        {drawn}
        {dragged}
      </g>
    );
  } else if (mode === 'set') {
    const hy = SET_TOP + yOf(level) * SET_BIG;
    body = (
      <g>
        <g id="thermo-set" onPointerDown={(e) => begin(e, 'level', { x: SET_X, y: hy })} style={{ cursor: 'grab' }}>
          {thermo('t', SET_X, SET_TOP, level, SET_BIG, null)}
        </g>
        <g id="level-handle" onPointerDown={(e) => begin(e, 'level', { x: SET_X, y: hy })} style={{ cursor: 'grab' }} transform={`translate(${SET_X - 78} ${hy})`}>
          <rect x={-26} y={-24} width={52} height={48} fill="transparent" />
          <polygon points="-20,-16 12,0 -20,16" fill="#f8fafc" stroke="#0f172a" strokeWidth={2} />
          <line x1={12} y1={0} x2={44} y2={0} stroke="#f8fafc" strokeWidth={2} />
        </g>
        {scenePic(target, 268, 44, 386, 322, 'day-' + target)}
      </g>
    );
  } else {
    const sunPos = drag && drag.what === 'sun' ? { x: drag.p.x + drag.off.x, y: drag.p.y + drag.off.y } : sunOn != null ? { x: CMP_U[sunOn] + 56, y: 390 } : SUN_HOME;
    body = (
      <g>
        {levels.map((lv, i) => (
          <g key={'c' + i}>
            <rect id={'unit-' + i} x={CMP_U[i] - UNIT_HALF} y={8} width={UNIT_HALF * 2} height={424} rx={16} fill="#111c33" stroke="#334155" strokeWidth={2} />
            {scenePic(days[i] ?? 'warm', CMP_U[i] - 60, 18, 120, 86, 'day-' + (i + 1))}
            <g id={'thermo-' + i}>{thermo('t', CMP_U[i] - 17, 120, lv, 0.8, null)}</g>
            <text x={CMP_U[i]} y={414} textAnchor="middle" fill="#f1f5f9" fontSize={18} fontWeight={700}>{'Day ' + (i + 1)}</text>
          </g>
        ))}
        <g id="sun" style={{ cursor: 'grab' }} onPointerDown={(e) => begin(e, 'sun', sunPos)}>
          <circle cx={sunPos.x} cy={sunPos.y} r={40} fill="transparent" />
          {sunIcon(sunPos.x, sunPos.y, sunOn == null || (drag && drag.what === 'sun') ? 36 : 20)}
        </g>
      </g>
    );
  }

  return (
    <Panel title="Thermometer" caption={caption}>
      <svg ref={svgRef} id="world" width={W} height={H} style={{ display: 'block', touchAction: 'none', userSelect: 'none' }} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {body}
      </svg>
    </Panel>
  );
}
