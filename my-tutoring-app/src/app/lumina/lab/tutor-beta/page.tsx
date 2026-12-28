import { notFound } from 'next/navigation';
import BetaTutorLab from '@/components/lumina/lab/BetaTutorLab';

export default function BetaTutorLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><BetaTutorLab /></main>;
}
