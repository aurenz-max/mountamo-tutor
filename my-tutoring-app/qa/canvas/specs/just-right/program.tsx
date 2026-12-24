function Display({ params, lumina }) {
  // Just right (preschool, age 3): the Goldilocks idea, too this, too that, just right, found by trying. A friend has
  // three hats, three bowls of soup or three baths. The child taps one and the friend tries it. A hat that is too big
  // falls over the eyes and one that is too small sits on top; hot soup steams, cold soup has ice in it. The friend shows
  // what each one is like, and the child keeps the one that was asked for.
  // It stands in the kit's Art.Scene (a kitchen for soup, a room otherwise); each try pops onto the friend with a puff
  // (a splash for a bath), the same for every one. params.what: 'hat' | 'soup' | 'bath'. params.friend: a Buddy kind. params.size: the friend's size, 1 or 0.62.
  // params.each: hats: 3 sizes; soup and bath: 3 of 'hot' | 'cold' | 'right', left to right.
  const W = 680, H = 470, what = params.what || 'hat', size = Number(params.size) || 1;
  const each = (Array.isArray(params.each) && params.each.length ? params.each : [1.6, 1, 0.55]).slice(0, 3);
  const [go, setGo] = useState({ i: -1, n: 0 });
  const it = go.i < 0 ? null : each[go.i];
  const IS = what === 'hat' ? (it === null ? '' : it > size ? 'too big, over the eyes' : it < size ? 'too small, up on top' : 'the size of the head') : { hot: 'hot, with steam', cold: 'cold, with ice in it', right: 'warm' }[it];

  useEffect(() => { lumina.goal(it !== null && (what === 'hat' ? it === size : it === 'right')); lumina.scene({ friend: params.friend + (size < 1 ? ', a little one' : ''), trying: it === null ? 'nothing yet' : `${what} number ${go.i + 1}`, ...(it === null ? {} : { itIs: IS }) }); }, [go]);

  const trying = i => { setGo(g => ({ i, n: g.n + 1 })); playSound({ hat: 'pop', soup: 'munch', bath: 'splash' }[what]); };
  const C = [['#ef4444', '#7f1d1d'], ['#3b82f6', '#1e3a8a'], ['#facc15', '#854d0e']], X = [122, 340, 558];
  const steam = <g fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.95">{[-34, 0, 34].map(x => <path key={x} d={`M ${x} 0 q -11 -14 0 -27 q 11 -14 0 -27`} />)}</g>;
  const ice = <g stroke="#5b9cc4" strokeWidth="3" strokeLinejoin="round">{[[-34, -6, -12], [0, -12, 9], [32, -5, 20]].map(([x, y, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}><rect x="-13" y="-13" width="26" height="26" rx="5" fill="#d8f1fd" /><path d="M -6 5 L 5 -6" stroke="#fff" strokeWidth="4" /></g>)}</g>;
  const hat = ([c, d]) => <g stroke={d} strokeWidth="4" strokeLinejoin="round"><path d="M -30 -4 L -34 -62 H 34 L 30 -4 Z" fill={c} /><ellipse cy="-62" rx="34" ry="8" fill={c} /><path d="M -31 -22 Q 0 -13 31 -22 L 30 -6 Q 0 3 -30 -6 Z" fill="#fff" strokeWidth="2" /><ellipse rx="52" ry="11" fill={c} /></g>;
  const bowl = ([c, d], t) => <g><ellipse cy="36" rx="46" ry="7" fill="#000" opacity="0.2" /><path d="M -58 -8 Q -54 36 -22 38 H 22 Q 54 36 58 -8 Z" fill={c} stroke={Art.line(c)} strokeWidth="4" strokeLinejoin="round" /><path d="M -42 8 Q -36 24 -22 28" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.6" /><ellipse cy="-8" rx="58" ry="15" fill="#f59e3b" stroke={Art.line('#f59e3b')} strokeWidth="4" />{[[-26, -9], [8, -4], [28, -11], [-6, -14]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#b45309" opacity="0.6" />)}{t === 'hot' && <g><g transform="translate(-92 -2)">{steam}</g><g transform="translate(92 -2)">{steam}</g></g>}{t === 'cold' && <g transform="translate(0 -8)">{ice}</g>}</g>;
  const tub = ([c, d]) => <g><ellipse cy="46" rx="78" ry="8" fill="#000" opacity="0.2" /><path d="M -50 36 l -7 12 M 50 36 l 7 12" stroke="#b08930" strokeWidth="11" strokeLinecap="round" /><path d="M -84 -12 H 84 Q 82 40 46 42 H -46 Q -82 40 -84 -12 Z" fill={c} stroke={Art.line(c)} strokeWidth="4" strokeLinejoin="round" /><path d="M -68 2 Q -64 26 -44 31" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.6" /><rect x="-90" y="-19" width="180" height="13" rx="6" fill="#f8fafc" stroke={Art.line('#f8fafc')} strokeWidth="3.5" /></g>;
  const ITEM = { hat: i => <g transform={`translate(0 30) scale(${each[i]})`}>{hat(C[i])}</g>, soup: i => bowl(C[i]), bath: i => tub(C[i]) };
  const bath = what === 'bath', mood = it === 'hot' ? 'surprised' : 'calm', act = it === 'cold' ? 'shake' : it === 'right' ? (bath ? 'dance' : 'eat') : null;
  const FX = 340, FY = 312, headTop = FY - 145 * size;

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place={what === 'soup' ? 'kitchen' : size < 1 ? 'bedroom' : 'room'} time="day" ground={256} window={{ x: 54, y: 46, w: 120, h: 100 }}>
        <g style={{ pointerEvents: 'none' }}>
          <rect x="526" y="64" width="100" height="84" rx="6" fill="#000" opacity="0.15" /><rect x="520" y="58" width="100" height="84" rx="6" fill="#fff7e6" stroke="#a8682f" strokeWidth="8" /><path d="M 570 116 C 530 92 552 70 570 88 C 588 70 610 92 570 116 Z" fill="#f472b6" />
          <ellipse cx="340" cy="312" rx="180" ry="26" fill="#611c31" stroke="#e58aa6" strokeWidth="2.5" /><ellipse cx="340" cy="312" rx="180" ry="26" fill={Art.fill.shade} /><ellipse cx="340" cy="312" rx="162" ry="18" fill="none" stroke="#fde2ea" strokeWidth="4" strokeDasharray="13 9" />
          <Buddy kind={params.friend} x={FX} y={bath && it ? FY - 14 : FY} size={size} mood={mood} act={act} actKey={go.n} />
          {it !== null && what === 'hat' && <g transform={`translate(${FX} ${it > size ? headTop + 46 * size : it < size ? headTop - 4 : headTop}) scale(${it})`}><Art.Bounce key={go.n} play={go.n} kind="pop-in">{hat(C[go.i])}</Art.Bounce></g>}
          {it !== null && what === 'soup' && <g transform={`translate(${FX} ${FY - 34})`}><Art.Bounce key={go.n} play={go.n} kind="pop-in">{bowl(C[go.i], it)}</Art.Bounce></g>}
          {it !== null && bath && <g transform={`translate(${FX} ${FY - 34})`}><g transform="scale(1.15)">{tub(C[go.i])}</g>{it === 'hot' && <g><g transform="translate(-70 -32)">{steam}</g><g transform="translate(72 -32)">{steam}</g></g>}{it === 'cold' && <g><g transform="translate(-62 -24)">{ice}</g><g transform="translate(64 -24)">{ice}</g></g>}{it === 'right' && [[-84, 13], [-60, 17], [-36, 12], [40, 14], [64, 18], [88, 12]].map(([x, r]) => <circle key={x} cx={x} cy={-28} r={r} fill="#f0f9ff" stroke="#93c5e8" strokeWidth="2.5" />)}</g>}
          <Art.Burst x={FX} y={what === 'hat' ? headTop : FY - 40} kind={bath ? 'splash' : 'pop'} play={go.n} color={bath ? undefined : '#fde68a'} />
        </g>
        {each.map((_, i) => <g key={i} id={'try-' + i} onClick={() => trying(i)} style={{ cursor: 'pointer' }} transform={`translate(${X[i]} 402)`}><rect x="-92" y="-56" width="184" height="112" fill="transparent" />{what === 'soup' && <Art.Rug x={0} y={30} rx={84} ry={22} color="#fef3c7" />}<Art.Shadow x={0} y={36} w={170} h={9} /><g opacity={go.i === i ? 0.25 : 1}>{ITEM[what](i)}</g></g>)}
        </Art.Scene>
      </svg>
    </Panel>
  );
}
