// Mix two (K science). A bowl, a spoon, and jars of dry and wet stuff. The child puts two in the bowl and stirs, and sees what the
// two make together: wet sand that stands up as a castle, dough, chocolate milk, or oil that floats back on top of the water. The new
// stuff can do something neither jar could. Any two that do the job are right, and the bowl can be emptied and tried again.
// params.jars: 3 to 6 keys of STUFF. params.job: 'castle' (it holds its shape) | 'dough' | 'drink' | 'apart' (the two do not stay mixed).
// params.title: the Panel's title. params.say: { pair, choices } asks what two jars do together; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, H = 456, CX = 236, STUFF = { sand: ['sand', 'dry', '#e3b566', '#a9742a'], water: ['water', 'wet', '#38a7e0', '#bae6fd'], soil: ['soil', 'dry', '#6b4427', '#a87a50'], flour: ['flour', 'dry', '#f5efe0', '#d8c9a3'], cocoa: ['cocoa', 'dry', '#5b2e14', '#8c5a34'], milk: ['milk', 'wet', '#f8fafc', '#cbd5e1'], oil: ['oil', 'wet', '#f2c230', '#fde68a'], pebbles: ['pebbles', 'dry', '#8794a8', '#cbd5e1'] };
  const given = (Array.isArray(params.jars) ? params.jars : []).filter(j => STUFF[j]).slice(0, 6), jars = given.length >= 3 ? given : ['sand', 'water', 'flour'], job = ['castle', 'dough', 'drink', 'apart'].includes(params.job) ? params.job : 'castle';
  // what two make together: kind, words, colour
  const make = (a, b) => {
    const has = (x, y) => (a === x && b === y) || (a === y && b === x), wet = [a, b].filter(k => STUFF[k][1] === 'wet'), dry = [a, b].find(k => STUFF[k][1] === 'dry');
    if (has('oil', 'water') || has('oil', 'milk')) return ['apart', 'the oil floated back to the top; they did not stay mixed', STUFF[a === 'oil' ? b : a][2]];
    if (a === 'pebbles' || b === 'pebbles') return wet.length ? ['sunk', 'the pebbles sank to the bottom; they did not mix', STUFF[wet[0]][2]] : ['loose', 'the pebbles and the dry stuff lie loose side by side', STUFF[a === 'pebbles' ? b : a][2]];
    if (wet.length === 2) return ['drink', 'the two went together into one cloudy drink', '#cfe6f2'];
    if (!wet.length) return ['loose', 'it is still dry and loose and falls apart', STUFF[a][2]];
    if (wet[0] === 'oil') return ['paste', 'it is a flat greasy paste that will not stand up or stretch', dry === 'cocoa' ? '#3f2110' : dry === 'flour' ? '#e3cf8a' : '#8a6a2a'];
    if (dry === 'sand' || dry === 'soil') return ['castle', 'it is damp and holds together; it stands up in a shape', dry === 'sand' ? '#b9843a' : '#4a2c17'];
    if (dry === 'flour') return ['dough', 'it turned into soft dough that sticks and stretches', '#ead9b0'];
    return wet[0] === 'milk' ? ['drink', 'the two went together into one brown drink', '#9a6238'] : ['drink', 'the two went together into one thin brown drink', '#7a4a28'];
  };
  const svgRef = useRef(null), [stirred, setStirred] = useState(0);
  const dnd = useDragDrop({ svgRef, zones: { bowl: { x: CX - 130, y: 120, w: 260, h: 170 } }, reach: 40, onDrop: (j, z) => { setStirred(0); if (z) { const inb = dnd.inZone('bowl').filter(o => o !== j); if (inb.length >= 2) dnd.move(inb[0], null); playSound(STUFF[j][1] === 'wet' ? 'splash' : 'pop', { loud: 0.35 }); } } });
  useEffect(() => { if (dnd.lifted) lumina.say(STUFF[dnd.lifted][0]); }, [dnd.lifted]);
  const bowl = dnd.inZone('bowl').filter(j => !(dnd.dragging && dnd.held === j)), out = bowl.length === 2 ? make(bowl[0], bowl[1]) : null, now = bowl.join() + stirred;
  useEffect(() => {
    lumina.goal(!!out && stirred > 0 && (out[0] === job || (job === 'apart' && out[0] === 'sunk')));
    lumina.scene({ inTheBowl: bowl.map(j => STUFF[j][0]), stirred: stirred > 0, ...(stirred && out ? { whatItTurnedInto: out[1] } : {}), jarsOnTheShelf: jars.filter(j => !bowl.includes(j)).map(j => STUFF[j][0]) });
  }, [now]);
  useEffect(() => { const q = params.say; if (!q || !Array.isArray(q.pair) || !Array.isArray(q.choices)) return; const r = make(q.pair[0], q.pair[1])[0]; lumina.answer(['apart', 'sunk', 'loose'].includes(r) ? 'stay apart' : 'mix', Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  const stir = () => { if (bowl.length < 2) return; setStirred(s => s + 1); playSound('whoosh', { loud: 0.3 }); };
  const speck = (x0, y0, w, h, n, c, r = 2) => Array.from({ length: n }, (_, k) => <circle key={k} cx={x0 + (k * 37) % w} cy={y0 + (k * 23) % h} r={r} fill={c} />);
  const inside = () => {
    if (!bowl.length) return null;
    if (!stirred || !out) return <g>{bowl.map((j, i) => <g key={j}><rect x={CX - 120} y={bowl.length === 2 ? 236 - i * 34 : 222} width="240" height={bowl.length === 2 ? 60 : 80} fill={STUFF[j][2]} />{STUFF[j][1] === 'dry' && speck(CX - 110, (bowl.length === 2 ? 240 - i * 34 : 228), 220, 28, 40, STUFF[j][3], j === 'pebbles' ? 8 : 2)}</g>)}</g>;
    const [kind, , c] = out;
    if (kind === 'apart') return <g><rect x={CX - 120} y="228" width="240" height="80" fill={c} /><rect x={CX - 120} y="198" width="240" height="32" fill="#f2c230" /><path d={`M ${CX - 120} 229 H ${CX + 120}`} stroke="#fff7d6" strokeWidth="3" /></g>;
    if (kind === 'sunk') return <g><rect x={CX - 120} y="198" width="240" height="110" fill={c} />{speck(CX - 66, 262, 132, 22, 16, '#8794a8', 10)}</g>;
    return <g><rect x={CX - 120} y="206" width="240" height="100" fill={c} />{kind === 'loose' && speck(CX - 110, 212, 220, 60, 80, STUFF[bowl[1]][3], bowl.includes('pebbles') ? 8 : 2.2)}{kind === 'castle' && speck(CX - 110, 212, 220, 60, 50, '#0000003a', 1.8)}{kind === 'drink' && <path d={`M ${CX - 70} 230 q 70 -20 140 0 M ${CX - 40} 248 q 40 12 84 -2`} stroke="#fff" strokeOpacity="0.35" strokeWidth="4" fill="none" strokeLinecap="round" />}</g>;
  };
  // the plate: what the new stuff can do once it is tipped out
  const plate = () => { const X = 548, Y = 270; if (!stirred || !out) return null; const [kind, , c] = out;
    if (kind === 'castle') return <g><path d={`M ${X - 52} ${Y} V ${Y - 62} h 14 v 12 h 14 v -12 h 14 v 12 h 20 v -12 h 14 v 12 h 14 v -12 h 14 V ${Y} Z`} fill={c} stroke="#f7dca6" strokeWidth="2" /><path d={`M ${X - 11} ${Y} v -20 q 11 -14 22 0 v 20 Z`} fill="#0f172a" opacity="0.6" /><path d={`M ${X} ${Y - 62} v -30 l 24 9 l -24 9`} fill="#ef4444" stroke="#fecaca" strokeWidth="2" /></g>;
    if (kind === 'dough') return <g><path d={`M ${X - 56} ${Y} q -8 -52 40 -58 q 60 -10 72 26 q 10 30 -10 32 Z`} fill={c} stroke="#fff6dc" strokeWidth="2.5" /><path d={`M ${X - 26} ${Y - 40} q 14 -10 30 -4 M ${X + 6} ${Y - 22} q 14 -6 24 2`} stroke="#c9b27c" strokeWidth="3.5" fill="none" strokeLinecap="round" /></g>;
    if (kind === 'paste') return <g><path d={`M ${X - 74} ${Y + 2} Q ${X - 40} ${Y - 18} ${X} ${Y - 14} T ${X + 74} ${Y + 2} Z`} fill={c} stroke="#fde68a" strokeOpacity="0.6" strokeWidth="2" /></g>;
    if (kind === 'loose') return <g><path d={`M ${X - 68} ${Y} Q ${X} ${Y - 40} ${X + 68} ${Y} Z`} fill={c} />{speck(X - 40, Y - 14, 80, 12, 24, STUFF[bowl[1]][3], bowl.includes('pebbles') ? 6 : 2)}{[[-78, -4], [76, -3], [-88, 2], [90, 3]].map(([a, b]) => <circle key={a} cx={X + a} cy={Y + b} r="3" fill={c} />)}</g>;
    return <g><path d={`M ${X - 34} ${Y - 78} h 68 l -7 78 h -54 Z`} fill="#dbeafe" fillOpacity="0.2" stroke="#e0f2fe" strokeWidth="3" /><path d={`M ${X - 32} ${Y - 62} h 64 l -5 60 h -54 Z`} fill={c} />{kind === 'apart' && <path d={`M ${X - 32} ${Y - 62} h 64 l -2 20 h -60 Z`} fill="#f2c230" />}{kind === 'sunk' && speck(X - 20, Y - 12, 40, 6, 6, '#8794a8', 7)}</g>; };
  const gap = Math.min(116, (W - 30) / jars.length);
  const jar = (j, i) => { const held = dnd.held === j, home = { x: W / 2 + (i - (jars.length - 1) / 2) * gap, y: 396 }, q = dnd.pos(j, home), inb = bowl.includes(j);
    return <g key={j} {...dnd.item(j)} aria-label={STUFF[j][0]} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${q.x}px, ${q.y}px)` }} opacity={inb && !held ? 0.35 : 1}><rect x="-42" y="-44" width="84" height="90" rx="14" fill="#fff" fillOpacity={held ? 0.16 : 0.001} stroke="#fff" strokeOpacity={held ? 0.9 : 0} strokeWidth="2.5" />
      <g style={{ pointerEvents: 'none' }}><path d="M -27 -34 H 27 V -28 Q 32 -26 32 -18 V 14 Q 32 22 24 22 H -24 Q -32 22 -32 14 V -18 Q -32 -26 -27 -28 Z" fill="#dbeafe" fillOpacity="0.2" stroke="#dbeafe" strokeWidth="2.5" /><rect x="-29" y="-16" width="58" height="36" rx="5" fill={STUFF[j][2]} />{STUFF[j][1] === 'dry' ? speck(-22, -10, 44, 26, 16, STUFF[j][3], j === 'pebbles' ? 5 : 1.8) : <path d="M -29 -15 q 14 -7 29 0 t 29 0" stroke={STUFF[j][3]} strokeWidth="3" fill="none" />}<text y="41" fontSize="16" fontWeight="700" textAnchor="middle" fill="#e2e8f0">{STUFF[j][0]}</text></g></g>; };
  return (
    <Panel title={params.title || 'Mix Two'} caption="Drag two jars to the bowl. Tap the spoon to stir. Tap a jar to hear its name.">
      <svg ref={svgRef} {...dnd.svg} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <style>{`@keyframes mtStir{0%,100%{transform:translate(0,0) rotate(0)}25%{transform:translate(-44px,34px) rotate(-14deg)}60%{transform:translate(26px,40px) rotate(12deg)}}`}</style>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><clipPath id="mtRoom"><rect x="8" y="8" width={W - 16} height="322" rx="16" /></clipPath>
        <g clipPath="url(#mtRoom)" style={{ pointerEvents: 'none' }}><rect width={W} height="330" fill="#3b5f8a" /><rect width={W} height="330" fill={Art.fill.shade} opacity="0.45" /><rect y="262" width={W} height="70" fill="#8a5226" /><path d={`M 0 262 H ${W}`} stroke="#f0b574" strokeWidth="4" /><ellipse cx="548" cy="274" rx="96" ry="13" fill="#e2e8f0" stroke="#fff" strokeWidth="2" /></g>
        <ellipse cx={CX} cy="304" rx="92" ry="10" fill="#0f172a" opacity="0.4" /><clipPath id="mtBowl"><path d={`M ${CX - 118} 168 H ${CX + 118} Q ${CX + 112} 296 ${CX + 40} 300 H ${CX - 40} Q ${CX - 112} 296 ${CX - 118} 168 Z`} /></clipPath>
        <path d={`M ${CX - 124} 164 H ${CX + 124} Q ${CX + 118} 300 ${CX + 42} 306 H ${CX - 42} Q ${CX - 118} 300 ${CX - 124} 164 Z`} fill="#dbeafe" fillOpacity="0.16" stroke={dnd.hover === 'bowl' ? '#fff' : '#dbeafe'} strokeWidth={dnd.hover === 'bowl' ? 6 : 4} strokeLinejoin="round" /><g clipPath="url(#mtBowl)" style={{ pointerEvents: 'none' }}>{inside()}</g>
        <rect {...dnd.zone('bowl')} x={CX - 130} y="120" width="260" height="186" fill="transparent" /><g key={'p' + stirred} style={{ pointerEvents: 'none' }}>{plate()}</g>
        <g id="stir" role="button" aria-label="stir" onClick={stir} opacity={bowl.length === 2 ? 1 : 0.4} style={{ cursor: 'pointer' }}><rect x="384" y="24" width="96" height="96" rx="18" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="3" /><g style={{ pointerEvents: 'none' }}><Drawn thing="spoon" x={432} y={66} fontSize="56" textAnchor="middle" dominantBaseline="middle">⬜</Drawn><path d="M 402 96 a 32 12 0 0 0 60 0 m -10 0 l 11 -3 l 1 11" stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" /></g></g>
        {stirred > 0 && <g key={'s' + stirred} style={{ pointerEvents: 'none', animation: 'mtStir .5s ease-in-out 2 both', transformOrigin: `${CX}px 150px`, opacity: 0.95 }}><g transform={`rotate(-34 ${CX + 40} 150)`}><Drawn thing="spoon" x={CX + 40} y={142} fontSize="120" textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g></g>}
        <rect x="8" y="340" width={W - 16} height="108" rx="16" fill="#22365e" stroke="#8fb4e8" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        {jars.map((j, i) => (dnd.held === j ? null : jar(j, i)))}{jars.map((j, i) => (dnd.held === j ? jar(j, i) : null))}
      </svg>
    </Panel>
  );
}
