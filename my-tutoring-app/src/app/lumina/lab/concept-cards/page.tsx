import { notFound } from 'next/navigation';
import ConceptCardLab from '@/components/lumina/lab/ConceptCardLab';

export default function ConceptCardLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><ConceptCardLab /></main>;
}
