import { notFound } from 'next/navigation';
import TutorSessionLab from '@/components/lumina/lab/TutorSessionLab';

export default function TutorSessionLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><TutorSessionLab /></main>;
}
