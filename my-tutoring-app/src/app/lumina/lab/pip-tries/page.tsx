import { notFound } from 'next/navigation';
import PipTriesLab from '@/components/lumina/lab/PipTriesLab';

export default function PipTriesLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><PipTriesLab /></main>;
}
