function Display({ params, lumina }) {
  // Sink or float (preschool, age 4). Toys sit on a shelf over a glass tub of water. The child drags a toy onto the float
  // mat or the sink mat: its little card stays on that mat and the toy drops into the tub, where it bobs at the top or
  // settles on the bottom by its own nature. A card can be dragged to the other mat; the toy in the tub stays put.
  // params.toys: [{ kind, size }] where kind is one of the TOYS below and size 'big' | 'small' (optional). params.floats
  // can override a toy's truth: { kind: true | false }. params.tiles: the wall tile colour.
  // It stands in the kit's Art.Scene (a room with a tiled wall); a toy that drops in splashes, a card that lands puffs.
  const W = 680, H = 450;
  const TOYS = {
    duck: { pic: '🦆', name: 'duck', floats: true }, leaf: { pic: '🍁', name: 'leaf', floats: true }, log: { pic: '🪵', name: 'log', floats: true },
    apple: { pic: '🍎', name: 'apple', floats: true }, ball: { pic: '🏐', name: 'ball', floats: true }, pumpkin: { pic: '🎃', name: 'pumpkin', floats: true },
    pencil: { pic: '✏️', name: 'pencil', floats: true }, crayon: { pic: '🖍️', name: 'crayon', floats: false }, rock: { pic: '🪨', name: 'rock', floats: false }, key: { pic: '🔑', name: 'key', floats: false },
    marble: { pic: null, name: 'marble', floats: false }, coin: { pic: '🪙', name: 'coin', floats: false }, spoon: { pic: '🥄', name: 'spoon', floats: false },
    bolt: { pic: '🔩', name: 'bolt', floats: false },
  };
  const over = params.floats && typeof params.floats === 'object' ? params.floats : {};
  const toys = (Array.isArray(params.toys) && params.toys.length ? params.toys : [{ kind: 'duck' }, { kind: 'rock' }]).slice(0, 3).map(t => {
    const k = TOYS[t.kind] ? t.kind : 'duck', base = TOYS[k];
    return { kind: k, pic: base.pic, name: (t.size === 'big' ? 'big ' : t.size === 'small' ? 'small ' : '') + base.name, floats: typeof over[k] === 'boolean' ? over[k] : base.floats, scale: t.size === 'big' ? 1.35 : t.size === 'small' ? 0.75 : 1 };
  });
  const tiles = params.tiles || '#e0f2fe';

  const TUB = { x: 232, y: 158, w: 216, h: 272 }, SURF = 222, FLOOR = TUB.y + TUB.h - 14;
  const MAT = { float: { x: 14, y: 150, w: 196, h: 286 }, sink: { x: 470, y: 150, w: 196, h: 286 } };
  const shelfX = i => W / 2 + (i - (toys.length - 1) / 2) * 120, SHELF_Y = 66;
  const tubX = i => TUB.x + TUB.w / 2 + (i - (toys.length - 1) / 2) * 66;

  const [mat, setMat] = useState(() => toys.map(() => null)); // 'float' | 'sink' | null (still on the shelf)
  const [drag, setDrag] = useState(null); // { what: 'toy' | 'card', i, x, y, x0, y0, finger }
  const [hop, setHop] = useState(null);
  const [splash, setSplash] = useState({ n: 0, x: 0 }), [puff, setPuff] = useState({ n: 0, x: 0, y: 0 });
  const told = useRef(false);
  const svgRef = useRef(null);

  useEffect(() => {
    const names = f => { const n = toys.filter((t, i) => f(t, i)).map(t => t.name); return n.length ? n : 'none'; };
    lumina.goal(toys.every((t, i) => mat[i] === (t.floats ? 'float' : 'sink')));
    lumina.scene({
      toysOnTheShelf: names((t, i) => !mat[i]),
      cardsOnTheFloatMat: names((t, i) => mat[i] === 'float'),
      cardsOnTheSinkMat: names((t, i) => mat[i] === 'sink'),
      inTheTubFloatingAtTheTop: names((t, i) => mat[i] && t.floats),
      inTheTubOnTheBottom: names((t, i) => mat[i] && !t.floats),
    });
  }, [mat]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (what, i, e) => { if (drag) return; e.preventDefault(); e.stopPropagation(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ what, i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const zone = p => (p.y < 128 ? null : p.x < MAT.float.x + MAT.float.w + 30 ? 'float' : p.x > MAT.sink.x - 30 ? 'sink' : null);
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), { what, i } = drag;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) { setHop(h => ({ what, i, n: (h ? h.n : 0) + 1 })); return; }
    const z = zone(p);
    if (!z) return; // let go away from a mat: the toy goes back to the shelf, a card stays on its mat
    if (what === 'toy' && !mat[i]) {
      if (!told.current && z !== (toys[i].floats ? 'float' : 'sink')) { told.current = true; lumina.event('wrong-try', `${toys[i].name} on the ${z} mat`); }
    }
    if (what === 'toy' && !mat[i]) setTimeout(() => setSplash(q => ({ n: q.n + 1, x: tubX(i) })), 380);
    else { const M = MAT[z]; setPuff(q => ({ n: q.n + 1, x: M.x + M.w / 2, y: M.y + M.h - 40 })); }
    setMat(m => m.map((v, k) => (k === i ? z : v)));
  };

  // ---------- drawing ----------
  const marble = r => <g><circle r={r} fill="#38bdf8" /><path d={`M ${-r * 0.7} ${r * 0.2} Q 0 ${-r * 0.6} ${r * 0.75} ${r * 0.1}`} fill="none" stroke="#f472b6" strokeWidth={r * 0.28} strokeLinecap="round" /><path d={`M ${-r * 0.5} ${r * 0.55} Q ${r * 0.1} ${r * 0.1} ${r * 0.6} ${r * 0.5}`} fill="none" stroke="#fde047" strokeWidth={r * 0.2} strokeLinecap="round" /><circle r={r} fill="url(#sfBall)" /><circle cx={-r * 0.35} cy={-r * 0.4} r={r * 0.22} fill="#fff" opacity="0.8" /></g>;
  const pic = (t, size) => (t.pic ? <Drawn y={size * 0.06} textAnchor="middle" dominantBaseline="middle" fontSize={size}>{t.pic}</Drawn> : marble(size * 0.42));
  const matIcon = kind => kind === 'float'
    ? <g><rect x="-58" y="-34" width="116" height="68" rx="10" fill="#f8fafc" stroke="#64748b" strokeWidth="2" /><path d="M -50 6 Q -38 -2 -26 6 T -2 6 T 22 6 T 46 6 V 28 H -50 Z" fill="#38bdf8" /><g className="sfBob"><rect x="-14" y="-18" width="28" height="22" rx="6" fill="#f59e0b" stroke="#ffc96e" strokeWidth="2" /></g><path d="M -50 6 Q -38 -2 -26 6 T -2 6 T 22 6 T 46 6" fill="none" stroke="#0369a1" strokeWidth="2.5" /></g>
    : <g><rect x="-58" y="-34" width="116" height="68" rx="10" fill="#f8fafc" stroke="#64748b" strokeWidth="2" /><path d="M -50 -12 Q -38 -18 -26 -12 T -2 -12 T 22 -12 T 46 -12 V 28 H -50 Z" fill="#38bdf8" /><path d="M -50 -12 Q -38 -18 -26 -12 T -2 -12 T 22 -12 T 46 -12" fill="none" stroke="#0369a1" strokeWidth="2.5" /><rect x="-14" y="4" width="28" height="22" rx="6" fill="#f59e0b" stroke="#ffc96e" strokeWidth="2" /><rect x="-50" y="25" width="96" height="4" fill="#0c4a6e" /></g>;
  const cardAt = i => {
    const z = mat[i], mates = toys.map((_, k) => k).filter(k => mat[k] === z), k = mates.indexOf(i), M = MAT[z];
    return { x: M.x + 52 + (k % 2) * 92, y: M.y + 132 + Math.floor(k / 2) * 92 };
  };

  const shelfToy = (t, i) => {
    if (mat[i] && !(drag && drag.what === 'toy' && drag.i === i)) return null;
    const held = drag && drag.what === 'toy' && drag.i === i, p = held ? drag : { x: shelfX(i), y: SHELF_Y }, hopping = hop && hop.what === 'toy' && hop.i === i && !held;
    const size = 50 * t.scale;
    return <g key={'t' + i} id={'toy-' + i} onPointerDown={e => grab('toy', i, e)} transform={`translate(${p.x} ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}>
      <circle r="44" fill="transparent" />
      {!held && <ellipse cy={size * 0.5 + 4} rx={size * 0.5} ry="6" fill="#000" opacity="0.25" />}
      <g key={hopping ? hop.n : 's'} className={hopping ? 'sfHop' : ''}><g transform={held ? 'scale(1.1)' : ''}>{pic(t, size)}</g></g>
    </g>;
  };
  const card = (t, i) => {
    if (!mat[i]) return null;
    const held = drag && drag.what === 'card' && drag.i === i, p = held ? drag : cardAt(i), hopping = hop && hop.what === 'card' && hop.i === i && !held;
    return <g key={'c' + i} id={'card-' + i} onPointerDown={e => grab('card', i, e)} transform={`translate(${p.x} ${p.y})`} style={{ cursor: 'grab', touchAction: 'none' }}>
      <g key={hopping ? hop.n : 's'} className={hopping ? 'sfHop' : ''}>
        <rect x="-38" y="-36" width="80" height="80" rx="12" fill="#000" opacity="0.25" />
        <rect x="-40" y="-40" width="80" height="80" rx="12" fill="#fffbeb" stroke="#64748b" strokeWidth="2.5" />
        {pic(t, 44 * Math.min(1.15, Math.max(0.8, t.scale)))}
      </g>
    </g>;
  };
  const tubToy = (t, i) => {
    if (!mat[i]) return null;
    const size = 52 * t.scale, x = tubX(i), y = t.floats ? SURF + size * 0.04 : FLOOR - size * 0.42;
    const from = 96 - y, water = SURF - y;
    return <g key={'w' + i} transform={`translate(${x} ${y})`} style={{ pointerEvents: 'none' }}>
      <g className={t.floats ? 'sfFloat' : 'sfSink'} style={{ '--from': from + 'px', '--water': water + 'px' }}>
        <g className={t.floats ? 'sfBobSlow' : ''}>{pic(t, size)}</g>
      </g>
    </g>;
  };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <radialGradient id="sfBall" cx="0.35" cy="0.28" r="0.8"><stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></radialGradient>
          <linearGradient id="sfWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7dd3fc" stopOpacity="0.55" /><stop offset="1" stopColor="#0369a1" stopOpacity="0.75" /></linearGradient>
          <linearGradient id="sfGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.12" stopColor="#fff" stopOpacity="0.05" /><stop offset="0.85" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="0.25" /></linearGradient>
          <linearGradient id="sfShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.3" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <linearGradient id="sfFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c4261" /><stop offset="1" stopColor="#1f2f46" /></linearGradient>
          <style>{`.sfHop{animation:sfH .45s ease-out}@keyframes sfH{40%{transform:translateY(-18px)}}
.sfFloat{animation:sfF 1.4s cubic-bezier(.3,.6,.4,1) both}@keyframes sfF{0%{transform:translateY(var(--from))}30%{transform:translateY(calc(var(--water) + 30px))}55%{transform:translateY(-10px)}75%{transform:translateY(4px)}100%{transform:translateY(0)}}
.sfSink{animation:sfS 1.8s ease-in-out both}@keyframes sfS{0%{transform:translateY(var(--from))}22%{transform:translateY(var(--water))}100%{transform:translateY(0)}}
.sfBobSlow{animation:sfB 2.2s ease-in-out 1.4s infinite}@keyframes sfB{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(5px) rotate(4deg)}}
.sfBob{animation:sfB 2.2s ease-in-out infinite}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="room" ground={300} wall={tiles} window={false}>
        <g style={{ pointerEvents: 'none' }}>
          {Array.from({ length: 10 }, (_, r) => Array.from({ length: 15 }, (_, c) => <rect key={r + '-' + c} x={c * 48 - (r % 2) * 24 + 2} y={r * 30 + 2} width="44" height="26" rx="3" fill="#93c5fd" opacity="0.1" />))}
          {/* the shelf */}
          <rect x="120" y="98" width="440" height="14" rx="4" fill="#000" opacity="0.18" transform="translate(4 6)" />
          <path d="M 120 98 l 10 -8 h 440 l -10 8 Z" fill="#d9a066" /><rect x="120" y="98" width="440" height="14" rx="3" fill="#b5763a" /><rect x="120" y="98" width="440" height="14" rx="3" fill="url(#sfShade)" />
          {[150, 530].map(x => <path key={x} d={`M ${x} 112 v 18 h 14`} fill="none" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />)}
          {/* the mats */}
          {['float', 'sink'].map(k => { const M = MAT[k]; return <g key={k}>
            <Art.Shadow x={M.x + M.w / 2} y={M.y + M.h + 2} w={M.w + 20} />
            <rect id={'mat-' + k} x={M.x} y={M.y} width={M.w} height={M.h} rx="18" fill="#c2410c" />
            <rect x={M.x} y={M.y} width={M.w} height={M.h} rx="18" fill="url(#sfShade)" opacity="0.5" />
            <rect x={M.x + 10} y={M.y + 10} width={M.w - 20} height={M.h - 20} rx="12" fill="none" stroke="#fed7aa" strokeOpacity="0.7" strokeWidth="3" strokeDasharray="10 8" />
            <g transform={`translate(${M.x + M.w / 2} ${M.y + 52})`}>{matIcon(k)}</g>
          </g>; })}
          {/* the tub: back wall and water */}
          <Art.Shadow x={TUB.x + TUB.w / 2} y={TUB.y + TUB.h + 4} w={TUB.w * 1.2} />
          <rect x={TUB.x} y={TUB.y} width={TUB.w} height={TUB.h} rx="14" fill="#e0f2fe" opacity="0.35" stroke="#94a3b8" strokeWidth="3" />
          <rect x={TUB.x + 4} y={SURF} width={TUB.w - 8} height={TUB.y + TUB.h - SURF - 4} rx="10" fill="#7dd3fc" opacity="0.45" />
          <rect x={TUB.x + 6} y={FLOOR + 4} width={TUB.w - 12} height="8" rx="4" fill="#cbd5e1" opacity="0.6" />
        </g>
        <g>{toys.map(tubToy)}</g>
        <g style={{ pointerEvents: 'none' }}>
          {/* the front of the water and the glass */}
          <rect x={TUB.x + 4} y={SURF + 6} width={TUB.w - 8} height={TUB.y + TUB.h - SURF - 10} rx="10" fill="url(#sfWater)" opacity="0.3" />
          <path d={`M ${TUB.x + 4} ${SURF + 2} Q ${TUB.x + 40} ${SURF - 6} ${TUB.x + 76} ${SURF + 2} T ${TUB.x + 148} ${SURF + 2} T ${TUB.x + TUB.w - 4} ${SURF + 2}`} fill="none" stroke="#e0f2fe" strokeWidth="3" />
          <rect x={TUB.x} y={TUB.y} width={TUB.w} height={TUB.h} rx="14" fill="url(#sfGlass)" />
          <rect x={TUB.x - 4} y={TUB.y - 6} width={TUB.w + 8} height="12" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
          <path d={`M ${TUB.x + 16} ${TUB.y + 20} V ${TUB.y + TUB.h - 30}`} stroke="#fff" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" />
        </g>
        <Art.Burst x={splash.x} y={SURF} kind="splash" play={splash.n || null} />
        <Art.Burst x={puff.x} y={puff.y} kind="dust" play={puff.n || null} />
        {toys.map(card)}
        {toys.map(shelfToy)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
