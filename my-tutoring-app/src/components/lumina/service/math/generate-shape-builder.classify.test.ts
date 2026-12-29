import { expect, it, vi } from 'vitest';
import payload from '../../components/live-activity/runtime/testing/w1-payloads/shape-builder.classify.json';

const generateContent = vi.hoisted(() => vi.fn());
vi.mock('../aiClient', () => ({ ai: { models: { generateContent } } }));

import { generateShapeBuilder } from './generate-shape-builder';
import { validateShapeBuilderData } from '../../primitives/visual-primitives/math/shapeBuilder.boss';

const drafted = (gradeBand: string) => ({ ...payload.data, gradeBand, classificationCategories: ['Triangles', 'Quadrilaterals', 'Pentagons & More'],
  preloadedShapes: payload.data.preloadedShapes.map(s => ({ ...s, correctCategory: 'Triangles' })),
  challenges: ['Put the 3-sided shapes together!', 'Find the shapes with 4 sides.', 'Now sort every shape.'].map((instruction, i) => ({ id: `c${i + 1}`, type: 'classify', instruction, hint: 'h', narration: 'n' })) });
const make = async (gradeBand: string, grade: string) => {
  generateContent.mockResolvedValue({ text: JSON.stringify(drafted(gradeBand)) });
  return validateShapeBuilderData(await generateShapeBuilder({ componentId: 'shape-builder', instanceId: 's', topic: 'Shapes', gradeLevel: 'elementary',
    gradeContext: `Grade ${grade}`, grade, objective: {}, scope: { topic: 'Shapes' }, targetEvalMode: 'classify', raw: { targetEvalMode: 'classify' } } as never));
};

it('a sort is one task on every shape, in groups a young child can count', async () => {
  const d = await make('K-2', 'K');
  expect(d.challenges).toHaveLength(1);
  expect(d.challenges[0].instruction).toContain('3 sides, 4 sides, or 5 or more');
  expect(d.classificationCategories).toEqual(['3 sides', '4 sides', '5 or more sides']);
  for (const s of d.preloadedShapes!) expect(s.correctCategory).toBe(['3 sides', '4 sides', '5 or more sides'][Math.min(s.vertices.length, 5) - 3]);
});

it('older learners sort by name', async () => {
  const d = await make('3-5', '4');
  expect(d.challenges).toHaveLength(1);
  expect(d.classificationCategories).toEqual(['Triangles', 'Quadrilaterals', 'Pentagons & More']);
});
