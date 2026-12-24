function Display({ params, lumina }) {
  // Shape box (preschool, age 3). A wooden box with three holes in its sloping lid: round, square and three-cornered. The
  // child drags a block to a hole. A block that fits drops in; one that does not sits on the hole, rocks, and slides back
  // to the mat, as a real one does. The first hole tried is the first try, so trying every hole is not knowing the shape.
  // The box stands on a rug on the floor of the kit's Art.Scene bedroom; every block put on a hole, fitting or not,
  // lands in the same puff (Art.Burst).
  // params.blocks: [{ shape: 'circle' | 'square' | 'triangle', colour, turn }] (1-2); turn: degrees it lies turned on the
  // mat (it straightens as it is picked up). params.holes: the three shapes, left to right.
  const W = 680, H = 450;
  const NAMES = { circle: 'round', square: 'square', triangle: 'triangle' };
  const COL = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e', purple: '#a855f7' };
  const blocks = (Array.isArray(params.blocks) && params.blocks.length ? params.blocks : [{ shape: 'circle', colour: 'red' }]).slice(0, 2);
  const holes = (Array.isArray(params.holes) && params.holes.length === 3 ? params.holes : ['square', 'circle', 'triangle']);
  const HX = i => 170 + i * 170, HY = 150;
  const home = i => ({ x: W / 2 + (i - (blocks.length - 1) / 2) * 190, y: 376 });
  const [inside, setInside] = useState([]);
  const [stuck, setStuck] = useState(null); // { i, hole } rocking on a hole it does not fit
  const [falling, setFalling] = useState(null);
  const [drag, setDrag] = useState(null);
  const [puff, setPuff] = useState(null); // { hole, n } the hole a block was last put on
  const missed = useRef(false), timers = useRef([]);
  const svgRef = useRef(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    lumina.goal(inside.length === blocks.length);
    lumina.scene({ blocksOnTheMat: blocks.filter((b, i) => !inside.includes(i)).map(b => `${b.colour || 'red'} ${NAMES[b.shape]}`), blocksInTheBox: inside.length, holes: holes.map(h => NAMES[h]), rockingOnAHole: !!stuck });
  }, [inside, stuck]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (i, e) => { if (drag || stuck || falling) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ i, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), i = drag.i;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12 || p.y > 252) return;
    const h = [0, 1, 2].reduce((a, k) => (Math.abs(p.x - HX(k)) < Math.abs(p.x - HX(a)) ? k : a), 0);
    if (Math.abs(p.x - HX(h)) > 90) return;
    setPuff(f => ({ hole: h, n: (f ? f.n : 0) + 1 }));
    if (holes[h] === blocks[i].shape) {
      setFalling({ i, hole: h });
      timers.current.push(setTimeout(() => { setFalling(null); setInside(s => [...s, i]); }, 380));
    } else {
      if (!missed.current) { missed.current = true; lumina.event('wrong-try', `the ${NAMES[blocks[i].shape]} block on the ${NAMES[holes[h]]} hole`); }
      setStuck({ i, hole: h });
      timers.current.push(setTimeout(() => setStuck(null), 1000));
    }
  };

  const path = (shape, r) => shape === 'circle' ? `M 0 ${-r} A ${r} ${r} 0 1 1 0 ${r} A ${r} ${r} 0 1 1 0 ${-r} Z` : shape === 'square' ? `M ${-r * 0.88} ${-r * 0.88} H ${r * 0.88} V ${r * 0.88} H ${-r * 0.88} Z` : `M 0 ${-r * 1.08} L ${r * 1.12} ${r * 0.86} H ${-r * 1.12} Z`;
  const block = i => {
    const b = blocks[i], held = drag && drag.i === i, fall = falling && falling.i === i, rock = stuck && stuck.i === i;
    const p = held ? drag : fall ? { x: HX(falling.hole), y: HY } : rock ? { x: HX(stuck.hole), y: HY - 14 } : home(i), c = COL[b.colour] || COL.red, s = fall ? 0.2 : held ? 1.06 : 1;
    const turn = held || fall || rock ? 0 : Number(b.turn) || 0;
    return <g key={i} id={'block-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${s})`, opacity: fall ? 0.5 : 1, transition: held ? 'none' : 'transform .35s ease-in, opacity .35s' }}>
      <circle r="60" fill="transparent" />
      <g className={rock ? 'shRock' : ''}><g style={{ transform: `rotate(${turn}deg)`, transition: 'transform .25s' }}>
        {!held && !fall && !rock && <Art.Shadow x={4} y={54} w={110} />}<path d={path(b.shape, 48)} fill="#000" opacity="0.3" transform="translate(7 9)" /><path d={path(b.shape, 48)} fill={c} transform="translate(6 -6)" /><path d={path(b.shape, 48)} fill="#000" opacity="0.3" transform="translate(6 -6)" />
        <path d={path(b.shape, 48)} fill={c} stroke={Art.line(c)} strokeOpacity="0.5" strokeWidth="2.5" strokeLinejoin="round" /><path d={path(b.shape, 48)} fill="url(#shShade)" /><path d={path(b.shape, 34)} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="4" strokeLinejoin="round" />
      </g></g>
    </g>;
  };
  const shown = blocks.map((_, i) => i).filter(i => !inside.includes(i)).sort((a, b) => (drag && drag.i === a ? 1 : 0) - (drag && drag.i === b ? 1 : 0));

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="shShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
          <linearGradient id="shLid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#824f26" /><stop offset="1" stopColor="#673f1e" /></linearGradient>
          <style>{`.shRock{animation:shRock .9s ease-in-out}@keyframes shRock{0%{transform:rotate(0)}20%{transform:rotate(14deg)}40%{transform:rotate(-12deg)}60%{transform:rotate(9deg)}80%{transform:rotate(-5deg)}100%{transform:rotate(0)}}`}</style>
        </defs>
        <Art.Scene w={W} h={H} place="bedroom" time="day" ground={120} window={false}>
        <g style={{ pointerEvents: 'none' }}>
          <Art.Rug x={340} y={312} rx={350} ry={140} color="#7cc4ad" />
          {/* the box: shadow, lid, front, side planks */}
          <Art.Shadow x={346} y={294} w={640} />
          <path d="M 84 64 H 596 L 640 236 H 40 Z" fill="url(#shLid)" stroke="#78350f" strokeWidth="3" strokeLinejoin="round" />
          {[0.25, 0.5, 0.75].map(t => <path key={t} d={`M ${84 - 44 * t} ${64 + 172 * t} H ${596 + 44 * t}`} stroke="#a86a2c" strokeOpacity="0.35" strokeWidth="2" />)}
          <rect x="40" y="236" width="600" height="54" rx="4" fill="#b5763a" stroke="#ffb56e" strokeWidth="3" /><rect x="40" y="236" width="600" height="54" rx="4" fill={Art.fill.wood} opacity="0.45" /><rect x="40" y="236" width="600" height="54" rx="4" fill="url(#shShade)" />
          {[60, 620].map(x => <circle key={x} cx={x} cy="262" r="5" fill="#fcd34d" />)}
          <Art.Shadow x={340} y={436} w={540} /><ellipse cx="340" cy="378" rx="268" ry="58" fill="#3b2f52" /><ellipse cx="340" cy="378" rx="246" ry="48" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="12 9" />
        </g>
        {holes.map((h, i) => <g key={i} id={'hole-' + h} style={{ pointerEvents: 'none' }} transform={`translate(${HX(i)} ${HY})`}>
          <path d={path(h, 60)} fill="#a86a2c" /><path d={path(h, 54)} fill="#2a1506" /><path d={path(h, 54)} fill="none" stroke="#5b3410" strokeWidth="4" strokeLinejoin="round" />
        </g>)}
        {puff && <Art.Burst x={HX(puff.hole)} y={HY + 40} kind="dust" play={puff.n} />}
        {shown.map(block)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
