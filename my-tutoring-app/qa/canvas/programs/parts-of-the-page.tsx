// Find the parts of a book or a page (K language arts). A cover or an open page lies on the desk; the child puts a
// sticker on the part it names, or puts each line of words under the picture it tells about.
// params.paper: 'cover' (a book cover) or 'page' (a page inside). params.color: the cover's color.
// params.parts: up to 8 of { id, kind, text?, say, pic?, x, y, w, h, size? } on a paper 420 wide and 380 high. kind is
//   'words' (big print), 'small' (small print), 'lines' (rows of print too small to read), 'picture', 'space' (the
//   gap between two words) or 'place' (an empty strip where words go). A tap on a part reads it to the child.
//   A picture may carry caption: the id of the strip under it, so words dropped on the picture go to that strip.
// params.stickers: 1 to 4 of { id, say, text?, pic?, fits }: fits is the id of the part it belongs on, or several with spaces. size is the print size of text (18). text makes a strip of
//   words, pic a round sticker.
// Goal: every sticker is on its part. Nothing marks a wrong one.
function Display({ params, lumina }) {
  const parts = (Array.isArray(params.parts) ? params.parts : [{ id: 'title', kind: 'words', text: 'The Red Boat', say: 'The Red Boat', x: 40, y: 30, w: 340, h: 60 }]).slice(0, 8), stickers = (Array.isArray(params.stickers) ? params.stickers : [{ id: 'star', pic: '⭐', say: 'the star', fits: 'title' }]).slice(0, 4), cover = params.paper !== 'page', color = params.color || '#b45309';
  const W = 680, H = 430, OX = 20, OY = 24, svgRef = useRef(null), zones = {}; parts.forEach(p => { zones['on-' + p.id] = { x: OX + p.x, y: OY + p.y, w: p.w, h: p.h }; });
  const dd = useDragDrop({ svgRef, zones, reach: 8, onDrop: (id, z0) => { const cap = z0 && stickers.find(s => s.id === id)?.text && parts.find(p => 'on-' + p.id === z0)?.caption, z = cap ? 'on-' + cap : z0; if (cap) dd.move(id, z); if (z) dd.inZone(z).forEach(o => { if (o !== id) dd.move(o, null); }); playSound('pop'); } });
  // words fill an empty strip, hang under print and stand over a gap, so the print stays in sight
  const tagY = (at, z) => { const kind = parts.find(p => 'on-' + p.id === at)?.kind; return kind === 'place' ? z.y + z.h / 2 : kind === 'space' ? z.y - 6 : z.y + z.h + 14; };
  const met = stickers.every(s => String(s.fits).split(' ').some(f => dd.at[s.id] === 'on-' + f));
  useEffect(() => { lumina.goal(met); lumina.scene({ onThePaper: parts.filter(p => p.kind !== 'place').map(p => p.say), stickers: stickers.map(s => `${s.say}: ${dd.at[s.id] ? 'on ' + parts.find(p => 'on-' + p.id === dd.at[s.id]).say : 'not on the paper yet'}`) }); }, [dd.at, met]);
  const inHand = dd.held || dd.picked; useEffect(() => { const s = stickers.find(x => x.id === inHand); if (s) lumina.say(s.say); }, [inHand]);
  const ink = cover ? '#fffbeb' : '#1f2937', font = { fontFamily: 'Andika, "Comic Sans MS", system-ui, sans-serif' };
  const face = p => p.kind === 'picture' ? <g><rect x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill={cover ? '#0f172a' : '#dbeafe'} fillOpacity={cover ? 0.35 : 1} stroke={ink} strokeOpacity="0.35" strokeWidth="2" /><Drawn lift x={p.x + p.w / 2} y={p.y + p.h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(p.w, p.h) * 0.8}>{p.pic}</Drawn></g>
    : p.kind === 'lines' ? <g>{Array.from({ length: Math.floor(p.h / 15) }, (_, i) => <path key={i} d={`M ${p.x + 6} ${p.y + 10 + i * 15} h ${(p.w - 12) * (i % 3 === 2 ? 0.7 : 1)}`} stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />)}</g>
    : p.kind === 'space' ? null
    : p.kind === 'place' ? <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="8" fill="#e2e8f0" stroke="#64748b" strokeWidth="2" strokeDasharray="6 5" />
    : <text x={p.x + p.w / 2} y={p.y + p.h / 2 + 1} textAnchor="middle" dominantBaseline="central" fontSize={p.size || (p.kind === 'small' ? 18 : 34)} fontWeight={p.kind === 'small' ? 500 : 800} fill={ink} style={font}>{p.text}</text>;
  return (
    <Panel title={params.title || 'Parts of a Book'} caption="Tap a part to hear it. Drag a sticker onto a part.">
      <svg ref={svgRef} {...dd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs /><rect x="4" y="6" width="452" height="418" rx="16" fill="#5b3a20" /><rect x="4" y="6" width="452" height="418" rx="16" fill={Art.fill.shade} />
        <g transform={`translate(${OX}, ${OY})`} style={{ pointerEvents: 'none' }}>{cover ? <g><rect x="6" y="5" width="420" height="380" rx="8" fill="#f8fafc" /><rect width="420" height="380" rx="8" fill={color} /><rect width="420" height="380" rx="8" fill={Art.fill.shade} /><rect width="16" height="380" rx="8" fill="#000" opacity="0.28" /></g> : <g><rect x="5" y="4" width="420" height="380" rx="4" fill="#cbd5e1" /><rect width="420" height="380" rx="4" fill="#fdfcf7" /></g>}</g>
        {parts.map(p => { const z = 'on-' + p.id, d = dd.zone(z); return <g key={p.id}><g transform={`translate(${OX}, ${OY})`} style={{ pointerEvents: 'none' }}>{dd.hover === z && <rect x={p.x - 4} y={p.y - 4} width={p.w + 8} height={p.h + 8} rx="10" fill="#fbbf24" fillOpacity="0.4" />}{face(p)}</g><rect {...d} onClick={e => (dd.picked && d.onClick ? d.onClick(e) : lumina.say(p.say))} x={OX + p.x} y={OY + p.y} width={p.w} height={p.h} fill="transparent" style={{ cursor: 'pointer' }} /></g>; })}
        <rect x="466" y="6" width="208" height="418" rx="16" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {stickers.map((s, k) => { const z = zones[dd.at[s.id]], p = dd.pos(s.id, z ? { x: s.text ? z.x + z.w / 2 : z.x + z.w - 2, y: s.text ? tagY(dd.at[s.id], z) : z.y + 12 } : { x: 570, y: 215 + (k - (stickers.length - 1) / 2) * 98 }), sw = s.text ? Math.min(196, 26 + s.text.length * 10.5 * (s.size || 18) / 18) : 0; return (
          <g key={s.id} {...dd.item(s.id)} transform={`translate(${p.x}, ${p.y})`}>{s.text ? <g><rect x={-sw / 2} y="-21" width={sw} height="42" rx="8" fill={dd.picked === s.id ? '#fde68a' : '#fef9c3'} stroke="#a16207" strokeWidth="2" /><text textAnchor="middle" dominantBaseline="central" y="1" fontSize={s.size || 18} fontWeight="600" fill="#1f2937" style={font}>{s.text}</text></g>
            : <g transform={z ? 'scale(0.72)' : undefined}><circle r="36" fill={dd.picked === s.id ? '#fde68a' : '#f8fafc'} stroke="#fbbf24" strokeWidth="4" /><Drawn textAnchor="middle" dominantBaseline="middle" fontSize="44">{s.pic}</Drawn></g>}</g>); })}
      </svg>
    </Panel>
  );
}
