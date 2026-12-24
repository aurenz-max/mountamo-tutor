function Display({ params, lumina }) {
  // Make the opposite: on one side a thing in one state (a big bear, a full cup, an open door, a cold pot); on the other
  // the same thing, which the child sets with a row of buttons for each of its properties (size, colour, how full, how
  // open, how hot). The child changes the right property all the way to its other end and leaves the rest alone.
  // params.thing: 'bear' | 'cup' | 'door' | 'pot'. params.model: { prop: level } the shown thing's state.
  // params.named: the property the ask names. params.props: the properties with buttons. params.reverse: the child sets
  // the left thing and the right one is shown. Nothing shows whether it is the opposite: the lesson's Check does that.
  const PROPS = {
    size: { n: 5, name: 'size' }, color: { n: 3, name: 'colour' }, fill: { n: 5, name: 'how full' },
    open: { n: 3, name: 'how open' }, heat: { n: 5, name: 'how hot' },
  };
  const COLORS = ['#a16207', '#475569', '#e7e5e4'];
  const COLOR_NAMES = ['brown', 'grey', 'white'];
  const thing = ['bear', 'cup', 'door', 'pot'].includes(params.thing) ? params.thing : 'bear';
  const model = params.model && typeof params.model === 'object' ? params.model : { size: 4, color: 0 };
  const named = PROPS[params.named] ? params.named : 'size';
  const props = (Array.isArray(params.props) && params.props.length ? params.props : [named]).filter(p => PROPS[p]);
  const reverse = !!params.reverse;
  const base = Object.fromEntries(Object.keys(model).map(p => [p, Number(model[p]) || 0]));

  const [set, setSet] = useState(base);
  const far = base[named] >= (PROPS[named].n - 1) / 2 ? 0 : PROPS[named].n - 1;
  const goalMet = set[named] === far && Object.keys(base).every(p => p === named || set[p] === base[p]);

  const word = (p, v) => p === 'color' ? COLOR_NAMES[v]
    : p === 'size' ? ['tiny', 'smaller', 'middle-sized', 'big', 'huge'][v]
    : p === 'fill' ? ['empty', 'a little in it', 'half full', 'nearly full', 'full'][v]
    : p === 'open' ? ['shut', 'a little open', 'wide open'][v]
    : ['icy cold', 'cool', 'warm', 'very warm', 'hot'][v];
  const describe = s => Object.keys(s).map(p => word(p, s[p])).join(', ');
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      shown: `${reverse ? 'right' : 'left'} ${thing}: ${describe(base)}`,
      childSets: `${reverse ? 'left' : 'right'} ${thing}: ${describe(set)}`,
      buttonsFor: props.map(p => PROPS[p].name).join(', '),
    });
  }, [set, goalMet]);

  const W = 680, PW = 300, PH = 270, PY = 16;
  const px = side => (side === 0 ? 30 : W - 30 - PW);
  const draw = (s, x0) => {
    const cx = x0 + PW / 2, ground = PY + PH - 26;
    if (thing === 'bear') {
      const k = [0.28, 0.62, 0.84, 1.04, 1.25][s.size ?? 2], c = COLORS[s.color ?? 0];
      return <g>
        <ellipse cx={cx} cy={ground + 2 * k} rx={58 * k} ry={9 * k} fill="#000" opacity="0.35" />
        {[[-24, 144, 11, 11], [24, 144, 11, 11], [-28, 6, 17, 10], [28, 6, 17, 10], [-44, 66, 12, 24], [44, 66, 12, 24], [0, 48, 46, 50], [0, 118, 32, 32]].map(([x, y, rx, ry], i) => <g key={i}>{['base', 'light'].map(l => <ellipse key={l} cx={cx + x * k} cy={ground - y * k} rx={rx * k} ry={ry * k} fill={l === 'base' ? c : 'url(#moRound)'} stroke={l === 'base' ? Art.line(c) : 'none'} strokeWidth="2" />)}</g>)}
        <ellipse cx={cx} cy={ground - 44 * k} rx={27 * k} ry={32 * k} fill="#fde68a" opacity="0.35" />
        <ellipse cx={cx} cy={ground - 108 * k} rx={13 * k} ry={9 * k} fill="#fde68a" /><ellipse cx={cx} cy={ground - 108 * k} rx={13 * k} ry={9 * k} fill="url(#moRound)" />
        <circle cx={cx} cy={ground - 111 * k} r={4 * k} fill="#0f172a" />
        <circle cx={cx - 11 * k} cy={ground - 126 * k} r={3.5 * k} fill="#0f172a" /><circle cx={cx + 11 * k} cy={ground - 126 * k} r={3.5 * k} fill="#0f172a" />
      </g>;
    }
    if (thing === 'cup') {
      const c = COLORS[s.color ?? 0], top = ground - 170, h = 150, lvl = (s.fill ?? 0) / 4;
      return <g>
        <ellipse cx={cx} cy={ground - 5} rx="74" ry="9" fill="#000" opacity="0.35" />
        <path d={`M${cx - 53} ${top} v${h} q0 11 11 11 h84 q11 0 11 -11 v${-h} z`} fill="#0b1424" opacity="0.55" />
        <rect x={cx - 50} y={top + h * (1 - lvl) + 6} width="100" height={h * lvl - 6 > 0 ? h * lvl - 6 : 0} fill="#38bdf8" /><rect x={cx - 50} y={top + h * (1 - lvl) + 6} width="100" height={h * lvl - 6 > 0 ? h * lvl - 6 : 0} fill={Art.fill.shade} />
        {lvl > 0 && <ellipse cx={cx} cy={top + h * (1 - lvl) + 7} rx="50" ry="5" fill="#bae6fd" />}
        <path d={`M${cx - 56} ${top} v${h} q0 14 14 14 h84 q14 0 14 -14 v${-h} M${cx + 56} ${top + 30} q36 0 36 40 q0 40 -36 40`} fill="none" stroke={Art.line(c)} strokeWidth="12.5" strokeLinecap="round" />
        <path d={`M${cx - 56} ${top} v${h} q0 14 14 14 h84 q14 0 14 -14 v${-h}`} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round" />
        <path d={`M${cx + 56} ${top + 30} q36 0 36 40 q0 40 -36 40`} fill="none" stroke={c} strokeWidth="9" />
        <path d={`M${cx - 58.5} ${top} v${h} q0 16 16 16 h40 M${cx + 57} ${top + 27} q38 0 38 40`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.4" />
        <path d={`M${cx - 38} ${top + 14} v${h - 40}`} stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.16" />
      </g>;
    }
    if (thing === 'door') {
      const c = COLORS[s.color ?? 0], o = s.open ?? 0, top = ground - 200, dw = 110;
      const panel = o === 0 ? dw : o === 1 ? dw * 0.55 : dw * 0.18;
      return <g>
        <rect x={cx - dw / 2 - 10} y={top - 10} width={dw + 20} height="210" fill="#64748b" /><rect x={cx - dw / 2 - 10} y={top - 10} width={dw + 20} height="210" fill={Art.fill.shade} />
        <rect x={cx - dw / 2} y={top} width={dw} height="200" fill={o ? '#fde68a' : '#0f172a'} />
        <path d={`M${cx - dw / 2} ${top} l${panel} ${o ? 14 : 0} v${200 - (o ? 28 : 0)} l${-panel} ${o ? 14 : 0} z`} fill={c} stroke={Art.line(c)} strokeWidth="2" />
        {[[0.1, 0.44], [0.54, 0.92]].map(([a, b]) => <g key={a}><path d={`M${cx - dw / 2 + panel * 0.16} ${top + 200 * a + 4} H${cx - dw / 2 + panel * 0.8} V${top + 200 * b - 4} H${cx - dw / 2 + panel * 0.16} Z`} fill="#000" opacity="0.2" /><path d={`M${cx - dw / 2 + panel * 0.16} ${top + 200 * b - 4} H${cx - dw / 2 + panel * 0.8} V${top + 200 * a + 4}`} fill="none" stroke="#fff" strokeWidth="2" opacity="0.35" /></g>)}
        <path d={`M${cx - dw / 2} ${top} l${panel} ${o ? 14 : 0} v${200 - (o ? 28 : 0)} l${-panel} ${o ? 14 : 0} z`} fill={Art.fill.shade} />
        <circle cx={cx - dw / 2 + panel - 9} cy={top + 104} r="5.5" fill="#fbbf24" /><circle cx={cx - dw / 2 + panel - 10.5} cy={top + 102} r="2" fill="#fff" opacity="0.8" />
      </g>;
    }
    const heat = s.heat ?? 2, glow = ['#38bdf8', '#7dd3fc', '#fbbf24', '#f97316', '#dc2626'][heat];
    const pk = s.size === undefined ? 1 : 0.6 + 0.1 * s.size;
    return <g transform={`translate(${cx} ${ground}) scale(${pk}) translate(${-cx} ${-ground})`}>
      {heat === 3 && <ellipse cx={cx} cy={ground - 82} rx="100" ry="62" fill="#f97316" opacity="0.18" />}
      {heat === 4 && [0, 1, 2].map(i => <path key={i} d={`M${cx - 40 + i * 40} ${ground - 4} q-10 -18 0 -30 q10 12 0 30`} fill="#f97316" opacity="0.85" />)}
      <rect x={cx - 80} y={ground - 130} width="160" height="96" rx="14" fill="#64748b" stroke={glow} strokeWidth="5" /><rect x={cx - 78} y={ground - 128} width="156" height="92" rx="12" fill="url(#moSteel)" />
      {[-1, 1].map(d => <path key={d} d={`M${cx + d * 82} ${ground - 104} h${d * 16} q${d * 8} 0 ${d * 8} 9 q0 9 ${d * -8} 9 h${d * -16}`} fill="none" stroke="#94a3b8" strokeWidth="7" />)}
      <rect x={cx - 92} y={ground - 140} width="184" height="16" rx="8" fill="#94a3b8" /><rect x={cx - 92} y={ground - 140} width="184" height="16" rx="8" fill="url(#moSteel)" />
      {heat === 4 && [0, 1, 2].map(i => <path key={'s' + i} d={`M${cx - 40 + i * 40} ${ground - 150} q12 -16 0 -32 q-12 -16 0 -30`} fill="none" stroke="#e2e8f0" strokeWidth="4" opacity="0.6" />)}
      {heat <= 1 && [0, 1, 2].map(i => <Drawn key={'i' + i} x={cx - 50 + i * 50} y={ground - 168} textAnchor="middle" fontSize={heat ? 18 : 28}>❄️</Drawn>)}
    </g>;
  };

  const pick = (p, v) => setSet(S => ({ ...S, [p]: v }));
  const icon = (p, v, x, y) => {
    if (p === 'size') return <circle cx={x} cy={y} r={[3, 8, 11, 14, 17][v]} fill="#e2e8f0" />;
    if (p === 'color') return <circle cx={x} cy={y} r="14" fill={COLORS[v]} stroke="#cbd5e1" strokeWidth="2" />;
    if (p === 'fill') return <g><rect x={x - 11} y={y - 15 + 30 * (1 - v / 4)} width="22" height={30 * v / 4} fill="#38bdf8" /><rect x={x - 11} y={y - 15} width="22" height="30" fill="none" stroke="#e2e8f0" strokeWidth="2" /></g>;
    if (p === 'open') return <g><rect x={x - 12} y={y - 16} width="24" height="32" fill={v ? '#fde68a' : '#0f172a'} stroke="#e2e8f0" strokeWidth="2" /><rect x={x - 12} y={y - 16} width={[24, 13, 4][v]} height="32" fill="#a16207" /></g>;
    return <rect x={x - 13} y={y - 13} width="26" height="26" rx="6" fill={['#38bdf8', '#7dd3fc', '#fbbf24', '#f97316', '#dc2626'][v]} />;
  };
  const ROW_Y = PY + PH + 22, ROW_H = 62;
  const H = ROW_Y + props.length * ROW_H + 10;
  const ex = reverse ? px(0) : px(1);

  return (
    <Panel title="Make the Opposite" caption="Use the buttons under the picture to change it.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="moRound" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.42" /><stop offset="0.45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.42" /></radialGradient>
          <linearGradient id="moSteel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.4" /><stop offset="0.22" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.05" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></linearGradient>
          <linearGradient id="moWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#131d33" /><stop offset="1" stopColor="#24344f" /></linearGradient>
        </defs>
        <Art.Defs />
        <rect width={W} height={H} fill="#0f172a" />
        {[0, 1].map(side => <g key={side}>
          <rect x={px(side)} y={PY} width={PW} height={PH} rx="14" fill="url(#moWall)" stroke={(side === 1) !== reverse ? '#94a3b8' : '#475569'} strokeWidth="2" strokeDasharray={(side === 1) !== reverse ? '6 5' : '0'} />
          <rect x={px(side) + 2} y={PY + PH - 26} width={PW - 4} height="24" fill="#6b4526" /><rect x={px(side) + 2} y={PY + PH - 26} width={PW - 4} height="24" fill={Art.fill.wood} opacity="0.6" />
          {draw((side === 1) !== reverse ? set : base, px(side))}
        </g>)}
        {props.map((p, r) => {
          const n = PROPS[p].n, bw = 54, gap = 4, x0 = ex + (PW - (n * bw + (n - 1) * gap)) / 2, y = ROW_Y + r * ROW_H;
          return <g key={p}>{Array.from({ length: n }, (_, v) => {
            const on = set[p] === v;
            return <g key={v} onClick={() => pick(p, v)}>
              <rect style={{ cursor: 'pointer' }} id={`${p}-${v}`} x={x0 + v * (bw + gap)} y={y} width={bw} height="52" rx="10" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
              <g style={{ pointerEvents: 'none' }}>{icon(p, v, x0 + v * (bw + gap) + bw / 2, y + 26)}</g>
            </g>;
          })}</g>;
        })}
      </svg>
    </Panel>
  );
}
