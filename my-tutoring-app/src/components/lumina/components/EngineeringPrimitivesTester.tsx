'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CuratorCompanion } from './CuratorCompanion';
// ============================================================================
// Primitive Imports
// ============================================================================
// SM: Simple Machines
import LeverLab from '../primitives/visual-primitives/engineering/LeverLab';
import PulleySystemBuilder from '../primitives/visual-primitives/engineering/PulleySystemBuilder';
import RampLab from '../primitives/visual-primitives/engineering/RampLab';
import WheelAxleExplorer from '../primitives/visual-primitives/engineering/WheelAxleExplorer';
import GearTrainBuilder from '../primitives/visual-primitives/engineering/GearTrainBuilder';
// ST: Structures
import BridgeBuilder from '../primitives/visual-primitives/engineering/BridgeBuilder';
import TowerStacker from '../primitives/visual-primitives/engineering/TowerStacker';
import ShapeStrengthTester from '../primitives/visual-primitives/engineering/ShapeStrengthTester';
import FoundationBuilder from '../primitives/visual-primitives/engineering/FoundationBuilder';
// CE: Construction Equipment
import ExcavatorArmSimulator from '../primitives/visual-primitives/engineering/ExcavatorArmSimulator';
import DumpTruckLoader from '../primitives/visual-primitives/engineering/DumpTruckLoader';
import ConstructionSequencePlanner from '../primitives/visual-primitives/engineering/ConstructionSequencePlanner';
import BlueprintCanvas from '../primitives/visual-primitives/engineering/BlueprintCanvas';
// VF: Vehicles, Flight & Machines
import MachineProfile from '../primitives/visual-primitives/engineering/MachineProfile';
import FlightForcesExplorer from '../primitives/visual-primitives/engineering/FlightForcesExplorer';
import AirfoilLab from '../primitives/visual-primitives/engineering/AirfoilLab';
import VehicleComparisonLab from '../primitives/visual-primitives/engineering/VehicleComparisonLab';
import PropulsionLab from '../primitives/visual-primitives/engineering/PropulsionLab';
import HydraulicsLab from '../primitives/visual-primitives/engineering/HydraulicsLab';
import PropulsionTimeline from '../primitives/visual-primitives/engineering/PropulsionTimeline';
import PaperAirplaneDesigner from '../primitives/visual-primitives/engineering/PaperAirplaneDesigner';
import EngineExplorer from '../primitives/visual-primitives/engineering/EngineExplorer';
import VehicleDesignStudio from '../primitives/visual-primitives/engineering/VehicleDesignStudio';
import TransportChallenge from '../primitives/visual-primitives/engineering/TransportChallenge';
import TrainYard from '../primitives/visual-primitives/engineering/TrainYard';
import AirplaneDiorama from '../primitives/visual-primitives/engineering/AirplaneDiorama';
import ConstructionSiteDiorama from '../primitives/visual-primitives/engineering/ConstructionSiteDiorama';
import SkidSteerYard from '../primitives/visual-primitives/engineering/SkidSteerYard';
import MachineWorkshop from '../primitives/visual-primitives/engineering/MachineWorkshop';
import { TesterWorkspace, testerBinds } from './live-activity/TesterWorkspace';

import {
  EvaluationProvider,
  useEvaluationContext,
  type PrimitiveEvaluationResult,
} from '../evaluation';
import { ExhibitProvider } from '../contexts/ExhibitContext';
import { LuminaAIProvider, useLuminaAIContext, shownConversation } from '@/contexts/LuminaAIContext';
import { getComponentById } from '../service/manifest/catalog';
import type { ComponentId } from '../types';
import { Bot, Send, Mic, MicOff, Loader2, CheckCircle, XCircle, ChevronRight, ChevronLeft } from 'lucide-react';

interface EngineeringPrimitivesTesterProps {
  onBack: () => void;
}

type PrimitiveType =
  | 'lever-lab' | 'pulley-system-builder' | 'ramp-lab' | 'wheel-axle-explorer' | 'gear-train-builder'
  | 'bridge-builder' | 'tower-stacker' | 'shape-strength-tester' | 'foundation-builder'
  | 'excavator-arm-simulator' | 'dump-truck-loader' | 'construction-sequence-planner' | 'blueprint-canvas'
  | 'machine-profile' | 'flight-forces-explorer' | 'airfoil-lab' | 'vehicle-comparison-lab' | 'propulsion-lab' | 'hydraulics-lab' | 'propulsion-timeline'
  | 'paper-airplane-designer'
  | 'engine-explorer'
  | 'vehicle-design-studio'
  | 'transport-challenge'
  | 'train-yard'
  | 'airplane-diorama'
  | 'construction-site-diorama'
  | 'skid-steer-yard'
  | 'machine-workshop';

type GradeLevel = 'toddler' | 'preschool' | 'kindergarten' | 'elementary' | 'middle-school' | 'high-school' | 'undergraduate' | 'graduate' | 'phd';

interface PrimitiveOption {
  value: PrimitiveType;
  label: string;
  icon: string;
  topic: string;
  strand: string;
}

/** Families with their own mode picker below; every other multi-mode family uses the shared one. */
const OWN_MODE_PICKER = new Set<string>(['ramp-lab', 'gear-train-builder', 'tower-stacker', 'lever-lab']);

const PRIMITIVE_OPTIONS: PrimitiveOption[] = [
  // ===== SM: Simple Machines =====
  { value: 'lever-lab', label: 'Lever Lab', icon: '⚖️', topic: 'Understanding levers and balance', strand: 'SM' },
  { value: 'pulley-system-builder', label: 'Pulley System Builder', icon: '🏗️', topic: 'Understanding pulleys and mechanical advantage', strand: 'SM' },
  { value: 'ramp-lab', label: 'Ramp Lab', icon: '📐', topic: 'Understanding inclined planes and ramps', strand: 'SM' },
  { value: 'wheel-axle-explorer', label: 'Wheel & Axle Explorer', icon: '⚙️', topic: 'Understanding wheel and axle machines', strand: 'SM' },
  { value: 'gear-train-builder', label: 'Gear Train Builder', icon: '🔩', topic: 'Understanding gears and speed ratios', strand: 'SM' },
  // ===== ST: Structures =====
  { value: 'bridge-builder', label: 'Bridge Builder', icon: '🌉', topic: 'Understanding bridges and structural engineering', strand: 'ST' },
  { value: 'tower-stacker', label: 'Tower Stacker', icon: '🏗️', topic: 'Understanding stability and center of gravity', strand: 'ST' },
  { value: 'shape-strength-tester', label: 'Shape Strength Tester', icon: '🔺', topic: 'Understanding shape strength and triangulation', strand: 'ST' },
  { value: 'foundation-builder', label: 'Foundation Builder', icon: '🏛️', topic: 'Understanding foundations and soil pressure', strand: 'ST' },
  // ===== CE: Construction Equipment =====
  { value: 'excavator-arm-simulator', label: 'Excavator Arm', icon: '🚜', topic: 'Understanding excavators and multi-joint systems', strand: 'CE' },
  { value: 'dump-truck-loader', label: 'Dump Truck Loader', icon: '🚚', topic: 'Understanding capacity, weight, and material transport', strand: 'CE' },
  { value: 'construction-sequence-planner', label: 'Construction Sequence', icon: '📋', topic: 'Understanding construction sequencing and task dependencies', strand: 'CE' },
  { value: 'blueprint-canvas', label: 'Blueprint Canvas', icon: '📐', topic: 'Understanding technical drawings and floor plans', strand: 'CE' },
  // ===== VF: Vehicles, Flight & Machines =====
  { value: 'machine-profile', label: 'Machine Profile', icon: '✈️', topic: 'Exploring the Boeing 747 jumbo jet', strand: 'VF' },
  { value: 'flight-forces-explorer', label: 'Flight Forces Explorer', icon: '🛫', topic: 'Understanding the four forces of flight', strand: 'VF' },
  { value: 'airfoil-lab', label: 'Airfoil Lab', icon: '🪽', topic: 'Understanding wing shapes and how lift is generated', strand: 'VF' },
  { value: 'vehicle-comparison-lab', label: 'Vehicle Comparison', icon: '📊', topic: 'Comparing vehicles across speed, weight, and capacity', strand: 'VF' },
  { value: 'propulsion-lab', label: 'Propulsion Lab', icon: '🚀', topic: 'Newton\'s Third Law and how vehicles generate thrust', strand: 'VF' },
  { value: 'hydraulics-lab', label: 'Hydraulics Lab', icon: '🔧', topic: 'Hydraulic force multiplication', strand: 'VF' },
  { value: 'propulsion-timeline', label: 'Propulsion Timeline', icon: '⏳', topic: 'History of transportation from walking to spacecraft', strand: 'VF' },
  { value: 'paper-airplane-designer', label: 'Paper Airplane Designer', icon: '✈️', topic: 'Designing and testing paper airplanes using the engineering design process', strand: 'VF' },
  { value: 'engine-explorer', label: 'Engine Explorer', icon: '🔧', topic: 'Exploring engine types, components, and energy cycles', strand: 'VF' },
  { value: 'vehicle-design-studio', label: 'Vehicle Design Studio', icon: '🚗', topic: 'Vehicle Engineering', strand: 'VF' },
  { value: 'transport-challenge', label: 'Transport Challenge', icon: '🚛', topic: 'Choosing vehicles and optimizing transport under constraints', strand: 'VF' },
  { value: 'train-yard', label: 'Train Yard', icon: '🚂', topic: 'Passenger trains and freight trains', strand: 'VF' },
  { value: 'airplane-diorama', label: 'Airplane (3D)', icon: '✈️', topic: 'The parts of an airplane and what each part does', strand: 'VF' },
  { value: 'construction-site-diorama', label: 'Work Site (3D)', icon: '🚜', topic: 'Loading a dump truck with an excavator', strand: 'VF' },
  { value: 'skid-steer-yard', label: 'Skid Steer Yard (3D)', icon: '🚜', topic: 'How a skid steer loader turns', strand: 'VF' },
  { value: 'machine-workshop', label: 'Machine Workshop', icon: '⚙️', topic: 'How machines turn spinning into up-and-down motion', strand: 'VF' },
];

const GRADE_OPTIONS: Array<{ value: GradeLevel; label: string }> = [
  { value: 'toddler', label: 'Toddler' },
  { value: 'preschool', label: 'Preschool' },
  { value: 'kindergarten', label: 'Kindergarten' },
  { value: 'elementary', label: 'Elementary' },
  { value: 'middle-school', label: 'Middle School' },
  { value: 'high-school', label: 'High School' },
  { value: 'undergraduate', label: 'Undergraduate' },
  { value: 'graduate', label: 'Graduate' },
  { value: 'phd', label: 'PhD' },
];

const STRAND_LABELS: Record<string, { label: string; color: string }> = {
  SM: { label: 'Simple Machines', color: 'text-orange-400' },
  ST: { label: 'Structures', color: 'text-cyan-400' },
  CE: { label: 'Construction Equipment', color: 'text-amber-400' },
  VF: { label: 'Vehicles, Flight & Machines', color: 'text-violet-400' },
};

// Dynamic renderer that maps componentId to the appropriate primitive component
const PrimitiveRenderer: React.FC<{
  componentId: PrimitiveType;
  data: unknown;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult) => void;
}> = ({ componentId, data, onEvaluationSubmit }) => {
  if (!data) return null;

  switch (componentId) {
    case 'lever-lab':
      return <LeverLab data={{ ...(data as Parameters<typeof LeverLab>[0]['data']), instanceId: (data as { instanceId: string }).instanceId, onEvaluationSubmit }} />;
    case 'pulley-system-builder':
      return <PulleySystemBuilder data={data as Parameters<typeof PulleySystemBuilder>[0]['data']} />;
    case 'ramp-lab':
      return <RampLab data={{ ...(data as Parameters<typeof RampLab>[0]['data']), onEvaluationSubmit }} />;
    case 'wheel-axle-explorer':
      return <WheelAxleExplorer data={data as Parameters<typeof WheelAxleExplorer>[0]['data']} />;
    case 'gear-train-builder':
      return <GearTrainBuilder data={{ ...(data as Parameters<typeof GearTrainBuilder>[0]['data']), instanceId: (data as { instanceId: string }).instanceId, onEvaluationSubmit }} />;
    case 'bridge-builder':
      return (
        <BridgeBuilder
          data={{
            ...(data as Parameters<typeof BridgeBuilder>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-structural-design',
            subskillId: 'bridge-construction',
            objectiveId: 'understand-load-distribution',
            onEvaluationSubmit,
          }}
        />
      );
    case 'tower-stacker':
      return (
        <TowerStacker
          data={{
            ...(data as Parameters<typeof TowerStacker>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-structural-stability',
            subskillId: 'center-of-gravity',
            objectiveId: 'understand-stability',
            onEvaluationSubmit,
          }}
        />
      );
    case 'shape-strength-tester':
      return (
        <ShapeStrengthTester
          data={{
            ...(data as Parameters<typeof ShapeStrengthTester>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-structural-design',
            subskillId: 'triangulation',
            objectiveId: 'understand-shape-strength',
            onEvaluationSubmit,
          }}
        />
      );
    case 'foundation-builder':
      return (
        <FoundationBuilder
          data={{
            ...(data as Parameters<typeof FoundationBuilder>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-foundations',
            subskillId: 'soil-pressure',
            objectiveId: 'understand-foundations',
            onEvaluationSubmit,
          }}
        />
      );
    case 'excavator-arm-simulator':
      return (
        <ExcavatorArmSimulator
          data={{
            ...(data as Parameters<typeof ExcavatorArmSimulator>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-hydraulics',
            subskillId: 'multi-joint-systems',
            objectiveId: 'understand-excavators',
            onEvaluationSubmit,
          }}
        />
      );
    case 'dump-truck-loader':
      return (
        <DumpTruckLoader
          data={{
            ...(data as Parameters<typeof DumpTruckLoader>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-material-handling',
            subskillId: 'capacity-management',
            objectiveId: 'understand-dump-trucks',
            onEvaluationSubmit,
          }}
        />
      );
    case 'construction-sequence-planner':
      return (
        <ConstructionSequencePlanner
          data={{
            title: 'Build a House',
            description: 'Plan the jobs to build a house.',
            // No items: the planner builds its own code-keyed items from the project and the grade.
            projectType: 'house' as const,
            gradeLevel: '3',
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-project-planning',
            subskillId: 'task-sequencing',
            objectiveId: 'understand-construction-order',
          }}
        />
      );
    case 'blueprint-canvas':
      return (
        <BlueprintCanvas
          data={{
            ...(data as Parameters<typeof BlueprintCanvas>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-technical-drawing',
            subskillId: 'floor-plans',
            objectiveId: 'understand-blueprint-drawing',
            onEvaluationSubmit,
          }}
        />
      );
    case 'machine-profile':
      return <MachineProfile data={data as Parameters<typeof MachineProfile>[0]['data']} />;
    case 'flight-forces-explorer':
      return (
        <FlightForcesExplorer
          data={{
            title: 'Flight Forces Explorer',
            description: 'Four Forces of Flight',
            overview: 'Watch air particles flow around the wing',
            aircraftType: 'cessna',
            aircraftName: 'Cessna 172',
            gradeBand: '3-5',
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-aerodynamics',
            subskillId: 'four-forces-of-flight',
            objectiveId: 'understand-flight-forces',
          }}
        />
      );
    case 'airfoil-lab':
      return (
        <AirfoilLab
          data={{
            ...(data as Parameters<typeof AirfoilLab>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-aerodynamics',
            subskillId: 'wing-shape-and-lift',
            objectiveId: 'understand-airfoil-lift',
            onEvaluationSubmit,
          }}
        />
      );
    case 'vehicle-comparison-lab':
      return (
        <VehicleComparisonLab
          data={{
            ...(data as Parameters<typeof VehicleComparisonLab>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-data-analysis',
            subskillId: 'vehicle-comparison',
            objectiveId: 'compare-vehicles-with-data',
            onEvaluationSubmit,
          }}
        />
      );
    case 'propulsion-lab':
      return (
        <PropulsionLab
          data={{
            title: 'Propulsion Lab',
            description: "Newton's Third Law",
            overview: 'Explore how different vehicles create thrust',
            gradeBand: '3-5',
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-propulsion',
            subskillId: 'newtons-third-law',
            objectiveId: 'understand-propulsion',
          } as Parameters<typeof PropulsionLab>[0]['data']}
        />
      );
    case 'hydraulics-lab':
      return (
        <HydraulicsLab
          data={{
            ...(data as Parameters<typeof HydraulicsLab>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-hydraulics',
            subskillId: 'force-multiplication',
            objectiveId: 'understand-hydraulic-force',
          }}
        />
      );
    case 'propulsion-timeline':
      return (
        <PropulsionTimeline
          data={{
            ...(data as Parameters<typeof PropulsionTimeline>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-history',
            subskillId: 'transportation-evolution',
            objectiveId: 'understand-transportation-history',
            onEvaluationSubmit,
          }}
        />
      );
    case 'paper-airplane-designer':
      return (
        <PaperAirplaneDesigner
          data={{
            ...(data as Parameters<typeof PaperAirplaneDesigner>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-design-process',
            subskillId: 'iterative-design',
            objectiveId: 'understand-paper-airplane-design',
          }}
        />
      );
    case 'engine-explorer':
      return (
        <EngineExplorer
          data={{
            ...(data as Parameters<typeof EngineExplorer>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-engines',
            subskillId: 'engine-components',
            objectiveId: 'understand-engine-types',
          }}
        />
      );
    case 'vehicle-design-studio':
      return (
        <VehicleDesignStudio
          data={{
            ...(data as Parameters<typeof VehicleDesignStudio>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-vehicle-design',
            subskillId: 'iterative-design',
            objectiveId: 'understand-vehicle-engineering',
          }}
        />
      );
    case 'transport-challenge':
      return (
        <TransportChallenge
          data={{
            ...(data as Parameters<typeof TransportChallenge>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-transport',
            subskillId: 'vehicle-selection',
            objectiveId: 'understand-transport-constraints',
          }}
        />
      );
    case 'train-yard':
      return (
        <TrainYard
          data={{
            ...(data as Parameters<typeof TrainYard>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            skillId: 'engineering-trains',
            subskillId: 'passenger-vs-freight',
            objectiveId: 'build-train-for-job',
            onEvaluationSubmit,
          }}
        />
      );
    case 'airplane-diorama':
      return (
        <AirplaneDiorama
          data={{
            ...(data as Parameters<typeof AirplaneDiorama>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            onEvaluationSubmit,
          }}
        />
      );
    case 'construction-site-diorama':
      return (
        <ConstructionSiteDiorama
          data={{
            ...(data as Parameters<typeof ConstructionSiteDiorama>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            onEvaluationSubmit,
          }}
        />
      );
    case 'machine-workshop':
      return (
        <MachineWorkshop
          data={{
            ...(data as Parameters<typeof MachineWorkshop>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            onEvaluationSubmit,
          }}
        />
      );
    case 'skid-steer-yard':
      return (
        <SkidSteerYard
          data={{
            ...(data as Parameters<typeof SkidSteerYard>[0]['data']),
            instanceId: (data as { instanceId: string }).instanceId,
            onEvaluationSubmit,
          }}
        />
      );
    default:
      return (
        <div className="max-w-4xl mx-auto">
          <div className="backdrop-blur-xl bg-slate-900/40 border border-white/10 rounded-2xl shadow-2xl p-8">
            <div className="text-center space-y-4">
              <div className="text-5xl">{PRIMITIVE_OPTIONS.find(p => p.value === componentId)?.icon || '🔧'}</div>
              <h3 className="text-xl font-semibold text-slate-100">
                {PRIMITIVE_OPTIONS.find(p => p.value === componentId)?.label || componentId}
              </h3>
              <p className="text-slate-400 text-sm max-w-md mx-auto">
                This primitive is ready to be built.
              </p>
              {data && (
                <details className="text-left mt-6">
                  <summary className="text-slate-500 text-xs cursor-pointer hover:text-slate-300 transition-colors">
                    View generated JSON data
                  </summary>
                  <pre className="mt-2 p-4 bg-black/30 rounded-lg text-xs text-slate-400 overflow-auto max-h-96 border border-white/5">
                    {JSON.stringify(data, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          </div>
        </div>
      );
  }
};

// Evaluation Results Panel
const EvaluationResultsPanel: React.FC = () => {
  const context = useEvaluationContext();

  if (!context) {
    return (
      <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
        <p className="text-slate-500 text-sm">Evaluation tracking not available (no provider)</p>
      </div>
    );
  }

  const { submittedResults, pendingSubmissions, isOnline, getSessionSummary } = context;
  const summary = getSessionSummary();

  return (
    <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-lg font-semibold text-white">Evaluation Results</h4>
        <div className={`flex items-center gap-2 px-2 py-1 rounded-full text-xs ${
          isOnline ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
        }`}>
          <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-400' : 'bg-red-400'}`} />
          {isOnline ? 'Online' : 'Offline'}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 bg-slate-700/50 rounded-lg text-center">
          <div className="text-2xl font-bold text-white">{summary.totalAttempts}</div>
          <div className="text-xs text-slate-400">Attempts</div>
        </div>
        <div className="p-3 bg-slate-700/50 rounded-lg text-center">
          <div className="text-2xl font-bold text-green-400">{summary.successfulAttempts}</div>
          <div className="text-xs text-slate-400">Successes</div>
        </div>
        <div className="p-3 bg-slate-700/50 rounded-lg text-center">
          <div className="text-2xl font-bold text-amber-400">{Math.round(summary.averageScore)}%</div>
          <div className="text-xs text-slate-400">Avg Score</div>
        </div>
      </div>

      {pendingSubmissions.length > 0 && (
        <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/30">
          <p className="text-amber-400 text-xs">
            {pendingSubmissions.length} evaluation(s) pending sync...
          </p>
        </div>
      )}

      {submittedResults.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-sm font-medium text-slate-300">Recent Results</h5>
          <div className="max-h-48 overflow-y-auto space-y-2">
            {submittedResults.slice(-5).reverse().map((result) => (
              <div
                key={result.attemptId}
                className={`p-3 rounded-lg border ${
                  result.success
                    ? 'bg-green-500/10 border-green-500/30'
                    : 'bg-red-500/10 border-red-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-sm font-medium ${
                    result.success ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {result.success ? '✓ Success' : '✗ Incomplete'}
                  </span>
                  <span className="text-xs text-slate-400">
                    {result.score}%
                  </span>
                </div>
                {result.metrics && 'type' in result.metrics && (
                  <p className="text-xs text-slate-400 mt-1">{result.metrics.type}</p>
                )}
                {result.metrics.type === 'airplane-diorama' && (
                  <div className="mt-2 text-xs text-slate-500 grid grid-cols-2 gap-1">
                    <span>Mode: {result.metrics.challengeType}</span>
                    <span>Correct: {result.metrics.correctCount}/{result.metrics.totalChallenges}</span>
                    <span>First try: {result.metrics.firstTryCount}</span>
                    <span>Attempts: {result.metrics.attemptsCount}</span>
                    <span>Avg attempts: {result.metrics.averageAttemptsPerChallenge.toFixed(1)}</span>
                    <span>Hints viewed: {result.metrics.hintsViewed}</span>
                    <span>Accuracy: {result.metrics.overallAccuracy.toFixed(0)}%</span>
                  </div>
                )}
                {result.metrics.type === 'construction-site-diorama' && (
                  <div className="mt-2 text-xs text-slate-500 grid grid-cols-2 gap-1">
                    <span>Mode: {result.metrics.challengeType}</span>
                    <span>Correct: {result.metrics.correctCount}/{result.metrics.totalChallenges}</span>
                    <span>First try: {result.metrics.firstTryCount}</span>
                    <span>Attempts: {result.metrics.attemptsCount}</span>
                    <span>Avg attempts: {result.metrics.averageAttemptsPerChallenge.toFixed(1)}</span>
                    <span>Hints viewed: {result.metrics.hintsViewed}</span>
                    <span>Accuracy: {result.metrics.overallAccuracy.toFixed(0)}%</span>
                  </div>
                )}
                {result.metrics.type === 'machine-workshop' && (
                  <div className="mt-2 text-xs text-slate-500 grid grid-cols-2 gap-1">
                    <span>Mode: {result.metrics.challengeType}</span>
                    <span>Correct: {result.metrics.correctCount}/{result.metrics.totalChallenges}</span>
                    <span>First try: {result.metrics.firstTryCount}</span>
                    <span>Attempts: {result.metrics.attemptsCount}</span>
                    <span>Runs: {result.metrics.runsCount}</span>
                    <span>Accuracy: {result.metrics.overallAccuracy.toFixed(0)}%</span>
                  </div>
                )}
                {result.metrics.type === 'skid-steer-yard' && (
                  <div className="mt-2 text-xs text-slate-500 grid grid-cols-2 gap-1">
                    <span>Mode: {result.metrics.challengeType}</span>
                    <span>Correct: {result.metrics.correctCount}/{result.metrics.totalChallenges}</span>
                    <span>First try: {result.metrics.firstTryCount}</span>
                    <span>Attempts: {result.metrics.attemptsCount}</span>
                    <span>Avg attempts: {result.metrics.averageAttemptsPerChallenge.toFixed(1)}</span>
                    <span>Hints viewed: {result.metrics.hintsViewed}</span>
                    <span>Accuracy: {result.metrics.overallAccuracy.toFixed(0)}%</span>
                  </div>
                )}
                {result.metrics.type === 'train-yard' && (
                  <div className="mt-2 text-xs text-slate-500 grid grid-cols-2 gap-1">
                    <span>Mode: {result.metrics.challengeType}</span>
                    <span>Correct: {result.metrics.correctCount}/{result.metrics.totalChallenges}</span>
                    <span>First try: {result.metrics.firstTryCount}</span>
                    <span>Attempts: {result.metrics.attemptsCount}</span>
                    <span>Avg attempts: {result.metrics.averageAttemptsPerChallenge.toFixed(1)}</span>
                    <span>Hints viewed: {result.metrics.hintsViewed}</span>
                    <span>Accuracy: {result.metrics.overallAccuracy.toFixed(0)}%</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {submittedResults.length === 0 && (
        <div className="text-center py-8 text-slate-500 text-sm">
          No evaluation results yet. Complete a primitive activity to see results.
        </div>
      )}
    </div>
  );
};

// ============================================================================
// AI Tutor Panel - connects to backend WebSocket for real-time scaffolding
// ============================================================================

const AITutorPanel: React.FC<{
  primitiveType: PrimitiveType;
  gradeLevel: string;
  topic: string;
  generatedData: unknown;
}> = ({ primitiveType, gradeLevel, topic, generatedData }) => {
  const ai = useLuminaAIContext();
  const [textInput, setTextInput] = useState('');
  const [connectionAttempted, setConnectionAttempted] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ai.conversation]);

  // Disconnect when primitive changes
  useEffect(() => {
    if (ai.isConnected) {
      ai.disconnect();
      setConnectionAttempted(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primitiveType]);

  const buildPrimitiveData = (): Record<string, unknown> => {
    const base: Record<string, unknown> = { gradeLevel };
    if (!generatedData || typeof generatedData !== 'object') return base;
    const d = generatedData as Record<string, unknown>;
    for (const [k, v] of Object.entries(d)) {
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        base[k] = v;
      }
    }
    return base;
  };

  const handleConnect = async () => {
    setConnectionAttempted(true);
    const primitiveData = buildPrimitiveData();
    try {
      await ai.connect({
        primitive_type: primitiveType,
        instance_id: `tester-${primitiveType}-${Date.now()}`,
        primitive_data: primitiveData,
        topic: topic || 'Tester Session',
        grade_level: gradeLevel,
      });
    } catch (err) {
      console.error('Connection failed:', err);
    }
  };

  const handleDisconnect = () => {
    ai.disconnect();
    setConnectionAttempted(false);
  };

  const handleSendText = () => {
    if (textInput.trim()) {
      ai.sendText(textInput);
      setTextInput('');
    }
  };

  const handleHint = (level: 1 | 2 | 3) => {
    ai.requestHint(level, buildPrimitiveData());
  };

  const handleToggleVoice = () => {
    if (ai.isListening) {
      ai.stopListening();
    } else {
      ai.startListening();
    }
  };

  const catalogEntry = getComponentById(primitiveType as ComponentId);
  const hasScaffold = !!catalogEntry?.tutoring;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-700/50">
        <div className="flex items-center gap-2 mb-1">
          <Bot className="w-4 h-4 text-orange-400" />
          <h3 className="text-sm font-semibold text-slate-200">AI Tutor</h3>
          {hasScaffold && (
            <span className="px-1.5 py-0.5 bg-green-500/20 text-green-400 rounded text-[10px] font-medium">
              Scaffold
            </span>
          )}
        </div>
        <p className="text-slate-500 text-[10px]">
          {generatedData
            ? 'Connect to get real-time tutoring for this activity.'
            : 'Generate content first, then connect.'}
        </p>
      </div>

      {/* Connection Status */}
      <div className="px-4 py-3">
        <div className="flex items-center justify-between p-2.5 bg-slate-800/50 rounded-lg border border-slate-700">
          <div className="flex items-center gap-2">
            {ai.isConnected ? (
              <CheckCircle className="w-3.5 h-3.5 text-green-400" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-slate-500" />
            )}
            <span className={`text-xs font-medium ${ai.isConnected ? 'text-green-400' : 'text-slate-400'}`}>
              {ai.isConnected ? 'Connected' : connectionAttempted ? 'Disconnected' : 'Not connected'}
            </span>
          </div>
          {!ai.isConnected ? (
            <button
              onClick={handleConnect}
              disabled={!generatedData}
              className="px-3 py-1 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-700 disabled:text-slate-500 text-white text-xs font-medium rounded-lg transition-colors disabled:cursor-not-allowed"
            >
              Connect
            </button>
          ) : (
            <button
              onClick={handleDisconnect}
              className="px-3 py-1 bg-red-600/80 hover:bg-red-600 text-white text-xs font-medium rounded-lg transition-colors"
            >
              Disconnect
            </button>
          )}
        </div>
      </div>

      {/* Hint Buttons */}
      {ai.isConnected && (
        <div className="px-4 pb-3">
          <div className="grid grid-cols-3 gap-1.5">
            {([1, 2, 3] as const).map((level) => {
              const labels = ['Gentle Nudge', 'Specific', 'Walkthrough'];
              const icons = ['💡', '🔍', '🎯'];
              const used = ai.aiMetrics.hintsGiven[`level${level}` as keyof typeof ai.aiMetrics.hintsGiven];
              return (
                <button
                  key={level}
                  onClick={() => handleHint(level)}
                  disabled={ai.isAIResponding}
                  className={`flex flex-col items-center gap-0.5 p-2 rounded-lg border transition-colors disabled:opacity-50 ${
                    used > 0
                      ? 'bg-orange-500/10 border-orange-500/50'
                      : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700/50'
                  }`}
                >
                  <span className="text-base">{icons[level - 1]}</span>
                  <span className="text-[10px] text-slate-400">{labels[level - 1]}</span>
                  {used > 0 && (
                    <span className="text-[10px] text-orange-400">({used})</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Chat Messages */}
      {ai.isConnected && (
        <div className="flex-1 flex flex-col min-h-0 px-4 pb-3">
          <div className="flex-1 bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden flex flex-col">
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {shownConversation(ai.conversation).length === 0 && (
                <p className="text-slate-500 text-xs text-center py-4">
                  Connected. Request a hint or type a message to start.
                </p>
              )}
              {shownConversation(ai.conversation).map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-lg p-2 ${
                    msg.role === 'user'
                      ? 'bg-orange-600 text-white'
                      : 'bg-slate-800 border border-slate-700 text-slate-200'
                  }`}>
                    <p className="text-xs whitespace-pre-wrap">{msg.content}</p>
                    {msg.isAudio && (
                      <span className="text-[10px] opacity-60 flex items-center gap-1 mt-1">
                        <Mic className="w-2.5 h-2.5" /> Voice
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {ai.isAIResponding && (
                <div className="flex justify-start">
                  <div className="bg-slate-800 border border-slate-700 rounded-lg p-2">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span className="text-xs">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-slate-700 p-2 flex gap-1.5">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
                placeholder="Type a message..."
                disabled={!ai.isConnected}
                className="flex-1 px-2 py-1.5 bg-slate-800 border border-slate-700 rounded text-slate-200 placeholder-slate-500 focus:outline-none focus:border-orange-500 text-xs disabled:opacity-50"
              />
              <button
                onClick={handleSendText}
                disabled={!ai.isConnected || !textInput.trim()}
                className="p-1.5 bg-orange-600 hover:bg-orange-700 rounded disabled:opacity-50 transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-white" />
              </button>
              <button
                onClick={handleToggleVoice}
                disabled={!ai.isConnected}
                className={`p-1.5 rounded disabled:opacity-50 transition-colors ${
                  ai.isListening ? 'bg-red-600 hover:bg-red-700' : 'bg-purple-600 hover:bg-purple-700'
                }`}
              >
                {ai.isListening ? (
                  <MicOff className="w-3.5 h-3.5 text-white" />
                ) : (
                  <Mic className="w-3.5 h-3.5 text-white" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Metrics */}
      {ai.isConnected && ai.aiMetrics.totalInteractions > 0 && (
        <div className="px-4 pb-3 flex justify-between text-[10px] text-slate-500">
          <span>Hints: {ai.aiMetrics.totalHints}</span>
          <span>Interactions: {ai.aiMetrics.totalInteractions}</span>
          <span>Voice: {ai.aiMetrics.voiceInteractions}</span>
        </div>
      )}

      {/* Scaffold Info (when not connected) */}
      {!ai.isConnected && hasScaffold && catalogEntry?.tutoring && (
        <div className="px-4 pb-4 flex-1 overflow-y-auto">
          <details className="text-left">
            <summary className="text-slate-500 text-xs cursor-pointer hover:text-slate-300 transition-colors mb-2">
              View scaffold config
            </summary>
            <div className="space-y-2">
              <div className="p-2 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Task</div>
                <p className="text-slate-300 text-xs">{catalogEntry.tutoring.taskDescription}</p>
              </div>
              <div className="p-2 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Levels</div>
                <div className="space-y-1">
                  {(['level1', 'level2', 'level3'] as const).map((level, i) => (
                    <p key={level} className="text-slate-400 text-[11px]">
                      <span className={`font-bold mr-1 ${
                        i === 0 ? 'text-blue-400' : i === 1 ? 'text-yellow-400' : 'text-orange-400'
                      }`}>{i + 1}.</span>
                      {catalogEntry.tutoring!.scaffoldingLevels[level]}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </details>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Main content component
// ============================================================================

const EngineeringPrimitivesTesterContent: React.FC<EngineeringPrimitivesTesterProps> = ({ onBack }) => {
  const [selectedPrimitive, setSelectedPrimitive] = useState<PrimitiveType>('tower-stacker');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>('elementary');
  const [rampMode, setRampMode] = useState('mixed');
  const [towerMode, setTowerMode] = useState('mixed');
  const [gearMode, setGearMode] = useState('mixed');
  const [leverMode, setLeverMode] = useState('mixed');
  // Any other family with two or more modes: one shared picker.
  const [familyMode, setFamilyMode] = useState('mixed');
  const [topic, setTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<unknown>(null);
  // One instance id per generated preview: evaluation, tutoring and Pip's surface
  // all key on it, so it must not change when the helper re-renders.
  const previewInstanceId = useMemo(
    () => `engineering-helper-${selectedPrimitive}-${Date.now()}`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [generatedData],
  );
  const [error, setError] = useState<string | null>(null);
  // The legacy AI Tutor panel starts closed: bound primitives carry their own tutor in the preview.
  const [tutorPanelOpen, setTutorPanelOpen] = useState(false);
  /** The left controls fold to a thin rail once something is generated, so the primitive gets the page. */
  const [sideOpen, setSideOpen] = useState(true);
  const [lastEvaluationResult, setLastEvaluationResult] = useState<PrimitiveEvaluationResult | null>(null);
  // A family bound to the teaching workspace previews inside the tester workspace: offline (real runtime and
  // lever bench, free) or with a Live tutor (paid).
  const [tutorMode, setTutorMode] = useState<'offline' | 'live'>('offline');
  const pickedMode = selectedPrimitive === 'tower-stacker' ? towerMode : selectedPrimitive === 'gear-train-builder' ? gearMode
    : selectedPrimitive === 'lever-lab' ? leverMode : selectedPrimitive === 'ramp-lab' ? rampMode : familyMode;
  const familyModes = getComponentById(selectedPrimitive as ComponentId)?.evalModes ?? [];
  // A one-mode family pins its mode; otherwise the tester's choice, and "mixed" binds unpinned.
  const selectedEvalMode = pickedMode !== 'mixed' ? pickedMode : familyModes.length === 1 ? familyModes[0].evalMode : null;

  const selectedOption = PRIMITIVE_OPTIONS.find((p) => p.value === selectedPrimitive);

  const handleEvaluationSubmit = (result: PrimitiveEvaluationResult) => {
    console.log('Evaluation submitted:', result);
    setLastEvaluationResult(result);
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setGeneratedData(null);

    try {
      const currentTopic = topic || selectedOption?.topic || 'Engineering concepts';
      const response = await fetch('/api/lumina', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generateComponentContent',
          params: {
            componentId: selectedPrimitive,
            topic: currentTopic,
            gradeLevel: selectedGrade,
            config: selectedPrimitive === 'ramp-lab' ? { targetEvalMode: rampMode }
              : selectedPrimitive === 'tower-stacker' && towerMode !== 'mixed' ? { targetEvalMode: towerMode }
              : selectedPrimitive === 'gear-train-builder' && gearMode !== 'mixed' ? { targetEvalMode: gearMode }
              : selectedPrimitive === 'lever-lab' && leverMode !== 'mixed' ? { targetEvalMode: leverMode }
              : !OWN_MODE_PICKER.has(selectedPrimitive) && familyMode !== 'mixed' ? { targetEvalMode: familyMode } : {},
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate content');
      }

      const result = await response.json();
      setGeneratedData(result.data || result);
      setSideOpen(false);
    } catch (err) {
      console.error('Generation error:', err);
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  const strands = ['SM', 'ST', 'CE', 'VF'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-orange-950/20 to-slate-950">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 backdrop-blur">
        <div className="max-w-[1920px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="text-slate-400 hover:text-white transition-colors"
            >
              &larr; Back
            </button>
            <div className="h-6 w-px bg-slate-700" />
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <span>🔧</span>
              <span>Engineering Primitives</span>
            </h1>
          </div>
          <button
            onClick={() => setTutorPanelOpen(!tutorPanelOpen)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              tutorPanelOpen
                ? 'bg-orange-600/20 text-orange-300 border border-orange-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            AI Tutor
            {tutorPanelOpen ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="flex h-[calc(100vh-73px)]">
        {/* Compact Left Panel (folds to a rail once something is generated) */}
        {!sideOpen && (
          <button type="button" onClick={() => setSideOpen(true)} aria-label="Show controls"
            className="w-9 flex-shrink-0 border-r border-slate-800 bg-slate-900/30 text-slate-400 hover:text-white flex flex-col items-center pt-4 gap-2">
            <ChevronRight className="w-4 h-4" />
            <span className="text-[10px] uppercase tracking-widest [writing-mode:vertical-rl]">Controls</span>
          </button>
        )}
        <div className={`${sideOpen ? '' : 'hidden'} w-64 border-r border-slate-800 bg-slate-900/30 backdrop-blur p-4 overflow-y-auto flex-shrink-0 relative`}>
          {generatedData != null && (
            <button type="button" onClick={() => setSideOpen(false)} aria-label="Hide controls"
              className="absolute right-2 top-2 text-slate-500 hover:text-white"><ChevronLeft className="w-4 h-4" /></button>
          )}
          <div className="space-y-4">
            {/* Primitive Selector grouped by strand */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                Primitive
              </label>
              <div className="space-y-3">
                {strands.map((strand) => {
                  const strandPrimitives = PRIMITIVE_OPTIONS.filter(p => p.strand === strand);
                  const strandInfo = STRAND_LABELS[strand];
                  return (
                    <div key={strand}>
                      <div className={`text-[10px] font-semibold uppercase tracking-widest mb-1 ${strandInfo.color}`}>
                        {strand}: {strandInfo.label}
                      </div>
                      <div className="space-y-1">
                        {strandPrimitives.map((option) => {
                          const entry = getComponentById(option.value as ComponentId);
                          const hasScaffold = !!entry?.tutoring;
                          return (
                            <button
                              key={option.value}
                              onClick={() => {
                                setSelectedPrimitive(option.value); setFamilyMode('mixed');
                                setGeneratedData(null);
                                setError(null);
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg transition-all ${
                                selectedPrimitive === option.value
                                  ? 'bg-orange-600 text-white shadow-lg shadow-orange-500/20'
                                  : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-lg">{option.icon}</span>
                                <div className="flex-1 min-w-0">
                                  <span className="text-sm font-medium block truncate">{option.label}</span>
                                </div>
                                {hasScaffold && (
                                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                    selectedPrimitive === option.value ? 'bg-green-300' : 'bg-green-500'
                                  }`} />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grade Level Selector */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                Grade Level
              </label>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value as GradeLevel)}
                className="w-full bg-slate-800 text-white border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                {GRADE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic Input */}
            {selectedPrimitive === 'ramp-lab' && <div>
              <label htmlFor="ramp-task" className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">Ramp task</label>
              <select id="ramp-task" value={rampMode} onChange={event => setRampMode(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                <option value="mixed">Mixed investigation</option>
                {getComponentById('ramp-lab')?.evalModes?.map(mode => <option key={mode.evalMode} value={mode.evalMode}>{mode.label}</option>)}
              </select>
              <p className="mt-2 text-xs text-slate-400">Investigation tasks: Grades 3–5. Explain from Trials uses the microphone and live tutor.</p>
            </div>}
            {selectedPrimitive === 'gear-train-builder' && <div>
              <label htmlFor="gear-task" className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">Gear task</label>
              <select id="gear-task" value={gearMode} onChange={event => setGearMode(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                <option value="mixed">Mixed (every tier for the grade)</option>
                {getComponentById('gear-train-builder')?.evalModes?.map(mode => <option key={mode.evalMode} value={mode.evalMode}>{mode.label}</option>)}
              </select>
            </div>}
            {selectedPrimitive === 'tower-stacker' && <div>
              <label htmlFor="tower-task" className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">Tower task</label>
              <select id="tower-task" value={towerMode} onChange={event => setTowerMode(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                <option value="mixed">Mixed (every tier for the grade)</option>
                {getComponentById('tower-stacker')?.evalModes?.map(mode => <option key={mode.evalMode} value={mode.evalMode}>{mode.label}</option>)}
              </select>
            </div>}
            {selectedPrimitive === 'lever-lab' && <div>
              <label htmlFor="lever-task" className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">Lever task</label>
              <select id="lever-task" value={leverMode} onChange={event => setLeverMode(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                <option value="mixed">Sandbox (no mode)</option>
                {getComponentById('lever-lab')?.evalModes?.map(mode => <option key={mode.evalMode} value={mode.evalMode}>{mode.label}</option>)}
              </select>
            </div>}
            {!OWN_MODE_PICKER.has(selectedPrimitive) && familyModes.length > 1 && <div>
              <label htmlFor="family-task" className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">Task</label>
              <select id="family-task" value={familyMode} onChange={event => setFamilyMode(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                <option value="mixed">Mixed (intent picks)</option>
                {familyModes.map(mode => <option key={mode.evalMode} value={mode.evalMode}>{mode.label}</option>)}
              </select>
            </div>}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
                Topic (optional)
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={selectedOption?.topic || 'Enter topic...'}
                className="w-full bg-slate-800 text-white border border-slate-700 rounded-lg px-3 py-2 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:from-slate-700 disabled:to-slate-700 text-white font-semibold py-3 px-4 rounded-lg transition-all shadow-lg disabled:shadow-none disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Generating...
                </span>
              ) : (
                'Generate Content'
              )}
            </button>

            {/* Evaluation Results */}
            <div className="pt-4 border-t border-slate-700">
              <EvaluationResultsPanel />
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6">
            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                <p className="text-red-400 text-sm font-medium">Error: {error}</p>
              </div>
            )}

            {!generatedData && !error && (
              <div className="flex items-center justify-center h-[calc(100vh-200px)]">
                <div className="text-center">
                  <div className="text-6xl mb-4">🔧</div>
                  <h3 className="text-xl font-semibold text-white mb-2">
                    Engineering Primitives Tester
                  </h3>
                  <p className="text-slate-400 max-w-md mb-6">
                    Select a primitive from the sidebar, choose a grade level, and click Generate
                    to test interactive engineering components with AI tutoring.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {strands.map((strand) => {
                      const info = STRAND_LABELS[strand];
                      const count = PRIMITIVE_OPTIONS.filter(p => p.strand === strand).length;
                      return (
                        <span key={strand} className={`text-xs px-2 py-1 rounded-full bg-white/5 border border-white/10 ${info.color}`}>
                          {strand}: {count} primitives
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {generatedData != null && (
              <div className="space-y-6">
                {testerBinds(selectedPrimitive, previewInstanceId, selectedEvalMode, generatedData) && (
                  <div role="radiogroup" aria-label="Tutor" className="flex w-fit rounded-lg border border-slate-600 text-xs">
                    {(['offline', 'live'] as const).map(m => (
                      <button key={m} type="button" role="radio" aria-checked={tutorMode === m} onClick={() => setTutorMode(m)}
                        className={`px-3 py-1 ${tutorMode === m ? 'bg-cyan-600/40 text-cyan-100' : 'text-slate-400'}`}>
                        {m === 'offline' ? 'Offline levers (free)' : 'Live tutor (paid)'}
                      </button>
                    ))}
                  </div>
                )}
                <div key={`${previewInstanceId}-${tutorMode}`} data-primitive-instance-id={previewInstanceId}>
                  <TesterWorkspace primitiveId={selectedPrimitive} instanceId={previewInstanceId} evalMode={selectedEvalMode}
                    offline={tutorMode === 'offline'} data={generatedData} topic={topic || selectedOption?.topic || ''}
                    gradeLevel={selectedGrade} onEvaluationSubmit={handleEvaluationSubmit}>
                    <PrimitiveRenderer
                      componentId={selectedPrimitive}
                      data={{ ...(generatedData as object), instanceId: previewInstanceId }}
                      onEvaluationSubmit={handleEvaluationSubmit}
                    />
                    {/* Unbound render only: a bound preview brings its own Pip, and a second one would stand beside it. */}
                    <CuratorCompanion />
                  </TesterWorkspace>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel - AI Tutor */}
        {tutorPanelOpen && (
          <div className="w-80 border-l border-slate-800 bg-slate-900/30 backdrop-blur flex-shrink-0 flex flex-col">
            <AITutorPanel
              primitiveType={selectedPrimitive}
              gradeLevel={selectedGrade}
              topic={topic || selectedOption?.topic || ''}
              generatedData={generatedData}
            />
          </div>
        )}
      </div>
    </div>
  );
};

// Wrapper with all required providers
const EngineeringPrimitivesTester: React.FC<EngineeringPrimitivesTesterProps> = (props) => {
  return (
    <EvaluationProvider>
      <ExhibitProvider objectives={[]} manifestItems={[]}>
        <LuminaAIProvider>
          <EngineeringPrimitivesTesterContent {...props} />
        </LuminaAIProvider>
      </ExhibitProvider>
    </EvaluationProvider>
  );
};

export { EngineeringPrimitivesTester };
export default EngineeringPrimitivesTester;
