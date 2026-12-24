function Display({ params, lumina }) {
  // Tap the parts (preschool, age 4): one real machine, animal or plant. The child taps a part, it lights up, and the
  // tutor says its name and one short sentence. Nothing is written, since the child does not read.
  // params.thing: a thing in things/views.json. params.view: 'parts' | 'inside' | 'whole'; the inside fades in
  // from the whole thing, and 'whole' is the thing as it really looks, with no part coloured.
  // params.want: how many different parts to tap, or params.find: the name of the one part to tap.
  const { thing, find } = params, want = Number(params.want) || 3, inside = params.view === 'inside';
  const [view, setView] = useState(inside ? 'whole' : params.view);
  const [names, setNames] = useState([]);
  const [lit, setLit] = useState(null);
  const [heard, setHeard] = useState([]);
  const [met, setMet] = useState(false);
  const [taps, setTaps] = useState(0);

  // The whole thing first, then its shell goes faint: the child sees what they are looking into.
  useEffect(() => { if (!inside) return; const t = setTimeout(() => setView('inside'), 1100); return () => clearTimeout(t); }, []);
  // The part stays lit while the tutor says it. The work is done a moment later, so the last part is heard too.
  const done = find ? lit === find : heard.length >= want;
  useEffect(() => { if (!done) { setMet(false); return; } const t = setTimeout(() => setMet(true), find ? 900 : 2200); return () => clearTimeout(t); }, [done, taps]);
  useEffect(() => { lumina.goal(met); }, [met]);
  useEffect(() => {
    lumina.scene({ thing, showing: view === 'inside' ? 'its inside' : view === 'parts' ? 'its parts, each in its own colour' : 'the whole thing', partsToTap: names.map(n => n.name), litNow: lit || 'nothing', ...(find ? {} : { differentPartsTapped: heard.length }) });
  }, [view, names, lit, heard]);

  const tap = (name) => {
    if (!name || view !== params.view) return;
    setLit(name); setTaps(n => n + 1);
    setHeard(h => (h.includes(name) ? h : [...h, name]));
    lumina.say({ part: name, of: thing, view: inside ? 'inside' : 'parts' });
    if (find && name !== find) lumina.event('wrong-try', name);
  };
  const colour = (name) => (names.find(n => n.name === name) || {}).color || '#e2e8f0';

  return (
    <div>{/* No frame round the picture: on a phone every bit of width makes the parts easier to touch. */}
      <Views id="part" thing={thing} view={view} lit={lit} onTap={tap} onReady={v => setNames(v[params.view === 'whole' ? 'parts' : params.view] || [])}>
        {({ x, y, w, h }) => (find ? null : <g style={{ pointerEvents: 'none' }}>
          {/* One light for each part to find, in the colour of the part that lit it. */}
          {Array.from({ length: want }, (_, i) => <g key={i} transform={`translate(${x + w - 34 - (want - 1 - i) * 52} ${y + 34})`}>
            <circle r="17" fill={heard[i] ? colour(heard[i]) : '#0b1224'} stroke={heard[i] ? '#fff' : '#64748b'} strokeWidth="3" />{heard[i] && <circle cx="-5" cy="-6" r="5" fill="#fff" opacity="0.75" />}
          </g>)}
        </g>)}
      </Views>
    </div>
  );
}
