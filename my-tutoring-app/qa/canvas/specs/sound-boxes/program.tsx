function Display({ params, lumina }) {
  // Sound boxes (preschool, age 4): listen, keep a sound in mind, and find the one that is the same. A friend has a box
  // that makes a sound when it is touched. Three more boxes stand on the rug and each makes its own. They all look
  // different and none looks like the friend's, so only listening tells. The child puts one on the mat beside the friend;
  // any box stays there, and another one takes its place.
  // params.friend: a Buddy kind. params.boxes: 3 sounds, left to right. params.mine: the friend's sound. Sounds: 'drum' |
  // 'littledrum' | 'tap' | 'bell' | 'shaker' | 'splash' | 'boing' | 'bird' | 'high' | 'middle' | 'low'.
  // params.paint: the colour of the friend's box.
  // It stands in the kit's Art.Scene (a playroom at night); every box that sounds throws notes, whichever it is.
  const W = 680, H = 460, boxes = (Array.isArray(params.boxes) && params.boxes.length ? params.boxes : ['drum', 'bell', 'splash']).slice(0, 3);
  const ids = boxes.map((_, i) => 'box-' + i), svgRef = useRef(null), MAT = { x: 392, y: 132, w: 200, h: 130 };
  const [heard, setHeard] = useState({ n: 0, what: null, log: {} });
  const dnd = useDragDrop({ svgRef, zones: { mat: MAT }, reach: 40, onDrop: (id, z) => { if (z) ids.forEach(o => { if (o !== id) dnd.move(o, null); }); } });
  const SAY = { drum: 'a big drum', littledrum: 'a little drum', tap: 'a tap', bell: 'a bell', shaker: 'a shaker', splash: 'a splash', boing: 'a boing', bird: 'a bird', high: 'a high note', middle: 'a middle note', low: 'a low note' };

  useEffect(() => { const on = dnd.inZone('mat'); lumina.goal(on.length === 1 && boxes[ids.indexOf(on[0])] === params.mine); lumina.scene({ friend: params.friend, heardSoFar: Object.entries(heard.log).map(([k, v]) => `${k}: ${v}`), onTheMat: on.length ? `box ${ids.indexOf(on[0]) + 1}` : 'nothing yet' }); }, [dnd.at, heard]);

  const play = (who, s, name) => { if (s === 'drum') playDrum('big'); else if (s === 'littledrum') playDrum('little'); else if (s === 'tap') playDrum('tap'); else if (s === 'shaker') playDrum('shaker'); else if (s === 'splash' || s === 'boing') playSound(s); else if (s === 'bird') playNote('G5', { voice: 'bird' }); else if (s === 'bell') playNote('C5', { voice: 'bell' }); else playNote({ high: 'G5', middle: 'C5', low: 'C4' }[s], { voice: 'xylophone' }); setHeard(h => ({ n: h.n + 1, what: who, log: { ...h.log, [name]: SAY[s] } })); };
  const C = [['#ef6a5b', '#7f1d1d'], ['#f5c542', '#854d0e'], ['#5bb0ee', '#1e3a8a']], MARK = [<circle key="m" r="15" fill="#fff" opacity="0.85" />, <path key="m" d="M 0 -18 L 18 14 H -18 Z" fill="#fff" opacity="0.85" />, <rect key="m" x="-14" y="-14" width="28" height="28" fill="#fff" opacity="0.85" />];
  const box = ([c, d], mark, who) => <g key={heard.what === who ? heard.n : 'still'} className={heard.what === who ? 'sbHit' : ''}><path d="M -46 -34 L -34 -50 H 58 L 46 -34 Z" fill={c} stroke={Art.line(c)} strokeWidth="4" strokeLinejoin="round" /><path d="M 46 -34 L 58 -50 V 28 L 46 44 Z" fill={d} stroke={Art.line(d)} strokeWidth="4" strokeLinejoin="round" opacity="0.8" /><rect x="-46" y="-34" width="92" height="78" rx="4" fill={c} stroke={Art.line(c)} strokeWidth="4" /><rect x="-46" y="-34" width="92" height="78" rx="4" fill={Art.fill.shade} /><path d="M -46 -34 L -34 -50 H 58 L 46 -34 Z" fill="#fff" opacity="0.25" /><g transform="translate(0 5)">{mark}</g>{heard.what === who && <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"><path d="M -60 -30 q -12 24 0 48 M -74 -40 q -18 34 0 68 M 72 -30 q 12 24 0 48" /></g>}<Art.Burst x={6} y={-56} kind="notes" color="#fde68a" play={heard.what === who ? heard.n : null} /></g>;
  const pink = params.paint || '#c084fc';

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} {...dnd.svg} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs><style>{'.sbHit{animation:sbHit .4s ease-out;transform-box:fill-box;transform-origin:50% 80%}@keyframes sbHit{0%{transform:rotate(-8deg)}35%{transform:rotate(8deg)}70%{transform:rotate(-5deg)}100%{transform:none}}'}</style></defs>
        <Art.Scene w={W} h={H} place="room" time="night" ground={218}>
        <g style={{ pointerEvents: 'none' }}>
          {[[60, 60], [520, 50], [630, 96], [200, 120]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`} fill="#fde68a" opacity="0.7"><ellipse cx="-5" cy="12" rx="8" ry="6" /><path d="M 1 12 V -14 L 14 -9 V -3 L 4 -7 V 12 Z" /></g>)}
          <ellipse cx="340" cy="384" rx="310" ry="62" fill="#4fa08f" /><ellipse cx="340" cy="384" rx="310" ry="62" fill={Art.fill.shade} opacity="0.5" /><ellipse cx="340" cy="384" rx="290" ry="50" fill="none" stroke="#c9ece4" strokeWidth="4" strokeDasharray="14 10" />
          <Buddy kind={params.friend} x={130} y={286} size={1.12} act={heard.what === 'mine' ? 'nod' : null} actKey={heard.n} />
        </g>
        <path {...dnd.zone('mat')} d="M 412 218 H 592 L 620 286 H 384 Z" fill="#f3e3b4" stroke={dnd.hover ? '#fff' : '#a58a3c'} strokeWidth="5" strokeLinejoin="round" style={{ cursor: dnd.picked ? 'pointer' : 'default' }} />
        <path d="M 412 218 H 592 L 620 286 H 384 Z" fill={Art.fill.shade} opacity="0.5" style={{ pointerEvents: 'none' }} /><rect x="384" y="286" width="236" height="8" fill="#a58a3c" style={{ pointerEvents: 'none' }} />
        <g id="friend-box" onClick={() => play('mine', params.mine, `${params.friend}'s box`)} style={{ cursor: 'pointer' }} transform="translate(272 240)"><rect x="-62" y="-62" width="132" height="114" fill="transparent" /><Art.Shadow x={4} y={46} w={120} />{box([pink, '#3f2a63'], <path d="M 0 18 C -30 -2 -14 -22 0 -8 C 14 -22 30 -2 0 18 Z" fill="#fff" opacity="0.9" />, 'mine')}</g>
        {boxes.map((s, i) => { const id = ids[i], it = dnd.item(id), held = dnd.held === id, p = dnd.pos(id, dnd.at[id] ? { x: 498, y: 236 } : { x: W / 2 + (i - 1) * 186, y: 374 }); return <g key={id} {...it} onPointerDown={e => { it.onPointerDown(e); play(id, s, `box ${i + 1}`); }} style={{ ...it.style, transform: `translate(${p.x}px, ${p.y}px)`, transition: dnd.dragging && held ? 'none' : 'transform .25s ease-out' }}><rect x="-62" y="-60" width="130" height="112" fill="transparent" /><Art.Shadow x={4} y={46} w={120} />{box(C[i], MARK[i], id)}</g>; })}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
