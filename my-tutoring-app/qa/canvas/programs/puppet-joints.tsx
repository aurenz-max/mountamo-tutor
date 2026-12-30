// Puppet joints (K science). A puppet seen from the side, with a round button at each joint: neck, shoulder, elbow, hip and knee.
// Tap a joint and the body bends there; tap again and it goes straight. The child bends the joint that is named, copies a pose from
// a card, or works out which joints a job needs (sit on the box, kick the ball). Only joints move: the bones between stay straight.
// params.pose: the joints that end up bent, keys of JOINTS. params.start: the joints already bent. params.card: true shows the pose to copy.
// params.job: 'sit' | 'kick' | 'drink' | null draws what the pose is for. params.title: the Panel's title.
// params.say: { choices } joint names, the one the pose needs; params.wrong: [{ says, because }].
function Display({ params, lumina }) {
  const W = 680, H = 452, JOINTS = { neck: 'neck', shoulder: 'shoulder', elbow: 'elbow', hip: 'hip', knee: 'knee' }, KEYS = Object.keys(JOINTS), only = a => (Array.isArray(a) ? a : []).filter(k => JOINTS[k]);
  const pose = only(params.pose).length || Array.isArray(params.pose) ? only(params.pose) : ['elbow'], card = params.card === true, job = params.job || null;
  const [bent, setBent] = useState(() => only(params.start)), now = [...bent].sort().join();
  useEffect(() => { lumina.goal(now === [...pose].sort().join()); lumina.scene({ joints: KEYS.map(k => `the ${k} is ${bent.includes(k) ? 'bent' : 'straight'}`), ...(card ? { theCardShows: 'a puppet in a pose to copy' } : {}), ...(job ? { besideThePuppet: { sit: 'a box to sit on', kick: 'a ball by its foot', drink: 'a cup in its hand' }[job] } : {}) }); }, [now]);
  useEffect(() => { const q = params.say; if (q && Array.isArray(q.choices)) { const right = pose.find(k => q.choices.includes(k)); if (right) lumina.answer(right, Array.isArray(params.wrong) ? params.wrong : [], q.choices); } }, []);
  const rad = d => d * Math.PI / 180, to = (p, deg, l) => ({ x: p.x + Math.sin(rad(deg)) * l, y: p.y + Math.cos(rad(deg)) * l });
  // where every point is: angles from straight down, forward is to the right
  const body = b => { const on = k => b.includes(k), sit = on('hip'), hip = { x: 0, y: 0 }, sh = { x: 0, y: -94 }, up = on('shoulder') ? 88 : 24, fore = up + (on('elbow') ? 132 : 0), el = to(sh, up, 60), ha = to(el, fore, 56), th = sit ? 86 : 0, kn = to(hip, th, 74), an = to(kn, th - (on('knee') ? 88 : 0), 72), nk = { x: 0, y: -130 }, tilt = on('neck') ? 34 : 0; return { hip, sh, el, ha, kn, an, nk, tilt, sit }; };
  const limb = (a, b, w, c) => <g><path d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} stroke="#fef3c7" strokeWidth={w + 5} strokeLinecap="round" /><path d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} stroke={c} strokeWidth={w} strokeLinecap="round" /></g>;
  const puppet = (b, live) => { const p = body(b), far = { x: 0, y: 74 }; return <g>
    {limb(p.hip, p.sit ? p.kn : far, 24, '#1e3a8a')}{limb(p.sit ? p.kn : far, p.sit ? p.an : { x: 0, y: 146 }, 20, '#1e3a8a')}{!p.sit && <path d="M -10 154 h 40 q 2 -16 -16 -18 h -24 Z" fill="#b91c1c" />}
    {limb(p.hip, p.kn, 26, '#2563eb')}{limb(p.kn, p.an, 22, '#2563eb')}<path d={`M ${p.an.x - 10} ${p.an.y + 8} h 40 q 2 -16 -16 -18 h -24 Z`} fill="#ef4444" stroke="#fecaca" strokeWidth="2.5" transform={!b.includes('knee') && p.sit ? `rotate(-86 ${p.an.x} ${p.an.y})` : ''} />
    <path d={`M -26 6 Q -32 -108 -10 -126 H 12 Q 34 -108 26 6 Z`} fill="#f97316" stroke="#fed7aa" strokeWidth="3" />
    <g transform={`rotate(${p.tilt} 0 -126)`}><rect x="-9" y="-142" width="18" height="20" fill="#e0a070" /><circle cx="4" cy="-172" r="36" fill="#f2b98a" stroke="#fde4cf" strokeWidth="3" /><path d="M -32 -176 Q -34 -214 6 -212 Q 36 -210 38 -186 Q 10 -200 -8 -186 Q -10 -160 -24 -152 Q -32 -160 -32 -176 Z" fill="#7c3a1f" /><circle cx="22" cy="-174" r="4.5" fill="#2a1608" /><path d="M 16 -154 q 9 6 16 -2" stroke="#2a1608" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M 39 -170 q 8 6 -1 9" fill="#f2b98a" stroke="#fde4cf" strokeWidth="2" /></g>
    {limb(p.sh, p.el, 20, '#fb923c')}{limb(p.el, p.ha, 16, '#f2b98a')}<circle cx={p.ha.x} cy={p.ha.y} r="12" fill="#f2b98a" stroke="#fde4cf" strokeWidth="2.5" />{live && job === 'drink' && <Drawn thing="cup" x={p.ha.x + 12} y={p.ha.y - 8} fontSize="44" textAnchor="middle" dominantBaseline="middle">⬜</Drawn>}</g>; };
  const CX = card ? 432 : 340, CY = 254, sitting = bent.includes('hip') && bent.includes('knee'), drop = bent.includes('hip') && !bent.includes('knee') ? 0 : 0, p = body(bent), at = { neck: { x: -4, y: -142 }, shoulder: p.sh, elbow: p.el, hip: p.hip, knee: p.kn };
  const tap = k => { setBent(b => (b.includes(k) ? b.filter(q => q !== k) : [...b, k])); lumina.say(JOINTS[k]); playSound('pop', { loud: 0.3 }); };
  return (
    <Panel title={params.title || 'Puppet Joints'} caption="Tap a round joint to bend it. Tap it again to make it straight.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><rect x="8" y="8" width={W - 16} height={H - 16} rx="16" fill="#3b3a78" /><rect x="8" y="8" width={W - 16} height={H - 16} rx="16" fill={Art.fill.shade} opacity="0.4" /><path d={`M 8 408 H ${W - 8} V ${H - 24} Q ${W - 8} ${H - 8} ${W - 24} ${H - 8} H 24 Q 8 ${H - 8} 8 ${H - 24} Z`} fill="#8a5226" /><path d={`M 8 408 H ${W - 8}`} stroke="#f0b574" strokeWidth="3" />
        {job === 'sit' && <g><rect x={CX - 34} y={CY + 20} width="78" height={408 - CY - 20} rx="5" fill="#a86a30" stroke="#f0b574" strokeWidth="3" /><path d={`M ${CX - 28} ${CY + 62} h 66 M ${CX - 28} ${CY + 108} h 66`} stroke="#6b3f1a" strokeWidth="3" /></g>}{job === 'kick' && <g transform={bent.includes('hip') && !bent.includes('knee') ? 'translate(120 -120)' : ''} style={{ transition: 'transform .5s' }}><Drawn thing="soccer-ball" x={CX + 66} y={382} fontSize="50" textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g>}
        <ellipse cx={CX} cy="410" rx="60" ry="8" fill="#0f172a" opacity="0.4" /><g transform={`translate(${CX} ${CY})`}><g style={{ pointerEvents: 'none' }}>{puppet(bent, true)}</g>
          {KEYS.map(k => <g key={k} id={'joint-' + k} role="button" aria-label={k} onClick={() => tap(k)} style={{ cursor: 'pointer' }}><circle cx={at[k].x} cy={at[k].y} r="24" fill="#fff" fillOpacity="0.001" /><circle cx={at[k].x} cy={at[k].y} r="13" fill="#fbbf24" stroke="#0f172a" strokeWidth="3" /><circle cx={at[k].x} cy={at[k].y} r="4" fill="#0f172a" /></g>)}</g>
        {card && <g style={{ pointerEvents: 'none' }}><rect x="26" y="26" width="212" height="300" rx="16" fill="#f5e9d0" stroke="#c58a4e" strokeWidth="5" /><g transform="translate(118 196) scale(.68)">{puppet(pose, false)}</g></g>}
      </svg>
    </Panel>
  );
}
