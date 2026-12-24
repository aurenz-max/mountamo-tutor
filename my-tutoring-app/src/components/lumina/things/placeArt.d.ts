import type { ComponentType, ReactNode } from 'react';

/** The parts of the canvases' art kit that primitives use. All of it is drawn in the units of the <svg> it stands in. */
declare const Art: {
  Scene: ComponentType<{ w: number; h: number; place: string; ground?: number; time?: 'day' | 'dusk' | 'night'; clouds?: number; life?: boolean; decor?: boolean; sun?: boolean | { x: number; y: number }; moon?: false | { x: number; y: number }; seed?: number; children?: ReactNode }>;
  Bush: ComponentType<{ x: number; y: number; s?: number; color?: string; berries?: boolean }>;
  Shadow: ComponentType<{ x: number; y: number; w: number; h?: number; opacity?: number }>;
  Rock: ComponentType<{ x: number; y: number; s?: number; color?: string }>;
  Tree: ComponentType<{ x: number; y: number; s?: number; kind?: string }>;
  /** The gradients `fill` names. A `Scene` has them already; an <svg> without one needs these. */
  Defs: ComponentType<Record<string, never>>;
  fill: Record<string, string>;
};
export default Art;
