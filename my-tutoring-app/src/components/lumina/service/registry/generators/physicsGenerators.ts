/**
 * Physics Generators - Self-registering module for physics primitives
 *
 * This module registers all physics-related content generators with the ContentRegistry.
 * Import this file for side-effects to register the generators.
 *
 * Usage: import './registry/generators/physicsGenerators';
 */

import { registerContextGenerator } from '../contentRegistry';

// Physics Generator Imports
import { generateMotionDiagram } from '../../physics/generate-motion-diagram';
import { generateSoundWaveExplorer } from '../../physics/generate-sound-wave-explorer';
import { generatePushPullArena } from '../../physics/generate-push-pull-arena';
import { generateRaceTrackLab } from '../../physics/generate-race-track-lab';
import { generateGravityDropTower } from '../../physics/generate-gravity-drop-tower';
import { generateBuoyancyHarbor } from '../../physics/buoyancy-harbor-generator';
import { generateCircuitWorkbench } from '../../physics/circuit-workbench-generator';
import { generateVolcanoIsland } from '../../physics/volcano-island-generator';
import { generateMarbleRunPark } from '../../physics/marble-run-park-generator';
import { generateWaveTank } from '../../physics/wave-tank-generator';

// ============================================================================
// Physics Primitives Registration (Middle School - High School)
// ============================================================================

// Motion Diagram / Strobe Diagram - Kinematics visualization
registerContextGenerator('motion-diagram', async (ctx) => ({
  type: 'motion-diagram',
  instanceId: ctx.instanceId,
  data: await generateMotionDiagram(ctx),
}));

// Sound Wave Explorer - Interactive sound/vibration lab (K-3)
registerContextGenerator('sound-wave-explorer', async (ctx) => ({
  type: 'sound-wave-explorer',
  instanceId: ctx.instanceId,
  data: await generateSoundWaveExplorer(ctx),
}));

// Push & Pull Arena - Interactive force/friction arena (K-5)
registerContextGenerator('push-pull-arena', async (ctx) => ({
  type: 'push-pull-arena',
  instanceId: ctx.instanceId,
  data: await generatePushPullArena(ctx),
}));

// Race Track Lab - Speed/distance/time racing lab (K-5)
registerContextGenerator('race-track-lab', async (ctx) => ({
  type: 'race-track-lab',
  instanceId: ctx.instanceId,
  data: await generateRaceTrackLab(ctx),
}));

// Gravity Drop Tower - Free fall & air resistance lab (K-HS)
registerContextGenerator('gravity-drop-tower', async (ctx) => ({
  type: 'gravity-drop-tower',
  instanceId: ctx.instanceId,
  data: await generateGravityDropTower(ctx),
}));

// ============================================================================
// Migration status: 5/5 physics primitives registered
// ============================================================================

// Sink or Float Harbor - 3D water tank drop tests (K-5). Code-only (Fork C): no model call.
registerContextGenerator('buoyancy-harbor', async (ctx) => ({
  type: 'buoyancy-harbor',
  instanceId: ctx.instanceId,
  data: await generateBuoyancyHarbor(ctx),
}));

// Circuit Workbench - 3D workbench: wire a battery and bulbs into a closed loop (K-5). Code-only (Fork C): no model call.
registerContextGenerator('circuit-workbench', async (ctx) => ({
  type: 'circuit-workbench',
  instanceId: ctx.instanceId,
  data: await generateCircuitWorkbench(ctx),
}));

// Volcano Island - 3D kitchen volcanoes: baking soda and vinegar fair tests (K-5). Code-only (Fork C): no model call.
registerContextGenerator('volcano-island', async (ctx) => ({
  type: 'volcano-island',
  instanceId: ctx.instanceId,
  data: await generateVolcanoIsland(ctx),
}));

// Marble Run Park - 3D marble run: find the start height that makes the loop (K-5). Code-only (Fork C): no model call.
registerContextGenerator('marble-run-park', async (ctx) => ({
  type: 'marble-run-park',
  instanceId: ctx.instanceId,
  data: await generateMarbleRunPark(ctx),
}));

// Wave Tank - 3D wave tank: paddle push size and speed, wave energy knocks a tower down (G3-5). Code-only (Fork C): no model call.
registerContextGenerator('wave-tank', async (ctx) => ({
  type: 'wave-tank',
  instanceId: ctx.instanceId,
  data: await generateWaveTank(ctx),
}));
