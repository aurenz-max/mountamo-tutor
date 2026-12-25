function Display({ params, lumina }) {
  // Whole children stand in a small scene with blank faces. A row of face stamps waits in the tray. Drag a face onto a child's
  // head to give the child that face; drag it to another child to move it, or off the child to take it away. A stamp
  // never runs out, so two children can wear the same face.
  // params.people: [{ id, shirt, shirtName, skin, x, dir, pose, does, want }] pose: stand | reach | back | slump.
  //   want: the face kinds that fit (the key, for code only; never drawn or reported).
  // params.faces: face kinds in tray order. params.props: [{ pic, name, x, y, size, rot }] or [{ puddle: colour, x, y, size }].
  const FACE = {
    happy: { pic: '😀', art: 'happy', name: 'happy face' },
    sad: { pic: '😢', art: 'sad', name: 'sad face' },
    mad: { pic: '😠', art: 'angry', name: 'mad face' },
    scared: { pic: '😨', art: 'scared', name: 'scared face' },
    surprised: { pic: '😮', art: 'surprised', name: 'surprised face' },
    worried: { pic: '😟', art: 'worried', name: 'worried face' },
  };
  // The stamps all show one child, so only the feeling differs. On a child the feeling is that child's own face, laid over
  // the blank one of a whole drawing. BODY: the drawing for a shirt and pose, its size, where the middle of its chin is, and how
  // large a head is laid on it. HEAD: the size and chin of each child's faces.
  const BODY = {
    'blue-slump': { thing: 'blank-blue', kid: 'girl-medium', w: 122, x: 64, y: 106, k: 0.385 },
    'red-stand': { thing: 'blank-red', kid: 'boy-medium-dark', w: 184, x: 90, y: 110, k: 0.405 },
    'purple-slump': { thing: 'blank-purple', kid: 'boy-light', w: 140, x: 70, y: 110, k: 0.405 },
    'yellow-reach': { thing: 'blank-yellow-reach', kid: 'girl-medium', w: 236, x: 88, y: 104, k: 0.385 },
    'green-back': { thing: 'blank-green-back', kid: 'boy-medium-dark', w: 222, x: 95, y: 113, k: 0.42 },
    'yellow-stand': { thing: 'blank-yellow', kid: 'boy-light', w: 175, x: 88, y: 114, k: 0.425 },
    'blue-stand': { thing: 'blank-dark-blue', kid: 'boy-medium-dark', w: 179, x: 88, y: 104, k: 0.395 },
  };
  const HEAD = {
    'girl-medium': { all: [357, 184, 277], scared: [331, 178, 256, 1.07], surprised: [369, 189, 277], worried: [369, 190, 277] },
    'boy-light': { all: [341, 176, 283], scared: [348, 181, 272, 1.04], surprised: [335, 171, 288], worried: [333, 174, 283] },
    'boy-medium-dark': { all: [344, 173, 277], scared: [347, 177, 253, 1.09], surprised: [343, 171, 277], worried: [343, 174, 277] },
  };
  const bodyOf = p => BODY[p.shirtName + '-' + p.pose] || BODY['blue-stand'];
  // The font size that shows a drawing w wide and 400 high at s times its size. Its foot is then 0.55 of that below y.
  const sizeAt = (w, s) => s / Math.min(1.3 / 400, 1.1 / Math.sqrt(w * 400));
  const people = (Array.isArray(params.people) ? params.people : [
    { id: 'kid', shirt: '#3b82f6', shirtName: 'blue', skin: '#e0ac69', x: 340, dir: 1, pose: 'stand', does: 'standing', want: ['happy'] },
  ]).slice(0, 3);
  const faces = (Array.isArray(params.faces) ? params.faces : ['happy', 'sad']).filter(k => FACE[k]).slice(0, 6);
  const props = Array.isArray(params.props) ? params.props : [];
  const W = 680, H = 470, GROUND = 306, TALL = 290, S = TALL / 400, TRAY_Y = 400;

  const [worn, setWorn] = useState(() => ({}));
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);
  const goalMet = people.every(p => (Array.isArray(p.want) ? p.want : []).includes(worn[p.id]));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      children: people.map(p => 'child in the ' + (p.shirtName || 'plain') + ' shirt, ' + (p.does || 'standing') + ': ' +
        (worn[p.id] ? FACE[worn[p.id]].name : 'no face yet')),
      things: props.map(t => t.name).filter(Boolean),
      faceStamps: faces.map(k => FACE[k].name),
    });
  }, [worn, goalMet]);

  const pointOf = e => svgPoint(svgRef.current, e);
  const grab = (kind, from, e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ kind, from }); };
  const onMove = e => { if (drag && svgRef.current) { const p = pointOf(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); } };
  const headAt = p => ({ x: p.x, y: GROUND - TALL + (bodyOf(p).y - 48) * S });
  const onUp = e => {
    if (!drag || !svgRef.current) return;
    const pt = pointOf(e), d = drag;
    setDrag(null);
    if (d.x === undefined) return;
    const hit = people.find(p => { const h = headAt(p); return Math.hypot(pt.x - h.x, pt.y - h.y) < 70; });
    setWorn(w => {
      const n = { ...w };
      if (d.from !== 'tray') delete n[d.from];
      if (hit) n[hit.id] = d.kind;
      return n;
    });
  };

  const person = p => {
    const b = bodyOf(p), chin = GROUND - TALL + b.y * S, h = headAt(p);
    const bare = !worn[p.id] || (drag && drag.x !== undefined && drag.from === p.id); // the blank head goes once a face is on
    return <g key={p.id}>
      <ellipse cx={p.x + (p.pose === 'reach' ? -10 : p.pose === 'back' ? 24 : 0)} cy={GROUND - 5} rx="56" ry="7" fill="#020617" opacity="0.45" />
      <clipPath id={'below-' + p.id}><rect x={p.x - 220} y={chin - 14 * S} width="440" height={TALL} /></clipPath>
      <g clipPath={bare ? undefined : `url(#below-${p.id})`}>
        <Drawn thing={b.thing} x={p.x - (b.x - b.w / 2) * S} y={GROUND - 0.55 * sizeAt(b.w, S)} textAnchor="middle" dominantBaseline="middle" fontSize={sizeAt(b.w, S)}>🧒</Drawn>
      </g>
      <ellipse id={'head-' + p.id} cx={h.x} cy={h.y} rx="36" ry="42" fill="transparent" stroke={bare ? '#fff' : 'none'} strokeOpacity="0.75" strokeWidth="2.5" strokeDasharray="6 5" />
    </g>;
  };

  // On a child only the head of the drawing shows, so the child keeps their own shirt.
  const onChild = (kind, p) => {
    const b = bodyOf(p), [w, x, y, more] = HEAD[b.kid][kind] || HEAD[b.kid].all, s = b.k * S * (more || 1), chin = GROUND - TALL + b.y * S - headAt(p).y;
    return <g transform={`translate(0 ${chin})`}><g clipPath={kind === 'scared' ? 'url(#head-cut-high)' : 'url(#head-cut)'} transform={`scale(${s})`}>
      <Drawn thing={FACE[kind].art + '-' + b.kid} x={w / 2 - x} y={400 - y - 0.55 * sizeAt(w, 1)} textAnchor="middle" dominantBaseline="middle" fontSize={sizeAt(w, 1)}>{FACE[kind].pic}</Drawn></g></g>;
  };
  const faceAt = (kind, at, key, from, idAttr, opacity = 1, p = null) => (
    <g key={key} id={idAttr} opacity={opacity} transform={`translate(${at.x}, ${at.y})`} style={{ cursor: 'grab', touchAction: 'none' }}
      onPointerDown={e => grab(kind, from, e)} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}>
      {from === 'tray'
        ? <rect x="-44" y="-44" width="88" height="88" rx="14" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
        : <circle r="46" fill="transparent" />}
      {from === 'tray' ? <Drawn y="4" textAnchor="middle" dominantBaseline="middle" lift fontSize="68">{FACE[kind].pic}</Drawn> : onChild(kind, p)}
    </g>
  );

  const trayW = Math.min(104, (W - 60) / Math.max(1, faces.length)), tx0 = (W - faces.length * trayW) / 2;
  const held = drag && drag.x !== undefined;

  return (
    <Panel title="Feeling Faces" caption="Drag a face onto a child. Drag it off to take it away.">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <Art.Scene w={W} h={H} place="meadow" time="day" ground={GROUND - 34} sun={false} clouds={0} life={false} decor={false} />
        {/* In the faces' own pixels, from the middle of the chin. Scared shoulders are drawn hunched up beside the chin. */}
        <clipPath id="head-cut"><path d="M -190 -300 H 190 V -80 H 112 Q 96 -46 60 -18 Q 28 4 0 4 Q -28 4 -60 -18 Q -96 -46 -112 -80 H -190 Z" /></clipPath>
        <clipPath id="head-cut-high"><path d="M -190 -300 H 190 V -88 H 112 Q 100 -46 66 -17 Q 32 4 0 4 Q -32 4 -66 -17 Q -100 -46 -112 -88 H -190 Z" /></clipPath>
        {props.filter(t => t.puddle).map((t, i) => <ellipse key={'pd' + i} cx={t.x} cy={t.y} rx={t.size || 40} ry={(t.size || 40) * 0.32} fill={t.puddle} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" />)}
        {props.filter(t => !t.puddle).map((t, i) => <Drawn key={i} x={t.x} y={t.y} textAnchor="middle" dominantBaseline="middle" lift fontSize={(t.size || 48) * 1.2}
          transform={t.rot ? `rotate(${t.rot} ${t.x} ${t.y})` : undefined}>{t.pic}</Drawn>)}
        {people.map(person)}
        {people.filter(p => worn[p.id]).map(p => {
          return faceAt(worn[p.id], headAt(p), 'on-' + p.id, p.id, 'on-' + p.id, held && drag.from === p.id ? 0 : 1, p);
        })}
        <rect x="16" y={TRAY_Y - 58} width={W - 32} height="116" rx="18" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        {faces.map((k, i) => faceAt(k, { x: tx0 + i * trayW + trayW / 2, y: TRAY_Y }, 'tray-' + k, 'tray', 'face-' + k))}
        {held ? <g style={{ pointerEvents: 'none' }} transform={`translate(${drag.x}, ${drag.y})`}>
          <Drawn y="4" textAnchor="middle" dominantBaseline="middle" fontSize="84">{FACE[drag.kind].pic}</Drawn>
        </g> : null}
      </svg>
    </Panel>
  );
}
