// Every way to split a number (K math). Some ducks and two ponds. A tap sends a duck across to the other pond. The
// camera takes a photo of how many are in each pond; the album has a place for each way asked for.
// params.ducks: 2 to 5. params.photos: how many places the album has. params.have: [[left, right], ...] photos already
//   in the album, which cannot be taken out. params.write: true prints a number sentence under each new photo with two
//   question marks; a tap on one turns it to 0 and then counts up, and the child makes it match the photo.
// Goal: the album is full, every photo is different (and every written pair matches its photo). The same split twice is
//   the miss. Nothing shows a repeat.
function Display({ params, lumina }) {
  const ducks = Math.max(2, Math.min(5, Number(params.ducks) || 5)), places = Math.max(1, Math.min(6, Number(params.photos) || 3)), write = params.write === true;
  const have = (Array.isArray(params.have) ? params.have : []).map(p => ({ l: Number(p[0]), r: Number(p[1]), old: true }));
  const [side, setSide] = useState(() => Array.from({ length: ducks }, () => 0));
  const [album, setAlbum] = useState(have);
  const [flash, setFlash] = useState(0), [moved, setMoved] = useState(0);
  const r = side.filter(Boolean).length, l = ducks - r;
  const ways = new Set(album.map(p => p.l)).size;
  const written = !write || album.every(p => p.old || (p.wl === p.l && p.wr === p.r));
  const met = album.length === places && ways === places && written;
  useEffect(() => {
    lumina.goal(met);
    lumina.scene({ ducks, leftPond: l, rightPond: r, photosTaken: album.map(p => `${p.l} left and ${p.r} right` + (write && !p.old ? `, child wrote ${p.wl ?? 'nothing'} and ${p.wr ?? 'nothing'}` : '')), emptyPlacesInTheAlbum: places - album.length });
  }, [side, album, met]);
  const snap = () => { if (album.length >= places) return; playSound('pop'); setFlash(f => f + 1); setAlbum(a => [...a, { l, r, wl: null, wr: null }]); };
  const take = k => { playSound('pop', { loud: 0.4 }); setAlbum(a => a.filter((_, j) => j !== k)); };
  const count = (k, key) => { playSound('pop', { loud: 0.4 }); setAlbum(a => a.map((p, j) => (j === k ? { ...p, [key]: p[key] == null ? 0 : (p[key] + 1) % (ducks + 1) } : p))); };
  const W = 680, PY = 236, PW = Math.min(150, 640 / places), PH = write ? 168 : 118, H = PY + PH + 20;
  const duckAt = i => { const s = side[i], c = i % 3, row = Math.floor(i / 3); return { x: (s ? 466 : 90) + c * 62 + row * 30, y: 84 + row * 62 }; };
  const pond = x => <g><ellipse cx={x} cy="116" rx="142" ry="86" fill="#0c4a6e" /><ellipse cx={x} cy="116" rx="142" ry="86" fill={Art.fill.water} opacity="0.55" stroke="#7dd3fc" strokeWidth="2" /></g>;
  const dots = (v, x, y) => Array.from({ length: v }, (_, k) => <circle key={k} cx={x + ((k % 2) - (v > 1 ? 0.5 : 0)) * 17} cy={y + (Math.floor(k / 2) - (Math.ceil(v / 2) - 1) / 2) * 17} r="6.5" fill="#fbbf24" />);
  return (
    <Panel title="Duck Photos" caption={write ? 'Tap a duck to send it across. Tap the camera. Tap a number to change it.' : 'Tap a duck to send it across. Tap the camera to take a photo.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" /><Art.Defs />
        <rect x="6" y="6" width={W - 12} height="216" rx="16" fill="#14532d" /><rect x="6" y="6" width={W - 12} height="216" rx="16" fill={Art.fill.shade} />
        {pond(152)}{pond(528)}
        {side.map((_, i) => { const p = duckAt(i); return <g key={i} id={'duck-' + (i + 1)} onClick={() => { playSound('splash', { loud: 0.4 }); setMoved(m => m + 1); setSide(s => s.map((v, j) => (j === i ? 1 - v : v))); }} style={{ cursor: 'pointer', transform: `translate(${p.x}px, ${p.y}px)`, transition: 'transform 0.5s' }}><circle r="29" fill="transparent" /><Drawn lift textAnchor="middle" dominantBaseline="middle" fontSize="50">🦆</Drawn></g>; })}
        <g id="camera" onClick={snap} style={{ cursor: 'pointer' }} opacity={album.length >= places ? 0.35 : 1}><circle cx="340" cy="116" r="42" fill="#1e293b" stroke="#64748b" strokeWidth="2" /><Drawn lift x="340" y="116" textAnchor="middle" dominantBaseline="middle" fontSize="54">📷</Drawn></g>
        <Art.Burst x={340} y={116} kind="sparkle" play={flash || null} size={0.9} />
        {Array.from({ length: places }, (_, k) => { const p = album[k], x = W / 2 + (k - places / 2) * PW + 5, w = PW - 10, m = x + w / 2; return (
          <g key={k} id={'photo-' + (k + 1)}>
            <rect x={x} y={PY} width={w} height="106" rx="10" fill={p ? '#e2e8f0' : 'transparent'} stroke={p ? '#f8fafc' : '#64748b'} strokeWidth="2.5" strokeDasharray={p ? undefined : '6 5'} />
            {p && <g onClick={() => { if (!p.old) take(k); }} style={{ cursor: p.old ? 'default' : 'pointer' }}><rect x={x + 7} y={PY + 7} width={w - 14} height="92" rx="6" fill="#0c4a6e" /><path d={`M ${m} ${PY + 7} v 92`} stroke="#14532d" strokeWidth="8" />{dots(p.l, m - w * 0.23, PY + 53)}{dots(p.r, m + w * 0.23, PY + 53)}</g>}
            {p && !p.old && <g id={'undo-' + (k + 1)} onClick={() => take(k)} style={{ cursor: 'pointer' }}><circle cx={x + w - 10} cy={PY + 10} r="22" fill="transparent" /><circle cx={x + w - 10} cy={PY + 10} r="15" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" /><path d={`M ${x + w - 14} ${PY + 6} l 8 8 m 0 -8 l -8 8`} stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" /></g>}
            {write && p && ['wl', 'wr'].map((key, j) => { const bx = m + (j ? 1 : -1) * w * 0.25; return <g key={key} id={(j ? 'right-' : 'left-') + (k + 1)} onClick={() => { if (!p.old) count(k, key); }} style={{ cursor: p.old ? 'default' : 'pointer' }}><rect x={bx - 23} y={PY + 114} width="46" height="48" rx="10" fill={p.old ? 'transparent' : '#334155'} stroke={p.old ? 'none' : '#94a3b8'} strokeWidth="2" /><text x={bx} y={PY + 139} textAnchor="middle" dominantBaseline="central" fontSize="28" fontWeight="800" fill="#e2e8f0">{p.old ? (j ? p.r : p.l) : p[key] == null ? '?' : p[key]}</text></g>; })}
            {write && p && <text x={m} y={PY + 139} textAnchor="middle" dominantBaseline="central" fontSize="22" fontWeight="800" fill="#94a3b8">+</text>}
          </g>); })}
      </svg>
    </Panel>
  );
}
