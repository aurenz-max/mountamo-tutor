import { useEffect, useRef, useState } from 'react';
import { hasBegun, lineSeconds, shotAt, type FilmShot } from '../../things/film';

/** How long the film waits for the tutor's first words before it starts without them. */
const PATIENCE_S = 7;
/** Silence this long after the last line means the tutor has finished. */
const QUIET_S = 0.8;
/** The most the last shot waits for a tutor who is still speaking. */
const LINGER_S = 15;

interface Said { role: string; content: string; timestamp: number }

/**
 * Which shot is on, while the live tutor reads the film's lines. The film starts when the tutor's voice reaches the first line,
 * goes from line to line at a storyteller's pace, and is over once the last line has had its time and the tutor is quiet. With no
 * tutor it runs by the clock alone, and its words are on the screen. `run` changes each time the film is played.
 */
export function useNarration({ shots, run, playing, tutor, conversation, audible }: {
  shots: readonly FilmShot[]; run: string; playing: boolean; tutor: boolean; conversation: readonly Said[]; audible: boolean;
}): { index: number; over: boolean; waiting: boolean } {
  const [now, setNow] = useState({ run: '', index: 0, over: false, waiting: true });
  const live = useRef({ shots, tutor, conversation, audible });
  live.current = { shots, tutor, conversation, audible };

  useEffect(() => {
    if (!playing) return;
    const asked = Date.now(), length = live.current.shots.reduce((all, s) => all + lineSeconds(s.line), 0);
    let began = live.current.tutor ? 0 : asked, quietFrom = asked;
    const show = (next: { index: number; over: boolean; waiting: boolean }) =>
      setNow(was => (was.run === run && was.index === next.index && was.over === next.over && was.waiting === next.waiting ? was : { run, ...next }));
    const tick = () => {
      const { shots, tutor, conversation, audible } = live.current, t = Date.now();
      if (audible) quietFrom = t;
      if (!began) {
        const heard = conversation.filter(m => m.role === 'assistant' && m.timestamp >= asked).map(m => m.content).join('');
        if (!tutor || t - asked > PATIENCE_S * 1000 || (audible && hasBegun(heard, shots[0]?.line ?? ''))) began = t;
        else { show({ index: 0, over: false, waiting: true }); return; }
      }
      const { index, over } = shotAt(shots, (t - began) / 1000);
      const quiet = !tutor || t - quietFrom > QUIET_S * 1000 || t - began > (length + LINGER_S) * 1000;
      show({ index, over: over && quiet, waiting: false });
      if (over && quiet) clearInterval(clock);
    };
    const clock = setInterval(tick, 150);
    show({ index: 0, over: false, waiting: !began });
    return () => clearInterval(clock);
  }, [run, playing]);

  return now.run === run ? now : { index: 0, over: false, waiting: true };
}
