import { notFound } from 'next/navigation';
import AnnotatedExampleLab from '@/components/lumina/lab/AnnotatedExampleLab';

export default function AnnotatedExampleLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><AnnotatedExampleLab /></main>;
}
