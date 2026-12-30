// Greater than and less than (K math). Each row has two numbers with a space between them for the sign.
// params.rows: [{ a, b, sign?, turn? }] (turn: which way a mouth that can be turned starts). Without sign: the space holds a crocodile's mouth (params.mouth 'croc') or a plain
//   sign (params.mouth 'sign'); it starts shut, and every tap turns it to open the other way. With sign ('<' or '>'):
//   the sign is fixed and the row's null number is an empty place for a card from params.cards.
// The mouth's open edge is drawn as the sign itself, so the plain sign is known when the croc is gone. params.title.
// params.drag: true makes the mouths cards: three that open each way wait below, and one is dragged to each row.
// params.show: 'dots' draws that many dots over each number, 'blocks' draws a ten rod and loose ones, 'none' nothing.
// Goal: every row is true. The wide open side always faces the bigger number; nothing shows whether a row is right.
function Display({ params, lumina }) {
  const rows = (Array.isArray(params.rows) ? params.rows : [{ a: 2, b: 5 }]).slice(0, 3);
  const cards = (Array.isArray(params.cards) ? params.cards : []).map(Number).slice(0, 6);
  const drag = params.drag === true, heads = drag ? ['<', '>', '<', '>', '<', '>'] : [];
  const mouth = params.mouth === 'sign' ? 'sign' : 'croc';
  const show = params.show || 'none';
  const W = 680, n = rows.length, RH = show === 'blocks' ? 144 : show === 'dots' ? 128 : 112, H = n * RH + (cards.length || drag ? 112 : 16);
  const svgRef = useRef(null);
  const [turn, setTurn] = useState(() => rows.map(r => r.sign || r.turn || null));
  const rowY = i => 8 + i * RH + RH / 2;
  const AX = show === 'blocks' ? 212 : 176, BX = show === 'blocks' ? 468 : 504, MX = 340;
  const zones = {};
  rows.forEach((r, i) => ['a', 'b'].forEach(s => { if (r[s] == null) zones['place-' + (i + 1)] = { x: (s === 'a' ? AX : BX) - 46, y: rowY(i) - 42, w: 92, h: 84 }; }));
  if (drag) rows.forEach((r, i) => { zones['place-' + (i + 1)] = { x: MX - 58, y: rowY(i) - 46, w: 116, h: 92 }; });
  const dd = useDragDrop({ svgRef, zones, reach: 30, onDrop: (id, z) => { if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  const T = rows.map((r, i) => { if (!drag) return turn[i]; const l = dd.inZone('place-' + (i + 1)); return l.length === 1 ? heads[Number(l[0].split('-')[1]) - 1] : null; });
  const inPlace = i => { const list = dd.inZone('place-' + (i + 1)); return list.length === 1 ? cards[Number(list[0].split('-')[1]) - 1] : null; };
  const num = (r, s, i) => (r[s] == null ? inPlace(i) : Number(r[s]));
  const truth = rows.map((r, i) => { const a = num(r, 'a', i), b = num(r, 'b', i), t = T[i]; return a != null && b != null && !!t && (t === '<' ? a < b : a > b); });
  const met = truth.every(Boolean);
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ rows: rows.map((r, i) => `${num(r, 'a', i) ?? 'empty place'} ${T[i] ? (T[i] === '<' ? '(opens to the right, <)' : '(opens to the left, >)') : '(sign not set)'} ${num(r, 'b', i) ?? 'empty place'}`),
      ...(cards.length ? { cardsLeft: cards.filter((_, k) => !dd.at['card-' + (k + 1)]) } : {}) });
  }, [turn, dd.at, met]);
  const flip = i => { if (rows[i].sign || drag) return; playSound('munch'); setTurn(t => t.map((v, k) => (k === i ? (v === '>' ? '<' : '>') : v))); };

  const dots = (v, x, y) => Array.from({ length: v }, (_, k) => { const row = Math.floor(k / 5), c = k % 5; return <circle key={k} cx={x + (c - 2) * 21} cy={y + row * 21} r="8.5" fill="#fbbf24" stroke="#fde68a" strokeWidth="1.5" />; });
  const S = 10;
  const blocks = (v, x, y) => { const tens = Math.floor(v / 10), ones = v % 10; const out = []; const left = x - (tens * 16 + (ones ? 14 + Math.min(5, ones) * 14 : 0)) / 2;
    for (let t = 0; t < tens; t++) out.push(<g key={'t' + t}><rect x={left + t * 16} y={y - 50} width={S} height={S * 10} fill="#22d3ee" />{Array.from({ length: 9 }, (_, k) => <path key={k} d={`M ${left + t * 16} ${y - 50 + (k + 1) * S} h ${S}`} stroke="#0f172a" strokeWidth="1.2" />)}</g>);
    for (let o = 0; o < ones; o++) out.push(<rect key={'o' + o} x={left + tens * 16 + 12 + (o % 5) * 14} y={y + 40 - Math.floor(o / 5) * 14} width="10" height="10" rx="1.5" fill="#34d399" />);
    return out; };
  const number = (v, x, y) => <g><rect x={x - 42} y={y - 36} width="84" height="72" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" /><text x={x} y={y + 2} textAnchor="middle" dominantBaseline="central" fontSize="44" fontWeight="800" fill="#e2e8f0">{v}</text></g>;
  const side = (r, s, i) => {
    const v = r[s], x = s === 'a' ? AX : BX, y = rowY(i), out = s === 'a' ? -1 : 1;
    if (v == null) return <rect {...dd.zone('place-' + (i + 1))} x={x - 46} y={y - 40} width="92" height="80" rx="14" fill={dd.hover === 'place-' + (i + 1) ? '#24344f' : 'transparent'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" />;
    return <g>{number(v, x, show === 'dots' ? y + 22 : y)}{show === 'dots' ? dots(v, x, y - 50) : show === 'blocks' ? blocks(v, x + out * 112, y) : null}</g>;
  };
  // The mouth opens to the right for '<'. Drawn once and mirrored for '>'.
  const croc = open => <g>
    {open ? <g><path d="M -44 -6 Q -20 -26 44 -40 L 46 -29 L -14 0 L 46 29 L 44 40 Q -20 26 -44 6 Z" fill="#22a05a" /><path d="M -44 -6 Q -20 -26 44 -40 L 46 -29 L -14 0 L 46 29 L 44 40 Q -20 26 -44 6 Z" fill={Art.fill.shade} stroke="#86efac" strokeWidth="2" strokeLinejoin="round" />
      {[0.25, 0.5, 0.75, 0.95].map(t => <g key={t} fill="#f8fafc"><path d={`M ${-14 + 60 * t - 6} ${-29 * t + 3} l 5 9 l 6 -14 z`} /><path d={`M ${-14 + 60 * t - 6} ${29 * t - 3} l 5 -9 l 6 14 z`} /></g>)}
      <path d="M 44 -29 L -14 0 L 44 29" fill="none" stroke="#fbbf24" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><circle cx="-14" cy="-24" r="8" fill="#22a05a" stroke="#86efac" strokeWidth="1.5" /><circle cx="-13" cy="-25" r="4.5" fill="#fef9c3" /><circle cx="-11.5" cy="-25" r="2.2" fill="#111827" /></g>
      : <g><path d="M -46 0 Q -20 -17 46 -9 L 46 9 Q -20 17 -46 0 Z" fill="#22a05a" /><path d="M -46 0 Q -20 -17 46 -9 L 46 9 Q -20 17 -46 0 Z" fill={Art.fill.shade} stroke="#86efac" strokeWidth="2" /><path d="M -14 0 H 47" stroke="#052e16" strokeWidth="2.5" />{[-6, 6, 18, 30, 41].map((q, i) => <path key={q} d={i % 2 ? `M ${q - 5} 1 l 5 -9 l 5 9 z` : `M ${q - 5} -1 l 5 9 l 5 -9 z`} fill="#f8fafc" />)}<circle cx="40" cy="-9" r="4" fill="#22a05a" stroke="#86efac" strokeWidth="1.5" /><circle cx="-18" cy="-13" r="7" fill="#22a05a" stroke="#86efac" strokeWidth="1.5" /><path d="M -22 -13 q 4 4 8 0" stroke="#111827" strokeWidth="2" fill="none" /></g>}
  </g>;
  const plain = open => (open ? <path d="M 24 -26 L -24 0 L 24 26" fill="none" stroke="#fbbf24" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /> : <circle r="7" fill="#64748b" />);

  return (
    <Panel title={params.title || 'The Hungry Croc'} caption={drag ? 'Drag one to each empty place.' : cards.length ? 'Drag a number to an empty place.' : mouth === 'croc' ? 'Tap a croc to open its mouth. Tap again to turn it round.' : 'Tap between the numbers to set the sign. Tap again to turn it round.'}>
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {rows.map((r, i) => <g key={i}>
          <rect x="16" y={8 + i * RH + 3} width={W - 32} height={RH - 8} rx="16" fill="#14203a" stroke="#334155" strokeWidth="1.5" />
          {side(r, 'a', i)}{side(r, 'b', i)}
          {drag ? <rect {...dd.zone('place-' + (i + 1))} x={MX - 58} y={rowY(i) - 46} width="116" height="92" rx="16" fill={dd.hover === 'place-' + (i + 1) ? '#24344f' : 'transparent'} stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="6 5" /> : <g id={'sign-' + (i + 1)} transform={`translate(${MX}, ${rowY(i)})`} onClick={() => flip(i)} style={{ cursor: r.sign ? 'default' : 'pointer' }}>
            <rect x="-58" y="-46" width="116" height="92" rx="16" fill={r.sign ? 'transparent' : '#1e293b'} stroke={r.sign ? 'none' : '#64748b'} strokeWidth="2" />
            <g transform={turn[i] === '>' ? 'scale(-1, 1)' : undefined}>{mouth === 'croc' ? croc(!!turn[i]) : plain(!!turn[i])}</g>
          </g>}
        </g>)}
        {(cards.length > 0 || drag) && <rect x="16" y={H - 100} width={W - 32} height="92" rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />}
        {heads.map((v, k) => { const id = 'mouth-' + (k + 1), z = zones[dd.at[id]], p = dd.pos(id, z ? { x: MX, y: z.y + 46 } : { x: W / 2 + (k - 2.5) * 104, y: H - 54 }); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-48" y="-42" width="96" height="84" rx="12" fill={dd.picked === id ? '#475569' : z ? 'transparent' : '#334155'} /><g transform={`scale(${v === '>' ? -0.86 : 0.86}, 0.86)`}>{mouth === 'croc' ? croc(true) : plain(true)}</g></g>); })}
        {cards.map((v, k) => { const id = 'card-' + (k + 1), z = zones[dd.at[id]], home = z ? { x: z.x + z.w / 2, y: z.y + z.h / 2 } : { x: W / 2 + (k - (cards.length - 1) / 2) * 98, y: H - 54 }, p = dd.pos(id, home); return (
          <g key={id} {...dd.item(id)} transform={`translate(${p.x}, ${p.y})`}><rect x="-36" y="-34" width="72" height="68" rx="12" fill={dd.picked === id ? '#475569' : '#334155'} stroke="#94a3b8" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="2" fontSize="40" fontWeight="800" fill="#e2e8f0">{v}</text></g>); })}
      </svg>
    </Panel>
  );
}
