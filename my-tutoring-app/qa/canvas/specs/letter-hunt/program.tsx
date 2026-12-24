function Display({ params, lumina }) {
  // Preschool letter hunt. Toy blocks lie on a playroom rug, each with one lowercase letter on its front. A tapped block
  // hops into the wagon; a tapped block in the wagon hops back to its place on the rug. Right and wrong blocks hop the
  // same way: Check judges whether the wagon holds every block with the named letter and no other.
  // params.target: the lowercase letter to find. params.blocks: [{ ch, color, tilt }] in rug order (at most 5).
  // Tilts stay small (under 20 degrees): a b turned upside down is a q, so a big turn would change the letter.
  const target = String(params.target || 'b');
  const COLORS = ['#ef4444', '#3b82f6', '#f59e0b', '#22c55e', '#a855f7'];
  const blocks = (Array.isArray(params.blocks) && params.blocks.length ? params.blocks : [{ ch: 'b' }, { ch: 'm' }, { ch: 'b' }, { ch: 's' }])
    .slice(0, 5).map((b, i) => ({ ch: String(b.ch || 'a'), color: b.color || COLORS[i % COLORS.length], tilt: Math.max(-20, Math.min(20, Number(b.tilt) || 0)) }));
  const n = blocks.length;
  const [wagon, setWagon] = useState([]); // block indexes in the order they went in
  const [hop, setHop] = useState({});     // block index -> hop count (re-keys the hop animation)

  useEffect(() => {
    const want = blocks.map((b, i) => i).filter(i => blocks[i].ch === target);
    lumina.goal(wagon.length === want.length && want.every(i => wagon.includes(i)));
    lumina.scene({
      lettersOnTheRug: blocks.filter((b, i) => !wagon.includes(i)).map(b => b.ch),
      lettersInTheWagon: wagon.length ? wagon.map(i => blocks[i].ch) : 'none',
    });
  }, [wagon]);

  const tap = i => {
    setHop(h => ({ ...h, [i]: (h[i] || 0) + 1 }));
    setWagon(w => (w.includes(i) ? w.filter(k => k !== i) : [...w, i]));
  };

  const W = 680, H = 470, FLOOR = 150, S = 84;
  const gap = Math.min(128, 600 / n);
  const home = i => ({ x: W / 2 + (i - (n - 1) / 2) * gap, y: 232 + (i % 2 ? 24 : -6) });
  const WX = 120, WW = 440, WY = 356; // wagon body: left, width, rim (blocks in the wagon stand on its floor, drawn over the rim)
  const slot = k => ({ x: WX + WW / 2 + (k - 2) * 86, y: WY - 26 });
  const at = i => { const k = wagon.indexOf(i); return k >= 0 ? slot(k) : home(i); };

  const pic = (name, x, y, size, more) => <Drawn thing={name} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="middle" {...more}>{''}</Drawn>;
  const block = i => {
    const b = blocks[i], p = at(i), inW = wagon.includes(i), h = S / 2, d = 12;
    return <g key={i} id={'block-' + i} onClick={() => tap(i)}
      style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .5s cubic-bezier(.4,1.4,.6,1)' }}>
      <rect x={-h - 6} y={-h - 18} width={S + 24} height={S + 24} fill="transparent" />
      {!inW && <Art.Shadow x={5} y={h + 5} w={S + 20} h={9} />}
      <g key={hop[i] || 0} className={hop[i] ? 'lhHop' : ''}>
        <g transform={`rotate(${b.tilt}) scale(${inW ? 0.86 : 1})`}>
          <path d={`M ${-h} ${-h} l ${d} ${-d} h ${S} l ${-d} ${d} Z`} fill={b.color} /><path d={`M ${-h} ${-h} l ${d} ${-d} h ${S} l ${-d} ${d} Z`} fill="#fff" opacity="0.35" />
          <path d={`M ${h} ${-h} l ${d} ${-d} v ${S} l ${-d} ${d} Z`} fill={b.color} /><path d={`M ${h} ${-h} l ${d} ${-d} v ${S} l ${-d} ${d} Z`} fill="#000" opacity="0.3" />
          <rect x={-h} y={-h} width={S} height={S} rx="6" fill={b.color} /><rect x={-h} y={-h} width={S} height={S} rx="6" fill={Art.fill.shade} stroke={Art.line(b.color)} strokeWidth="2" />
          <rect x={-h + 8} y={-h + 8} width={S - 16} height={S - 16} rx="5" fill="#fffbeb" /><path d={`M ${-h + 9} ${h - 12} V ${-h + 12} Q ${-h + 9} ${-h + 9} ${-h + 12} ${-h + 9} H ${h - 12}`} fill="none" stroke="#1c1917" strokeOpacity="0.28" strokeWidth="3" />
          <text y="4" textAnchor="middle" dominantBaseline="middle" fontSize="58" fontWeight="700" fontFamily="Arial, Helvetica, sans-serif" fill="#1e293b">{b.ch}</text>
        </g>
      </g>
    </g>;
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <style>{`.lhHop{animation:lhHop .5s ease-out}@keyframes lhHop{0%{transform:translateY(0)}40%{transform:translateY(-46px)}100%{transform:translateY(0)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="room" ground={FLOOR} window={{ x: 70, y: 30, w: 104, h: 76 }} life={false}>
        <g style={{ pointerEvents: 'none' }}>
          {/* a picture and a shelf of toys */}{pic('framed-picture', 320, 56, 92)}
          <rect x="462" y="104" width="172" height="14" rx="3" fill="#020617" opacity="0.5" filter={Art.filter.soft} /><rect x="458" y="94" width="176" height="13" rx="3" fill="#a8682f" /><rect x="458" y="94" width="176" height="13" rx="3" fill={Art.fill.shade} />{[486, 604].map(x => <path key={x} d={`M ${x} 107 h 12 l -3 15 h -6 Z`} fill={Art.fill.wood} />)}
          {pic('teddy-bear', 488, 61, 60)}{pic('drum', 546, 66, 50)}{pic('ball', 603, 71, 42)}
          <Art.Rug x={340} y={242} rx={326} ry={72} color="#8b5cf6" />
        </g>
        {/* the wagon: back wall, blocks inside, front */}
        <g id="wagon" style={{ pointerEvents: 'none' }}>
          <ellipse cx={WX + WW / 2} cy={WY + 92} rx={WW * 0.55} ry="13" fill="#020617" opacity="0.55" filter={Art.filter.soft} />
          <path d={`M ${WX - 12} ${WY + 30} Q ${WX - 70} ${WY + 40} ${WX - 96} ${WY - 8}`} fill="none" stroke="#7c8ba3" strokeWidth="7" strokeLinecap="round" />
          <rect x={WX - 112} y={WY - 22} width="34" height="16" rx="8" fill="#94a3b8" /><rect x={WX - 112} y={WY - 22} width="34" height="16" rx="8" fill={Art.fill.shade} />
          <path d={`M ${WX + 8} ${WY} l 10 -12 h ${WW - 16} l -10 12 Z`} fill="#7f1d1d" />
        </g>
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${WX} ${WY} H ${WX + WW} L ${WX + WW - 14} ${WY + 62} H ${WX + 14} Z`} fill="#c81e1e" stroke="#ff6e6e" strokeWidth="2" />
          <path d={`M ${WX} ${WY} H ${WX + WW} L ${WX + WW - 14} ${WY + 62} H ${WX + 14} Z`} fill={Art.fill.shade} />
          <path d={`M ${WX + 22} ${WY + 17} H ${WX + WW - 22} L ${WX + WW - 28} ${WY + 47} H ${WX + 28} Z`} fill="none" stroke="#7f1212" strokeWidth="3" strokeLinejoin="round" /><path d={`M ${WX + 26} ${WY + 21} H ${WX + WW - 120}`} stroke="#fff" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" />
          <rect x={WX - 5} y={WY - 7} width={WW + 10} height="14" rx="7" fill="#e23333" /><rect x={WX - 5} y={WY - 7} width={WW + 10} height="14" rx="7" fill={Art.fill.shade} stroke="#ff8a8a" strokeWidth="1.5" />
          {[WX + 70, WX + WW - 70].map(x => <g key={x}><circle cx={x} cy={WY + 70} r="25" fill="#2a3345" stroke="#64748b" strokeWidth="1.5" /><circle cx={x} cy={WY + 70} r="25" fill={Art.fill.sheen} opacity="0.6" /><circle cx={x} cy={WY + 70} r="15" fill="#f1f5f9" /><circle cx={x} cy={WY + 70} r="15" fill={Art.fill.metal} opacity="0.7" />{[0, 60, 120].map(a => <path key={a} d={`M ${x} ${WY + 57} v 26`} stroke="#475569" strokeWidth="2.5" transform={`rotate(${a} ${x} ${WY + 70})`} />)}<circle cx={x} cy={WY + 70} r="6" fill="#f59e0b" /><circle cx={x} cy={WY + 70} r="6" fill={Art.fill.sheen} /></g>)}
        </g>
        {blocks.map((b, i) => block(i))}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
