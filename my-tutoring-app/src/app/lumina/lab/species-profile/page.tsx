import { notFound } from 'next/navigation';
import SpeciesProfileLab from '@/components/lumina/lab/SpeciesProfileLab';

export default function SpeciesProfileLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><SpeciesProfileLab /></main>;
}
