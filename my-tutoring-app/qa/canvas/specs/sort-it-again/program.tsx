function Display({ params, lumina }) {
  // Buttons that differ in colour, shape and number of holes; trays with blank labels; a row of rule chips (colour
  // swatches, shape outlines, hole marks). The child taps a chip, then a tray's label, to label the tray; then taps a
  // button and a tray to sort it (tap the table to put a button back). Rules already used are greyed out.
  // params.buttons: codes 'colour-shape-holes' ('red-round-2'). params.trays: how many trays (2 or 3).
  // params.used: attributes already used ('colour' | 'shape' | 'holes'). params.labels: labels given and fixed.
  // Nothing shows whether the sort is right: the lesson's Check does that.
  const HEX = { red: '#ef4444', blue: '#3b82f6', green: '#22c55e' };
  const CHIPS = [
    { id: 'red', attr: 'colour' }, { id: 'blue', attr: 'colour' }, { id: 'green', attr: 'colour' },
    { id: 'round', attr: 'shape' }, { id: 'square', attr: 'shape' },
    { id: 'holes2', attr: 'holes' }, { id: 'holes4', attr: 'holes' },
  ];
  const chipOf = id => CHIPS.find(c => c.id === id);
  const buttons = (Array.isArray(params.buttons) && params.buttons.length ? params.buttons : ['red-round-2', 'blue-round-2']).slice(0, 12)
    .map(code => { const [colour, shape, holes] = String(code).split('-'); return { colour, shape, holes: 'holes' + (holes || '2') }; });
  const nTrays = Math.max(2, Math.min(3, Number(params.trays) || 2));
  const used = Array.isArray(params.used) ? params.used : [];
  const fixed = Array.isArray(params.labels) ? params.labels : null;

  const [labels, setLabels] = useState(() => (fixed ? fixed.slice(0, nTrays) : Array(nTrays).fill(null)));
  const [where, setWhere] = useState(() => buttons.map(() => null)); // tray index or null (table)
  const [pick, setPick] = useState(null); // { kind: 'chip' | 'button', id }

  const fits = (b, label) => { const c = chipOf(label); return !!c && b[c.attr] === label; };
  const goalMet = (() => {
    if (labels.some(l => !l)) return false;
    const attrs = labels.map(l => chipOf(l).attr);
    if (attrs.some(a => a !== attrs[0]) || used.includes(attrs[0])) return false;
    if (new Set(labels).size !== labels.length) return false;
    const ok = buttons.every((b, i) => { const k = labels.findIndex(l => fits(b, l)); return where[i] === (k >= 0 ? k : null); });
    return ok && labels.every((_, k) => where.some(w => w === k));
  })();

  const say = b => `${b.colour} ${b.shape} button with ${b.holes.replace('holes', '')} holes`;
  const labelWord = l => (l ? (l.startsWith('holes') ? l.replace('holes', '') + ' holes' : l) : 'blank');
  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      trayLabels: labels.map((l, k) => `tray ${k + 1}: ${labelWord(l)}`).join(', '),
      trays: labels.map((_, k) => `tray ${k + 1} holds ${buttons.filter((_, i) => where[i] === k).map(say).join('; ') || 'nothing'}`).join(' | '),
      onTable: buttons.filter((_, i) => where[i] === null).map(say).join('; ') || 'nothing',
      rulesUsedUp: used.join(', ') || 'none',
    });
  }, [labels, where, goalMet]);

  const tapChip = id => { if (!used.includes(chipOf(id).attr)) setPick(p => (p && p.kind === 'chip' && p.id === id ? null : { kind: 'chip', id })); };
  const tapLabel = k => {
    if (pick && pick.kind === 'button') { tapTray(k); return; } // a button in hand goes into the tray; the label is part of the tray
    if (fixed) return;
    if (pick && pick.kind === 'chip') { setLabels(L => L.map((l, j) => (j === k ? pick.id : l))); setPick(null); }
    else setLabels(L => L.map((l, j) => (j === k ? null : l)));
  };
  const tapButton = i => setPick(p => (p && p.kind === 'button' && p.id === i ? null : { kind: 'button', id: i }));
  const tapTray = k => { if (pick && pick.kind === 'button') { setWhere(w => w.map((v, i) => (i === pick.id ? k : v))); setPick(null); } };
  const tapTable = () => { if (pick && pick.kind === 'button') { setWhere(w => w.map((v, i) => (i === pick.id ? null : v))); setPick(null); } };

  const W = 680, H = 470;
  const TRAY_Y = 104, TRAY_H = 164, TRAY_W = nTrays === 2 ? 300 : 200, TG = nTrays === 2 ? 40 : 20;
  const trayX = k => (W - (nTrays * TRAY_W + (nTrays - 1) * TG)) / 2 + k * (TRAY_W + TG);
  const TABLE_Y = 290;

  const drawButton = (b, x, y, r) => {
    const fill = HEX[b.colour] || '#94a3b8';
    const holes = b.holes === 'holes4' ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[-1, 0], [1, 0]];
    return <g style={{ pointerEvents: 'none' }}>
      {b.shape === 'square'
        ? <g><rect x={x - r + 2.5} y={y - r + 5} width={2 * r} height={2 * r} rx={r * 0.25} fill="#000" opacity="0.45" /><rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={r * 0.25} fill={fill} /><rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx={r * 0.25} fill={Art.fill.shade} opacity="0.55" /><rect x={x - r + 1} y={y - r + 1} width={2 * r - 2} height={2 * r - 2} rx={r * 0.22} fill="none" stroke="#fff" strokeOpacity="0.65" strokeWidth="1.8" /><rect x={x - r * 0.68} y={y - r * 0.68} width={r * 1.36} height={r * 1.36} rx={r * 0.16} fill="#000" fillOpacity="0.1" stroke="#000" strokeOpacity="0.3" strokeWidth="1.5" /></g>
        : <g><circle cx={x + 2.5} cy={y + 5} r={r} fill="#000" opacity="0.45" /><circle cx={x} cy={y} r={r} fill={fill} /><circle cx={x} cy={y} r={r} fill={Art.fill.shade} opacity="0.55" /><circle cx={x} cy={y} r={r - 1} fill="none" stroke="#fff" strokeOpacity="0.65" strokeWidth="1.8" /><circle cx={x} cy={y} r={r * 0.7} fill="#000" fillOpacity="0.1" stroke="#000" strokeOpacity="0.3" strokeWidth="1.5" /></g>}
      {holes.map(([hx, hy], k) => <circle key={k} cx={x + hx * r * 0.34} cy={y + hy * r * 0.34} r={r * 0.16} fill="#0a0f1c" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.8" />)}
    </g>;
  };
  const chipFace = (c, x, y) => {
    if (c.attr === 'colour') return <circle cx={x} cy={y} r="14" fill={HEX[c.id]} />;
    if (c.id === 'round') return <circle cx={x} cy={y} r="14" fill="none" stroke="#e2e8f0" strokeWidth="3" />;
    if (c.id === 'square') return <rect x={x - 13} y={y - 13} width="26" height="26" rx="3" fill="none" stroke="#e2e8f0" strokeWidth="3" />;
    const four = c.id === 'holes4';
    const pts = four ? [[-6, -6], [6, -6], [-6, 6], [6, 6]] : [[-7, 0], [7, 0]];
    return <g>{pts.map(([a, b2], k) => <circle key={k} cx={x + a} cy={y + b2} r="5" fill="#e2e8f0" />)}</g>;
  };

  const inTray = k => buttons.map((b, i) => ({ b, i })).filter(o => where[o.i] === k);
  const tablePos = n => ({ x: 70 + (n % 8) * 77, y: TABLE_Y + 50 + Math.floor(n / 8) * 70 });
  const tableList = buttons.map((b, i) => ({ b, i })).filter(o => where[o.i] === null);

  const buttonG = (o, x, y) => {
    const on = pick && pick.kind === 'button' && pick.id === o.i;
    return <g key={'b' + o.i} id={'btn-' + o.i} onClick={e => { e.stopPropagation(); if (pick && pick.kind === 'button' && pick.id !== o.i && where[o.i] !== null) tapTray(where[o.i]); else tapButton(o.i); }} style={{ cursor: 'pointer' }}>
      <circle cx={x} cy={y} r="26" fill={on ? '#334155' : 'transparent'} stroke={on ? '#22d3ee' : 'none'} strokeWidth="3" />
      {drawButton(o.b, x, y, 19)}
    </g>;
  };

  return (
    <Panel title="Button Sort" caption="Tap a rule, then a tray's label. Tap a button, then a tray. Tap the table to put a button back.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="table" life={false} decor={false} />
        {!fixed && CHIPS.map((c, k) => {
          const x = 90 + k * 78, y = 44, off = used.includes(c.attr), on = pick && pick.kind === 'chip' && pick.id === c.id;
          return <g key={c.id} id={'chip-' + c.id} onClick={() => tapChip(c.id)} style={{ cursor: off ? 'default' : 'pointer' }} opacity={off ? 0.25 : 1}>
            <rect x={x - 30} y={y - 26} width="60" height="52" rx="10" fill={on ? '#334155' : '#1e293b'} stroke={on ? '#22d3ee' : '#64748b'} strokeWidth={on ? 3 : 2} />
            {chipFace(c, x, y)}
          </g>;
        })}
        {labels.map((l, k) => {
          const x = trayX(k);
          return <g key={'t' + k}>
            <g id={'tray-' + k} onClick={() => tapTray(k)} style={{ cursor: 'pointer' }}>
              <rect x={x + 5} y={TRAY_Y + 8} width={TRAY_W} height={TRAY_H} rx="12" fill="#000" opacity="0.45" /><rect x={x} y={TRAY_Y} width={TRAY_W} height={TRAY_H} rx="12" fill={Art.fill.woodLight} /><rect x={x + 1} y={TRAY_Y + 1} width={TRAY_W - 2} height={TRAY_H - 2} rx="11" fill="none" stroke="#ffe2b8" strokeOpacity="0.7" strokeWidth="2" /><rect x={x + 10} y={TRAY_Y + 10} width={TRAY_W - 20} height={TRAY_H - 20} rx="6" fill="#1c2740" /><path d={`M ${x + 12} ${TRAY_Y + 14} H ${x + TRAY_W - 12}`} stroke="#000" strokeOpacity="0.5" strokeWidth="8" />
            </g>
            <g id={'label-' + k} onClick={() => tapLabel(k)} style={{ cursor: fixed ? 'default' : 'pointer' }}>
              <rect x={x + TRAY_W / 2 - 32} y={TRAY_Y - 18} width="64" height="46" rx="8" fill={l ? '#334155' : '#0f172a'} stroke="#475569" strokeWidth="2" strokeDasharray={l ? 'none' : '6 5'} />
              {l && chipFace(chipOf(l), x + TRAY_W / 2, TRAY_Y + 5)}
            </g>
            {inTray(k).map((o, n) => {
              const per = Math.floor((TRAY_W - 20) / 52);
              return buttonG(o, x + 36 + (n % per) * 52, TRAY_Y + 62 + Math.floor(n / per) * 50);
            })}
          </g>;
        })}
        <g id="table" onClick={tapTable}>
          <rect x="20" y={TABLE_Y} width={W - 40} height={H - TABLE_Y - 12} rx="14" fill="#33302a" /><rect x="20" y={TABLE_Y} width={W - 40} height={H - TABLE_Y - 12} rx="14" fill={Art.fill.shade} opacity="0.5" /><rect x="28" y={TABLE_Y + 8} width={W - 56} height={H - TABLE_Y - 28} rx="9" fill="none" stroke="#d9c7a0" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="8 6" />
        </g>
        {tableList.map((o, n) => { const p = tablePos(n); return buttonG(o, p.x, p.y); })}
      </svg>
    </Panel>
  );
}
