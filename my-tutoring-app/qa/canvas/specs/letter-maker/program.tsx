function Display({ params, lumina }) {
  // Letter maker (preschool, age 4): a letter is made of parts, and one part more or less makes another letter. A card
  // shows a big letter. On the board there is one tall stick. The child drags wooden parts to the board (or taps a part
  // and then the board): lines and curves. A part joins the stick where that part goes, whichever part it is, so many
  // things can be made; dragging it off takes it away again.
  // Stands in the kit's Art.Scene (a room, the board and table drawn here); a part let go puffs dust and squashes.
  // params.card: the parts of the card's letter beside the tall stick. params.letter: its name, for the tutor.
  // params.parts: 3-4 parts on the table, left to right: 'cap' | 'top' | 'mid' | 'foot' | 'bump' | 'belly' | 'big' | 'leg'.
  const W = 680, H = 470;
  const PART = {
    cap: { d: 'M -52 0 H 52', box: [-52, 0, 104, 0], c: '#ef4444', say: 'a line across the very top' }, top: { d: 'M 0 0 H 88', box: [0, 0, 88, 0], c: '#ef4444', say: 'a line at the top' }, mid: { d: 'M 0 80 H 70', box: [0, 80, 70, 0], c: '#22c55e', say: 'a line in the middle' }, foot: { d: 'M 0 160 H 88', box: [0, 160, 88, 0], c: '#f59e0b', say: 'a line at the bottom' },
    bump: { d: 'M 0 0 H 40 A 40 40 0 0 1 40 80 H 0', box: [0, 0, 80, 80], c: '#3b82f6', say: 'a small curve at the top' }, belly: { d: 'M 0 80 H 44 A 40 40 0 0 1 44 160 H 0', box: [0, 80, 84, 80], c: '#a855f7', say: 'a small curve at the bottom' }, big: { d: 'M 0 0 H 14 A 80 80 0 0 1 14 160 H 0', box: [0, 0, 94, 160], c: '#ec4899', say: 'a big curve' }, leg: { d: 'M 30 80 L 88 160', box: [30, 80, 58, 80], c: '#14b8a6', say: 'a slanting leg' },
  };
  const parts = (Array.isArray(params.parts) && params.parts.length ? params.parts : ['foot', 'cap', 'bump']).filter(p => PART[p]).slice(0, 4), card = Array.isArray(params.card) ? params.card : ['cap'];
  const [land, setLand] = useState({ n: 0, id: null, x: 0, y: 0 });
  const ids = parts.map((_, i) => 'part-' + i), svgRef = useRef(null), BOARD = { x: 318, y: 34, w: 280, h: 250 };
  const dnd = useDragDrop({ svgRef, zones: { board: BOARD }, reach: 30, onDrop: (item, zone, pt) => { playSound('pop'); setLand(q => ({ n: q.n + 1, id: item, x: pt ? pt.x : 0, y: pt ? pt.y : 0 })); } });
  const on = parts.filter((_, i) => dnd.at[ids[i]]), key = a => [...a].sort().join('+');
  const NAMES = { cap: 'T', foot: 'L', bump: 'P', big: 'D', 'mid+top': 'F', 'foot+mid+top': 'E', 'belly+bump': 'B', 'bump+leg': 'R' };

  useEffect(() => { lumina.goal(key(on) === key(card)); lumina.scene({ letterOnTheCard: params.letter, onTheBoard: ['a tall stick', ...on.map(p => PART[p].say)], onTheTable: parts.filter(p => !on.includes(p)).map(p => PART[p].say), ...(NAMES[key(on)] ? { theBoardNowLooksLike: NAMES[key(on)] } : {}) }); }, [dnd.at]);

  const n = parts.length, home = i => ({ x: W / 2 + (i - (n - 1) / 2) * (n > 3 ? 158 : 196), y: 384 });
  const stick = (d, c) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#1f2937" strokeWidth="30" opacity="0.85" /><path d={d} stroke={c} strokeWidth="23" /><path d={d} stroke="#fff" strokeWidth="5" opacity="0.4" transform="translate(-3 -4)" /></g>;
  const LX = 420, LY = 80;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="room" ground={318} wall="#f8c4a0" window={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* the card, held up by a friend */}<Buddy kind={params.friend || 'bear'} x={146} y={348} size={0.98} /><g transform="rotate(-3 146 150)"><rect x="62" y="28" width="168" height="172" rx="12" fill="#000" opacity="0.18" /><rect x="60" y="22" width="172" height="174" rx="12" fill="#fffdf5" stroke="#94a3b8" strokeWidth="4" /><g transform={`translate(${card.includes('cap') ? 146 : 112} 50) scale(0.74)`} fill="none" stroke="#1e293b" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round"><path d="M 0 0 V 160" />{card.map(p => <path key={p} d={PART[p].d} />)}</g></g>
          <rect x={BOARD.x - 8} y={BOARD.y - 6} width={BOARD.w + 28} height={BOARD.h + 28} rx="12" fill="#000" opacity="0.2" /><rect x={BOARD.x - 14} y={BOARD.y - 14} width={BOARD.w + 28} height={BOARD.h + 28} rx="12" fill={Art.fill.wood} stroke="#4a2a10" strokeWidth="4" />
        </g>
        <rect {...dnd.zone('board')} x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx="6" fill="#2f6b58" stroke={dnd.hover ? '#e2f3ec' : '#1e4a3c'} strokeWidth="4" style={{ cursor: dnd.picked ? 'pointer' : 'default' }} />
        <g style={{ pointerEvents: 'none' }}>
          <rect y="318" width={W} height={H - 318} fill="#dfae76" /><rect y="318" width={W} height={H - 318} fill={Art.fill.shade} opacity="0.7" /><path d="M 0 318 H 680" stroke="#8a5426" strokeWidth="6" />
          <g transform={`translate(${LX} ${LY})`}>{stick('M 0 0 V 160', '#e8b04a')}</g>
        </g>
        {parts.map((k, i) => { const id = ids[i], p = PART[k], inb = !!dnd.at[id], [x, y, w, h] = p.box, held = dnd.held === id, cx = x + w / 2, cy = y + h / 2, s = inb ? 1 : k === 'big' ? 0.62 : 0.8, q = dnd.pos(id, inb ? { x: LX + cx, y: LY + cy } : home(i)), pw = Math.max(w + 30, inb ? 40 : 92 / s), ph = Math.max(h + 30, inb ? 40 : 92 / s);
          return <g key={id} {...dnd.item(id)} style={{ ...dnd.item(id).style, transform: `translate(${q.x}px, ${q.y}px)`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x={-pw * s / 2} y={-ph * s / 2} width={pw * s} height={ph * s} fill="transparent" />{held && !dnd.dragging && <rect x={-pw * s / 2} y={-ph * s / 2} width={pw * s} height={ph * s} rx="12" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="7 6" />}<Art.Bounce play={land.id === id ? land.n : 0} kind="squash"><g style={{ pointerEvents: 'none' }} transform={`scale(${held ? 1.05 : s})`}><g transform={`translate(${-cx} ${-cy})`}>{stick(p.d, p.c)}</g></g></Art.Bounce></g>; })}
        <Art.Burst x={land.x} y={land.y} kind="dust" play={land.n} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
