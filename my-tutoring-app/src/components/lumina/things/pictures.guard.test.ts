/**
 * PRINCIPLES.md 8, in this order: our drawing; when we have not drawn the thing, its stored picture (made once by the backend,
 * kept in the bucket and reused); never a picture the lesson writer drew itself. A picture is asked of the image model only when
 * no library drawing fits. Every activity that asks for one
 * must look in the library first, or be listed here with the reason the library cannot serve it, so a new activity cannot
 * skip the library unseen.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const LUMINA = join(__dirname, '..');
const LIBRARY = /useStoredPicture|drawnThingNamed|drawnThingsNamed|LuminaSubjectPicture|useSubjectDrawing|useNamedDrawings|findPicture|usePictureSet|viewedThing|LuminaThreeViews|LuminaFilm|things\/film/;

/** Asks the image model with no library step, and why. An entry is removed when its activity gains one. */
const NO_LIBRARY_STEP: Record<string, string> = {
  'primitives/ConceptCard.tsx': 'a picture of an idea, not of one named thing',
  'primitives/CuratorBrief.tsx': 'a scene for the lesson opening, written for its topic',
  'primitives/DetailDrawer.tsx': 'a picture of a detail of the topic, not of one named thing',
  'primitives/FeatureExhibit.tsx': 'a scene for a feature of the topic',
  'primitives/FoundationExplorer.tsx': 'a diagram coloured by the concepts it teaches',
  'primitives/ImagePanel.tsx': 'OPEN: labels are placed on the picture; the library views carry part positions (PRINCIPLES.md 8 Sweep)',
  'primitives/visual-primitives/biology/AdaptationInvestigator.tsx': 'a picture of one adaptation at work, not the whole animal',
  'primitives/visual-primitives/biology/MicroscopeViewer.tsx': 'a view through a microscope',
  'primitives/visual-primitives/biology/ProcessAnimator.tsx': 'a stage of a process, drawn from inside',
  'primitives/visual-primitives/literacy/InteractiveBook.tsx': 'a page of a story',
};

/**
 * Generators that ask the image model on the server, and why. They were outside this guard until 2026-12-28, when a deep dive
 * showed a pre-reader an author's drawing that mixed a backhoe and an excavator (Chris: "image library only please").
 */
const SERVER_NO_LIBRARY_STEP: Record<string, string> = {
  'service/biology/generate-compare-contrast-with-images.ts': 'the component shows the library drawing when one fits (CompareContrast.tsx)',
  'service/biology/generate-species-profile.ts': 'the component shows the library drawing when one fits (SpeciesProfile.tsx)',
  'service/image-comparison/generate-image-comparison.ts': 'a before and after of one scene, drawn from the same picture',
  'service/image-panel/generate-image-panel.ts': 'OPEN: as ImagePanel.tsx',
  'service/live-support/generate-support-image.ts': 'a picture of the help the tutor gives, made in the moment',
};

const files = (dir: string, out: string[] = []): string[] => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$|Tester\.tsx$/.test(name)) out.push(path);
  }
  return out;
};

describe('activities look in the picture library before asking the image model', () => {
  const askers = files(join(LUMINA, 'primitives')).filter(f => /\bdrawPicture\(/.test(readFileSync(f, 'utf8')));
  const rel = (f: string) => relative(LUMINA, f).split('\\').join('/');

  it('every activity that asks for a picture looks in the library first, or says why it cannot', () => {
    const skipping = askers.filter(f => !LIBRARY.test(readFileSync(f, 'utf8')) && !NO_LIBRARY_STEP[rel(f)]).map(rel);
    expect(skipping, 'Look in the library first (LuminaSubjectPicture, useNamedDrawings, drawnThingNamed), or add the file to NO_LIBRARY_STEP with the reason').toEqual([]);
  });

  it('every generator that asks for a picture is listed with its reason', () => {
    const askers = files(join(LUMINA, 'service')).filter(f => !rel(f).startsWith('service/pictures/') && /\bdrawPicture\(/.test(readFileSync(f, 'utf8'))).map(rel);
    expect(askers.filter(f => !SERVER_NO_LIBRARY_STEP[f]), 'Use the library drawing (things/), or list the generator in SERVER_NO_LIBRARY_STEP with the reason').toEqual([]);
    expect(Object.keys(SERVER_NO_LIBRARY_STEP).filter(f => !askers.includes(f)), 'listed but no longer asks').toEqual([]);
  });

  // Chris 12-29: "the backup for picture library is generated images that get stored into our GCS bucket". An activity that
  // shows only our drawings keeps that backup for a thing we have not drawn.
  it('keeps the stored-picture backup where an activity shows only our drawings', () => {
    const BACKUP = /useStoredPicture|usePictureSet|useActivityPictures/;
    const lost = ['primitives/visual-primitives/core/deep-dive/blocks/HeroImageBlock.tsx', 'primitives/visual-primitives/core/deep-dive/blocks/ProseBlock.tsx',
      'primitives/visual-primitives/core/wonder-walk/WonderWalk.tsx'].filter(f => !BACKUP.test(readFileSync(join(LUMINA, f), 'utf8')));
    expect(lost, 'Show the stored picture (utils/pictures.ts) when our drawing is missing').toEqual([]);
  });

  it('lists no activity that has stopped asking, or now looks in the library', () => {
    const stale = Object.keys(NO_LIBRARY_STEP).filter(f => {
      const path = join(LUMINA, f);
      try { const s = readFileSync(path, 'utf8'); return !/\bdrawPicture\(/.test(s) || LIBRARY.test(s); } catch { return true; }
    });
    expect(stale).toEqual([]);
  });
});
