function Display({ params, lumina }) {
  // All gone! (preschool, age 4): none is a number of things too. Birds sit on three branches, or ducks swim on three
  // ponds, and one place has none. A squirrel (a frog at the ponds) looks for a place to sit. The child taps a place and it
  // hops there, beside whoever is there. Another tap moves it on.
  // params.counts: three different numbers, 0-4, left to right. params.want: the number asked for. params.ponds: true for
  // ducks on ponds. It stands in the kit's Art.Scene (a meadow with no loose flowers, birds or butterfly, so only the
  // counted birds and ducks are seen); every move hops the squirrel or frog and puffs leaves or a splash where it lands.
  const W = 680, H = 450, ponds = !!params.ponds;
  const counts = (Array.isArray(params.counts) && params.counts.length === 3 ? params.counts : [2, 0, 1]).map(n => Math.max(0, Math.min(4, Number(n) || 0)));
  const X = [124, 340, 556], Y = ponds ? [262, 228, 262] : [214, 162, 214];
  const [pick, setPick] = useState(null), [hops, setHops] = useState(0);
  const say = ponds ? 'ducks' : 'birds', who = ponds ? 'frog' : 'squirrel', SIDE = ['on the left', 'in the middle', 'on the right'];

  useEffect(() => { lumina.goal(pick !== null && counts[pick] === Number(params.want)); lumina.scene({ [`${say}FromTheLeft`]: counts, [who]: pick === null ? 'waiting on the grass' : `${SIDE[pick]}, where there are ${counts[pick]} ${say}` }); }, [pick]);

  const SPOT = { 0: [], 1: [[-22, 0]], 2: [[-58, 0], [-8, 0]], 3: [[-66, 0], [-22, 0], [22, 0]], 4: [[-72, 0], [-34, 0], [4, 0], [42, 0]] };
  const bird = x => <g key={x} transform={`translate(${x} 0)`}><Drawn thing="bird" x="0" y="-19.8" textAnchor="middle" dominantBaseline="central" fontSize="47.0" lift /></g>;
  const duck = (x, y) => <g key={x} transform={`translate(${x} ${y})`}><clipPath id="agSwim"><rect x="-40" y="-60" width="80" height="70" /></clipPath><g clipPath="url(#agSwim)"><Drawn thing="duck" x="0" y="-6.7" textAnchor="middle" dominantBaseline="central" fontSize="48.5" lift /></g><path d="M -24 10 Q 0 17 24 10" fill="none" stroke="#dff3fd" strokeWidth="3" strokeLinecap="round" /></g>;
  const guest = pick === null ? { x: 340, y: ponds ? 392 : 384 } : ponds ? { x: X[pick] + 62, y: Y[pick] - 34 } : { x: X[pick] + (pick === 2 ? 72 : 74), y: Y[pick] - 42 };

  return (
    <Panel>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <Art.Scene w={W} h={H} place="meadow" ground={ponds ? 148 : 330} decor={false} life={false} sun={ponds ? false : { x: 620, y: 56 }} clouds={ponds ? 1 : 2}>
        <g style={{ pointerEvents: 'none' }}>
{[[40, 424], [150, 430], [250, 418], [440, 426], [540, 420], [650, 428]].map(([x, y]) => <path key={x} d={`M ${x} ${y} l -5 -13 M ${x} ${y} v -16 M ${x} ${y} l 5 -13`} stroke="#4d8a38" strokeWidth="3" strokeLinecap="round" />)}
          {!ponds && <g>{/* three young trees, each with one branch */}{X.map((x, i) => <g key={i}><Art.Shadow x={x} y={348} w={110} /><path d={`M ${x - 13} 346 Q ${x - 5} 270 ${x - 10} ${Y[i] - 70} H ${x + 10} Q ${x + 5} 270 ${x + 15} 346 Z`} fill="#96602f" stroke="#ffb36e" strokeWidth="3" /><path d={`M ${x - 13} 346 Q ${x - 5} 270 ${x - 10} ${Y[i] - 70} H ${x + 10} Q ${x + 5} 270 ${x + 15} 346 Z`} fill={Art.fill.cylinder} /><path d={`M ${x - 6} 340 Q ${x + 1} 260 ${x - 3} ${Y[i] - 60} M ${x + 5} 340 Q ${x - 1} 270 ${x + 4} ${Y[i] - 50}`} fill="none" stroke="#5b3415" strokeOpacity="0.6" strokeWidth="2" /><Art.Bush x={x} y={Y[i] - 92} s={1.15} /><Art.Bush x={x - 34} y={Y[i] - 62} s={0.95} /><Art.Bush x={x + 34} y={Y[i] - 62} s={0.95} /></g>)}</g>}
        </g>
        {(t => [(t + 1) % 3, t, (t + 2) % 3])(Math.max(0, counts.indexOf(Number(params.want)))).map(i => <g key={i} id={'place-' + i} onClick={() => { setPick(i); setHops(n => n + 1); }} style={{ cursor: 'pointer' }} transform={`translate(${X[i]} ${Y[i]})`}>
          <rect x="-104" y="-70" width="208" height={ponds ? 120 : 108} fill="transparent" />
          {ponds ? <g><ellipse cy="10" rx="102" ry="42" fill="#8a6a3a" /><ellipse cy="10" rx="102" ry="42" fill={Art.fill.soil} opacity="0.5" /><ellipse cy="13" rx="94" ry="35" fill="#0b3550" /><ellipse cy="8" rx="92" ry="34" fill="#4fb0e2" /><ellipse cy="8" rx="92" ry="34" fill={Art.fill.water} /><path d="M -60 22 q 12 -7 24 0 t 24 0 M 14 -14 q 12 -7 24 0 t 24 0" fill="none" stroke="#dff3fd" strokeWidth="3.5" strokeLinecap="round" />{SPOT[counts[i]].map(([x], k) => duck(x * 1.02, k % 2 ? 14 : 0))}</g>
            : <g><path d="M -98 4 Q -50 -6 0 2 Q 50 -6 100 2 L 98 14 Q 50 8 0 18 Q -50 8 -98 16 Z" fill="#96602f" stroke="#ffb36e" strokeWidth="3" strokeLinejoin="round" /><path d="M -98 4 Q -50 -6 0 2 Q 50 -6 100 2 L 98 14 Q 50 8 0 18 Q -50 8 -98 16 Z" fill={Art.fill.shade} />{SPOT[counts[i]].map(([x]) => bird(x))}</g>}
        </g>)}
        <g style={{ pointerEvents: 'none', transform: `translate(${guest.x}px, ${guest.y}px)`, transition: 'transform .4s ease-out' }}><Art.Shadow x={0} y={30} w={56} /><Art.Bounce play={hops} kind="hop"><Drawn textAnchor="middle" dominantBaseline="central" fontSize="64">{ponds ? '🐸' : '🐿️'}</Drawn></Art.Bounce></g>
        <Art.Burst x={guest.x} y={guest.y + 24} kind={ponds ? 'splash' : 'leaves'} play={hops} />
        </Art.Scene>
      </svg>
    </Panel>
  );
}
