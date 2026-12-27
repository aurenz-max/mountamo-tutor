import { notFound } from 'next/navigation';
import TenFrameLab from '@/components/lumina/lab/TenFrameLab';

export default function TenFrameLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><TenFrameLab /></main>;
}
