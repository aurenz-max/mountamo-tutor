import { notFound } from 'next/navigation';
import FlashcardLab from '@/components/lumina/lab/FlashcardLab';

export default function FlashcardLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><FlashcardLab /></main>;
}
