function Display({ params, lumina }) {
  // A playground seen from the side: East on the left, West on the right. The Sun sits on its path across the sky at
  // one of three places (morning, middle of the day, afternoon). Its beams come down in parallel lines; a roof on
  // two posts stops the beams that hit it, so the ground behind the roof, away from the Sun, is in shade.
  // params.sunAt: the Sun's place on its path in degrees (50 morning, 90 middle of the day, 130 afternoon).
  // params.sunMoves: the child can drag the Sun to its other places to try them.
  // params.times: the Sun places the goal checks (the sandbox must be all in shade at every one of them).
  // params.stretch: a knob on the roof's end makes the roof wider or narrower.
  // params.roofX / params.roofW: where the roof starts (its middle) and how wide; params.roofFixed: it cannot move.
  // params.sandX / params.slideX: where the sandbox and the slide stand.
  // params.thermo: 'live' (each thermometer shows how warm it is where it stands) or 'hidden' (the readings are
  // covered). params.tag: a snowflake tag the child puts on the thermometer that reads cooler.
  const STOPS = [50, 90, 130];
  const near = a => STOPS.reduce((b, s) => (Math.abs(s - a) < Math.abs(b - a) ? s : b), 90);
  const startSun = near(typeof params?.sunAt === 'number' ? params.sunAt : 90);
  const sunMoves = params?.sunMoves === true;
  const times = Array.isArray(params?.times) ? params.times.map(near) : [startSun];
  const stretch = params?.stretch === true;
  const roofFixed = params?.roofFixed === true;
  const sandX = typeof params?.sandX === 'number' ? params.sandX : 360;
  const slideX = typeof params?.slideX === 'number' ? params.slideX : 590;
  const thermo = params?.thermo === 'hidden' ? 'hidden' : params?.thermo === 'none' ? 'none' : 'live';
  const tagMode = params?.tag === true;

  const W = 680, H = 500, GY = 392, BY = 440, RH = 130, CX = 340, R = 320;
  const DX = 10, DY = -10; // the top-face offset for every solid in the picture
  const SAND_HW = 65, SAND_TOL = 8;
  const MIN_HW = 50, MAX_HW = 210;

  const [sun, setSun] = useState(startSun);
  const [roofC, setRoofC] = useState(typeof params?.roofX === 'number' ? params.roofX : 105);
  const [roofHW, setRoofHW] = useState(typeof params?.roofW === 'number' ? params.roofW / 2 : 85);
  const [tagOn, setTagOn] = useState(null); // 'sandbox' | 'slide' | null
  const [drag, setDrag] = useState(null); // { what, off, x, y }
  const svgRef = useRef(null);

  const rad = d => (d * Math.PI) / 180;
  const shift = a => Math.cos(rad(a)) / Math.sin(rad(a)); // sideways move of a beam for each unit it falls
  const pathPt = a => ({ x: CX - R * Math.cos(rad(a)), y: BY - R * Math.sin(rad(a)) });
  const shadeAt = (a, c, hw) => [c - hw + RH * shift(a), c + hw + RH * shift(a)];
  const sand0 = sandX - SAND_HW, sand1 = sandX + SAND_HW;
  const sandShaded = (a, c, hw) => { const [s0, s1] = shadeAt(a, c, hw); return s0 <= sand0 + SAND_TOL && s1 >= sand1 - SAND_TOL; };
  const inShade = (x, a, c, hw) => { const [s0, s1] = shadeAt(a, c, hw); return x >= s0 && x <= s1; };
  const thermoSandX = sandX + 30, thermoSlideX = slideX - 68;

  // The sandbox thermometer reads the whole sandbox: low only when every part of it is in shade.
  const sandTherm = sandShaded(sun, roofC, roofHW) ? 'cool' : 'warm';
  const slideTherm = inShade(thermoSlideX, sun, roofC, roofHW) ? 'cool' : 'warm';
  const fixedSandCool = sandShaded(startSun, roofC, roofHW);
  const fixedSlideCool = inShade(thermoSlideX, startSun, roofC, roofHW);

  const met = tagMode
    ? tagOn !== null && fixedSandCool !== fixedSlideCool && (tagOn === 'sandbox' ? fixedSandCool : fixedSlideCool)
    : times.every(a => sandShaded(a, roofC, roofHW));

  const sunWord = a => (a === 50 ? 'low on the East side (morning)' : a === 130 ? 'low on the West side (afternoon)' : 'high in the middle of the sky');
  const sandWord = (a) => {
    const [s0, s1] = shadeAt(a, roofC, roofHW);
    if (s0 <= sand0 + SAND_TOL && s1 >= sand1 - SAND_TOL) return 'all in shade';
    if (s1 < sand0 || s0 > sand1) return 'all in sunlight';
    return 'partly in shade, partly in sunlight';
  };
  const roofWord = () => {
    const d = roofC - sandX;
    const where = Math.abs(d) < 25 ? 'right above the sandbox' : d < 0 ? 'to the East (left) of the sandbox' : 'to the West (right) of the sandbox';
    return where + (stretch ? (roofHW * 2 > 300 ? ', very wide' : roofHW * 2 > 220 ? ', wide' : ', narrow') : '');
  };

  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      view: 'a playground from the side: East on the left, West on the right, a sandbox and a slide on the grass, a roof on two posts',
      sun: 'the Sun is ' + sunWord(sun) + (sunMoves ? '; the child can move it to morning, middle of the day or afternoon' : ''),
      roof: 'the roof is ' + roofWord() + (roofFixed ? ' and cannot be moved' : ''),
      sandbox: 'with the Sun where it is now, the sandbox is ' + sandWord(sun),
      thermometers: thermo === 'none' ? undefined : thermo === 'live'
        ? 'the sandbox thermometer reads ' + (sandTherm === 'cool' ? 'low' : 'high') + ', the slide thermometer reads ' + (slideTherm === 'cool' ? 'low' : 'high')
        : 'two thermometers, one in the sandbox and one by the slide, with their readings covered',
      snowflakeTag: tagMode ? (tagOn ? 'on the ' + tagOn + ' thermometer' : 'in its card, not placed') : undefined,
    });
    if (tagMode) {
      const answer = fixedSandCool ? 'sandbox' : 'slide';
      lumina.answer(answer, [{ says: answer === 'sandbox' ? 'slide' : 'sandbox', because: 'the spot right under the roof is in shade' }], ['sandbox', 'slide']);
    }
  }, [met, sun, roofC, roofHW, tagOn]);

  // ---------- dragging ----------
  const TAG_HOME = { x: 612, y: 64 };
  const down = (what, e) => {
    if (what === 'roof' && roofFixed) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = svgPoint(svgRef.current, e);
    setDrag({ what, off: what === 'roof' ? roofC - p.x : 0 });
  };
  const move = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    if (drag.what === 'roof') setRoofC(Math.max(20 + roofHW * 0.3, Math.min(W - 20 - roofHW * 0.3, p.x + drag.off)));
    else if (drag.what === 'knob') setRoofHW(Math.max(MIN_HW, Math.min(MAX_HW, Math.abs(p.x - roofC))));
    else if (drag.what === 'sun') {
      const a = (Math.atan2(BY - p.y, CX - p.x) * 180) / Math.PI;
      setSun(near(a < -90 ? 180 : a < 0 ? 0 : a));
    } else if (drag.what === 'tag') setDrag({ ...drag, x: p.x, y: p.y });
  };
  const up = e => {
    if (!drag) return;
    if (drag.what === 'tag') {
      const p = svgPoint(svgRef.current, e);
      const d1 = Math.hypot(p.x - thermoSandX, p.y - (BY - 60)), d2 = Math.hypot(p.x - thermoSlideX, p.y - (BY - 60));
      setTagOn(d1 < 70 && d1 <= d2 ? 'sandbox' : d2 < 70 ? 'slide' : null);
    }
    setDrag(null);
  };

  // ---------- drawing helpers ----------
  const shadeRect = (x, y, w, h) => <rect x={x} y={y} width={w} height={h} fill="url(#siShade)" style={{ pointerEvents: 'none' }} />;
  const slab = (x, y, w, h, fill, rx) => (
    <g>
      <path d={'M ' + x + ' ' + y + ' L ' + (x + DX) + ' ' + (y + DY) + ' L ' + (x + w + DX) + ' ' + (y + DY) + ' L ' + (x + w) + ' ' + y + ' Z'} fill={fill} />
      <path d={'M ' + x + ' ' + y + ' L ' + (x + DX) + ' ' + (y + DY) + ' L ' + (x + w + DX) + ' ' + (y + DY) + ' L ' + (x + w) + ' ' + y + ' Z'} fill="#ffffff" opacity="0.22" />
      <path d={'M ' + (x + w) + ' ' + y + ' L ' + (x + w + DX) + ' ' + (y + DY) + ' L ' + (x + w + DX) + ' ' + (y + h + DY) + ' L ' + (x + w) + ' ' + (y + h) + ' Z'} fill={fill} />
      <path d={'M ' + (x + w) + ' ' + y + ' L ' + (x + w + DX) + ' ' + (y + DY) + ' L ' + (x + w + DX) + ' ' + (y + h + DY) + ' L ' + (x + w) + ' ' + (y + h) + ' Z'} fill="#000000" opacity="0.3" />
      <rect x={x} y={y} width={w} height={h} rx={rx || 0} fill={fill} />
      {shadeRect(x, y, w, h)}
      <rect x={x} y={y} width={w} height={h} rx={rx || 0} fill="none" stroke="#0b0f19" strokeOpacity="0.5" />
    </g>
  );
  const groundShadow = (x, w) => <ellipse cx={x} cy={BY + 4} rx={w / 2} ry="7" fill="url(#siDrop)" />;

  const sandbox = () => (
    <g id="sandbox">
      {groundShadow(sandX + 6, SAND_HW * 2 + 20)}
      {/* sand heaped above the rim, with a bucket and spade */}
      <path d={'M ' + (sand0 + 8) + ' ' + (BY - 26) + ' Q ' + (sandX - 20) + ' ' + (BY - 50) + ' ' + (sandX + 10) + ' ' + (BY - 40) + ' Q ' + (sandX + 40) + ' ' + (BY - 52) + ' ' + (sand1 + 4) + ' ' + (BY - 28) + ' Z'} fill="#fcd34d" />
      <path d={'M ' + (sand0 + 8) + ' ' + (BY - 26) + ' Q ' + (sandX - 20) + ' ' + (BY - 50) + ' ' + (sandX + 10) + ' ' + (BY - 40) + ' Q ' + (sandX + 40) + ' ' + (BY - 52) + ' ' + (sand1 + 4) + ' ' + (BY - 28) + ' Z'} fill="url(#siShade)" />
      {[[-30, -36], [-8, -42], [20, -40], [44, -33], [-44, -30]].map(([dx, dy], i) => <circle key={i} cx={sandX + dx} cy={BY + dy} r="1.6" fill="#b45309" opacity="0.6" />)}
      <g transform={'translate(' + (sandX - 38) + ' ' + (BY - 60) + ')'}>
        <path d="M -12 0 L 12 0 L 9 22 L -9 22 Z" fill="#ef4444" />
        <path d="M -12 0 L 12 0 L 9 22 L -9 22 Z" fill="url(#siShade)" />
        <ellipse cx="0" cy="0" rx="12" ry="3.5" fill="#fca5a5" />
        <path d="M -11 2 Q 0 -16 11 2" fill="none" stroke="#7f1d1d" strokeWidth="2" />
      </g>
      {slab(sand0, BY - 26, SAND_HW * 2, 28, '#a16207', 3)}
      {[0.33, 0.66].map(f => <line key={f} x1={sand0 + 4} y1={BY - 26 + 28 * f} x2={sand1 - 4} y2={BY - 26 + 28 * f} stroke="#713f12" strokeWidth="1.5" opacity="0.6" />)}
    </g>
  );

  const slide = () => {
    const x = slideX;
    return (
      <g id="slide">
        {groundShadow(x + 4, 130)}
        {/* ladder */}
        <rect x={x - 50} y={BY - 108} width="7" height="110" rx="3" fill="#94a3b8" />
        <rect x={x - 28} y={BY - 108} width="7" height="110" rx="3" fill="#94a3b8" />
        <rect x={x - 50} y={BY - 108} width="7" height="110" rx="3" fill="url(#siCyl)" />
        <rect x={x - 28} y={BY - 108} width="7" height="110" rx="3" fill="url(#siCyl)" />
        {[0, 1, 2, 3, 4].map(i => <rect key={i} x={x - 45} y={BY - 92 + i * 20} width="20" height="4" rx="2" fill="#cbd5e1" />)}
        {/* platform */}
        {slab(x - 54, BY - 112, 40, 8, '#2563eb', 2)}
        {/* chute: a wide band with a lighter top edge */}
        <path d={'M ' + (x - 16) + ' ' + (BY - 110) + ' C ' + (x + 10) + ' ' + (BY - 104) + ' ' + (x + 30) + ' ' + (BY - 20) + ' ' + (x + 62) + ' ' + (BY - 8)} fill="none" stroke="#f59e0b" strokeWidth="14" strokeLinecap="round" />
        <path d={'M ' + (x - 12) + ' ' + (BY - 116) + ' C ' + (x + 14) + ' ' + (BY - 110) + ' ' + (x + 34) + ' ' + (BY - 26) + ' ' + (x + 66) + ' ' + (BY - 14)} fill="none" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
        <path d={'M ' + (x - 16) + ' ' + (BY - 104) + ' C ' + (x + 10) + ' ' + (BY - 98) + ' ' + (x + 30) + ' ' + (BY - 14) + ' ' + (x + 62) + ' ' + (BY - 2)} fill="none" stroke="#b45309" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        <rect x={x + 20} y={BY - 60} width="5" height="62" fill="#64748b" />
      </g>
    );
  };

  const thermometer = (x, id, cool) => {
    const top = BY - 104, tube = 74;
    const level = cool ? 22 : 60;
    return (
      <g id={id}>
        <rect x={x - 3} y={BY - 30} width="6" height="34" fill="#475569" />
        <rect x={x - 11} y={top} width="22" height={tube + 10} rx="11" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
        {[0, 1, 2, 3, 4, 5].map(i => <line key={i} x1={x + 4} y1={top + 12 + i * 11} x2={x + 9} y2={top + 12 + i * 11} stroke="#64748b" strokeWidth="1.5" />)}
        <rect x={x - 4} y={top + 6} width="8" height={tube - 2} rx="4" fill="#cbd5e1" />
        {thermo === 'live' && <rect x={x - 4} y={top + 4 + tube - level} width="8" height={level} rx="4" fill="#dc2626" />}
        <circle cx={x} cy={top + tube + 12} r="12" fill={thermo === 'live' ? '#dc2626' : '#cbd5e1'} stroke="#64748b" strokeWidth="1.5" />
        <rect x={x - 8} y={top + 4} width="3" height={tube} rx="1.5" fill="#ffffff" opacity="0.6" />
        {thermo === 'hidden' && (
          <g>
            <rect x={x - 17} y={top - 4} width="34" height={tube + 8} rx="8" fill="#334155" stroke="#64748b" strokeWidth="2" />
            <text x={x} y={top + tube / 2 + 9} textAnchor="middle" fontSize="26" fontWeight="700" fill="#e2e8f0">?</text>
          </g>
        )}
      </g>
    );
  };

  // ---------- the beams ----------
  const sp = pathPt(sun);
  const k = shift(sun);
  const r0 = roofC - roofHW, r1 = roofC + roofHW, roofY = BY - RH;
  // Each beam starts on the line through the Sun across its direction, just past the Sun's glow, so the beams come
  // from the Sun's side as one parallel bundle.
  const beams = [];
  const dx = Math.cos(rad(sun)), dy = Math.sin(rad(sun));
  for (let g = -500; g <= W + 500; g += 34) {
    const t = (g - sp.x) * dx + (BY - sp.y) * dy - 50;
    const start = { x: g - t * dx, y: BY - t * dy };
    if (t <= 20) continue;
    const xr = g - RH * k;
    const blocked = xr >= r0 && xr <= r1;
    const end = blocked ? { x: xr, y: roofY } : { x: g, y: BY };
    if (end.x < -40 || end.x > W + 40 || (start.x < -400 || start.x > W + 400)) continue;
    beams.push({ g, start, end, blocked });
  }
  const [s0, s1] = shadeAt(sun, roofC, roofHW);

  // ---------- the roof ----------
  const roofSlabH = 14;
  const scallops = Math.max(1, Math.round((r1 - r0) / 20));
  const roof = () => (
    <g id="roof" onPointerDown={e => down('roof', e)} style={{ cursor: roofFixed ? 'default' : 'grab', touchAction: 'none' }}>
      <rect x={r0 - 6} y={roofY - 30} width={r1 - r0 + 12} height={RH + 30} fill="transparent" />
      {/* posts */}
      {[r0 + 10, r1 - 18].map((px, i) => (
        <g key={i}>
          <rect x={px} y={roofY + roofSlabH - 2} width="8" height={RH - roofSlabH + 2} fill="#9ca3af" />
          <rect x={px} y={roofY + roofSlabH - 2} width="8" height={RH - roofSlabH + 2} fill="url(#siCyl)" />
          <rect x={px - 4} y={BY - 4} width="16" height="6" rx="2" fill="#6b7280" />
        </g>
      ))}
      {/* the canopy: a striped awning slab */}
      {slab(r0, roofY, r1 - r0, roofSlabH, '#0e7490', 2)}
      {Array.from({ length: Math.floor((r1 - r0) / 24) }, (_, i) => (
        <rect key={i} x={r0 + 6 + i * 24} y={roofY} width="12" height={roofSlabH} fill="#e0f2fe" opacity="0.28" style={{ pointerEvents: 'none' }} />
      ))}
      <path d={'M ' + r0 + ' ' + (roofY + roofSlabH) + Array.from({ length: scallops }, () => ' q ' + (r1 - r0) / scallops / 2 + ' 9 ' + (r1 - r0) / scallops + ' 0').join('')} fill="#0e7490" stroke="#083344" strokeWidth="1" />
    </g>
  );

  const markers = [];
  for (let x = 0; x <= W; x += 5) markers.push(x);
  const caption = tagMode ? 'Drag the snowflake onto a thermometer.'
    : (stretch ? 'Drag the roof. Drag the knob to make it wider.' : 'Drag the roof.') + (sunMoves ? ' Drag the Sun to try other times.' : '');
  const tagAt = drag && drag.what === 'tag' && drag.x !== undefined ? { x: drag.x, y: drag.y }
    : tagOn === 'sandbox' ? { x: thermoSandX + 30, y: BY - 118 } : tagOn === 'slide' ? { x: thermoSlideX + 30, y: BY - 118 } : TAG_HOME;

  return (
    <Panel title="Shady Playground" caption={caption}>
      <svg ref={svgRef} viewBox={'0 0 ' + W + ' ' + H} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="siSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1e3a5f" />
            <stop offset="1" stopColor="#3f6f96" />
          </linearGradient>
          <linearGradient id="siShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="siCyl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#000000" stopOpacity="0.3" />
            <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.35" />
          </linearGradient>
          <radialGradient id="siGlow">
            <stop offset="0" stopColor="#fef9c3" stopOpacity="0.9" />
            <stop offset="0.4" stopColor="#fde047" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fde047" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="siDrop">
            <stop offset="0" stopColor="#000000" stopOpacity="0.5" />
            <stop offset="1" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="#0f172a" />
        <rect x="0" y="0" width={W} height={GY} fill="url(#siSky)" />
        {/* far hills in haze, then a fence */}
        <path d={'M 0 ' + (GY - 40) + ' Q 120 ' + (GY - 90) + ' 250 ' + (GY - 52) + ' Q 380 ' + (GY - 20) + ' 470 ' + (GY - 70) + ' Q 590 ' + (GY - 110) + ' 680 ' + (GY - 56) + ' L 680 ' + GY + ' L 0 ' + GY + ' Z'} fill="#5b8a9e" opacity="0.45" />
        <path d={'M 0 ' + (GY - 18) + ' Q 160 ' + (GY - 46) + ' 330 ' + (GY - 22) + ' Q 500 ' + (GY - 2) + ' 680 ' + (GY - 30) + ' L 680 ' + GY + ' L 0 ' + GY + ' Z'} fill="#3f7a4f" opacity="0.7" />
        {/* the Sun's path and its three places */}
        {sunMoves && <path d={'M ' + (CX - R) + ' ' + BY + ' A ' + R + ' ' + R + ' 0 0 1 ' + (CX + R) + ' ' + BY} fill="none" stroke="#94a3b8" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="6 5" />}
        {sunMoves && STOPS.map(a => { const p = pathPt(a); return <circle key={a} id={'sun-' + a} cx={p.x} cy={p.y} r="30" fill="none" stroke="#cbd5e1" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="6 5" />; })}
        {sunMoves && STOPS.map(a => { const p = pathPt(a); return <text key={'w' + a} x={p.x} y={p.y + 62} textAnchor="middle" fontSize="16" fontWeight="700" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" paintOrder="stroke" style={{ pointerEvents: 'none' }}>{a === 50 ? 'morning' : a === 130 ? 'afternoon' : 'middle of the day'}</text>; })}
        {/* the ground: a grass strip with depth, soil in front */}
        <rect x="0" y={GY} width={W} height={BY + 30 - GY} fill="#4d7c0f" />
        <rect x="0" y={GY} width={W} height={BY + 30 - GY} fill="url(#siShade)" />
        <rect x="0" y={BY + 30} width={W} height={H - BY - 30} fill="#57381f" />
        <rect x="0" y={BY + 30} width={W} height="4" fill="#3f2a17" />
        {Array.from({ length: 34 }, (_, i) => <path key={i} d={'M ' + (i * 20 + 6) + ' ' + (BY + 22) + ' l 3 -7 l 3 7'} stroke="#65a30d" strokeWidth="1.5" fill="none" />)}
        {/* the shade on the ground, away from the Sun */}
        <path d={'M ' + (s0 - 8) + ' ' + (BY - 10) + ' L ' + (s1 - 8) + ' ' + (BY - 10) + ' L ' + (s1 + 6) + ' ' + (BY + 26) + ' L ' + (s0 + 6) + ' ' + (BY + 26) + ' Z'} fill="#022c22" opacity="0.55" />
        {slide()}
        {sandbox()}
        {/* the shade falls on what stands in it, too */}
        <rect x={Math.max(s0, sand0 - 2)} y={BY - 54} width={Math.max(0, Math.min(s1, sand1 + 12) - Math.max(s0, sand0 - 2))} height="58" fill="#022c22" opacity="0.45" style={{ pointerEvents: 'none' }} />
        {thermo !== 'none' && thermometer(thermoSandX, 'thermo-sandbox', sandTherm === 'cool')}
        {thermo !== 'none' && thermometer(thermoSlideX, 'thermo-slide', slideTherm === 'cool')}
        {/* sunbeams: parallel lines from the Sun's side; a beam that meets the roof stops there */}
        {beams.map(b => (
          <g key={b.g} style={{ pointerEvents: 'none' }}>
            <line x1={b.start.x} y1={b.start.y} x2={b.end.x} y2={b.end.y} stroke="#fde68a" strokeOpacity="0.55" strokeWidth="3" strokeDasharray="10 8" />
            {!b.blocked && <circle cx={b.end.x} cy={b.end.y} r="4" fill="#fef08a" opacity="0.8" />}
          </g>
        ))}
        {roof()}
        {stretch && (
          <g id="knob" onPointerDown={e => down('knob', e)} style={{ cursor: 'ew-resize', touchAction: 'none' }}>
            <circle cx={r1} cy={roofY + 7} r="26" fill="transparent" />
            <circle cx={r1} cy={roofY + 7} r="15" fill="#334155" stroke="#e2e8f0" strokeWidth="3" />
            <path d={'M ' + (r1 - 7) + ' ' + (roofY + 7) + ' l 5 -5 v 10 z M ' + (r1 + 7) + ' ' + (roofY + 7) + ' l -5 -5 v 10 z'} fill="#e2e8f0" />
          </g>
        )}
        {/* the Sun */}
        <g id="sun" onPointerDown={sunMoves ? e => down('sun', e) : undefined} style={{ cursor: sunMoves ? 'grab' : 'default', touchAction: 'none' }}>
          <circle cx={sp.x} cy={sp.y} r="64" fill="url(#siGlow)" />
          {Array.from({ length: 12 }, (_, i) => { const t = (i * Math.PI) / 6; return <line key={i} x1={sp.x + 36 * Math.cos(t)} y1={sp.y + 36 * Math.sin(t)} x2={sp.x + 46 * Math.cos(t)} y2={sp.y + 46 * Math.sin(t)} stroke="#fde047" strokeWidth="4" strokeLinecap="round" />; })}
          <circle cx={sp.x} cy={sp.y} r="28" fill="#fbbf24" stroke="#fde68a" strokeWidth="3" />
          <circle cx={sp.x - 8} cy={sp.y - 9} r="9" fill="#fef9c3" opacity="0.7" />
        </g>
        <text x="16" y={H - 10} fill="#e2e8f0" fontSize="18" fontWeight="700">East</text>
        <text x={W - 16} y={H - 10} fill="#e2e8f0" fontSize="18" fontWeight="700" textAnchor="end">West</text>
        {markers.map(x => <circle key={x} id={'at-' + x} cx={x} cy={roofY + 7} r="1" fill="transparent" pointerEvents="none" />)}
        {tagMode && (
          <g>
            <rect x={TAG_HOME.x - 40} y={TAG_HOME.y - 40} width="80" height="80" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" strokeDasharray={tagOn ? '6 5' : undefined} />
            <g id="tag" transform={'translate(' + tagAt.x + ' ' + tagAt.y + ')'} onPointerDown={e => down('tag', e)} style={{ cursor: 'grab', touchAction: 'none' }}>
              <circle r="28" fill="#334155" stroke="#64748b" strokeWidth="2" />
              <text y="2" textAnchor="middle" dominantBaseline="middle" fontSize="32">❄️</text>
            </g>
          </g>
        )}
      </svg>
    </Panel>
  );
}
