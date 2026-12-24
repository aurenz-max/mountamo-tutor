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

  const block = i => {
    const b = blocks[i], p = at(i), inW = wagon.includes(i), h = S / 2, d = 12;
    return <g key={i} id={'block-' + i} onClick={() => tap(i)}
      style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform .5s cubic-bezier(.4,1.4,.6,1)' }}>
      <rect x={-h - 6} y={-h - 18} width={S + 24} height={S + 24} fill="transparent" />
      {!inW && <ellipse cx="6" cy={h + 6} rx={h + 10} ry="9" fill="#000" opacity="0.3" />}
      <g key={hop[i] || 0} className={hop[i] ? 'lhHop' : ''}>
        <g transform={`rotate(${b.tilt}) scale(${inW ? 0.86 : 1})`}>
          <path d={`M ${-h} ${-h} l ${d} ${-d} h ${S} l ${-d} ${d} Z`} fill={b.color} /><path d={`M ${-h} ${-h} l ${d} ${-d} h ${S} l ${-d} ${d} Z`} fill="#fff" opacity="0.35" />
          <path d={`M ${h} ${-h} l ${d} ${-d} v ${S} l ${-d} ${d} Z`} fill={b.color} /><path d={`M ${h} ${-h} l ${d} ${-d} v ${S} l ${-d} ${d} Z`} fill="#000" opacity="0.3" />
          <rect x={-h} y={-h} width={S} height={S} rx="6" fill={b.color} /><rect x={-h} y={-h} width={S} height={S} rx="6" fill="url(#lhShade)" stroke="#1c1917" strokeOpacity="0.45" strokeWidth="2" />
          <rect x={-h + 8} y={-h + 8} width={S - 16} height={S - 16} rx="5" fill="#fffbeb" stroke="#cbd5e1" strokeOpacity="0.25" />
          <text y="4" textAnchor="middle" dominantBaseline="middle" fontSize="58" fontWeight="700" fontFamily="Arial, Helvetica, sans-serif" fill="#1e293b">{b.ch}</text>
        </g>
      </g>
    </g>;
  };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="lhShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.4" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></linearGradient>
          <linearGradient id="lhWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#865227" /><stop offset="1" stopColor="#865227" /></linearGradient>
          <linearGradient id="lhFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4f331b" /><stop offset="1" stopColor="#3a2411" /></linearGradient>
          <style>{`.lhHop{animation:lhHop .5s ease-out}@keyframes lhHop{0%{transform:translateY(0)}40%{transform:translateY(-46px)}100%{transform:translateY(0)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#lhWall)" />
          {Array.from({ length: 11 }, (_, i) => <rect key={i} x={i * 64 + 14} width="30" height={FLOOR - 14} fill="#f5c98a" opacity="0.07" />)}
          {/* a shelf with a few toys */}
          <g transform="translate(470 92)"><rect x="4" y="10" width="160" height="12" rx="2" fill="#000" opacity="0.16" /><rect width="152" height="12" rx="2" fill="#b5763a" />
            <circle cx="30" cy="-18" r="18" fill="#f472b6" /><circle cx="30" cy="-18" r="18" fill="url(#lhShade)" />
            <path d="M 70 0 l 14 -36 l 14 36 Z" fill="#38bdf8" /><path d="M 70 0 l 14 -36 l 14 36 Z" fill="url(#lhShade)" />
            <rect x="112" y="-28" width="28" height="28" rx="4" fill="#facc15" /><rect x="112" y="-28" width="28" height="28" rx="4" fill="url(#lhShade)" /></g>
          <g transform="translate(60 30)"><rect width="120" height="90" rx="6" fill="#fff" /><rect x="8" y="8" width="104" height="74" fill="#7dd3fc" /><circle cx="88" cy="28" r="11" fill="#fde047" /><path d="M 8 82 V 64 Q 40 48 70 64 T 112 60 V 82 Z" fill="#65a30d" /></g>
          <rect y={FLOOR - 12} width={W} height="12" fill="#394c6f" />
          <path d={`M 0 ${FLOOR} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#lhFloor)" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 85} ${FLOOR} L ${(i - 4) * 150 + 340} ${H}`} stroke="#6b3f1a" strokeOpacity="0.4" strokeWidth="2" />)}
          {/* the rug */}
          <ellipse cx="340" cy="246" rx="330" ry="74" fill="#000" opacity="0.15" /><ellipse cx="340" cy="242" rx="326" ry="72" fill="#2b174e" stroke="#7c3aed" strokeWidth="2.5" />
          <ellipse cx="340" cy="242" rx="294" ry="60" fill="none" stroke="#ddd6fe" strokeWidth="6" /><ellipse cx="340" cy="242" rx="250" ry="46" fill="#2d1a59" stroke="#8b5cf6" strokeWidth="2.5" />
        </g>
        {/* the wagon: back wall, blocks inside, front */}
        <g id="wagon" style={{ pointerEvents: 'none' }}>
          <ellipse cx={WX + WW / 2} cy={WY + 92} rx={WW * 0.55} ry="12" fill="#000" opacity="0.3" />
          <path d={`M ${WX - 12} ${WY + 30} Q ${WX - 70} ${WY + 40} ${WX - 96} ${WY - 8}`} fill="none" stroke="#1f2937" strokeWidth="7" strokeLinecap="round" />
          <rect x={WX - 112} y={WY - 22} width="34" height="16" rx="8" fill="#1f2937" />
          <path d={`M ${WX + 8} ${WY} l 10 -12 h ${WW - 16} l -10 12 Z`} fill="#7f1d1d" />
        </g>
        <g style={{ pointerEvents: 'none' }}>
          <path d={`M ${WX} ${WY} H ${WX + WW} L ${WX + WW - 14} ${WY + 62} H ${WX + 14} Z`} fill="#dc2626" stroke="#ff6e6e" strokeWidth="2.5" />
          <path d={`M ${WX} ${WY} H ${WX + WW} L ${WX + WW - 14} ${WY + 62} H ${WX + 14} Z`} fill="url(#lhShade)" />
          <rect x={WX - 4} y={WY - 6} width={WW + 8} height="12" rx="5" fill="#ef4444" stroke="#ff6e6e" strokeWidth="2" />
          {[WX + 70, WX + WW - 70].map(x => <g key={x}><circle cx={x} cy={WY + 70} r="24" fill="#1f2937" /><circle cx={x} cy={WY + 70} r="12" fill="#e2e8f0" /><circle cx={x} cy={WY + 70} r="5" fill="#f59e0b" /><path d={`M ${x - 18} ${WY + 58} A 20 20 0 0 1 ${x + 4} ${WY + 50}`} fill="none" stroke="#9ca3af" strokeWidth="2.5" /></g>)}
        </g>
        {blocks.map((b, i) => block(i))}
      </svg>
    </Panel>
  );
}
