import { notFound } from 'next/navigation';
import OrganismCardLab from '@/components/lumina/lab/OrganismCardLab';

export default function OrganismCardLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><OrganismCardLab /></main>;
}
