import { notFound } from 'next/navigation';
import MachineProfileLab from '@/components/lumina/lab/MachineProfileLab';

export default function MachineProfileLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><MachineProfileLab /></main>;
}
