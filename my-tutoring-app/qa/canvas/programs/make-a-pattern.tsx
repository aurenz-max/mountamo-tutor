// Make your own pattern (K math). The child taps pictures to hang them on a string and makes up a part that repeats.
// Any repeating part counts. A tap on a hung picture takes it off, and a new one goes in the first open place.
// params.kinds: 3 or 4 of { pic, say }. params.length: 8 (6 to 10), places on the string.
// params.need: at least this many kinds have to be used (2 by default).
// params.shown: a finished pattern to look at, kind numbers from 1; the child's own has to repeat in another way.
// Goal: the string is full, a part of 2 to length/2 pictures repeats all the way, it uses enough kinds and, when a
// pattern is shown, its repeating part has a different make-up (ABAB and BABA are the same way).
function Display({ params, lumina }) {
  const kinds = (Array.isArray(params.kinds) ? params.kinds : [{ pic: '🍎', say: 'apple' }, { pic: '🍃', say: 'leaf' }, { pic: '⭐', say: 'star' }]).slice(0, 4);
  const n = Math.max(6, Math.min(10, params.length ?? 8)), need = params.need ?? 2, shown = Array.isArray(params.shown) ? params.shown.slice(0, 10) : null;
  const [row, setRow] = useState(() => Array(n).fill(0));
  const unitOf = r => { for (let p = 1; p * 2 <= r.length; p++) if (r.every((v, i) => v && v === r[i % p])) return r.slice(0, p); return null; };
  const make = u => { const seen = []; return u.map(v => { if (!seen.includes(v)) seen.push(v); return seen.indexOf(v); }).join(''); };
  const unit = unitOf(row), used = new Set(row.filter(Boolean)).size, met = !!unit && unit.length > 1 && used >= need && !(shown && make(unitOf(shown) || shown) === make(unit));
  const names = r => r.map(v => (v ? kinds[v - 1].say : 'empty')).join(', ');
  useEffect(() => { lumina.goal(met); lumina.scene({ onTheString: names(row), ...(shown ? { patternToLookAt: names(shown) } : {}) }); }, [row, met]);
  const add = k => { lumina.say(kinds[k].say); const i = row.indexOf(0); if (i >= 0) { playSound('pop'); setRow(row.map((v, j) => (j === i ? k + 1 : v))); } };
  const off = i => { if (row[i]) { playSound('pop'); setRow(row.map((v, j) => (j === i ? 0 : v))); } };
  const W = 680, H = shown ? 420 : 340, X = i => 50 + (i * (W - 100)) / (n - 1), Y = shown ? 190 : 110, next = row.indexOf(0), pic = (e, x, y, s) => <Drawn lift x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={s}>{e}</Drawn>, dip = i => 14 * Math.sin((Math.PI * i) / (n - 1));
  return (
    <Panel title={params.title || 'Make a Pattern'} caption="Tap a picture to hang it. Tap it on the string to take it off.">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        {shown && <g id="shown"><rect x="8" y="8" width={W - 16} height="84" rx="14" fill="#1e293b" /><path d={`M 40 44 H ${W - 40}`} stroke="#a16207" strokeWidth="3" />{shown.map((v, i) => <g key={i}>{pic(kinds[v - 1].pic, 60 + (i * (W - 120)) / (shown.length - 1), 52, 44)}</g>)}</g>}
        <rect x="8" y={Y - 90} width={W - 16} height="180" rx="16" fill="#1e3a5f" /><rect x="8" y={Y - 90} width={W - 16} height="180" rx="16" fill={Art.fill.shade} />
        <path d={`M 20 ${Y - 56} Q ${W / 2} ${Y - 18} ${W - 20} ${Y - 56}`} fill="none" stroke="#d6b27a" strokeWidth="5" strokeLinecap="round" />
        {row.map((v, i) => <g key={i} id={'spot-' + (i + 1)} onClick={() => off(i)} style={{ cursor: v ? 'pointer' : 'default' }} transform={`translate(${X(i)}, ${Y + dip(i)})`}><path d="M 0 -56 V -26" stroke="#d6b27a" strokeWidth="2.5" /><circle r="31" fill={v ? '#0f172a' : 'transparent'} fillOpacity="0.45" stroke={i === next ? '#fbbf24' : '#94a3b8'} strokeWidth={i === next ? 3.5 : 2} strokeDasharray={v ? undefined : '6 5'} />{v ? pic(kinds[v - 1].pic, 0, 1, 44) : null}</g>)}
        {kinds.map((k, i) => <g key={i} id={'pick-' + (i + 1)} onClick={() => add(i)} style={{ cursor: 'pointer' }} transform={`translate(${W / 2 + (i - (kinds.length - 1) / 2) * 130}, ${H - 62})`}><rect x="-52" y="-50" width="104" height="100" rx="18" fill="#334155" stroke="#94a3b8" strokeWidth="2" />{pic(k.pic, 0, 2, 66)}</g>)}
      </svg>
    </Panel>
  );
}
