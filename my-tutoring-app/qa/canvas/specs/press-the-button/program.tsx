function Display({ params, lumina }) {
  // Preschool starter: finish, then press Check. A snowman has lost one thing. The child drags it to him. Once he has it,
  // he looks down and points down, and his red bird flies to the bottom edge, over the place Check is, and pecks.
  // params.lost: 'hat' or 'nose'. params.who: where it is, 'snow' (on the ground), 'cat' (on the cat) or 'rabbit' (by the rabbit).
  const W = 680, H = 452, G = 400, SX = 236;
  const nose = params.lost === 'nose', who = ['snow', 'cat', 'rabbit'].includes(params.who) ? params.who : 'snow';
  const start = who === 'cat' ? { x: 540, y: 252 } : who === 'rabbit' ? { x: 448, y: 352 } : { x: 420, y: 366 };
  const home = nose ? { x: SX + 6, y: 149 } : { x: SX, y: 82 }; // where it belongs on the snowman
  const thing = nose ? 'carrot' : 'hat';
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(start);
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const onAnimal = who === 'cat' && (at.x === start.x && at.y === start.y);
  useEffect(() => {
    lumina.goal(on);
    lumina.scene({ [thing]: on ? 'on the snowman' : onAnimal ? "on the cat's head" : who === 'rabbit' && (at.x === start.x && at.y === start.y) ? 'in front of the rabbit' : 'on the snow', snowman: on ? 'looking down at the place to press' : nose ? 'no nose' : 'no hat', bird: on ? 'pecking at the bottom edge' : "on the snowman's arm" });
  }, [on, at]);

  const point = e => svgPoint(svgRef.current, e);
  const grab = e => { if (drag) return; e.preventDefault(); svgRef.current.setPointerCapture(e.pointerId); const p = point(e); setDrag({ finger: e.pointerId, x: p.x, y: p.y, x0: p.x, y0: p.y }); };
  const onMove = e => { if (!drag || e.pointerId !== drag.finger) return; const p = point(e); setDrag(d => (d ? { ...d, x: p.x, y: p.y } : null)); };
  const onUp = e => {
    if (!drag || e.pointerId !== drag.finger) return;
    const p = point(e), moved = Math.abs(p.x - drag.x0) + Math.abs(p.y - drag.y0);
    setDrag(null);
    if (moved < 12) return;
    if (Math.abs(p.x - SX) < 118) { setOn(true); return; }
    setOn(false);
    // let go over the cat or the rabbit, it goes back to them: the cat wears the hat again
    const back = who !== 'snow' && Math.abs(p.x - 548) < 92;
    setAt(back ? start : { x: Math.max(60, Math.min(W - (nose ? 96 : 60), p.x)), y: Math.max(340, Math.min(380, p.y)) });
  };

  const hat = <g>
    <ellipse cy="20" rx="58" ry="13" fill="#111827" /><ellipse cy="17" rx="58" ry="12" fill="#1f2937" stroke="#030712" strokeWidth="1.5" />
    <path d="M -36 17 L -40 -44 Q 0 -54 40 -44 L 36 17 Q 0 28 -36 17 Z" fill="#1f2937" stroke="#030712" strokeWidth="1.5" /><path d="M -36 17 L -40 -44 Q 0 -54 40 -44 L 36 17 Q 0 28 -36 17 Z" fill="url(#pbSide)" />
    <ellipse cy="-45" rx="40" ry="9" fill="#374151" /><path d="M -37 6 L -38 -8 Q 0 4 38 -8 L 37 6 Q 0 18 -37 6 Z" fill="#dc2626" /><path d="M 16 2 l 14 -14 l 8 10 l -10 8 Z" fill="#16a34a" /><circle cx="26" cy="0" r="4" fill="#fbbf24" />
  </g>;
  const carrot = <g><path d="M -8 -13 Q 6 -18 14 -10 L 66 6 Q 70 8 65 10 L 12 14 Q -4 14 -8 -13 Z" fill="#f97316" stroke="#9a3412" strokeWidth="2" /><path d="M -8 -13 Q 6 -18 14 -10 L 66 6" fill="none" stroke="#fed7aa" strokeWidth="3" opacity="0.7" />{[12, 26, 40].map(x => <path key={x} d={`M ${x} ${-6 + x * 0.12} q 3 5 -1 9`} stroke="#c2410c" strokeWidth="2" fill="none" />)}</g>;
  const body = nose ? carrot : hat;
  const pos = drag ? drag : on ? home : at;
  const eye = on ? { x: 2, y: 5 } : { x: 3, y: 0 };
  const ball = (y, r) => <g><circle cy={y} r={r} fill="#fff" /><circle cy={y} r={r} fill="url(#pbSnow)" stroke="#93b4d4" strokeWidth="2" /></g>;
  const pine = (x, y, s) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-5" y="-14" width="10" height="18" fill="#6b4423" />{[0, 1, 2].map(k => <g key={k}><path d={`M ${-38 + k * 8} ${-10 - k * 26} L 0 ${-58 - k * 26} L ${38 - k * 8} ${-10 - k * 26} Z`} fill={['#14532d', '#166534', '#15803d'][k]} /><path d={`M ${-26 + k * 6} ${-25 - k * 26} L 0 ${-58 - k * 26} L ${18 - k * 4} ${-36 - k * 26} Q 2 ${-30 - k * 26} ${-26 + k * 6} ${-25 - k * 26} Z`} fill="#f8fafc" opacity="0.92" /></g>)}</g>;

  return (
    <Panel>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { if (drag && e.pointerId === drag.finger) setDrag(null); }}
        style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'none', userSelect: 'none' }}>
        <defs>
          <linearGradient id="pbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b82c4" /><stop offset="1" stopColor="#dbeefb" /></linearGradient>
          <linearGradient id="pbGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f8fcff" /><stop offset="1" stopColor="#c7dcee" /></linearGradient>
          <radialGradient id="pbSnow" cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#fff" /><stop offset="0.55" stopColor="#eef5fb" /><stop offset="1" stopColor="#a5c3de" /></radialGradient>
          <linearGradient id="pbSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0.28" /><stop offset="0.4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.4" /></linearGradient>
          <style>{`.pbFall{animation:pbFall 9s linear infinite}@keyframes pbFall{from{transform:translateY(-60px)}to{transform:translateY(440px)}}.pbPeck{animation:pbPeck .7s ease-in-out infinite}@keyframes pbPeck{0%,60%,100%{transform:rotate(0)}30%{transform:rotate(38deg)}}.pbTail{animation:pbTail 2.4s ease-in-out infinite;transform-origin:34px -10px}@keyframes pbTail{50%{transform:rotate(14deg)}}.pbWave{animation:pbWave .7s ease-in-out infinite alternate}@keyframes pbWave{to{transform:rotate(9deg)}}`}</style>
        </defs>
        <g style={{ pointerEvents: 'none' }}>
          <rect width={W} height={H} fill="#0f172a" /><rect width={W} height={H} rx="14" fill="url(#pbSky)" />
          <circle cx="590" cy="60" r="26" fill="#fef3c7" /><circle cx="590" cy="60" r="42" fill="#fef3c7" opacity="0.3" />
          <path d="M 0 290 L 90 176 L 150 246 L 240 152 L 350 270 L 440 190 L 540 262 L 620 200 L 680 260 V 340 H 0 Z" fill="#9db9d6" /><path d="M 90 176 L 112 202 L 92 210 L 70 202 Z M 240 152 L 270 184 L 244 196 L 212 184 Z M 440 190 L 464 210 L 440 216 L 416 210 Z" fill="#fff" />
          <path d="M 0 310 Q 130 250 300 296 T 680 280 V 452 H 0 Z" fill="#e3eff9" />
          <g transform="translate(598 300)"><rect x="-46" y="-56" width="92" height="56" fill="#a0522d" /><rect x="-46" y="-56" width="92" height="56" fill="url(#pbSide)" /><path d="M -60 -54 L 0 -104 L 60 -54 Z" fill="#7f1d1d" /><path d="M -62 -50 L 0 -108 L 62 -50 Q 40 -66 0 -92 Q -40 -62 -62 -50 Z" fill="#fff" /><rect x="-32" y="-40" width="24" height="22" fill="#fde68a" stroke="#fff" strokeWidth="3" /><rect x="8" y="-38" width="24" height="38" fill="#713f12" /><rect x="24" y="-112" width="14" height="32" fill="#92400e" /></g>
          {[[40, 326, 1], [96, 312, 0.7], [470, 300, 0.75], [652, 340, 0.8]].map(([x, y, s]) => pine(x, y, s))}
          <path d={`M 0 346 Q 200 318 380 346 T 680 340 V ${H - 14} Q 680 ${H} 666 ${H} H 14 Q 0 ${H} 0 ${H - 14} Z`} fill="url(#pbGround)" />
          {[[420, 418], [330, 430], [60, 420], [620, 426]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="50" ry="7" fill="#b9d2e8" opacity="0.6" />)}
        </g>
        <ellipse cx={SX + 14} cy={G} rx="112" ry="16" fill="#6b8fb3" opacity="0.45" />
        <g id="snowman" transform={`translate(${SX} 0)`}>
          <path d="M 50 226 L 128 196 M 108 204 L 118 178 M 112 202 L 134 208" stroke="#5b3a1c" strokeWidth="7" strokeLinecap="round" fill="none" />
          {on
            ? <g className="pbWave" style={{ transformOrigin: '-48px 226px' }}><path d="M -48 226 L -104 320" stroke="#5b3a1c" strokeWidth="7" strokeLinecap="round" /><rect x="-118" y="300" width="28" height="13" rx="6" fill="#fff" stroke="#7f1d1d" strokeWidth="2" transform="rotate(12 -104 306)" /><path d="M -120 314 Q -134 336 -124 350 L -120 384 Q -113 394 -106 384 L -104 352 Q -88 354 -90 340 Q -92 332 -88 318 Q -104 308 -120 314 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" /></g>
            : <g><path d="M -48 226 L -118 190 M -98 200 L -104 176 M -100 200 L -122 208" stroke="#5b3a1c" strokeWidth="7" strokeLinecap="round" fill="none" /></g>}
          {ball(322, 78)}{ball(222, 58)}{ball(142, 46)}
          {[204, 226, 248].map(y => <g key={y}><circle cy={y} r="6.5" fill="#1f2937" /><circle cx="-2" cy={y - 2} r="2" fill="#9ca3af" /></g>)}
          <path d="M -46 172 Q 0 200 46 172 L 48 186 Q 0 214 -48 186 Z" fill="#16a34a" /><path d="M 24 190 L 50 240 L 34 248 L 14 196 Z" fill="#15803d" /><path d="M -40 178 l 8 10 M -14 188 l 6 12 M 16 190 l 2 12" stroke="#fde047" strokeWidth="4" />
          {[-15, 17].map(x => <g key={x}><ellipse cx={x} cy="130" rx="9" ry="11" fill="#fff" stroke="#64748b" strokeWidth="1.5" /><circle cx={x + eye.x} cy={130 + eye.y} r="6" fill="#0f172a" style={{ transition: 'all .4s' }} /><circle cx={x + eye.x - 2} cy={128 + eye.y} r="2" fill="#fff" /></g>)}
          {[-18, -9, 0, 9, 18].map((x, i) => <circle key={x} cx={x + 2} cy={164 - Math.abs(x) * 0.25 + (on ? 2 - Math.abs(x) * 0.2 : 0)} r="3.4" fill="#1f2937" />)}
          {!nose && <path d="M 0 140 L 44 150 Q 46 152 43 153 L 2 154 Q -6 148 0 140 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.5" />}
          {nose && <g><g transform="translate(0 82)">{hat}</g></g>}
        </g>
        {who === 'cat' && <g id="cat" transform="translate(540 398)" style={{ pointerEvents: 'none' }}>
          <ellipse cy="0" rx="62" ry="11" fill="#6b8fb3" opacity="0.45" /><path className="pbTail" d="M 34 -10 C 78 -14 74 -70 92 -74" stroke="#ea8a2f" strokeWidth="15" fill="none" strokeLinecap="round" />
          <path d="M -42 0 Q -46 -78 0 -84 Q 46 -78 42 0 Z" fill="#f59e42" stroke="#9a4b10" strokeWidth="2" /><path d="M -20 0 Q -22 -56 0 -60 Q 22 -56 20 0 Z" fill="#fff3e0" />{[-20, 20].map(x => <ellipse key={x} cx={x} cy="-4" rx="17" ry="9" fill="#fff3e0" stroke="#9a4b10" strokeWidth="1.5" />)}
          <path d="M -38 -108 L -36 -146 L -10 -128 Z M 38 -108 L 36 -146 L 10 -128 Z" fill="#f59e42" stroke="#9a4b10" strokeWidth="2" /><path d="M -32 -118 L -31 -136 L -18 -126 Z M 32 -118 L 31 -136 L 18 -126 Z" fill="#fda4af" />
          <ellipse cy="-98" rx="44" ry="37" fill="#f59e42" stroke="#9a4b10" strokeWidth="2" /><path d="M 0 -134 V -118 M -14 -131 L -11 -118 M 14 -131 L 11 -118 M -43 -104 H -32 M 43 -104 H 32" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
          <ellipse cy="-84" rx="20" ry="14" fill="#fff3e0" />{[-17, 17].map(x => <g key={x}><ellipse cx={x} cy="-104" rx="8" ry="10" fill="#bef264" /><ellipse cx={x} cy="-104" rx="3.5" ry="9" fill="#111827" /></g>)}<path d="M -5 -92 H 5 L 0 -86 Z" fill="#e11d48" /><path d="M 0 -86 Q -8 -76 -13 -82 M 0 -86 Q 8 -76 13 -82" stroke="#111827" strokeWidth="2" fill="none" /><path d="M -20 -84 L -54 -90 M -20 -80 L -54 -78 M 20 -84 L 54 -90 M 20 -80 L 54 -78" stroke="#fff" strokeWidth="1.8" />
        </g>}
        {who === 'rabbit' && <g id="rabbit" transform="translate(556 398)" style={{ pointerEvents: 'none' }}>
          <ellipse cy="0" rx="60" ry="11" fill="#6b8fb3" opacity="0.45" /><circle cx="50" cy="-24" r="16" fill="#fff" stroke="#8b7d6b" strokeWidth="1.5" />
          <path d="M -40 0 Q -44 -74 0 -80 Q 48 -74 44 0 Z" fill="#b8a48c" stroke="#6b5a45" strokeWidth="2" /><ellipse cx="-8" cy="-30" rx="22" ry="28" fill="#efe4d2" />{[-22, 18].map(x => <ellipse key={x} cx={x} cy="-5" rx="21" ry="9" fill="#d6c6ae" stroke="#6b5a45" strokeWidth="1.5" />)}
          {[[-14, -8], [18, 10]].map(([x, r]) => <g key={x} transform={`rotate(${r} ${x} -130)`}><ellipse cx={x} cy="-164" rx="13" ry="40" fill="#b8a48c" stroke="#6b5a45" strokeWidth="2" /><ellipse cx={x} cy="-162" rx="6" ry="30" fill="#fda4af" /></g>)}
          <ellipse cy="-104" rx="38" ry="35" fill="#b8a48c" stroke="#6b5a45" strokeWidth="2" /><ellipse cx="-4" cy="-90" rx="20" ry="15" fill="#efe4d2" />{[-20, 12].map(x => <g key={x}><circle cx={x} cy="-110" r="7.5" fill="#111827" /><circle cx={x - 2} cy="-113" r="2.5" fill="#fff" /></g>)}<ellipse cx="-4" cy="-97" rx="6" ry="4" fill="#e11d48" /><path d="M -9 -86 v 10 h 10 v -10 Z" fill="#fff" stroke="#8b7d6b" strokeWidth="1" />
        </g>}
        <g style={{ pointerEvents: 'none' }}>{Array.from({ length: 16 }, (_, i) => <circle key={i} className="pbFall" style={{ animationDelay: `${-i * 1.3}s`, animationDuration: `${8 + (i % 4) * 2}s` }} cx={(i * 91) % W} cy="0" r={2 + (i % 3)} fill="#fff" opacity="0.85" />)}</g>
        {/* the bird: on his arm, or at the bottom edge pecking down at Check */}
        <g style={{ pointerEvents: 'none', transform: on ? 'translate(128px, 436px)' : `translate(${SX + 126}px, 194px)`, transition: 'transform 1.1s ease-in-out' }}>
          <g className={on ? 'pbPeck' : ''} style={{ transformOrigin: '0px -4px' }}><path d="M -22 -14 L -42 -24 L -40 -12 Z" fill="#991b1b" /><ellipse cx="-4" cy="-18" rx="21" ry="17" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" /><ellipse cx="2" cy="-13" rx="12" ry="11" fill="#fee2e2" /><path d="M -20 -22 Q -6 -30 2 -16 Q -12 -8 -20 -22 Z" fill="#991b1b" /><circle cx="10" cy="-32" r="13" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" /><path d="M 4 -43 L 6 -54 L 13 -44 Z" fill="#b91c1c" /><circle cx="13" cy="-34" r="3.4" fill="#111827" /><circle cx="14" cy="-35" r="1.2" fill="#fff" /><path d="M 21 -35 L 35 -30 L 21 -26 Z" fill="#f59e0b" /></g>
          <path d="M -6 -2 V 6 M 2 -2 V 6" stroke="#b45309" strokeWidth="2.5" />
        </g>
        <g id="lost" onPointerDown={grab} style={{ cursor: 'grab', touchAction: 'none', transform: `translate(${pos.x}px, ${pos.y}px)`, transition: drag ? 'none' : 'transform .3s cubic-bezier(.4,1.4,.6,1)' }}>
          <rect x={nose ? -30 : -64} y={nose ? -44 : -62} width={nose ? 116 : 128} height={nose ? 88 : 104} fill="transparent" />
          {!drag && !on && !onAnimal && <ellipse cx={nose ? 26 : 0} cy={nose ? 18 : 32} rx={nose ? 46 : 62} ry="9" fill="#6b8fb3" opacity="0.45" />}
          <g transform={drag ? 'scale(1.08)' : on && nose ? 'scale(.8)' : nose ? 'scale(1.25)' : ''}>{body}</g>
        </g>
      </svg>
    </Panel>
  );
}
