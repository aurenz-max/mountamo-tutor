function Display({ params, lumina }) {
  // A model of space with places to put things: the middle, one or two big paths around the middle, and a small path
  // around the place on each big path. Whatever sits on a small path goes around whatever sits on that big path,
  // which goes around whatever sits in the middle. The child builds who goes around whom.
  // params.bigPaths: 1 or 2; params.small: draw the small paths; params.placed: { body: place } fixed at the start;
  // params.tray: bodies the child places; params.rules: the true model as [a, 'around' | 'nearer', b] (never drawn):
  // a goes around b, or a is on a big path nearer the middle than b's.
  const LOOK = {
    Sun: { r: 30, fill: '#fbbf24', ring: '#fde68a' }, Earth: { r: 18, fill: '#3b82f6', ring: '#93c5fd' },
    Moon: { r: 10, fill: '#e2e8f0', ring: '#94a3b8' }, Mars: { r: 14, fill: '#ef4444', ring: '#fca5a5' },
  };
  const bodies = Object.keys(LOOK);
  const bigPaths = params?.bigPaths === 2 ? 2 : 1;
  const small = params?.small !== false;
  const placed = params?.placed && typeof params.placed === 'object' ? params.placed : {};
  const tray = (Array.isArray(params?.tray) && params.tray.length ? params.tray : ['Moon']).filter((n) => bodies.includes(n));
  const rules = Array.isArray(params?.rules) && params.rules.length ? params.rules : [['Moon', 'around', 'Earth']];

  const W = 680, H = 540, CX = 340, CY = 222, TRAY_Y = 490;
  const RB = { path1: bigPaths === 2 ? 122 : 150, path2: 198 };
  const SLOT_ANG = { path1: 35, path2: 205 };
  const RS = 62;
  const rad = (d) => (d * Math.PI) / 180;
  const slot = (path) => ({ x: CX + RB[path] * Math.cos(rad(SLOT_ANG[path])), y: CY - RB[path] * Math.sin(rad(SLOT_ANG[path])) });
  const moonSlot = (k) => { const c = slot('path' + k); return { x: c.x + RS * Math.cos(rad(-40)), y: c.y - RS * Math.sin(rad(-40)) }; };
  const places = ['middle', 'path1'].concat(bigPaths === 2 ? ['path2'] : []).concat(small ? ['moon1'].concat(bigPaths === 2 ? ['moon2'] : []) : []);
  const placePt = (pl) => (pl === 'middle' ? { x: CX, y: CY } : pl.startsWith('path') ? slot(pl) : moonSlot(Number(pl.slice(4))));

  const [where, setWhere] = useState(() => {
    const w = {};
    Object.keys(placed).forEach((n) => { if (bodies.includes(n) && places.includes(placed[n])) w[n] = placed[n]; });
    return w;
  });
  const [drag, setDrag] = useState(null);
  const who = (pl) => Object.keys(where).find((n) => where[n] === pl);

  useEffect(() => {
    const around = (a, b) => {
      const pa = where[a], pb = where[b];
      if (!pa || !pb) return false;
      if (pb === 'middle') return pa.startsWith('path');
      return pb.startsWith('path') && pa === 'moon' + pb.slice(4);
    };
    const nearer = (a, b) => !!where[a] && !!where[b] && where[a].startsWith('path') && where[b].startsWith('path') && where[a] < where[b];
    const met = tray.every((n) => where[n]) && rules.every(([a, rel, b]) => (rel === 'nearer' ? nearer(a, b) : around(a, b)));
    lumina.goal(met);
    const say = (pl) => who(pl) || 'nothing';
    const facts = { middle: say('middle') };
    facts['big path' + (bigPaths === 2 ? ' 1 (nearer the middle)' : '') + ', going around the middle'] = say('path1');
    if (bigPaths === 2) facts['big path 2 (farther out), going around the middle'] = say('path2');
    if (small) facts['small path going around what is on big path' + (bigPaths === 2 ? ' 1' : '')] = say('moon1');
    if (small && bigPaths === 2) facts['small path going around what is on big path 2'] = say('moon2');
    lumina.scene({
      view: 'a model of space: a place in the middle, ' + (bigPaths === 2 ? 'two big round paths' : 'a big round path') + ' around it' + (small ? ', and a small round path around the place on each big path' : ''),
      places: facts,
      notPlacedYet: tray.filter((n) => !where[n]),
    });
  }, [where]);

  const dropAt = (name) => (p) => {
    setDrag(null);
    let best = null, gap = Infinity;
    places.forEach((pl) => {
      const q = placePt(pl), d = Math.hypot(p.x - q.x, p.y - q.y);
      const reach = pl.startsWith('moon') ? 30 : 40;
      if (d <= reach && d < gap) { best = pl; gap = d; }
    });
    if (!best) {
      // On the line of a big path, away from its place: it still goes on that path.
      const d = Math.hypot(p.x - CX, p.y - CY);
      ['path1', 'path2'].forEach((pl) => { if (places.includes(pl) && Math.abs(d - RB[pl]) < 26 && Math.abs(d - RB[pl]) < gap) { best = pl; gap = Math.abs(d - RB[pl]); } });
    }
    setWhere((w) => {
      const n = { ...w };
      delete n[name];
      if (!best) return n;
      const there = Object.keys(n).find((b) => n[b] === best);
      if (there && placed[there] === best) return w; // a fixed thing stays put
      if (there) delete n[there];
      n[name] = best;
      return n;
    });
  };

  const trayX = (i) => W / 2 + (i - (tray.length - 1) / 2) * 120;
  const draw = (n) => {
    const L = LOOK[n];
    return (
      <g>
        {n === 'Sun' && <circle cx="0" cy="0" r={L.r + 7} fill="#fbbf24" fillOpacity="0.2" />}
        <circle cx="0" cy="0" r={L.r} fill={L.fill} stroke={L.ring} strokeWidth="2.5" />
        {n === 'Earth' && <path d="M -6 -10 q 9 2 8 11 q -6 3 -10 -2 Z" fill="#4ade80" />}
        {n === 'Moon' && <circle cx="-3" cy="-2" r="3" fill="#94a3b8" />}
        <text x="0" y={n === 'Sun' ? 6 : L.r + 18} fill={n === 'Sun' ? '#78350f' : '#e2e8f0'} fontSize={n === 'Sun' ? 15 : 15} fontWeight="700" textAnchor="middle">{n}</text>
      </g>
    );
  };

  return (
    <Panel title="Who Goes Around" caption="Drag each one to a place. Drag it away to move it back.">
      <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none', touchAction: 'none' }}>
        <rect width={W} height={H} fill="#0f172a" />
        {[[40, 40], [630, 50], [80, 420], [610, 420], [560, 140], [110, 200], [470, 20], [250, 30]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r="1.6" fill="#e2e8f0" opacity="0.6" />
        ))}
        {places.filter((pl) => pl.startsWith('path')).map((pl) => (
          <circle key={'r' + pl} cx={CX} cy={CY} r={RB[pl]} fill="none" stroke="#64748b" strokeOpacity="0.8" strokeWidth="2.5" strokeDasharray="6 5" />
        ))}
        {places.filter((pl) => pl.startsWith('moon')).map((pl) => {
          const c = slot('path' + pl.slice(4));
          return <circle key={'s' + pl} cx={c.x} cy={c.y} r={RS} fill="none" stroke="#64748b" strokeOpacity="0.8" strokeWidth="2" strokeDasharray="4 4" />;
        })}
        {places.map((pl) => {
          const q = placePt(pl);
          const r = pl.startsWith('moon') ? 18 : 32;
          return <circle key={'p' + pl} id={'place-' + pl} cx={q.x} cy={q.y} r={r} fill="#1e293b" fillOpacity="0.6" stroke="#475569" strokeWidth="2" strokeDasharray="6 5" />;
        })}

        <rect x="16" y={TRAY_Y - 50} width={W - 32} height={H - TRAY_Y + 34} rx="14" fill="#1e293b" stroke="#475569" strokeWidth="2" />

        {Object.keys(placed).filter((n) => where[n] === placed[n]).map((n) => {
          const q = placePt(placed[n]);
          return <g key={n} transform={'translate(' + q.x + ' ' + q.y + ')'} pointerEvents="none">{draw(n)}</g>;
        })}
        {tray.map((n, i) => {
          const q = drag && drag.name === n ? drag : where[n] ? placePt(where[n]) : { x: trayX(i), y: TRAY_Y - (n === 'Sun' ? 4 : 10) };
          return (
            <Handle key={n} id={'body-' + n.toLowerCase()} x={q.x} y={q.y} r={Math.max(LOOK[n].r, 24)}
              onDrag={(p) => setDrag({ name: n, x: p.x, y: p.y })} onDrop={dropAt(n)}>
              {draw(n)}
            </Handle>
          );
        })}
      </svg>
    </Panel>
  );
}
