function Display({ params, lumina }) {
  // First sound basket (preschool, age 4). A woven basket stands in a playroom with one picture hung on its front: the
  // key word. Picture cards lie on a rug. The child taps a picture to hear its name (the live tutor says it) and drags
  // the pictures that start like the key word into the basket. A card in the basket can be tapped again or dragged out.
  // params.key: { name, emoji, sound? } the picture on the basket. params.pics: [{ name, emoji, sound? }] the rug cards
  // (2-4). `sound` is the first sound when the first letter does not spell it; it defaults to the first letter.
  // Nothing tells right from wrong before Check: a card landing in the basket always makes the same bump.
  const W = 680, H = 440, FLOOR = 214;
  const key = params.key && params.key.name ? params.key : { name: 'sun', emoji: '☀️' };
  const pics = (Array.isArray(params.pics) && params.pics.length ? params.pics : [{ name: 'sock', emoji: '🧦' }, { name: 'cloud', emoji: '☁️' }]).slice(0, 4);
  const soundOf = w => String(w.sound || String(w.name)[0]).toLowerCase();
  const BX = 372, BW = 288, BT = 252, BB = 414; // the basket: left edge, width, rim, foot
  const KX = BX + BW / 2, KY = BT + 86; // the key picture on the basket's front

  const [inB, setInB] = useState([]); // indexes of the cards in the basket, in the order they went in
  const [drag, setDrag] = useState(null); // { who, finger, x, y, x0, y0 }; who is a card index or 'key'
  const [bounce, setBounce] = useState(null); // { who, n }
  const [thump, setThump] = useState(0);
  const svgRef = useRef(null);

  useEffect(() => {
    const want = soundOf(key);
    lumina.goal(pics.every((p, i) => (soundOf(p) === want) === inB.includes(i)));
    lumina.scene({
      pictureOnTheBasket: key.name,
      inTheBasket: inB.map(i => pics[i].name).join(', ') || 'nothing',
      onTheRug: pics.filter((p, i) => !inB.includes(i)).map(p => p.name).join(', ') || 'nothing',
    });
  }, [inB]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = (who, e) => {
    if (drag) return;
    e.preventDefault(); e.stopPropagation();
    svgRef.current.setPointerCapture(e.pointerId);
    const p = point(e);
    setDrag({ who, finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y });
  };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), who = drag.who;
    setDrag(null);
    if (Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0) < 12) {
      // A tap: the picture hops and the tutor says its name. Nothing else.
      lumina.say(who === 'key' ? key.name : pics[who].name);
      setBounce(b => ({ who, n: (b ? b.n : 0) + 1 }));
      return;
    }
    if (who === 'key') return; // the key picture is tied to the basket
    const inside = p.x > BX - 34 && p.x < BX + BW + 34 && p.y > BT - 150 && p.y < BB + 30;
    if (inside && !inB.includes(who)) setThump(n => n + 1);
    setInB(b => (inside ? (b.includes(who) ? b : [...b, who]) : b.filter(x => x !== who)));
  };

  const home = i => {
    const n = pics.length;
    if (n === 4) return { x: [116, 256][i % 2], y: [284, 384][Math.floor(i / 2)] };
    return { x: 188 + (i - (n - 1) / 2) * 118, y: 330 };
  };
  const inSpot = k => ({ x: KX + (k - (inB.length - 1) / 2) * 70, y: BT - 44 });

  const hop = who => bounce && bounce.who === who && !(drag && drag.who === who);
  const art = (emoji, size) => emoji === '☁️' ? <Art.Cloud x={0} y={4} s={size / 118} /> : <Drawn y="3" textAnchor="middle" dominantBaseline="central" fontSize={size} style={{ pointerEvents: 'none' }}>{emoji}</Drawn>;
  const cardEl = i => {
    const held = drag && drag.who === i, k = inB.indexOf(i);
    const p = held ? drag : k >= 0 ? inSpot(k) : home(i);
    const s = held ? 1.06 : k >= 0 ? 0.82 : 1;
    return <g key={i} id={'pic-' + i} onPointerDown={e => grab(i, e)} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${p.x}px, ${p.y}px) scale(${s})`, transition: held ? 'none' : 'transform .35s cubic-bezier(.4,1.5,.6,1)' }}>
      <circle r="50" fill="transparent" />
      {k < 0 && !held && <ellipse cy="48" rx="40" ry="8" fill="#000" opacity="0.3" />}
      <g key={hop(i) ? 'h' + bounce.n : 'still'} className={hop(i) ? 'fsHop' : ''}>
        <rect x="-44" y="-44" width="88" height="88" rx="16" fill="#fffaf0" stroke="#64748b" strokeWidth="2.5" />
        <rect x="-44" y="-44" width="88" height="88" rx="16" fill="url(#fsShade)" />
        {art(pics[i].emoji, 54)}
      </g>
    </g>;
  };
  const order = pics.map((_, i) => i);
  const inBasket = order.filter(i => inB.includes(i) && !(drag && drag.who === i));
  const outside = order.filter(i => !inB.includes(i) || (drag && drag.who === i)).sort((a, b) => (drag && drag.who === a ? 1 : 0) - (drag && drag.who === b ? 1 : 0));

  // The woven front: a trapezoid, narrower at the foot.
  const front = `M ${BX} ${BT} H ${BX + BW} L ${BX + BW - 26} ${BB - 14} Q ${BX + BW - 30} ${BB} ${BX + BW - 46} ${BB} H ${BX + 46} Q ${BX + 30} ${BB} ${BX + 26} ${BB - 14} Z`;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="fsShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.35" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
          <linearGradient id="fsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#16294a" /><stop offset="1" stopColor="#234572" /></linearGradient>
          <linearGradient id="fsFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#55381f" /><stop offset="1" stopColor="#3a2411" /></linearGradient>
          <linearGradient id="fsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#081228" /><stop offset="1" stopColor="#123a6e" /></linearGradient>
          <clipPath id="fsFront"><path d={front} /></clipPath>
          <style>{`.fsHop{animation:fsHop .55s ease-out}@keyframes fsHop{0%{transform:translateY(0)}35%{transform:translateY(-26px)}65%{transform:translateY(0)}82%{transform:translateY(-8px)}100%{transform:translateY(0)}}.fsThump{animation:fsThump .4s ease-out;transform-box:fill-box;transform-origin:50% 100%}@keyframes fsThump{35%{transform:scale(1.04,.94)}70%{transform:scale(.99,1.03)}}`}</style>
        </defs>
        {/* the playroom: a wall with a window and a shelf, a wooden floor and a round rug */}
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" />
          <rect width={W} height={H} rx="14" fill="url(#fsWall)" />
          {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={i * 60 + 30} cy={(i % 2) * 40 + 40} r="5" fill="#93c5fd" opacity="0.5" />)}
          <g transform="translate(90 34)">
            <rect x="-6" y="-4" width="176" height="132" rx="6" fill="#000" opacity="0.12" /><rect x="-12" y="-10" width="172" height="130" rx="6" fill="#fff" />
            <rect width="148" height="110" fill="url(#fsSky)" /><circle cx="30" cy="28" r="14" fill="#fde047" />
            <path d="M 0 110 V 80 Q 40 58 80 80 T 148 74 V 110 Z" fill="#112a1d" /><path d="M 112 110 V 76" stroke="#78350f" strokeWidth="6" /><circle cx="112" cy="62" r="20" fill="#4d7c0f" />
            <path d="M 74 0 V 110 M 0 55 H 148" stroke="#fff" strokeWidth="6" />
          </g>
          <g transform="translate(430 112)">
            <rect x="4" y="10" width="190" height="12" rx="2" fill="#000" opacity="0.14" /><path d="M 0 0 l 8 -6 h 182 l -8 6 Z" fill="#d9a066" /><rect width="182" height="12" rx="2" fill="#b5763a" />
            {[[16, 44, '#ef4444'], [32, 52, '#3b82f6'], [48, 40, '#f59e0b'], [62, 48, '#10b981']].map(([x, h, c]) => <g key={x}><rect x={x} y={-h} width="14" height={h} rx="2" fill={c} /><rect x={x} y={-h} width="14" height={h} rx="2" fill="url(#fsShade)" /></g>)}
            <path d="M 124 0 V -22 H 154 V 0 Z" fill="#ea580c" />{[-30, 0, 30].map(r => <path key={r} d="M 139 -22 q -8 -18 0 -34 q 8 16 0 34" fill="#16a34a" transform={`rotate(${r} 139 -22)`} />)}
          </g>
          <rect y={FLOOR - 12} width={W} height="12" fill="#3a4c70" /><rect y={FLOOR - 2} width={W} height="3" fill="#23354e" />
          <path d={`M 0 ${FLOOR} H ${W} V ${H - 14} Q ${W} ${H} ${W - 14} ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#fsFloor)" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 85} ${FLOOR} L ${(i - 4) * 150 + 340} ${H}`} stroke="#6b3f1a" strokeOpacity="0.4" strokeWidth="2" />)}
          <ellipse cx="188" cy="338" rx="178" ry="96" fill="#000" opacity="0.16" />
          <ellipse cx="188" cy="334" rx="174" ry="94" fill="#7c3aed" /><ellipse cx="188" cy="334" rx="150" ry="78" fill="none" stroke="#ddd6fe" strokeWidth="6" />
          <ellipse cx="188" cy="334" rx="122" ry="60" fill="#8b5cf6" />
          {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={188 + Math.cos(i * 0.449) * 162} cy={334 + Math.sin(i * 0.449) * 86} r="4" fill="#ede9fe" opacity="0.8" />)}
        </g>
        {/* the basket: shadow and the dark inside, then the cards in it, then the woven front */}
        <g style={{ pointerEvents: 'none' }}>
          <ellipse cx={KX} cy={BB + 6} rx={BW * 0.52} ry="13" fill="#000" opacity="0.35" />
          <ellipse cx={KX} cy={BT} rx={BW / 2} ry="22" fill="#3b2208" />
          <ellipse cx={KX} cy={BT + 4} rx={BW / 2 - 14} ry="14" fill="#1f1204" />
        </g>
        {inBasket.map(cardEl)}
        <g id="basket" key={'t' + thump} className={thump ? 'fsThump' : ''} style={{ pointerEvents: 'none' }}>
          <path d={front} fill="#c2843f" stroke="#ffba6e" strokeWidth="2.5" />
          <g clipPath="url(#fsFront)">
            {Array.from({ length: 8 }, (_, r) => Array.from({ length: 11 }, (_, c) => (
              <rect key={r + '-' + c} x={BX + c * 28 - (r % 2) * 14} y={BT + 8 + r * 20} width="26" height="16" rx="7" fill={(r + c) % 2 ? '#d99a52' : '#b87633'} stroke="#7c4a1a" strokeWidth="1" />
            )))}
            {Array.from({ length: 11 }, (_, c) => <path key={c} d={`M ${BX + 13 + c * 28} ${BT} V ${BB}`} stroke="#6b3f14" strokeWidth="2" opacity="0.35" />)}
          </g>
          <path d={front} fill="url(#fsShade)" />
          {[0, 1].map(s => <path key={s} d={s ? `M ${BX + BW - 4} ${BT + 22} q 30 6 28 34 q -2 24 -30 26` : `M ${BX + 4} ${BT + 22} q -30 6 -28 34 q 2 24 30 26`} fill="none" stroke="#8a5523" strokeWidth="9" strokeLinecap="round" />)}
          <rect x={BX - 8} y={BT - 9} width={BW + 16} height="18" rx="9" fill="#a86a2c" stroke="#ffb76e" strokeWidth="2" />
          <rect x={BX - 8} y={BT - 9} width={BW + 16} height="18" rx="9" fill="none" stroke="#e0b07a" strokeWidth="3" strokeDasharray="10 8" />
          <path d={`M ${KX - 34} ${BT + 6} L ${KX} ${KY - 50} L ${KX + 34} ${BT + 6}`} fill="none" stroke="#5b3410" strokeWidth="3" />
        </g>
        {/* the key picture, tied to the basket's front: tap it to hear it */}
        <g id="key" onPointerDown={e => grab('key', e)} style={{ cursor: 'pointer', touchAction: 'none', transform: `translate(${KX}px, ${KY}px)` }}>
          <circle r="54" fill="transparent" />
          <g key={hop('key') ? 'k' + bounce.n : 'still'} className={hop('key') ? 'fsHop' : ''}>
            <circle r="50" fill="#fffaf0" stroke="#cbd5e1" strokeWidth="5" /><circle r="50" fill="url(#fsShade)" />
            <circle r="43" fill="none" stroke="#fdba74" strokeWidth="2" strokeDasharray="5 5" />
            {art(key.emoji, 58)}
          </g>
        </g>
        {outside.map(cardEl)}
      </svg>
    </Panel>
  );
}
