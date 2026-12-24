function Display({ params, lumina }) {
  // Dino bedtime (preschool, age 3): sort by size, big and small. A big cave and a small cave, and two or three dinosaurs of
  // two kinds. The child drags each one to a cave. A cave takes any dinosaur, and it can be moved again.
  // params.dinos: 2-3 of { kind: 'long' | 'rex', big: true | false }, left to right. params.bigCave: 'left' | 'right'.
  // It stands in the kit's Art.Scene (a meadow at dusk); a dinosaur put down squashes and lands in a puff of dust.
  const W = 680, H = 460, BIG = params.bigCave === 'right' ? 1 : 0, CX = BIG ? [150, 468] : [212, 530];
  const dinos = (Array.isArray(params.dinos) && params.dinos.length ? params.dinos : [{ kind: 'long', big: true }, { kind: 'long', big: false }]).slice(0, 3);
  const [at, setAt] = useState(() => dinos.map(() => -1));
  const [drag, setDrag] = useState(null);
  const [land, setLand] = useState(null); // { n, i }: the last dinosaur put down, for the juice
  const svgRef = useRef(null);
  const name = d => `${d.big ? 'big' : 'small'} ${d.kind === 'rex' ? 'T. rex' : 'long-neck'}`;

  useEffect(() => { lumina.goal(dinos.every((d, i) => at[i] >= 0 && (at[i] === BIG) === !!d.big)); const inn = c => dinos.filter((_, i) => at[i] === c).map(name); lumina.scene({ inTheBigCave: inn(BIG), inTheSmallCave: inn(1 - BIG), stillUp: inn(-1) }); }, [at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e), i = drag.i; setDrag(null); if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) return; const c = p.y > 306 ? -1 : Math.abs(p.x - CX[0]) < Math.abs(p.x - CX[1]) ? 0 : 1; setAt(a => a.map((v, j) => (j === i ? c : v))); setLand(l => ({ n: (l ? l.n : 0) + 1, i })); };
  const FS = d => (d.big ? 136 : 74);
  const spot = i => { if (at[i] < 0) return { x: W / 2 + (i - (dinos.length - 1) / 2) * 200, y: dinos[i].big ? 380 : 404 }; const same = at.map((v, j) => (v === at[i] ? j : -1)).filter(j => j >= 0), k = same.indexOf(i); return { x: CX[at[i]] + (k - (same.length - 1) / 2) * (at[i] === BIG ? 100 : 78), y: dinos[i].big ? 226 : 258 }; };
  const dino = i => { const d = dinos[i], held = drag && drag.i === i, p = held ? drag : spot(i), f = FS(d); return <g key={i} id={'dino-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px)`, transition: held ? 'none' : 'transform .35s ease-out' }}><rect x={-Math.max(44, f * 0.5)} y={-Math.max(44, f * 0.5)} width={Math.max(88, f)} height={Math.max(88, f)} fill="transparent" /><Art.Shadow x={0} y={f * 0.46} w={f * 0.84} h={f * 0.06 + 2} /><Art.Bounce play={land && land.i === i ? land.n : 0} kind="squash"><Drawn textAnchor="middle" dominantBaseline="central" fontSize={f * 1.06}>{d.kind === 'rex' ? '🦖' : '🦕'}</Drawn></Art.Bounce></g>; };
  const all = dinos.map((_, i) => i);
  const cave = c => { const s = c === BIG ? 1 : 0.6; return <g key={c} transform={`translate(${CX[c]} 300) scale(${s})`}><Art.Shadow x={0} y={0} w={400} h={16} /><path d="M -190 0 Q -196 -90 -140 -140 Q -118 -206 -50 -216 Q 10 -250 70 -212 Q 142 -196 152 -126 Q 196 -84 190 0 Z" fill="url(#dbRock)" stroke="#c9d3ee" strokeWidth={2.6 / s} strokeLinejoin="round" /><path d="M -190 0 Q -196 -90 -140 -140 Q -118 -206 -50 -216 Q 10 -250 70 -212 Q 142 -196 152 -126 Q 196 -84 190 0 Z" fill={Art.fill.shade} /><path d="M -150 -100 Q -120 -130 -110 -166 M -60 -196 Q -30 -186 0 -206 M 110 -170 Q 112 -140 146 -116" fill="none" stroke="#2b3352" strokeWidth="6" strokeLinecap="round" /><path d="M -146 -96 Q -116 -126 -106 -162 M -60 -190 Q -30 -180 0 -200 M 114 -166 Q 116 -138 150 -112" fill="none" stroke="#c9d3ee" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" /><path d="M -122 0 Q -126 -164 0 -168 Q 126 -164 122 0 Z" fill="#161327" stroke="#8d99c2" strokeWidth={2.4 / s} /><path d="M -104 0 Q -60 -22 0 -18 Q 60 -22 104 0 Z" fill="#a87636" stroke="#ffd58a" strokeWidth="2.5" /><path d="M -40 -2 l -18 -16 M -10 -4 l 8 -18 M 36 -2 l 20 -16 M 70 -4 l -14 -14" stroke="#e3bd78" strokeWidth="5" strokeLinecap="round" /></g>; };

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><linearGradient id="dbRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#76809f" /><stop offset="1" stopColor="#434b6b" /></linearGradient></defs>
        <Art.Scene w={W} h={H} place="meadow" time="dusk" ground={290} sun={{ x: BIG ? 70 : 620, y: 64 }} clouds={1} decor={false} front>
        <g style={{ pointerEvents: 'none' }}>
          <path d="M 250 300 L 330 150 Q 344 138 358 150 L 440 300 Z" fill="#6d4f6e" /><path d="M 322 166 L 330 150 Q 344 138 358 150 L 367 166 Q 352 178 344 168 Q 334 180 322 166 Z" fill="#f97316" />
          {[cave(0), cave(1)]}
        </g>
        {CX.map((x, c) => <rect key={c} id={c === BIG ? 'cave-big' : 'cave-small'} x={x - 8} y="232" width="16" height="16" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: 'none' }} />)}
        {all.filter(i => !drag || drag.i !== i).sort((a, b) => (dinos[b].big ? 1 : 0) - (dinos[a].big ? 1 : 0)).map(dino)}{drag && dino(drag.i)}
        {land && (() => { const d = dinos[land.i], p = spot(land.i); return <Art.Burst x={p.x} y={p.y + FS(d) * 0.4} kind="dust" play={land.n} />; })()}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
