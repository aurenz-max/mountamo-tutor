function Display({ params, lumina }) {
  // Dino bedtime (preschool, age 3): sort by size, big and small. A big cave and a small cave, and two or three dinosaurs of
  // two kinds. The child drags each one to a cave. A cave takes any dinosaur, and it can be moved again.
  // params.dinos: 2-3 of { kind: 'long' | 'rex', big: true | false }, left to right. params.bigCave: 'left' | 'right'.
  const W = 680, H = 460, BIG = params.bigCave === 'right' ? 1 : 0, CX = BIG ? [150, 468] : [212, 530];
  const dinos = (Array.isArray(params.dinos) && params.dinos.length ? params.dinos : [{ kind: 'long', big: true }, { kind: 'long', big: false }]).slice(0, 3);
  const [at, setAt] = useState(() => dinos.map(() => -1));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const name = d => `${d.big ? 'big' : 'small'} ${d.kind === 'rex' ? 'T. rex' : 'long-neck'}`;

  useEffect(() => { lumina.goal(dinos.every((d, i) => at[i] >= 0 && (at[i] === BIG) === !!d.big)); const inn = c => dinos.filter((_, i) => at[i] === c).map(name); lumina.scene({ inTheBigCave: inn(BIG), inTheSmallCave: inn(1 - BIG), stillUp: inn(-1) }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const c = p.y > 306 ? -1 : Math.abs(p.x - CX[0]) < Math.abs(p.x - CX[1]) ? 0 : 1; setAt(a => a.map((v, j) => (j === i ? c : v))); };
  const FS = d => (d.big ? 136 : 74);
  const spot = i => { if (at[i] < 0) return { x: W / 2 + (i - (dinos.length - 1) / 2) * 200, y: dinos[i].big ? 380 : 404 }; const same = at.map((v, j) => (v === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i); return { x: CX[at[i]] + (k - (same.length - 1) / 2) * (at[i] === BIG ? 100 : 78), y: dinos[i].big ? 226 : 258 }; };
  const dino = i => { const d = dinos[i], held = drag && drag.i === i, p = held ? drag : spot(i), f = FS(d); return <g key={i} id={'dino-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><rect x={-Math.max(44, f * 0.5)} y={-Math.max(44, f * 0.5)} width={Math.max(88, f)} height={Math.max(88, f)} fill="transparent" /><ellipse cy={f * 0.46} rx={f * 0.42} ry={f * 0.06 + 2} fill="#000" opacity="0.28" /><text textAnchor="middle" dominantBaseline="central" fontSize={f}>{d.kind === 'rex' ? '🦖' : '🦕'}</text></g>; };
  const all = dinos.map((_, i) => i);
  const cave = c => { const s = c === BIG ? 1 : 0.6; return <g key={c} transform={`translate(${CX[c]} 300) scale(${s})`}><ellipse cy="0" rx="196" ry="16" fill="#000" opacity="0.28" /><path d="M -190 0 Q -196 -90 -140 -140 Q -118 -206 -50 -216 Q 10 -250 70 -212 Q 142 -196 152 -126 Q 196 -84 190 0 Z" fill="url(#dbRock)" stroke="#44403c" strokeWidth={4 / s} strokeLinejoin="round" /><path d="M -150 -100 Q -120 -130 -110 -166 M -60 -196 Q -30 -186 0 -206 M 110 -170 Q 112 -140 146 -116" fill="none" stroke="#57534e" strokeWidth="6" strokeLinecap="round" /><path d="M -122 0 Q -126 -164 0 -168 Q 126 -164 122 0 Z" fill="#2b211c" stroke="#44403c" strokeWidth={4 / s} /><path d="M -104 0 Q -60 -22 0 -18 Q 60 -22 104 0 Z" fill="#b98b4b" /><path d="M -40 -2 l -18 -16 M -10 -4 l 8 -18 M 36 -2 l 20 -16 M 70 -4 l -14 -14" stroke="#e3bd78" strokeWidth="5" strokeLinecap="round" /></g>; };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="dbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b3470" /><stop offset="1" stopColor="#e79a7d" /></linearGradient><linearGradient id="dbRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b7aea6" /><stop offset="1" stopColor="#7d736b" /></linearGradient></defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#dbSky)" /><circle cx={BIG ? 70 : 620} cy="54" r="27" fill="#fef3c7" /><circle cx={BIG ? 82 : 632} cy="47" r="23" fill="#453c78" />{[[40, 120], [330, 26], [394, 70], [300, 92], [560, 100], [660, 130], [440, 20]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#fff" />)}
          <path d="M 250 300 L 330 150 Q 344 138 358 150 L 440 300 Z" fill="#6d4f6e" /><path d="M 322 166 L 330 150 Q 344 138 358 150 L 367 166 Q 352 178 344 168 Q 334 180 322 166 Z" fill="#f97316" />
          <path d={`M 0 288 Q 170 276 340 288 T ${W} 284 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#7c9a56" /><path d={`M 0 330 Q 200 314 400 330 T ${W} 326 V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="#93b168" />{[cave(0), cave(1)]}
          {[[24, 446], [246, 452], [436, 450], [656, 444]].map(([x, y]) => <path key={x} d={`M ${x} ${y} Q ${x - 22} ${y - 18} ${x - 28} ${y - 6} M ${x} ${y} Q ${x - 10} ${y - 34} ${x - 18} ${y - 34} M ${x} ${y} Q ${x + 10} ${y - 34} ${x + 18} ${y - 34}`} fill="none" stroke="#3f7d3a" strokeWidth="5" strokeLinecap="round" />)}
        </g>
        {CX.map((x, c) => <rect key={c} id={c === BIG ? 'cave-big' : 'cave-small'} x={x - 8} y="232" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).sort((a, b) => (dinos[b].big ? 1 : 0) - (dinos[a].big ? 1 : 0)).map(dino)}{drag && dino(drag.i)}
      </svg>
    </Panel>
  );
}
