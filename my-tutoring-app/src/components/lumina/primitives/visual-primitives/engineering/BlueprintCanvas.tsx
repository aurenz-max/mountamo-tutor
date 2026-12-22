'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Compass, Layout, Layers, Download, Pen, Eraser, Trash2, Ruler, Brush } from 'lucide-react';
import { checkFetch, checkNotice } from '../../../utils/helpAvailability';
import {
  usePrimitiveEvaluation,
  type BlueprintCanvasMetrics,
  type PrimitiveEvaluationResult,
} from '../../../evaluation';
import { SoundManager } from '../../../utils/SoundManager';
import {
  LuminaPanel,
  LuminaButton,
  LuminaActionButton,
  LuminaFeedbackCard,
} from '../../../ui';
import { useWorkspacePipSurface } from '../../../pip/useWorkspacePipSurface';

/**
 * Blueprint Canvas - Grid-based drawing surface for creating technical drawings
 *
 * K-5 Engineering Primitive for understanding:
 * - Bird's eye view concept (K-1)
 * - Drawing simple floor plans (1-2)
 * - Adding measurements (2-3)
 * - Multiple view correspondence (3-4)
 * - Scale drawings (4-5)
 *
 * Real-world connections: architecture, engineering drawings, building design
 *
 * EVALUATION INTEGRATION:
 * - Tracks blueprint completion, room identification, and measurement accuracy
 * - Submits evaluation metrics on blueprint submission
 * - Supports competency tracking via skillId/subskillId/objectiveId
 */

export interface Room {
  id: string;
  name: string;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100
  width: number; // Percentage 0-100
  height: number; // Percentage 0-100
}

export interface Wall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: 'outer' | 'inner';
}

export interface BlueprintCanvasData {
  title: string;
  description: string;
  gridSize: [number, number];           // Canvas dimensions [rows, cols]
  gridScale: number;                    // Units per grid square (e.g., 1 = 1 meter)
  showGrid: boolean;                    // Display grid lines
  snapToGrid: boolean;                  // Constrain to intersections
  viewType: 'plan' | 'elevation' | 'section'; // View type
  targetElementCount?: number;          // Optional: Expected number of elements to draw
  elementLabel?: string;                // What to call the elements (e.g., "rooms", "components", "parts")
  challengeText?: string;              // The model-generated challenge prompt for the student
  showMeasurements: boolean;            // Show dimension labels
  theme: 'blueprint' | 'technical' | 'sketch';

  // Evaluation integration (optional)
  instanceId?: string;                  // Unique instance ID for tracking
  skillId?: string;                     // Associated skill for competency tracking
  subskillId?: string;                  // Associated subskill
  objectiveId?: string;                 // Learning objective this primitive addresses
  exhibitId?: string;                   // Parent exhibit ID
  onEvaluationSubmit?: (result: import('../../../evaluation').PrimitiveEvaluationResult<BlueprintCanvasMetrics>) => void;
}

interface BlueprintCanvasProps {
  data: BlueprintCanvasData;
  className?: string;
}

const BlueprintCanvas: React.FC<BlueprintCanvasProps> = ({ data, className }) => {
  const {
    title,
    description,
    gridSize = [20, 20],
    gridScale = 1,
    showGrid = true,
    snapToGrid = true,
    viewType = 'plan',
    targetElementCount,
    elementLabel = 'elements',
    challengeText,
    showMeasurements = true,
    theme = 'blueprint',
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onEvaluationSubmit,
  } = data;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [drawMode, setDrawMode] = useState<'line' | 'freeform'>('line');
  const [hasDrawings, setHasDrawings] = useState(false);
  const [detectedRooms, setDetectedRooms] = useState<Room[]>([]);
  const [drawingStartTime] = useState(Date.now());
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationProgress, setEvaluationProgress] = useState<string>('');
  const [checkLine, setCheckLine] = useState('');
  const [fullEvaluation, setFullEvaluation] = useState<any>(null);

  // Initialize evaluation hook
  const {
    submitResult,
    hasSubmitted,
    submittedResult,
    resetAttempt,
  } = usePrimitiveEvaluation<BlueprintCanvasMetrics>({
    primitiveType: 'blueprint-canvas',
    instanceId: instanceId || `blueprint-canvas-${Date.now()}`,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  // Keep the latest hasDrawings available to the (mount-time) resize handler
  const hasDrawingsRef = useRef(false);
  useEffect(() => {
    hasDrawingsRef.current = hasDrawings;
  }, [hasDrawings]);

  // Fit the canvas bitmap to its displayed size so it renders crisp 1:1
  // instead of being CSS-stretched from a stale mount-time measurement.
  // Preserves existing drawing across re-fits (e.g. responsive height changes).
  const fitCanvasToDisplay = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w === 0 || h === 0) return;
    if (canvas.width === w && canvas.height === h) return;

    // Snapshot current pixels (grid + drawing) before resizing wipes them
    let snapshot: HTMLCanvasElement | null = null;
    if (canvas.width > 0 && canvas.height > 0 && hasDrawingsRef.current) {
      snapshot = document.createElement('canvas');
      snapshot.width = canvas.width;
      snapshot.height = canvas.height;
      snapshot.getContext('2d')?.drawImage(canvas, 0, 0);
    }

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (snapshot) {
      ctx.drawImage(snapshot, 0, 0, w, h);
    } else {
      drawGrid(ctx, w, h);
    }
  };

  // Initialize + keep the canvas sized to its container
  useEffect(() => {
    fitCanvasToDisplay();

    const parent = canvasRef.current?.parentElement;
    if (!parent || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => fitCanvasToDisplay());
    ro.observe(parent);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drawGrid = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    if (!showGrid) return;

    const bgColor = theme === 'blueprint' ? '#1e3a8a' : theme === 'technical' ? '#ffffff' : '#f1f5f9';
    const gridColor = theme === 'blueprint' ? '#3b82f6' : theme === 'technical' ? '#e2e8f0' : '#cbd5e1';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 0.5;
    const step = Math.min(w, h) / Math.max(gridSize[0], gridSize[1]);

    ctx.beginPath();
    for (let x = 0; x <= w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { offsetX: 0, offsetY: 0 };

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let offsetX = (clientX - rect.left) * scaleX;
    let offsetY = (clientY - rect.top) * scaleY;

    // Snap to grid if enabled and in line mode (freeform mode bypasses snap for organic drawing)
    if (snapToGrid && showGrid && drawMode === 'line') {
      const step = Math.min(canvas.width, canvas.height) / Math.max(gridSize[0], gridSize[1]);
      offsetX = Math.round(offsetX / step) * step;
      offsetY = Math.round(offsetY / step) * step;
    }

    return { offsetX, offsetY };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    SoundManager.snap();
    setIsDrawing(true);
    const { offsetX, offsetY } = getCoordinates(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(offsetX, offsetY);

      const lineColor = theme === 'blueprint' ? '#ffffff' : '#000000';
      ctx.strokeStyle = tool === 'pen' ? lineColor : (theme === 'blueprint' ? '#1e3a8a' : '#ffffff');
      ctx.lineWidth = tool === 'pen' ? 3 : 20;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const { offsetX, offsetY } = getCoordinates(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.lineTo(offsetX, offsetY);
      ctx.stroke();
      if (!hasDrawings) setHasDrawings(true);
    }
  };

  const stopDrawing = () => {
    if (isDrawing) {
      const ctx = canvasRef.current?.getContext('2d');
      ctx?.closePath();
      setIsDrawing(false);
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawGrid(ctx, canvas.width, canvas.height);
    setHasDrawings(false);
    setDetectedRooms([]);
  };

  const downloadBlueprint = () => {
    if (!canvasRef.current) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `blueprint_${viewType}_${Date.now()}.png`;
    a.click();
  };

  const handleSubmit = async () => {
    if (hasSubmitted || !hasDrawings || !canvasRef.current) return;

    setIsEvaluating(true);
    setCheckLine('');
    setEvaluationProgress('Preparing your blueprint...');

    try {
      const canvasImage = canvasRef.current.toDataURL('image/png');
      const timeSpent = Date.now() - drawingStartTime;

      // Call API to evaluate the blueprint drawing with the model
      setEvaluationProgress('AI is analyzing your blueprint...');
      const response = await checkFetch({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluateBlueprintCanvas',
          params: {
            canvasImageBase64: canvasImage,
            assignment: description,
            targetElementCount: targetElementCount || 0,
            viewType,
            gradeLevel: 'Grade 3', // TODO: Get actual grade level from context if available
          }
        }),
      });

      if (!response.ok) {
        throw new Error('Evaluation request failed');
      }

      const evaluation = await response.json();
      setEvaluationProgress('Processing feedback...');

      // Update detected elements with AI results
      const detectedElementData: Room[] = (evaluation.elementsDetected || evaluation.roomsDetected || []).map((el: { name: string }, idx: number) => ({
        id: `element-${idx}`,
        name: el.name,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
      }));
      setDetectedRooms(detectedElementData);

      const elementsDrawn = evaluation.totalElementsFound ?? evaluation.totalRoomsFound ?? 0;
      const targetMet = evaluation.targetMet;

      // Calculate overall score based on AI evaluation
      const elementScore = targetElementCount
        ? Math.min(100, (elementsDrawn / targetElementCount) * 100)
        : (hasDrawings ? 100 : 0);
      const qualityScore = (evaluation.technicalQuality + evaluation.spatialPlanning) / 2;
      const score = (elementScore * 0.6) + (qualityScore * 0.4); // 60% completion, 40% quality

      const metrics: BlueprintCanvasMetrics = {
        type: 'blueprint-canvas',
        viewType,
        gridSize,
        elementsDrawn,
        targetElementCount: targetElementCount || 0,
        targetMet,
        timeSpent,
        measurementsAdded: showMeasurements,
        gridUsed: snapToGrid,
        completionScore: score,
      };

      submitResult(
        targetMet,
        score,
        metrics,
        {
          studentWork: {
            canvasImage,
            detectedRooms: detectedElementData,
            aiEvaluation: evaluation,
          },
        }
      );

      // Store evaluation feedback for display AFTER submitResult
      // This ensures hasSubmitted is updated before fullEvaluation
      console.log('Setting fullEvaluation:', evaluation);
      setFullEvaluation(evaluation);
    } catch (error) {
      console.error('Blueprint evaluation error:', error);
      setCheckLine(checkNotice('We could not check your drawing just now. Please try again.'));
      // Still allow re-submission
      setIsEvaluating(false);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleReset = () => {
    clearCanvas();
    resetAttempt();
    setEvaluationProgress('');
    setFullEvaluation(null);
  };

  // Theme-specific colors (the bespoke drawing-surface frame — the technical
  // blueprint aesthetic, not Lumina chrome).
  const themeColors = {
    blueprint: {
      bg: 'bg-blue-900',
      border: 'border-blue-500',
      text: 'text-white',
      accent: 'text-blue-300',
    },
    technical: {
      bg: 'bg-white',
      border: 'border-gray-300',
      text: 'text-gray-900',
      accent: 'text-gray-600',
    },
    sketch: {
      bg: 'bg-slate-100',
      border: 'border-slate-400',
      text: 'text-slate-900',
      accent: 'text-slate-600',
    },
  };

  const colors = themeColors[theme];

  const pip = useWorkspacePipSurface({
    instanceId: (instanceId || 'blueprint-canvas'),
    scopeId: 'blueprint',
    label: 'Your blueprint drawing',
    solved: hasSubmitted && !!fullEvaluation?.targetMet,
    tutorSpeaking: false,
    checking: isEvaluating,
    handover: true,
  });

  return (
    <div className={`${className || ''}`}>
      {/* Header */}
      <div className="mb-4">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-500/20 p-2 rounded-lg">
            <Compass size={22} className="text-cyan-300" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-100">{title}</h3>
            <p className="text-sm text-slate-400">{description}</p>
          </div>
        </div>
      </div>

      {/* Prominent Challenge Card */}
      {(challengeText || targetElementCount) && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-cyan-400/30 bg-gradient-to-r from-cyan-500/10 via-blue-500/5 to-transparent p-4">
          <div className="mt-0.5 shrink-0 rounded-lg bg-cyan-500/20 p-2">
            <Ruler size={18} className="text-cyan-300" />
          </div>
          <div className="min-w-0">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-cyan-300/90">
              Your Challenge
            </p>
            <p className="text-base font-medium leading-relaxed text-slate-100">
              {challengeText || `Draw at least ${targetElementCount} ${elementLabel}`}
            </p>
          </div>
        </div>
      )}

      {pip.store && <div {...pip.dock} className={`${pip.dock.className} mb-4`} />}
      {/* Main Canvas Area — wide canvas, compact sidebar */}
      <div className="flex flex-col gap-4 lg:flex-row">
        {/* Drawing Canvas — bespoke interaction surface (technical-drawing frame + toolbar) */}
        <div {...pip.workspace} className={`${colors.bg} min-w-0 flex-1 rounded-xl overflow-hidden shadow-2xl border-2 ${colors.border}`}>
          <div className="p-3 flex items-center justify-between border-b border-slate-700 bg-slate-900">
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-wider text-sm uppercase text-blue-400">
                {viewType === 'plan' ? 'Floor Plan' : viewType === 'elevation' ? 'Elevation View' : 'Section View'}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { SoundManager.select(); setDrawMode('line'); }}
                className={`p-2 rounded-lg transition-colors ${
                  drawMode === 'line' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Line Mode (snap to grid)"
              >
                <Ruler size={18} />
              </button>
              <button
                onClick={() => { SoundManager.select(); setDrawMode('freeform'); }}
                className={`p-2 rounded-lg transition-colors ${
                  drawMode === 'freeform' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Free-form Mode (smooth drawing)"
              >
                <Brush size={18} />
              </button>
              <div className="w-px bg-slate-700 mx-1" />
              <button
                onClick={() => { SoundManager.select(); setTool('pen'); }}
                className={`p-2 rounded-lg transition-colors ${
                  tool === 'pen' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Pen"
              >
                <Pen size={18} />
              </button>
              <button
                onClick={() => { SoundManager.select(); setTool('eraser'); }}
                className={`p-2 rounded-lg transition-colors ${
                  tool === 'eraser' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
                title="Eraser"
              >
                <Eraser size={18} />
              </button>
              <button
                onClick={clearCanvas}
                className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 transition-colors"
                title="Clear"
                disabled={hasSubmitted}
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>

          <div className="relative cursor-crosshair h-[460px] sm:h-[560px] lg:h-[640px] overflow-hidden">
            <canvas
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              className="w-full h-full touch-none"
            />

            {!hasDrawings && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-white/70">
                <div className="text-center p-6">
                  <p className="text-2xl mb-2">Sketch your {viewType} here</p>
                  <p className="text-sm">Outline walls and spaces on the grid</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Panel — narrow sidebar */}
        <div className="w-full space-y-3 lg:w-[300px] lg:shrink-0">
          {/* View Type Info */}
          <LuminaPanel accent="cyan" className="p-3">
            <h4 className="text-sm font-semibold text-slate-100 mb-2 flex items-center gap-2">
              <Layout size={16} />
              Drawing Info
            </h4>
            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>View Type:</span>
                <span className="font-mono text-blue-400">{viewType.toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span>Grid Scale:</span>
                <span className="font-mono text-blue-400">{gridScale} unit{gridScale !== 1 ? 's' : ''}/square</span>
              </div>
              <div className="flex justify-between">
                <span>Grid Size:</span>
                <span className="font-mono text-blue-400">{gridSize[0]} × {gridSize[1]}</span>
              </div>
              <div className="flex justify-between">
                <span>Snap to Grid:</span>
                <span className="font-mono text-blue-400">{snapToGrid && drawMode === 'line' ? 'ON' : 'OFF'}</span>
              </div>
              <div className="flex justify-between">
                <span>Draw Mode:</span>
                <span className="font-mono text-blue-400">{drawMode === 'line' ? 'LINE' : 'FREE-FORM'}</span>
              </div>
            </div>
          </LuminaPanel>

          {/* Progress */}
          {targetElementCount && (
            <LuminaPanel accent="blue" className="p-3">
              <h4 className="text-sm font-semibold text-slate-100 mb-2 flex items-center gap-2">
                <Layers size={16} />
                Progress
              </h4>
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{elementLabel.charAt(0).toUpperCase() + elementLabel.slice(1)} Detected:</span>
                  <span className="font-bold text-blue-400">{detectedRooms.length} / {targetElementCount}</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (detectedRooms.length / targetElementCount) * 100)}%` }}
                  />
                </div>
              </div>
            </LuminaPanel>
          )}

          {/* Actions */}
          <LuminaPanel className="p-3">
            <h4 className="text-sm font-semibold text-slate-100 mb-2">Actions</h4>
            <div className="space-y-2">
              <LuminaButton
                onClick={downloadBlueprint}
                disabled={!hasDrawings}
                className="w-full justify-center gap-2"
              >
                <Download size={18} />
                Download Blueprint
              </LuminaButton>

              <LuminaActionButton
                action="check"
                onClick={handleSubmit}
                disabled={hasSubmitted || !hasDrawings || isEvaluating}
                className="w-full"
              >
                {isEvaluating ? evaluationProgress : hasSubmitted ? 'Submitted!' : 'Submit Blueprint'}
              </LuminaActionButton>
              {checkLine && <p role="status" className="text-sm text-amber-200">{checkLine}</p>}

              {hasSubmitted && (
                <LuminaActionButton
                  action="retry"
                  onClick={handleReset}
                  className="w-full"
                >
                  Start New Drawing
                </LuminaActionButton>
              )}
            </div>
          </LuminaPanel>

          {/* AI Feedback (after submission) */}
          {(() => {
            // Use fullEvaluation if available, otherwise get from submittedResult
            const evalData = fullEvaluation || (submittedResult?.studentWork as any)?.aiEvaluation;
            if (!evalData) return null;

            return (
            <div className="space-y-3">
              {/* Overall Feedback Card */}
              {evalData.overallFeedback && (
                <LuminaFeedbackCard status="insight" label="AI Feedback" className="p-4">
                  <p className="text-sm text-slate-200 leading-relaxed">{evalData.overallFeedback}</p>
                </LuminaFeedbackCard>
              )}

              {/* Quality Scores */}
              {(evalData.technicalQuality !== undefined || evalData.spatialPlanning !== undefined) && (
                <div className="grid grid-cols-2 gap-3">
                  {/* Technical Quality */}
                  {evalData.technicalQuality !== undefined && (
                    <LuminaPanel accent="purple" className="p-3">
                      <p className="text-xs font-semibold text-purple-300 mb-1">Technical Quality</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-slate-100">{evalData.technicalQuality}</span>
                        <span className="text-xs text-slate-400">/100</span>
                      </div>
                      <div className="mt-2 w-full bg-slate-700/50 rounded-full h-1.5">
                        <div
                          className="bg-gradient-to-r from-purple-500 to-indigo-500 h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${evalData.technicalQuality}%` }}
                        />
                      </div>
                    </LuminaPanel>
                  )}

                  {/* Spatial Planning */}
                  {evalData.spatialPlanning !== undefined && (
                    <LuminaPanel accent="emerald" className="p-3">
                      <p className="text-xs font-semibold text-emerald-300 mb-1">Spatial Planning</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-slate-100">{evalData.spatialPlanning}</span>
                        <span className="text-xs text-slate-400">/100</span>
                      </div>
                      <div className="mt-2 w-full bg-slate-700/50 rounded-full h-1.5">
                        <div
                          className="bg-gradient-to-r from-emerald-500 to-green-500 h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${evalData.spatialPlanning}%` }}
                        />
                      </div>
                    </LuminaPanel>
                  )}
                </div>
              )}

              {/* Elements Detected */}
              {evalData.elementsDetected && evalData.elementsDetected.length > 0 && (
                <LuminaPanel accent="amber">
                  <h4 className="text-sm font-bold text-amber-300 mb-3 flex items-center gap-2">
                    <span className="text-lg">🔍</span>
                    {elementLabel.charAt(0).toUpperCase() + elementLabel.slice(1)} Detected ({evalData.totalElementsFound})
                  </h4>
                  <div className="space-y-2">
                    {evalData.elementsDetected.map((room: any, idx: number) => (
                      <div
                        key={idx}
                        className="bg-black/20 rounded-lg p-2 border border-white/10 hover:border-amber-400/40 transition-all duration-200"
                      >
                        <div className="flex items-start gap-2">
                          <span className="text-xs mt-0.5">{room.identified ? '✅' : '❓'}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-100 capitalize">{room.name}</p>
                            <p className="text-xs text-slate-400 mt-0.5">{room.feedback}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </LuminaPanel>
              )}

              {/* Target Achievement Badge */}
              {targetElementCount && (
                <LuminaPanel accent={evalData.targetMet ? 'emerald' : 'amber'} className="p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{evalData.targetMet ? '🎯' : '📝'}</span>
                    <div>
                      <p className={`text-sm font-bold ${evalData.targetMet ? 'text-emerald-300' : 'text-amber-300'}`}>
                        {evalData.targetMet ? 'Target Achieved!' : 'Keep Going!'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {evalData.totalElementsFound} of {targetElementCount} {elementLabel} drawn
                      </p>
                    </div>
                  </div>
                </LuminaPanel>
              )}
            </div>
          );
          })()}

          {/* Instructions */}
          <LuminaPanel accent="blue" className="p-3">
            <h4 className="text-xs font-semibold text-blue-300 mb-2">Tips:</h4>
            <ul className="text-xs text-slate-300 space-y-1">
              <li>• Use the grid to keep your drawing aligned</li>
              <li>• Draw lines to outline {elementLabel} and features</li>
              <li>• Label key parts and add measurements</li>
              <li>• Use the eraser to refine your design</li>
            </ul>
          </LuminaPanel>
        </div>
      </div>
    </div>
  );
};

export default BlueprintCanvas;
