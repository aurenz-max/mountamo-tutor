function Display({ params, lumina }) {
  // Little shop (ready for kindergarten): keep a few things in mind, then get them. A paper list shows two to four pictures
  // while the shop's shutter is down. Then the list folds and the shutter rolls up. The child taps the things that were on
  // the list and they go in the basket; a tap puts one back. A tap on the folded list opens it for another look, and the
  // shutter comes down while it is open, so the list and the shelf are never seen together.
  // params.list: 2-4 names. params.shelf: six names, every one on the list among them.
  const W = 680, H = 460, LOOK = 5000;
  const PIC = { apple: '🍎', 'green apple': '🍎', banana: '🍌', milk: '🥛', bread: '🍞', carrot: '🥕', cheese: '🧀', egg: '🥚', grapes: '🍇', fish: '🐟', corn: '🌽', cookie: '🍪' };
  // The library has one apple, a red one; the green apple is the same drawing with its hue turned.
  const tint = n => (n === 'green apple' ? 'hue-rotate(95deg) saturate(0.9)' : undefined);
  const shelf = (Array.isArray(params.shelf) && params.shelf.length ? params.shelf : ['apple', 'milk', 'bread', 'carrot', 'cheese', 'egg']).filter(n => PIC[n]).slice(0, 6);
  const list = (Array.isArray(params.list) && params.list.length ? params.list : ['milk', 'egg']).filter(n => shelf.includes(n)).slice(0, 4);
  const [open, setOpen] = useState(true); // the list is open and the shutter is down
  const [looks, setLooks] = useState(1);
  const [basket, setBasket] = useState([]); // shelf indexes, in the order they went in

  useEffect(() => { if (!open) return; const t = setTimeout(() => setOpen(false), LOOK); return () => clearTimeout(t); }, [open]);
  useEffect(() => {
    lumina.goal(basket.length === list.length && basket.every(i => list.includes(shelf[i])));
    lumina.scene({ ...(open ? { list: 'open', picturesOnTheList: list } : { list: 'folded' }), shopShutter: open ? 'down' : 'up', timesTheListWasOpened: looks, inTheBasket: basket.map(i => shelf[i]), stillOnTheShelf: open ? 'behind the shutter' : shelf.filter((n, i) => !basket.includes(i)) });
  }, [open, basket, looks]);

  const tapList = () => { if (open) setOpen(false); else { setOpen(true); setLooks(n => n + 1); } };
  const tapGood = i => { if (!open) setBasket(b => (b.includes(i) ? b.filter(x => x !== i) : [...b, i])); };
  const home = i => ({ x: 96 + (i % 3) * 130, y: i < 3 ? 128 : 264, s: 1 });
  const inBasket = i => { const k = basket.indexOf(i), n = basket.length, front = k < 3, row = front ? Math.min(3, n) : n - 3; return { x: 562 + ((front ? k : k - 3) - (row - 1) / 2) * 62, y: front ? 314 : 272, s: 0.72 }; };
  const good = i => { const p = basket.includes(i) ? inBasket(i) : home(i); return <g key={i} id={'good-' + i} onClick={() => tapGood(i)} style={{ cursor: open ? 'default' : 'pointer', transform: `translate(${p.x}px, ${p.y}px) scale(${p.s})`, transition: 'transform .4s cubic-bezier(.4,1.3,.6,1)' }}><rect x="-54" y="-52" width="108" height="100" fill="#fff" fillOpacity="0.001" />{!basket.includes(i) && <ellipse cy="43" rx="36" ry="6" fill="#000" opacity="0.2" />}<Drawn y="4" textAnchor="middle" dominantBaseline="central" fontSize="78" style={{ pointerEvents: 'none', filter: tint(shelf[i]) }}>{PIC[shelf[i]]}</Drawn></g>; };
  const onShelf = shelf.map((_, i) => i).filter(i => !basket.includes(i));
  const picAt = k => (list.length < 3 ? [0, -44 + k * 92] : [k === 2 && list.length === 3 ? 0 : k % 2 ? 42 : -42, k < 2 ? -44 : 50]);

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="lsWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12301f" /><stop offset="1" stopColor="#1c4a31" /></linearGradient>
          <linearGradient id="lsWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#69401f" /><stop offset="1" stopColor="#4c3119" /></linearGradient>
          <clipPath id="lsView"><rect width={W} height={H} rx="14" /></clipPath><clipPath id="lsShelf"><rect x="28" y="66" width="396" height="264" /></clipPath>
        </defs>
        <g clipPath="url(#lsView)">
          <g style={{ pointerEvents: 'none' }}>
            <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} fill="url(#lsWall)" />
            <rect y="372" width={W} height="88" fill="#4e341f" />{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <path key={i} d={`M ${i * 100 - 10} 372 L ${i * 130 - 120} 460`} stroke="#8a6238" strokeOpacity="0.35" strokeWidth="3" />)}<rect y="366" width={W} height="9" fill="#3b4e72" />
            {/* the shop: a cabinet with two shelves under a striped awning */}
            <ellipse cx="226" cy="392" rx="216" ry="11" fill="#000" opacity="0.22" /><rect x="16" y="56" width="420" height="334" rx="10" fill="url(#lsWood)" stroke="#6b3f1a" strokeWidth="4" /><rect x="28" y="66" width="396" height="264" fill="#fff3dc" stroke="#ffcd6e" strokeWidth="2.5" />
            {[174, 310].map(y => <g key={y}><rect x="28" y={y} width="396" height="14" fill="#c98a4b" stroke="#ffb76e" strokeWidth="2" /><rect x="28" y={y + 14} width="396" height="6" fill="#000" opacity="0.12" /></g>)}
            <rect x="30" y="340" width="392" height="40" rx="6" fill="#000" opacity="0.1" />{[118, 226, 334].map(x => <circle key={x} cx={x} cy="360" r="6" fill="#f3cf9d" stroke="#ffc26e" strokeWidth="2" />)}
            {/* the basket: its handle and the dark inside; the front is drawn over the things in it */}
            <ellipse cx="562" cy="440" rx="106" ry="10" fill="#000" opacity="0.25" /><path d="M 472 346 C 470 222 654 222 652 346" fill="none" stroke="#8a5523" strokeWidth="11" /><ellipse cx="562" cy="348" rx="102" ry="18" fill="#3b2208" />
          </g>
          {onShelf.map(good)}
          <g style={{ pointerEvents: 'none' }}>
            <g clipPath="url(#lsShelf)"><g style={{ transform: `translateY(${open ? 0 : -254}px)`, transition: 'transform .5s ease-in-out' }}><rect x="28" y="66" width="396" height="264" fill="#8fa3bd" />{Array.from({ length: 13 }, (_, i) => <g key={i}><rect x="28" y={66 + i * 20} width="396" height="9" fill="#b5c4d8" /><path d={`M 28 ${85 + i * 20} H 424`} stroke="#5d7089" strokeWidth="2" /></g>)}<rect x="196" y="300" width="60" height="14" rx="7" fill="#475569" /></g></g>
            <path d="M 24 22 H 428 L 444 70 H 8 Z" fill="#fff" stroke="#cbd5e1" strokeWidth="3" strokeLinejoin="round" />{[0, 2, 4, 6].map(k => <path key={k} d={`M ${24 + k * 57.7} 22 h 57.7 L ${8 + (k + 1) * 62.3} 70 h -62.3 Z`} fill="#2f9e6e" />)}{Array.from({ length: 7 }, (_, k) => <path key={k} d={`M ${8 + k * 62.3} 70 a 31.1 15 0 0 0 62.3 0 Z`} fill={k % 2 ? '#fff' : '#2f9e6e'} stroke="#14532d" strokeWidth="2" />)}
          </g>
          {basket.slice().sort((a, b) => basket.indexOf(b) - basket.indexOf(a)).map(good)}
          <g style={{ pointerEvents: 'none' }}><path d="M 460 352 H 664 L 646 426 Q 643 438 630 438 H 494 Q 481 438 478 426 Z" fill="#c98a4b" stroke="#ffb76e" strokeWidth="3" />{[0, 1, 2, 3].map(r => Array.from({ length: 7 }, (_, c) => <rect key={r + '-' + c} x={485 + c * 23 - (r % 2) * 6} y={362 + r * 18} width="20" height="13" rx="5" fill={(r + c) % 2 ? '#dba25f' : '#b87633'} stroke="#7c4a1a" strokeWidth="1" />))}<rect x="454" y="342" width="216" height="17" rx="8" fill="#a86a2c" stroke="#ffb76e" strokeWidth="2.5" /></g>
          {/* the list: open with its pictures, or folded */}
          <g id="list" onClick={tapList} style={{ cursor: 'pointer' }} transform="translate(562 124)">
            <rect x="-92" y="-104" width="184" height="212" fill="#fff" fillOpacity="0.001" style={{ pointerEvents: open ? 'auto' : 'none' }} />
            {open ? <g><rect x="-80" y="-92" width="172" height="200" rx="6" fill="#000" opacity="0.18" /><rect x="-86" y="-100" width="172" height="200" rx="6" fill="#fffdf5" stroke="#94a3b8" strokeWidth="2.5" />{list.map((n, k) => <Drawn key={n} x={picAt(k)[0]} y={picAt(k)[1]} textAnchor="middle" dominantBaseline="central" fontSize="62" style={{ filter: tint(n) }}>{PIC[n]}</Drawn>)}<circle cy="-92" r="9" fill="#ef4444" stroke="#ff6e6e" strokeWidth="2" /></g>
              : <g><rect x="-80" y="-72" width="172" height="104" rx="6" fill="#000" opacity="0.18" /><path d="M -86 -80 H 86 V 24 H -86 Z" fill="#fff7e0" stroke="#94a3b8" strokeWidth="2.5" /><path d="M -86 -80 L 0 -16 L 86 -80" fill="#fffdf5" stroke="#94a3b8" strokeWidth="2.5" strokeLinejoin="round" /><g transform="translate(0 -4)">{[-15, 15].map(x => <g key={x}><ellipse cx={x} rx="12" ry="17" fill="#fff" stroke="#334155" strokeWidth="2.5" /><circle cx={x + 4} cy="3" r="6" fill="#1e293b" /></g>)}</g></g>}
          </g>
        </g>
      </svg>
    </Panel>
  );
}
