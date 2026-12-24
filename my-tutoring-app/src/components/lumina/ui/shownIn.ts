/** For tests: what a child sees in an element, its words and its pictures, with a drawing read as the emoji it stands for. A painted place carries a <style>, which nobody sees. */
export const shownIn = (el: Element | null): string => Array.from(el?.childNodes ?? [])
  .map(n => (n instanceof HTMLImageElement ? n.alt : n.nodeName.toLowerCase() === 'style' ? '' : n instanceof Element ? shownIn(n) : n.textContent ?? '')).join('');
