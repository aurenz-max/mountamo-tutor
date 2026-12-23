'use client';

import { useEffect, useRef, useState } from 'react';

export type LivingAnimalId = 'dog' | 'cat' | 'elephant';

/** What `public/live-animals/live.js` hands back. */
export interface LivingAnimalHandle {
  treats: string[];
  /** The child picks up a treat: pass the pointerdown event. It follows the finger and drops where it is let go. */
  offer(treat: string, e: { pointerId: number; clientX: number; clientY: number }): void;
  /** Gives a treat without dragging. */
  give(treat: string): void;
  mute(quiet: boolean): void;
  free(): void;
}

interface Props {
  animal: LivingAnimalId;
  className?: string;
  /** The still picture for a device that cannot draw it. */
  still?: string;
  sound?: boolean;
  /** Plain words for what it is doing, such as "purring". */
  onDoing?: (words: string) => void;
  onReady?: (animal: LivingAnimalHandle) => void;
}

/**
 * A 3D animal that looks at the child's finger, enjoys being stroked and takes food. The drawing code is a plain module in `public/`, fetched
 * only when an animal is shown, so no other page carries it. See the "Living animals" section of `.claude/skills/draw-picture/SKILL.md`.
 */
export function LivingAnimal({ animal, className, still, sound = true, onDoing, onReady }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<LivingAnimalHandle | null>(null);
  const latest = useRef({ onDoing, onReady, sound });
  latest.current = { onDoing, onReady, sound };
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    let gone = false;
    setFailed(false);
    const load = async () => {
      const url = '/live-animals/live.js';
      const { live } = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url);
      if (gone || !canvas.current) return;
      const made: LivingAnimalHandle = await live(canvas.current, animal, {
        sound: latest.current.sound,
        // The browser took the drawing surface away (a tablet does this when it is short of memory): start again on a new canvas.
        onDoing: (words: string) => { if (gone) return; if (words === 'lost') setTurn(n => n + 1); else latest.current.onDoing?.(words); },
      });
      if (gone) { made.free(); return; }
      handle.current = made;
      latest.current.onReady?.(made);
    };
    load().catch((e) => { console.warn('LivingAnimal:', e); if (!gone) setFailed(true); });
    return () => { gone = true; handle.current?.free(); handle.current = null; };
  }, [animal, turn]);

  useEffect(() => { handle.current?.mute(!sound); }, [sound]);

  if (failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return still ? <img src={still} alt={animal} className={className} /> : null;
  }
  return <canvas key={`${animal}-${turn}`} ref={canvas} className={className} role="img" aria-label={`A living ${animal}`} style={{ touchAction: 'none' }} />;
}
