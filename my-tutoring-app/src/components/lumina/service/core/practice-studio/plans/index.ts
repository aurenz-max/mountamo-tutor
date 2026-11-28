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
import openATen from './open-a-ten.json';
import hundredHops from './hundred-hops.json';
import fiveMinuteHand from './five-minute-hand.json';
import endTime from './end-time.json';
import payThePrice from './pay-the-price.json';
import pictureKey from './picture-key.json';
import splitTheTray from './split-the-tray.json';
import tensTimes from './tens-times.json';
import partialRows from './partial-rows.json';
import everyRectangle from './every-rectangle.json';

export const STUDIO_PLANS: readonly StudioPlan[] = [leverLift, streamSettle, truckTrips, saveForIt, patternSteps, rainGraph, busStop, snackJar, stickerCompare, tenMoreBlocks, tradeTenOnes, openATen, hundredHops, fiveMinuteHand, endTime, payThePrice, pictureKey, splitTheTray, tensTimes, partialRows, everyRectangle] as unknown as StudioPlan[];

export const studioPlan = (id: string) => STUDIO_PLANS.find(p => p.id === id);
