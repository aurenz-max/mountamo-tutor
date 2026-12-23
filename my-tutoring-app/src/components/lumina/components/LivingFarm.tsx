'use client';

import React from 'react';
import { LuminaButton } from '../ui';

/** The living farm: a 3D scene of the picture library's own animals (`public/living-scenes/`, made by `scripts/living-scene.mjs`). */
const LivingFarm: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="fixed inset-0 z-50 bg-slate-950">
    <iframe src="/living-scenes/farm.html" title="The living farm" allow="autoplay" className="h-full w-full border-0" />
    <LuminaButton tone="subtle" onClick={onBack} className="absolute left-4 top-4 h-12 bg-slate-900/70">← Lumina</LuminaButton>
  </div>
);

export default LivingFarm;
