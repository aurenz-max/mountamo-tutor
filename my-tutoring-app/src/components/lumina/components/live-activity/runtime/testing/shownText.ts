/**
 * What an element shows a child, as text: its words, with every picture read as the emoji it stands for. A drawing from the
 * library is an image named by its emoji, so `textContent` alone would miss it, and "the answer's picture is not on screen"
 * would pass whatever the screen shows.
 */
export function shownText(root: Element | null | undefined): string {
  if (!root) return '';
  if (root instanceof HTMLImageElement) return root.alt;
  return Array.from(root.childNodes, (n) => n instanceof Element ? shownText(n) : n.nodeType === Node.TEXT_NODE ? n.textContent ?? '' : '').join('');
}
