// Growth album (K science). A baby animal or a plant stands beside a wall of blocks. The child taps Next to let time go by, sees it
// grow, and keeps an album: each page's column is filled to as many blocks as it was tall that day. With parents on, the child first
// puts the heart on the grown-up it will turn into, then watches to find out.
// params.kind: a key of KINDS. params.parents: 2 or 3 keys of GROWN (none when not asked). params.ready: pages already filled (from 1).
// params.title: the Panel's title. params.say: { choices } grown-up names; params.wrong: [{ says, because }].
// A library drawing exactly h tall, standing on (x, y). Its own box is measured once, so its top meets the block it is as tall as.
function Fit({ name, x, y, h }) {
  const ref = useRef(null), [k, setK] = useState(null);
  useEffect(() => {
    const go = () => { const im = ref.current && ref.current.querySelector('image'), hh = im ? Number(im.getAttribute('height')) : 0; if (hh > 0) setK({ s: 1 / hh, b: Number(im.getAttribute('y')) + hh }); return hh > 0; };
    if (go()) return;
    const id = setInterval(() => { if (go()) clearInterval(id); }, 60);
    return () => clearInterval(id);
  }, [name]);
  return <g ref={ref} transform={`translate(${x} ${y}) scale(${k ? k.s * h : h / 100}) translate(0 ${k ? -k.b : 0})`}><Drawn thing={name} x={0} y={0} fontSize="100" textAnchor="middle" dominantBaseline="middle">⬜</Drawn></g>;
}
function Display({ params, lumina }) {
  const W = 680, B = 34, MAXB = 6, GY = 262, X = 222;
  // spoken name, the drawing and the height in blocks for each of four times, the grown-up
  const KINDS = { chick: ['chick', [['chick', 1], ['chick', 2], ['hen', 3], ['hen', 4]], 'hen'], puppy: ['puppy', [['puppy', 1], ['puppy', 2], ['dog', 3], ['dog', 5]], 'dog'], kitten: ['kitten', [['kitten', 1], ['kitten', 2], ['cat', 3], ['cat', 3]], 'cat'], lamb: ['lamb', [['lamb', 2], ['lamb', 3], ['sheep', 4], ['sheep', 5]], 'sheep'], bean: ['bean plant', [[null, 1], [null, 2], [null, 4], [null, 6]], null], sam: ['baby', [['sam-baby', 2], ['sam-toddler', 3], ['sam-school', 4], ['sam-big', 6]], null], tadpole: ['tadpole', [['tadpole', 1], ['tadpole-legs', 1], ['froglet', 1], ['frog', 2]], 'frog'] };
  const GROWN = { hen: ['hen', 'hen'], dog: ['dog', 'dog'], cat: ['cat', 'cat'], sheep: ['sheep', 'sheep'], duck: ['duck', 'duck'], frog: ['frog', 'frog'], fish: ['fish', 'fish'], horse: ['horse', 'horse'], owl: ['owl', 'owl'] };
  const kind = KINDS[params.kind] ? params.kind : 'bean', K = KINDS[kind], grown = (Array.isArray(params.parents) ? params.parents : []).filter(g => GROWN[g]).slice(0, 3), ready = Array.isArray(params.ready) ? params.ready : [];
  const [t, setT] = useState(0), [seen, setSeen] = useState(0), [rec, setRec] = useState(() => K[1].map((s, i) => (ready.includes(i + 1) ? s[1] : 0))), [heart, setHeart] = useState(null);
  const H = 544, now = [t, rec, heart].join('|'), top = 288;
  useEffect(() => {
    lumina.goal(rec.every((r, i) => r === K[1][i][1]) && (!grown.length || heart === K[2]));
    lumina.scene({ watching: K[0], time: `page ${t + 1} of 4`, standsBesideTheBlocks: `${K[1][t][1]} block${K[1][t][1] > 1 ? 's' : ''} tall now`, album: rec.map((r, i) => `page ${i + 1}: ${r ? `${r} blocks filled` : 'empty'}`), ...(grown.length ? { grownUps: grown.map(g => GROWN[g][0]), theHeartIsOn: heart ? GROWN[heart][0] : 'none' } : {}) });
  }, [now]);
  useEffect(() => { const q = params.say; if (q && K[2] && Array.isArray(q.choices)) lumina.answer(GROWN[K[2]][0], Array.isArray(params.wrong) ? params.wrong : [], q.choices); }, []);
  const pic = (name, x, y, s) => <Drawn thing={name} x={x} y={y} fontSize={s} textAnchor="middle" dominantBaseline="middle">⬜</Drawn>;
  const stand = (i, x, y, unit) => { const [name, blocks] = K[1][i], h = blocks * unit;
    if (!name) return <g transform={`translate(${x} ${y})`}><path d={`M 0 0 Q ${h * 0.05} ${-h / 2} 0 ${-h + 4}`} stroke="#2f9e44" strokeWidth={Math.max(3, unit * 0.16)} fill="none" strokeLinecap="round" />{Array.from({ length: blocks + 1 }, (_, k) => { const b = -h * (k + 1) / (blocks + 1.2), s = k % 2 ? 1 : -1, l = unit * (0.75 - k * 0.04); return <path key={k} d={`M 0 ${b} q ${s * l * 0.5} ${-l * 0.6} ${s * l} ${-l * 0.2} q ${-s * l * 0.5} ${l * 0.45} ${-s * l} ${l * 0.2} Z`} fill="#37b24d" stroke="#8ce99a" strokeWidth="1.2" />; })}<path d={`M ${-unit * 0.4} ${-h + 8} q ${unit * 0.4} ${-unit * 0.4} ${unit * 0.8} 0`} fill="#51cf66" stroke="#b2f2bb" strokeWidth="1.2" /></g>;
    return <Fit name={name} x={x} y={y} h={h} />; };
  const CW = 100, AX = i => 24 + i * (CW + 8), UB = 33, AY = top + 40;
  return (
    <Panel title={params.title || 'Growth Album'} caption="Tap Next to let time go by. Tap a column to fill it as tall as the picture was.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <Art.Defs /><rect width={W} height={H} fill="#0f172a" /><clipPath id="gaClip"><rect x="8" y="8" width={W - 16} height="272" rx="16" /></clipPath>
        <g clipPath="url(#gaClip)"><rect width={W} height="284" fill="#2578c0" /><path d={`M 0 200 Q 260 160 680 190 V 284 H 0 Z`} fill="#256b45" /><rect y={GY - 6} width={W} height="30" fill={kind === 'bean' ? '#6b4427' : '#3f9a4f'} />
          <g>{Array.from({ length: MAXB }, (_, k) => <g key={k}><rect x="54" y={GY - (k + 1) * B} width={B + 8} height={B} rx="4" fill={k % 2 ? '#fbbf24' : '#f97316'} stroke="#fff7ed" strokeWidth="2" /><path d={`M 96 ${GY - (k + 1) * B} H 330`} stroke="#fff" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="4 6" /></g>)}</g>
          <g id="watch" onClick={() => lumina.say(K[0])} style={{ cursor: 'pointer' }}><rect x="120" y="50" width="180" height="212" fill="transparent" /><g key={t} style={{ pointerEvents: 'none' }}>{stand(t, X, GY, B)}</g></g></g>
        <g id="next" role="button" aria-label="next time" onClick={() => { setT(v => { const n = (v + 1) % 4; setSeen(s => Math.max(s, n)); return n; }); playSound('pop', { loud: 0.3 }); }} style={{ cursor: 'pointer' }}><rect x="348" y="170" width="112" height="86" rx="16" fill="#1b2a4c" stroke="#fbbf24" strokeWidth="3" />{pic('clock', 380, 200, 38)}<path d="M 410 188 l 28 14 l -28 14 Z" fill="#fbbf24" /><text x="404" y="246" fontSize="19" fontWeight="800" textAnchor="middle" fill="#fef3c7">Next</text></g>
        <g style={{ pointerEvents: 'none' }}>{[0, 1, 2, 3].map(i => <circle key={i} cx={366 + i * 26} cy="150" r="8" fill={i === t ? '#fbbf24' : '#0f172a'} stroke="#fef3c7" strokeWidth="2" />)}</g>
        {grown.map((g, i) => { const y = 14 + i * 88; return <g key={g} id={'parent-' + g} role="button" aria-label={GROWN[g][0]} onClick={() => { setHeart(h => (h === g ? null : g)); lumina.say(GROWN[g][0]); }} style={{ cursor: 'pointer' }}><rect x="482" y={y} width="180" height="82" rx="14" fill="#1b2a4c" fillOpacity="0.92" stroke={heart === g ? '#fff' : '#8fb4e8'} strokeWidth={heart === g ? 4 : 2} />{pic(GROWN[g][1], 530, y + 42, 68)}<g opacity={heart === g ? 1 : 0.28}>{pic('heart', 620, y + 42, 42)}</g></g>; })}
        <rect x="8" y={top} width={W - 16} height={H - top - 8} rx="16" fill="#f5e9d0" /><rect x="8" y={top} width={W - 16} height={H - top - 8} rx="16" fill="none" stroke="#c58a4e" strokeWidth="5" />
        {K[1].map((s, i) => <g key={i}><text x={AX(i) * 1.42 + 62} y={top + 28} fontSize="19" fontWeight="800" textAnchor="middle" fill="#5f3413">{i + 1}</text>
          <g style={{ pointerEvents: 'none' }} opacity={i <= seen ? 1 : 0}>{stand(i, AX(i) * 1.42 + 30, AY + MAXB * UB + 2, UB * (kind === 'bean' ? 0.9 : ['lamb', 'puppy', 'foal'].includes(kind) ? 0.34 : 0.5))}</g>
          {Array.from({ length: MAXB }, (_, k) => <g key={k} id={`page${i + 1}-${k + 1}`} role="button" aria-label={`page ${i + 1}, ${k + 1} blocks`} onClick={() => { setRec(r => r.map((x, q) => (q === i ? (x === k + 1 ? 0 : k + 1) : x))); playDrum('tap', { loud: 0.35 }); }} style={{ cursor: 'pointer' }}><rect x={AX(i) * 1.42 + 58} y={AY + (MAXB - 1 - k) * UB} width="64" height={UB} rx="4" fill={k < rec[i] ? (k % 2 ? '#fbbf24' : '#f97316') : '#fffaf0'} stroke="#c58a4e" strokeWidth="1.5" /></g>)}</g>)}
      </svg>
    </Panel>
  );
}
