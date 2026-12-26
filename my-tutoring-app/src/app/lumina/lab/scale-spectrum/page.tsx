import { notFound } from 'next/navigation';
import ScaleSpectrumLab from '@/components/lumina/lab/ScaleSpectrumLab';

export default function ScaleSpectrumLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><ScaleSpectrumLab /></main>;
}
