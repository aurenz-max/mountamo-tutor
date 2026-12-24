import type { ComponentType, ReactNode } from 'react';

/** The parts of the canvases' art kit that primitives use. All of it is drawn in the units of the <svg> it stands in. */
declare const Art: {
  Scene: ComponentType<{ w: number; h: number; place: string; ground?: number; time?: 'day' | 'dusk' | 'night'; clouds?: number; life?: boolean; decor?: boolean; sun?: boolean | { x: number; y: number }; seed?: number; children?: ReactNode }>;
  Bush: ComponentType<{ x: number; y: number; s?: number; color?: string; berries?: boolean }>;
  Shadow: ComponentType<{ x: number; y: number; w: number; h?: number; opacity?: number }>;
  fill: Record<string, string>;
};
export default Art;
