import { notFound } from 'next/navigation';
import ActivityFramesLab from '@/components/lumina/lab/ActivityFramesLab';

export default function ActivityFramesLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><ActivityFramesLab /></main>;
}
