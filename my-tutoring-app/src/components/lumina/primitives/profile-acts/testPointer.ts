/** jsdom has no PointerEvent, so testing-library's pointer events lose clientX; tests install this one. */
export function installPointerEvent(): void {
  if (typeof window === 'undefined' || 'PointerEvent' in window) return;
  class PointerEventShim extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
    }
  }
  (window as unknown as { PointerEvent: typeof MouseEvent }).PointerEvent = PointerEventShim;
}

/** A rect for jsdom, which lays nothing out. */
export const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
