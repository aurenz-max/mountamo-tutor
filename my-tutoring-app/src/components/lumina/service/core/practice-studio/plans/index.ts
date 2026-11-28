/** Studio plans written offline (PROTOTYPE, `../studioPlan.ts`). Plain data: the tester imports the list in the browser. */
import type { StudioPlan } from '../studioPlan';
import leverLift from './lever-lift.json';
import streamSettle from './stream-settle.json';
import truckTrips from './truck-trips.json';
import saveForIt from './save-for-it.json';
import patternSteps from './pattern-steps.json';
import rainGraph from './rain-graph.json';
import busStop from './bus-stop.json';
import snackJar from './snack-jar.json';
import stickerCompare from './sticker-compare.json';
import tenMoreBlocks from './ten-more-blocks.json';
import tradeTenOnes from './trade-ten-ones.json';

export const STUDIO_PLANS: readonly StudioPlan[] = [leverLift, streamSettle, truckTrips, saveForIt, patternSteps, rainGraph, busStop, snackJar, stickerCompare, tenMoreBlocks, tradeTenOnes] as unknown as StudioPlan[];

export const studioPlan = (id: string) => STUDIO_PLANS.find(p => p.id === id);
