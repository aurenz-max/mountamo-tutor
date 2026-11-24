/** Studio plans written offline (PROTOTYPE, `../studioPlan.ts`). Plain data: the tester imports the list in the browser. */
import type { StudioPlan } from '../studioPlan';
import leverLift from './lever-lift.json';
import streamSettle from './stream-settle.json';
import truckTrips from './truck-trips.json';
import saveForIt from './save-for-it.json';
import patternSteps from './pattern-steps.json';
import rainGraph from './rain-graph.json';

export const STUDIO_PLANS: readonly StudioPlan[] = [leverLift, streamSettle, truckTrips, saveForIt, patternSteps, rainGraph] as unknown as StudioPlan[];

export const studioPlan = (id: string) => STUDIO_PLANS.find(p => p.id === id);
