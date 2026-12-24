function Display({ params, lumina }) {
  // A materials workshop. Up top, test stations: a dripper (does water get through?), a bend press (does it bend?)
  // and a weight bridge (does it hold a weight flat, sag, or tear?). In the middle, things to be made. At the bottom,
  // a tray of material squares. Drag a square onto a station to test it (the station shows what happens to that
  // material, never whether it is good); drag a square onto a thing to make the thing from it. Squares go back to the
  // tray every time, so one material can be tried, tested and used more than once.
  // params.tray: material keys (paper, cloth, plastic, wood, metal). params.stations: station keys (drip, bend, load).
  // params.items: item keys (hat, shelf, strap, boat). params.made: { item: material } things already made at the start.
  // params.tests: how many tests the child may run (omit for no limit). params.misrules: the wrong materials a child
  // holding one wrong rule would say, for a problem with one right material.
  const MATS = {
    paper: { name: 'paper', drip: 'through', bend: 'bends', load: 'tears' },
    cloth: { name: 'cloth', drip: 'through', bend: 'bends', load: 'sags' },
    plastic: { name: 'plastic', drip: 'off', bend: 'bends', load: 'sags' },
    wood: { name: 'wood', drip: 'off', bend: 'stiff', load: 'holds' },
    metal: { name: 'metal', drip: 'off', bend: 'stiff', load: 'holds' },
  };
  // What each thing needs. Code reads these against the material table: a thing is right when every need holds.
  const ITEMS = {
    hat: { name: 'rain hat', needs: [m => m.drip === 'off'] },
    shelf: { name: 'shelf', needs: [m => m.load === 'holds'] },
    strap: { name: 'lid strap', needs: [m => m.bend === 'bends', m => m.load !== 'tears'] },
    boat: { name: 'toy boat', needs: [m => m.drip === 'off'] },
  };
  const STATIONS = { drip: 'water dripper', bend: 'bend press', load: 'weight bridge' };
  const pick = (v, table, dflt) => (Array.isArray(v) ? v.filter(k => table[k]) : dflt);
  const tray = pick(params?.tray, MATS, ['paper', 'cloth', 'plastic']).slice(0, 5);
  const stations = pick(params?.stations, STATIONS, ['drip']).slice(0, 3);
  const items = pick(params?.items, ITEMS, ['hat']).slice(0, 3);
  const startMade = params?.made && typeof params.made === 'object' ? params.made : {};
  const testLimit = typeof params?.tests === 'number' ? params.tests : null;
  const misrules = Array.isArray(params?.misrules) ? params.misrules : [];

  const [made, setMade] = useState(() => Object.fromEntries(items.map(k => [k, MATS[startMade[k]] ? startMade[k] : null])));
  const [sample, setSample] = useState(() => Object.fromEntries(stations.map(k => [k, null])));
  const [used, setUsed] = useState(0);
  const [drag, setDrag] = useState(null); // { mat, x, y }
  const svgRef = useRef(null);

  const passes = (item, mat) => !!mat && ITEMS[item].needs.every(f => f(MATS[mat]));
  const met = items.every(k => passes(k, made[k]));
  const testsLeft = testLimit === null ? null : Math.max(0, testLimit - used);
  const canTest = testsLeft === null || testsLeft > 0;

  const RESULT_WORDS = {
    drip: { through: 'the water went through it and dripped into the cup', off: 'the water ran off the sides; the cup under it stays empty' },
    bend: { bends: 'when the finger pushes, it bends down', stiff: 'when the finger pushes, it stays straight' },
    load: { holds: 'the weight sits on it and it stays flat', sags: 'the weight pulls it down into a deep dip, but it does not break', tears: 'it tore in two and the weight fell through' },
  };

  useEffect(() => {
    lumina.goal(met);
    lumina.scene({
      view: 'a workshop: test stations at the top, things to make in the middle, a tray of material squares at the bottom',
      stations: stations.map(s => ({ station: STATIONS[s], tested: sample[s] ? MATS[sample[s]].name + ': ' + RESULT_WORDS[s][MATS[sample[s]][s]] : 'nothing tested yet' })),
      things: items.map(k => ({ thing: ITEMS[k].name, madeOf: made[k] ? MATS[made[k]].name : 'not made yet' })),
      tray: tray.map(k => MATS[k].name + ' square'),
      testsLeft: testsLeft === null ? undefined : testsLeft,
    });
  }, [met, made, sample, used]);

  // A problem with one thing to make and exactly one right material in the tray can be answered out loud.
  useEffect(() => {
    const right = items.length === 1 ? tray.filter(m => passes(items[0], m)) : [];
    if (right.length === 1) lumina.answer(MATS[right[0]].name, misrules.filter(r => r && r.says && r.because), tray.map(m => MATS[m].name));
  }, []);

  // ---------- layout ----------
  const TOP = testLimit === null ? 14 : 46; // room for the test tokens only when the tests are limited
  const W = 680, H = 494 + TOP;
  const SW = 200, SH = 196, SY = TOP, SGAP = 20;
  const sx0 = (W - (stations.length * SW + (stations.length - 1) * SGAP)) / 2;
  const stationBox = i => ({ x: sx0 + i * (SW + SGAP), y: SY, w: SW, h: SH });
  const IW = 180, IH = 140, IY = TOP + 210, IGAP = 30;
  const ix0 = (W - (items.length * IW + (items.length - 1) * IGAP)) / 2;
  const itemBox = i => ({ x: ix0 + i * (IW + IGAP), y: IY, w: IW, h: IH });
  const TY = TOP + 362, TILE = 66;
  const tileAt = i => ({ x: (W / (tray.length + 1)) * (i + 1), y: TY + 52 });
  const inside = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  const down = (mat, e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ mat });
  };
  const move = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e);
    setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null));
  };
  const up = e => {
    if (!drag) return;
    const p = svgPoint(svgRef.current, e), mat = drag.mat;
    setDrag(null);
    const si = stations.findIndex((_, i) => inside(p, stationBox(i)));
    if (si >= 0) {
      const s = stations[si];
      if (!canTest || sample[s] === mat) return;
      setSample(prev => ({ ...prev, [s]: mat }));
      setUsed(u => u + 1);
      return;
    }
    const ii = items.findIndex((_, i) => inside(p, itemBox(i)));
    if (ii >= 0) setMade(prev => ({ ...prev, [items[ii]]: mat }));
  };

  // ---------- pictures ----------
  const fillOf = mat => 'url(#rs-' + mat + ')';
  const DXO = 8, DYO = -8;
  const block = (x, y, w, h, fill) => (
    <g>
      <path d={'M ' + x + ' ' + y + ' l ' + DXO + ' ' + DYO + ' h ' + w + ' l ' + -DXO + ' ' + -DYO + ' Z'} fill={fill} />
      <path d={'M ' + x + ' ' + y + ' l ' + DXO + ' ' + DYO + ' h ' + w + ' l ' + -DXO + ' ' + -DYO + ' Z'} fill="#ffffff" opacity="0.22" />
      <path d={'M ' + (x + w) + ' ' + y + ' l ' + DXO + ' ' + DYO + ' v ' + h + ' l ' + -DXO + ' ' + -DYO + ' Z'} fill={fill} />
      <path d={'M ' + (x + w) + ' ' + y + ' l ' + DXO + ' ' + DYO + ' v ' + h + ' l ' + -DXO + ' ' + -DYO + ' Z'} fill="#000000" opacity="0.3" />
      <rect x={x} y={y} width={w} height={h} fill={fill} />
      <rect x={x} y={y} width={w} height={h} fill="url(#rs-shade)" />
      <rect x={x} y={y} width={w} height={h} fill="none" stroke="#0b0f19" strokeOpacity="0.5" />
    </g>
  );
  const bench = (x, y, w) => (
    <g>
      <ellipse cx={x + w / 2} cy={y + 18} rx={w / 2} ry="6" fill="url(#rs-drop)" />
      {block(x, y, w, 12, Art.fill.wood)}<line x1={x} y1={y} x2={x + w} y2={y} stroke="#e0a26a" strokeWidth="1.6" />
    </g>
  );
  const strip = (mat, d, wet) => (
    <g>
      <path d={d} fill={fillOf(mat)} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.2" />
      {wet && <path d={d} fill="#1e3a8a" opacity="0.35" />}
    </g>
  );

  const dripRig = (s, b) => {
    const mat = sample[s], res = mat ? MATS[mat].drip : null, cx = b.x + b.w / 2, top = b.y;
    const cupTop = top + 104;
    return (
      <g>
        {/* rain cloud on an arm */}
        <rect x={b.x + 18} y={top + 18} width="7" height="156" rx="2" fill="#64748b" stroke="#dbeafe" strokeWidth="1.2" />
        <rect x={b.x + 18} y={top + 18} width={b.w / 2 - 18} height="7" rx="2" fill="#64748b" stroke="#dbeafe" strokeWidth="1.2" />
        <g transform={'translate(' + cx + ' ' + (top + 34) + ')'}>
          <path d="M -34 16 a 13 13 0 0 1 2 -24 a 20 20 0 0 1 36 -10 a 16 16 0 0 1 27 14 a 11 11 0 0 1 2 20 Z" fill="#8fb0dc" /><path d="M -34 16 a 13 13 0 0 1 2 -24 a 20 20 0 0 1 36 -10 a 16 16 0 0 1 27 14 a 11 11 0 0 1 2 20 Z" fill={Art.fill.shade} stroke="#e8f2ff" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
        {mat && [-18, -4, 10, 22].map((dx, i) => (
          <path key={i} className={'rsDrop rsDrop' + (i % 3)} d={'M ' + (cx + dx) + ' ' + (top + 54) + ' q -4 8 0 10 q 4 -2 0 -10 z'} fill="#38bdf8" />
        ))}
        {/* the glass cup */}
        <path d={'M ' + (cx - 38) + ' ' + cupTop + ' L ' + (cx - 32) + ' ' + (cupTop + 76) + ' L ' + (cx + 32) + ' ' + (cupTop + 76) + ' L ' + (cx + 38) + ' ' + cupTop + ' Z'} fill="#bae6fd" fillOpacity="0.1" stroke="#dbeafe" strokeWidth="2.6" strokeLinejoin="round" />
        {res === 'through' && <path d={'M ' + (cx - 35) + ' ' + (cupTop + 40) + ' L ' + (cx - 32) + ' ' + (cupTop + 74) + ' L ' + (cx + 32) + ' ' + (cupTop + 74) + ' L ' + (cx + 35) + ' ' + (cupTop + 40) + ' Z'} fill={Art.fill.water} opacity="0.75" stroke="#bae6fd" strokeWidth="1.2" />}
        <line x1={cx - 28} y1={cupTop + 10} x2={cx - 24} y2={cupTop + 66} stroke="#ffffff" strokeWidth="3" opacity="0.5" />
        {/* the square stretched over the cup's mouth */}
        {!mat && <rect id={'spot-' + s} x={cx - 46} y={cupTop - 8} width="92" height="12" rx="3" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />}
        {res === 'through' && (
          <g>
            {strip(mat, 'M ' + (cx - 46) + ' ' + (cupTop - 6) + ' Q ' + cx + ' ' + (cupTop + 16) + ' ' + (cx + 46) + ' ' + (cupTop - 6) + ' L ' + (cx + 46) + ' ' + (cupTop + 2) + ' Q ' + cx + ' ' + (cupTop + 24) + ' ' + (cx - 46) + ' ' + (cupTop + 2) + ' Z', true)}
            {[-10, 4, 14].map((dx, i) => <path key={i} className={'rsDrop rsDrop' + i} d={'M ' + (cx + dx) + ' ' + (cupTop + 18) + ' q -4 8 0 10 q 4 -2 0 -10 z'} fill="#38bdf8" />)}
          </g>
        )}
        {res === 'off' && (
          <g>
            {strip(mat, 'M ' + (cx - 46) + ' ' + (cupTop - 8) + ' L ' + (cx + 46) + ' ' + (cupTop - 8) + ' L ' + (cx + 46) + ' ' + (cupTop + 2) + ' L ' + (cx - 46) + ' ' + (cupTop + 2) + ' Z', false)}
            {[-28, -8, 12, 30].map((dx, i) => <circle key={i} cx={cx + dx} cy={cupTop - 12} r="4" fill="#7dd3fc" stroke="#e0f2fe" strokeWidth="1" />)}
            <path d={'M ' + (cx - 48) + ' ' + (cupTop - 2) + ' q -6 20 -4 60'} fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="4 6" />
            <path d={'M ' + (cx + 48) + ' ' + (cupTop - 2) + ' q 6 20 4 60'} fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="4 6" />
            <ellipse cx={cx - 56} cy={cupTop + 76} rx="16" ry="4" fill="#38bdf8" opacity="0.7" />
            <ellipse cx={cx + 56} cy={cupTop + 76} rx="16" ry="4" fill="#38bdf8" opacity="0.7" />
          </g>
        )}
      </g>
    );
  };

  const bendRig = (s, b) => {
    const mat = sample[s], res = mat ? MATS[mat].bend : null, top = b.y;
    const x0 = b.x + 56, x1 = b.x + 172, y = top + 104;
    // The press pad rests above the strip spot, sits on a stiff strip, and pushes a bendy strip down.
    const padY = res === 'bends' ? y + 40 : res === 'stiff' ? y - 6 : y - 18;
    const px = x1 - 20;
    return (
      <g>
        {/* the clamp on its post */}
        {block(b.x + 24, y - 22, 34, 58, '#64748b')}<rect x={b.x + 24} y={y - 22} width="34" height="58" fill={Art.fill.metal} opacity="0.35" stroke="#dbeafe" strokeWidth="1.4" />
        <rect x={b.x + 30} y={y - 2} width="28" height="10" fill="#1e293b" />
        <rect x={b.x + 36} y={y - 40} width="8" height="20" fill="#94a3b8" />
        <rect x={b.x + 28} y={y - 46} width="24" height="8" rx="3" fill="#cbd5e1" />
        <rect x={b.x + 34} y={y + 36} width="12" height="40" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
        {!mat && <rect id={'spot-' + s} x={x0} y={y - 4} width={x1 - x0} height="12" rx="3" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />}
        {res === 'stiff' && strip(mat, 'M ' + x0 + ' ' + (y - 5) + ' L ' + x1 + ' ' + (y - 5) + ' L ' + x1 + ' ' + (y + 7) + ' L ' + x0 + ' ' + (y + 7) + ' Z', false)}
        {res === 'bends' && strip(mat, 'M ' + x0 + ' ' + (y - 5) + ' Q ' + (x0 + 70) + ' ' + (y - 4) + ' ' + (x1 - 8) + ' ' + (y + 58) + ' L ' + (x1 - 20) + ' ' + (y + 62) + ' Q ' + (x0 + 62) + ' ' + (y + 8) + ' ' + x0 + ' ' + (y + 7) + ' Z', false)}
        {/* the press: an arm over the strip end with a rod and a rubber pad, part of the machine */}
        <g style={{ pointerEvents: 'none' }}>
          <rect x={b.x + 36} y={top + 30} width="8" height={y - 40 - top - 30} fill="#94a3b8" />
          <rect x={b.x + 30} y={top + 24} width={px - b.x - 18} height="10" rx="4" fill="#64748b" />
          <rect x={b.x + 30} y={top + 24} width={px - b.x - 18} height="4" rx="2" fill="#ffffff" opacity="0.2" />
          <rect x={px - 4} y={top + 32} width="8" height={padY - top - 40} fill="#cbd5e1" />
          <rect x={px - 14} y={padY - 10} width="28" height="10" rx="4" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
        </g>
      </g>
    );
  };

  const loadRig = (s, b) => {
    const mat = sample[s], res = mat ? MATS[mat].load : null, top = b.y, cx = b.x + b.w / 2;
    const deckY = top + 112, L = b.x + 30, Rr = b.x + b.w - 30;
    const weight = (wx, wy) => (
      <g transform={'translate(' + wx + ' ' + wy + ')'}>
        <ellipse cx="0" cy="2" rx="26" ry="4" fill="url(#rs-drop)" />
        <path d="M -8 -30 Q 0 -46 8 -30" fill="none" stroke="#cbd5e1" strokeWidth="7" /><path d="M -8 -30 Q 0 -46 8 -30" fill="none" stroke="#475569" strokeWidth="4" />
        <path d="M -22 0 L -16 -30 L 16 -30 L 22 0 Z" fill="#41526e" />
        <path d="M -22 0 L -16 -30 L 16 -30 L 22 0 Z" fill="url(#rs-shade)" stroke="#cbd5e1" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="-14" y="-24" width="4" height="20" fill="#ffffff" opacity="0.25" />
      </g>
    );
    return (
      <g>
        {/* two stands, a gap between */}
        {block(L - 14, deckY + 2, 34, 66, Art.fill.wood)}
        {block(Rr - 20, deckY + 2, 34, 66, Art.fill.wood)}
        <path d={'M ' + (L - 14) + ' ' + (deckY + 2) + ' h 34 v 66 h -34 Z M ' + (Rr - 20) + ' ' + (deckY + 2) + ' h 34 v 66 h -34 Z'} fill="none" stroke="#e0a26a" strokeWidth="1.6" />
        {!mat && <rect id={'spot-' + s} x={L} y={deckY - 10} width={Rr - L} height="12" rx="3" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="6 5" />}
        {!mat && (
          <g>
            <line x1={cx} y1={top + 10} x2={cx} y2={top + 40} stroke="#94a3b8" strokeWidth="2" />
            {weight(cx, top + 80)}
          </g>
        )}
        {res === 'holds' && (
          <g>
            {strip(mat, 'M ' + L + ' ' + (deckY - 10) + ' L ' + Rr + ' ' + (deckY - 10) + ' L ' + Rr + ' ' + (deckY + 2) + ' L ' + L + ' ' + (deckY + 2) + ' Z', false)}
            {weight(cx, deckY - 10)}
          </g>
        )}
        {res === 'sags' && (
          <g>
            {strip(mat, 'M ' + L + ' ' + (deckY - 10) + ' Q ' + cx + ' ' + (deckY + 92) + ' ' + Rr + ' ' + (deckY - 10) + ' L ' + Rr + ' ' + (deckY + 2) + ' Q ' + cx + ' ' + (deckY + 104) + ' ' + L + ' ' + (deckY + 2) + ' Z', false)}
            {weight(cx, deckY + 40)}
          </g>
        )}
        {res === 'tears' && (
          <g>
            {strip(mat, 'M ' + L + ' ' + (deckY - 10) + ' L ' + (L + 22) + ' ' + (deckY - 8) + ' L ' + (L + 30) + ' ' + (deckY + 40) + ' l -6 6 l 2 8 l -10 -4 L ' + (L + 8) + ' ' + (deckY + 2) + ' L ' + L + ' ' + (deckY + 2) + ' Z', false)}
            {strip(mat, 'M ' + Rr + ' ' + (deckY - 10) + ' L ' + (Rr - 22) + ' ' + (deckY - 8) + ' L ' + (Rr - 30) + ' ' + (deckY + 40) + ' l 6 6 l -2 8 l 10 -4 L ' + (Rr - 8) + ' ' + (deckY + 2) + ' L ' + Rr + ' ' + (deckY + 2) + ' Z', false)}
            {weight(cx, deckY + 70)}
          </g>
        )}
      </g>
    );
  };

  const station = (s, i) => {
    const b = stationBox(i);
    const rig = s === 'drip' ? dripRig : s === 'bend' ? bendRig : loadRig;
    return (
      <g key={s} opacity={canTest || sample[s] ? 1 : 0.45}>
        <rect id={'station-' + s} x={b.x} y={b.y} width={b.w} height={b.h} rx="14" fill="#22365e" stroke="#8fb4e8" strokeOpacity="0.75" strokeWidth="2" />
        {rig(s, b)}
        {bench(b.x + 10, b.y + b.h - 22, b.w - 28)}
      </g>
    );
  };

  // The things to make: a dashed outline until a material is dropped on them, then drawn in that material.
  const itemShape = (k, b) => {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (k === 'hat') return 'M ' + (cx - 66) + ' ' + (cy + 24) + ' Q ' + (cx - 50) + ' ' + (cy + 8) + ' ' + (cx - 40) + ' ' + (cy + 10) + ' Q ' + (cx - 38) + ' ' + (cy - 44) + ' ' + cx + ' ' + (cy - 46) + ' Q ' + (cx + 38) + ' ' + (cy - 44) + ' ' + (cx + 40) + ' ' + (cy + 10) + ' Q ' + (cx + 60) + ' ' + (cy + 12) + ' ' + (cx + 74) + ' ' + (cy + 36) + ' Q ' + cx + ' ' + (cy + 28) + ' ' + (cx - 66) + ' ' + (cy + 24) + ' Z';
    if (k === 'shelf') return 'M ' + (cx - 70) + ' ' + (cy - 14) + ' L ' + (cx + 70) + ' ' + (cy - 14) + ' L ' + (cx + 70) + ' ' + (cy + 2) + ' L ' + (cx - 70) + ' ' + (cy + 2) + ' Z';
    if (k === 'strap') return 'M ' + (cx + 34) + ' ' + (cy - 30) + ' Q ' + (cx + 70) + ' ' + (cy - 26) + ' ' + (cx + 62) + ' ' + (cy + 6) + ' L ' + (cx + 50) + ' ' + (cy + 4) + ' Q ' + (cx + 56) + ' ' + (cy - 16) + ' ' + (cx + 34) + ' ' + (cy - 18) + ' Z';
    return 'M ' + (cx - 70) + ' ' + (cy + 4) + ' L ' + (cx + 70) + ' ' + (cy + 4) + ' L ' + (cx + 48) + ' ' + (cy + 40) + ' L ' + (cx - 48) + ' ' + (cy + 40) + ' Z';
  };
  const itemExtras = (k, b) => {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (k === 'shelf') return (
      <g>
        {/* a wall with two brackets screwed to it */}
        <rect x={cx - 80} y={b.y + 12} width="160" height={b.h - 40} rx="4" fill="#6d3f46" stroke="#e3a4a0" strokeWidth="1.4" />
        {[0, 1, 2, 3, 4].map(r => <path key={r} d={'M ' + (cx - 80) + ' ' + (b.y + 30 + r * 20) + ' h 160 M ' + (cx - 60 + (r % 2) * 20) + ' ' + (b.y + 30 + r * 20) + ' v -18 m 40 18 v -18 m 40 18 v -18' + (r % 2 ? '' : ' m 40 18 v -18')} fill="none" stroke="#3f2329" strokeWidth="2" />)}
        <path d={'M ' + (cx - 56) + ' ' + (cy + 2) + ' h 8 v 34 h -8 z M ' + (cx - 48) + ' ' + (cy + 2) + ' h 26 l -26 26 z'} fill="#94a3b8" stroke="#f1f5f9" strokeWidth="1.2" strokeLinejoin="round" />
        <path d={'M ' + (cx + 48) + ' ' + (cy + 2) + ' h 8 v 34 h -8 z M ' + (cx + 48) + ' ' + (cy + 2) + ' h -26 l 26 26 z'} fill="#94a3b8" stroke="#f1f5f9" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    );
    if (k === 'strap') return (
      <g>
        {block(cx - 62, cy + 2, 108, 46, '#b45309')}
        <path d={'M ' + (cx - 62) + ' ' + (cy - 6) + ' L ' + (cx + 36) + ' ' + (cy - 34) + ' L ' + (cx + 40) + ' ' + (cy - 22) + ' L ' + (cx - 58) + ' ' + (cy + 4) + ' Z'} fill="#92400e" />
        <path d={'M ' + (cx - 62) + ' ' + (cy - 6) + ' L ' + (cx + 36) + ' ' + (cy - 34) + ' L ' + (cx + 40) + ' ' + (cy - 22) + ' L ' + (cx - 58) + ' ' + (cy + 4) + ' Z'} fill="#ffffff" opacity="0.15" />
        <circle cx={cx - 10} cy={cy + 24} r="5" fill="#fbbf24" />
      </g>
    );
    if (k === 'boat') return (
      <g>
        <line x1={cx} y1={cy + 4} x2={cx} y2={b.y + 18} stroke="#e0a26a" strokeWidth="5" strokeLinecap="round" />
        <path d={'M ' + (cx + 2) + ' ' + (b.y + 20) + ' L ' + (cx + 38) + ' ' + (cy - 6) + ' L ' + (cx + 2) + ' ' + (cy - 6) + ' Z'} fill="#dbe7f7" /><path d={'M ' + (cx + 2) + ' ' + (b.y + 20) + ' L ' + (cx + 38) + ' ' + (cy - 6) + ' L ' + (cx + 2) + ' ' + (cy - 6) + ' Z'} fill={Art.fill.shade} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      </g>
    );
    return null;
  };
  const item = (k, i) => {
    const b = itemBox(i), mat = made[k], d = itemShape(k, b);
    return (
      <g key={k}>
        <rect id={'item-' + k} x={b.x} y={b.y} width={b.w} height={b.h} rx="14" fill="#22365e" stroke="#8fb4e8" strokeOpacity="0.75" strokeWidth="2" />
        {itemExtras(k, b)}
        <ellipse cx={b.x + b.w / 2} cy={b.y + b.h - 18} rx="62" ry="5" fill="url(#rs-drop)" />
        {mat
          ? <g><path d={d} fill={fillOf(mat)} /><path d={d} fill="url(#rs-shade)" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.6" strokeLinejoin="round" /></g>
          : <path d={d} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />}
      </g>
    );
  };

  const tile = (mat, i) => {
    const dragging = drag && drag.mat === mat && drag.x !== undefined;
    const at = dragging ? { x: drag.x, y: drag.y } : tileAt(i);
    return (
      <g key={mat} id={'tile-' + mat} transform={'translate(' + at.x + ' ' + at.y + ')'} onPointerDown={e => down(mat, e)} style={{ cursor: 'grab', touchAction: 'none' }}>
        <rect x={-TILE / 2 - 4} y={-TILE / 2 - 4} width={TILE + 8} height={TILE + 8} fill="transparent" />
        <path d={'M ' + -TILE / 2 + ' ' + -TILE / 2 + ' l ' + DXO + ' ' + DYO + ' h ' + TILE + ' l ' + -DXO + ' ' + -DYO + ' Z'} fill={fillOf(mat)} />
        <path d={'M ' + -TILE / 2 + ' ' + -TILE / 2 + ' l ' + DXO + ' ' + DYO + ' h ' + TILE + ' l ' + -DXO + ' ' + -DYO + ' Z'} fill="#ffffff" opacity="0.3" />
        <path d={'M ' + TILE / 2 + ' ' + -TILE / 2 + ' l ' + DXO + ' ' + DYO + ' v ' + TILE + ' l ' + -DXO + ' ' + -DYO + ' Z'} fill={fillOf(mat)} />
        <path d={'M ' + TILE / 2 + ' ' + -TILE / 2 + ' l ' + DXO + ' ' + DYO + ' v ' + TILE + ' l ' + -DXO + ' ' + -DYO + ' Z'} fill="#000000" opacity="0.3" />
        <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} fill={fillOf(mat)} stroke="#64748b" strokeWidth="2" />
        <rect x={-TILE / 2} y={-TILE / 2} width={TILE} height={TILE} fill="url(#rs-shade)" />
        {!dragging && <text y={TILE / 2 + 22} textAnchor="middle" fill="#e2e8f0" fontSize="16" fontWeight="600">{MATS[mat].name}</text>}
      </g>
    );
  };

  return (
    <Panel title="Materials Workshop" caption="Drag a square onto a test, or onto a thing to make it.">
      <svg ref={svgRef} viewBox={'0 0 ' + W + ' ' + H} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <pattern id="rs-paper" width="20" height="12" patternUnits="userSpaceOnUse">
            <rect width="20" height="12" fill="#f8fafc" />
            <line x1="0" y1="10" x2="20" y2="10" stroke="#93c5fd" strokeWidth="1.2" />
          </pattern>
          <pattern id="rs-cloth" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#db2777" />
            <path d="M 0 2 H 8 M 0 6 H 8" stroke="#f9a8d4" strokeWidth="1.4" opacity="0.7" />
            <path d="M 2 0 V 8 M 6 0 V 8" stroke="#831843" strokeWidth="1.2" opacity="0.55" />
          </pattern>
          <pattern id="rs-plastic" width="28" height="28" patternUnits="userSpaceOnUse">
            <rect width="28" height="28" fill="#38bdf8" opacity="0.8" />
            <path d="M -4 18 L 18 -4 M 6 32 L 32 6" stroke="#ffffff" strokeWidth="3" opacity="0.45" />
          </pattern>
          <pattern id="rs-wood" width="44" height="16" patternUnits="userSpaceOnUse">
            <rect width="44" height="16" fill="#b45309" />
            <path d="M 0 4 Q 11 1 22 4 T 44 4 M 0 11 Q 11 14 22 11 T 44 11" fill="none" stroke="#78350f" strokeWidth="1.6" />
            <ellipse cx="30" cy="8" rx="3" ry="1.6" fill="#78350f" />
          </pattern>
          <pattern id="rs-metal" width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="#94a3b8" />
            <path d="M 0 6 H 24 M 0 15 H 24" stroke="#e2e8f0" strokeWidth="1.2" opacity="0.55" />
            <path d="M 0 10 H 24 M 0 20 H 24" stroke="#475569" strokeWidth="1" opacity="0.5" />
          </pattern>
          <linearGradient id="rs-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.2" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
          </linearGradient>
          <radialGradient id="rs-drop">
            <stop offset="0" stopColor="#000000" stopOpacity="0.55" />
            <stop offset="1" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <style>{'.rsDrop{animation:rsFall 1.2s linear infinite}.rsDrop1{animation-delay:.4s}.rsDrop2{animation-delay:.8s}@keyframes rsFall{0%{transform:translateY(0);opacity:1}80%{opacity:1}100%{transform:translateY(22px);opacity:0}}'}</style>
        </defs>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {testsLeft !== null && (
          <g>
            {Array.from({ length: testLimit }, (_, i) => (
              <g key={i} id={'test-token-' + (i + 1)} transform={'translate(' + (W / 2 - (testLimit - 1) * 22 + i * 44) + ' 22)'}>
                <circle r="15" fill={i < testsLeft ? '#fbbf24' : 'none'} stroke={i < testsLeft ? '#fde68a' : '#475569'} strokeWidth="2" strokeDasharray={i < testsLeft ? undefined : '4 4'} />
                {i < testsLeft && <Drawn x="0" y="1" textAnchor="middle" dominantBaseline="middle" fontSize="20">🔍</Drawn>}
              </g>
            ))}
          </g>
        )}
        {stations.map(station)}
        {items.map(item)}
        <rect x="20" y={TY} width={W - 40} height={H - TY - 8} rx="14" fill="#2b4475" stroke="#8fb4e8" strokeWidth="2" />
        {tray.map(tile)}
      </svg>
    </Panel>
  );
}
