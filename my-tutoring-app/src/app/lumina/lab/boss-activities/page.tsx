import { notFound } from 'next/navigation';
import BossActivitiesLab from '@/components/lumina/lab/BossActivitiesLab';

export default function BossActivitiesLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><BossActivitiesLab /></main>;
}
