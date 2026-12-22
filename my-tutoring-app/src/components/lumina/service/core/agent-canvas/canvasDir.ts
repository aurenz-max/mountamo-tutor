import { join } from 'node:path';

/**
 * The folder of saved canvases, their specs and the votes. LUMINA_CANVAS_DIR (process env) points the Windows app at
 * the checkout it was set up from, since the app itself ships without them.
 */
export const canvasDir = () => process.env.LUMINA_CANVAS_DIR || join(process.cwd(), 'qa', 'canvas');
