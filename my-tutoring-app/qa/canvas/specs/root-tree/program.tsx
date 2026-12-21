function Display({ params, lumina }) {
  // Word Tree: one root carries one meaning across a family of words. The root sits on the trunk; each branch has a
  // clue card and a word made of [prefix] root [suffix]. The child taps a leaf (a prefix like re- or a suffix like -er;
  // leaves are never used up) and then a matching empty spot on a branch to graft it there; tapping a filled spot with
  // no leaf picked takes the leaf off. In pick mode the branches already hold their prefixes and suffixes and the root
  // is missing: the child taps one of the root cards to grow it on every branch.
  // params.root: the root's letters. params.meaning: what the root means (shown under it).
  // params.branches: [{ id, clue, pre (leaf id or ''), suf (leaf id or '') }]; pre and suf are read by the goal only,
  //   except in pick mode where they are drawn. params.leaves: [{ id, text, side ('pre' | 'suf') }] in tray order.
  // params.pick: [{ id, text }] root cards (pick mode); params.wantRoot: the right card's id (read by the goal only).
  const pickMode = Array.isArray(params.pick) && params.pick.length > 0;
  const branches = (Array.isArray(params.branches) && params.branches.length ? params.branches : [
    { id: 'a', clue: 'someone who plays', pre: '', suf: 'er' }, { id: 'b', clue: 'play again', pre: 're', suf: '' },
  ]).slice(0, 4);
  const leaves = (Array.isArray(params.leaves) ? params.leaves : [
    { id: 're', text: 're', side: 'pre' }, { id: 'er', text: 'er', side: 'suf' },
  ]).slice(0, 8);
  const leafText = id => { const l = leaves.find(v => v.id === id); return l ? l.text : ''; };

  const [graft, setGraft] = useState(() => Object.fromEntries(branches.map(b => [b.id, pickMode ? { pre: b.pre || '', suf: b.suf || '' } : { pre: '', suf: '' }])));
  const [root, setRoot] = useState(pickMode ? null : (params.root || 'play'));
  const [pick, setPick] = useState(null);
  const picked = useRef(null);
  const choose = id => { picked.current = id; setPick(id); };

  const rootText = pickMode ? (root ? params.pick.find(r => r.id === root).text : '') : root;
  const wordOf = b => leafText(graft[b.id].pre) + (rootText || '___') + leafText(graft[b.id].suf);
  const goalMet = pickMode ? root === params.wantRoot
    : branches.every(b => graft[b.id].pre === (b.pre || '') && graft[b.id].suf === (b.suf || ''));

  useEffect(() => {
    lumina.goal(goalMet);
    lumina.scene({
      root: rootText || 'not chosen yet',
      branches: branches.map(b => `clue "${b.clue}": ${wordOf(b)}`).join('; '),
      leafPicked: pick ? leafText(pick) : 'none',
    });
  }, [graft, root, pick, goalMet]);

  const tapLeaf = id => { lumina.say(leafText(id)); choose(picked.current === id ? null : id); };
  const tapSpot = (bid, side) => {
    if (pickMode) return;
    const id = picked.current;
    if (id === null) {
      if (graft[bid][side]) setGraft(g => ({ ...g, [bid]: { ...g[bid], [side]: '' } }));
      return;
    }
    const l = leaves.find(v => v.id === id);
    if (!l || l.side !== side) return;
    setGraft(g => ({ ...g, [bid]: { ...g[bid], [side]: id } }));
    lumina.say(leafText(side === 'pre' ? id : graft[bid].pre) + rootText + leafText(side === 'suf' ? id : graft[bid].suf));
  };
  const tapRoot = id => { setRoot(id); lumina.say(params.pick.find(r => r.id === id).text); };

  const W = 680, FS = 26, ROW_H = 92, TOP = 20;
  const H0 = TOP + branches.length * ROW_H;
  const trayRows = Math.ceil((pickMode ? params.pick.length : leaves.length) / 4);
  const RB = H0 + 8, TY = H0 + 86;
  const H = TY + trayRows * 66 + 26;
  const PX = 200, SW = 110, RW = 124;
  const rowY = i => TOP + i * ROW_H + 50;

  const spot = (b, side, x, y) => {
    const v = graft[b.id][side];
    if (pickMode && !v) return null;
    return <g id={side + '-' + b.id} onClick={() => tapSpot(b.id, side)} style={{ cursor: pickMode ? 'default' : 'pointer' }}>
      <rect x={x} y={y - 24} width={SW} height="48" rx={side === 'pre' ? 24 : 24} fill={v ? '#bbf7d0' : '#0f172a'}
        stroke={v ? '#15803d' : '#475569'} strokeWidth="2.5" strokeDasharray={v ? '' : '7 6'} />
      {v ? <text x={x + SW / 2} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize={FS} fontWeight="700" fill="#14532d">{leafText(v)}</text> : null}
    </g>;
  };

  return (
    <Panel title="Word Tree" caption={pickMode ? 'Tap the root that grows every word on the tree. Read each clue.' : 'Tap a leaf, then tap a spot on a branch to make the word on its clue.'}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', userSelect: 'none' }}>
        <rect x="0" y="0" width={W} height={H} fill="#0f172a" />
        <rect x="70" y={TOP} width="56" height={RB + 10 - TOP} rx="12" fill="#78350f" />
        <rect x="24" y={RB} width="148" height="64" rx="12" fill="#92400e" stroke="#fbbf24" strokeWidth="2.5" />
        <text x="98" y={RB + 26} textAnchor="middle" dominantBaseline="middle" fontSize="26" fontWeight="800" fill="#fef3c7">{rootText || '?'}</text>
        {params.meaning ? <text x="98" y={RB + 52} textAnchor="middle" fontSize="15" fill="#fde68a">{'"' + params.meaning + '"'}</text> : null}
        {branches.map((b, i) => {
          const y = rowY(i);
          return <g key={b.id}>
            <path d={`M126 ${y + 6} Q ${PX - 30} ${y + 6} ${PX - 6} ${y}`} stroke="#78350f" strokeWidth="10" fill="none" />
            <text x={PX} y={y - 34} fontSize="18" fill="#e2e8f0">{'🗒 ' + b.clue}</text>
            {spot(b, 'pre', PX, y)}
            <rect x={PX + SW + 6} y={y - 24} width={RW} height="48" rx="8" fill="#92400e" stroke="#fbbf24" strokeWidth="2" />
            <text x={PX + SW + 6 + RW / 2} y={y + 2} textAnchor="middle" dominantBaseline="middle" fontSize={FS} fontWeight="800" fill="#fef3c7">{rootText || '?'}</text>
            {spot(b, 'suf', PX + SW + RW + 12, y)}
          </g>;
        })}
        <rect x="16" y={TY - 8} width={W - 32} height={trayRows * 66 + 10} rx="16" fill="#14532d" opacity="0.35" />
        {(pickMode ? params.pick : leaves).map((l, k) => {
          const x = 30 + (k % 4) * 158, y = TY + Math.floor(k / 4) * 66;
          const on = pickMode ? root === l.id : pick === l.id;
          const label = pickMode ? l.text : (l.side === 'pre' ? l.text + '-' : '-' + l.text);
          return <g key={l.id} id={(pickMode ? 'root-' : 'leaf-') + l.id} onClick={() => (pickMode ? tapRoot(l.id) : tapLeaf(l.id))} style={{ cursor: 'pointer' }}>
            <rect x={x} y={y} width="146" height="54" rx={pickMode ? 10 : 27} fill={pickMode ? '#92400e' : '#22c55e'}
              stroke={on ? '#38bdf8' : (pickMode ? '#fbbf24' : '#15803d')} strokeWidth={on ? 5 : 2} />
            <text x={x + 73} y={y + 29} textAnchor="middle" dominantBaseline="middle" fontSize={FS} fontWeight="800" fill={pickMode ? '#fef3c7' : '#052e16'}>{label}</text>
          </g>;
        })}
      </svg>
    </Panel>
  );
}
