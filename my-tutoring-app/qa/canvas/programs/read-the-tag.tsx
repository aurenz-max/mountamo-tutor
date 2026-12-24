function Display({ params, lumina }) {
  // Read the Tag: a printed word (or a few words) on a gift tag, and three pictures. The child reads the tag and ties it to
  // its picture, or reads it out loud. Nothing says a picture's name, so the print is the only clue.
  // params.text: what the tag says. params.pics: 3 of { id, art: ['🐱'] | ['🐱', '📦'], how: 'on' | 'in' | 'and' }; id is what
  // the picture shows, in the tag's own words. params.wrong: [{ says, because }] for a tag of several words.
  // params.dots: a help. 'letters': a tap on each letter says its sound. 'words': a tap on a word known at a glance says it, and a tap on
  // any other word says it slowly, sound by sound, so the child still joins it.
  // params.book: true draws the pictures as pages of a little book. params.page: its page number.
  const W = 680, H = 450, text = String(params.text || 'cat'), one = !/\s/.test(text);
  const pics = (Array.isArray(params.pics) && params.pics.length ? params.pics : [{ id: 'cat', art: ['🐱'] }, { id: 'hat', art: ['🎩'] }, { id: 'cup', art: ['🥤'] }]).slice(0, 3);
  const [on, setOn] = useState(null), [drag, setDrag] = useState(null), [tap, setTap] = useState({ id: null, n: 0 });
  const svgRef = useRef(null), plain = s => String(s).toLowerCase().replace(/[^a-z ]/g, '');
  useEffect(() => { if (one) lumina.answer({ read: plain(text) }); else lumina.answer(plain(text), params.wrong || []); }, []);
  useEffect(() => { lumina.goal(on !== null && plain(pics[on].id) === plain(text)); lumina.scene({ tagSays: text, pictures: pics.map(p => p.id), tagIsOn: on === null ? 'no picture yet' : pics[on].id, ...(params.dots ? { dots: `a tap says each ${params.dots === 'words' ? 'word' : 'sound'}` } : {}) }); }, [on]);
  const px = i => 340 + (i - (pics.length - 1) / 2) * 214, PY = 132;
  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ id: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = point(e), d = drag; setDrag(null);
    if (Math.abs(p.x - d.x0) + Math.abs(p.y - d.y0) < 14) { if (params.dots && on === null) { const i = spots.findIndex(b => Math.abs(p.x - home.x - 14 - b.c) < b.w / 2 + 8 && (!long || Math.abs(p.y - home.y - b.y - 8) < 34)); if (i >= 0) sayBit(i); } return; }
    let best = null; pics.forEach((_, i) => { if (Math.abs(p.x - px(i)) < 112 && p.y < 276) best = i; });
    setOn(best); if (best !== null) { playSound('pop'); setTap(t => ({ id: 'pic-' + best, n: t.n + 1 })); }
  };
  const bits = one ? text.split('') : text.split(/\s+/), long = !one && text.length > 18;
  // A long sentence is printed on two lines, so the print stays big enough to read.
  const cut = long ? bits.reduce((best, _, i) => { const gap = k => Math.abs(bits.slice(0, k).join(' ').length - bits.slice(k).join(' ').length); return i && gap(i) < gap(best) ? i : best; }, 1) : bits.length;
  const lines = long ? [bits.slice(0, cut), bits.slice(cut)] : [bits];
  // How wide a printed word is, in letter heights: m and w are wide, i and l are narrow. Words must never touch.
  const em = b => b.split('').reduce((n, c) => n + (/[mwMW]/.test(c) ? 0.92 : /[iljtfI.,]/.test(c) ? 0.38 : 0.62), 0), GAP = 0.5;
  const lineEm = line => line.reduce((n, b) => n + em(b), 0) + GAP * (line.length - 1), longest = Math.max(...lines.map(lineEm));
  const size = one ? Math.min(92, 330 / Math.max(3, bits.length)) : Math.min(48, 480 / longest), half = long ? 74 : 58;
  const wide = one ? Math.max(210, bits.length * size * 0.8 + 90) : longest * size + 100;
  const adv = one ? size * 0.8 : 0, spots = one ? bits.map((_, i) => ({ c: (i - (bits.length - 1) / 2) * adv, w: adv, y: 0 })) : lines.flatMap((line, k) => { let x = -lineEm(line) * size / 2; return line.map(b => { const w = em(b) * size, c = x + w / 2; x += w + GAP * size; return { c, w, y: long ? (k ? 30 : -38) : 0 }; }); });
  const KNOWN = new Set('i see the my go to can we like is it in you and a'.split(' '));
  const sayBit = i => { setTap(t => ({ id: 'dot-' + i, n: t.n + 1 })); const b = bits[i].replace(/[^A-Za-z]/g, ''); lumina.say(one ? { sound: b.toLowerCase() } : KNOWN.has(b.toLowerCase()) ? b : { slow: b.toLowerCase() }); };
  // A picture is Lumina's own drawing of the emoji. The pan emoji holds an egg, so a pan is drawn by name, empty.
  const NAMED = { '🍳': 'pan' };
  // How high each thing's back or top is (in font sizes, from its middle), so what is on it stands on it.
  const BACK = { '🚌': -0.14, '🐷': -0.2, '📦': -0.2, '🎩': -0.26, '🛏️': -0.2, '🐶': -0.14, '🦊': -0.12, '🐱': -0.12, '🐔': -0.3, '🪲': -0.28 };
  const picture = p => { const a = p.art || ['🐱'], T = (e, x, y, s) => /^\d/.test(e) ? <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s} fontWeight="700" fill="#1e293b" style={{ pointerEvents: 'none' }}>{e[0]}</text> : <Drawn thing={NAMED[e]} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={s} style={{ pointerEvents: 'none' }}>{e}</Drawn>;
    if (a.length === 1) return T(a[0], 0, 0, 128);
    if (p.how === 'on') return <>{T(a[1], 0, 46, 96)}{T(a[0], 0, 16 + 96 * (BACK[a[1]] ?? -0.2), 66)}</>;
    if (p.how === 'in') return <><path d="M -56 3 L -44 -14 H 44 L 56 3 Z" fill="#6b4a22" stroke="#a87f47" strokeWidth="2.5" strokeLinejoin="round" style={{ pointerEvents: 'none' }} />{T(a[0], 0, -18, 80)}<g style={{ pointerEvents: 'none' }}>{/* an open cardboard box: its front, the flaps folded out and the tape */}<path d="M -56 2 L -78 20 L -68 30 L -54 14 Z M 56 2 L 78 20 L 68 30 L 54 14 Z" fill="#d9bb84" stroke="#a87f47" strokeWidth="2" strokeLinejoin="round" /><path d="M -56 2 H 56 L 50 68 H -50 Z" fill="#c9a56a" stroke="#a87f47" strokeWidth="2.5" strokeLinejoin="round" /><path d="M -8 3 H 8 V 32 H -8 Z" fill="#ecd9b0" /><path d="M -56 2 H 56 L 50 68 H -50 Z" fill={Art.fill.shade} /></g></>;
    if (a.length > 2 && p.how === 'to') return <>{T(a[0], -44, -38, 64)}{T(a[1], 44, -38, 64)}{T(a[2], 0, 42, 92)}</>;
    if (a.length > 2) return <>{T(a[0], -44, 38, 64)}{T(a[1], 44, 38, 64)}{T(a[2], 0, -44, 72)}</>;
    return <>{a.map((e, i) => <g key={i}>{T(e, (i - (a.length - 1) / 2) * (a.length > 2 ? 60 : 90), 2, a.length > 2 ? 46 : 68)}</g>)}</>; };
  const home = { x: 340, y: long ? 340 : 356 }, at = drag ? { x: drag.x, y: drag.y } : on !== null ? { x: Math.max(wide * 0.36 + 8, Math.min(W - wide * 0.36 - 8, px(on))), y: PY + 118 } : home, scale = drag ? 0.9 : on !== null ? 0.72 : 1;
  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={Art.places.includes(params.place) ? params.place : 'room'} ground={276} decor={false} life={false} window={false} sun={false}>
          {pics.map((p, i) => <g key={i} id={'pic-' + i} onClick={() => { setOn(i); setTap(t => ({ id: 'pic-' + i, n: t.n + 1 })); playSound('pop'); }} style={{ cursor: 'pointer' }} transform={`translate(${px(i)} ${PY})`}>
            <Art.Bounce play={tap.id === 'pic-' + i ? tap.n : 0} kind="squash">
              {params.book ? <><path d="M -98 -100 Q -50 -114 0 -100 Q 50 -114 98 -100 V 96 Q 50 82 0 96 Q -50 82 -98 96 Z" fill="#fffdf5" stroke="#b45309" strokeWidth="6" strokeLinejoin="round" /><path d="M 88 84 L 98 96" stroke="#b45309" strokeWidth="3" /></>
                : <><rect x="-96" y="-104" width="192" height="200" rx="24" fill="#fff7e0" stroke="#8a5a2b" strokeWidth="6" /><rect x="-96" y="-104" width="192" height="200" rx="24" fill={Art.fill.shade} /></>}
              <g transform="translate(0 -10)">{picture(p)}</g>
            </Art.Bounce>
          </g>)}
          {params.page && <text x="652" y="432" textAnchor="middle" fontSize="22" fontWeight="700" fill="#fff7e0" style={{ pointerEvents: 'none' }}>{String(params.page)}</text>}
          <g id="tag" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${at.x}px, ${at.y}px) scale(${scale})`, transition: drag ? 'none' : 'transform .3s cubic-bezier(.4,1.4,.6,1)' }}>
            <path d={`M ${-wide / 2 + 26} ${-half} H ${wide / 2} V ${half} H ${-wide / 2 + 26} L ${-wide / 2 - 8} 0 Z`} fill="#fffef8" stroke="#dc2626" strokeWidth="6" strokeLinejoin="round" /><circle cx={-wide / 2 + 18} r="8" fill="#dc2626" />
            {bits.map((b, i) => { return <text key={i} x={spots[i].c + 14} y={spots[i].y} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="700" fontFamily="Andika, 'Comic Sans MS', 'Trebuchet MS', Verdana, sans-serif" fill="#1e293b" style={{ pointerEvents: 'none' }}>{b}</text>; })}
            {params.dots && long && on === null && bits.map((b, i) => <g key={'u' + i} transform={`translate(${spots[i].c + 14} ${spots[i].y + 29})`} style={{ pointerEvents: 'none' }}><Art.Bounce play={tap.id === 'dot-' + i ? tap.n : 0} kind="hop"><circle r="7" fill="#6366f1" /></Art.Bounce></g>)}
          </g>
          {params.dots && !long && on === null && !drag && bits.map((b, i) => <g key={i} id={'dot-' + i} onClick={() => sayBit(i)} style={{ cursor: 'pointer' }}>
            <rect x={354 + spots[i].c - spots[i].w / 2 - 5} y="408" width={spots[i].w + 10} height="40" fill="transparent" /><Art.Bounce play={tap.id === 'dot-' + i ? tap.n : 0} kind="hop"><circle cx={354 + spots[i].c} cy="430" r="14" fill="#6366f1" stroke="#fff" strokeWidth="3" /></Art.Bounce></g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
