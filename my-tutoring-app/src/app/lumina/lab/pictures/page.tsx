import { notFound } from 'next/navigation';
import PictureLab from '@/components/lumina/lab/PictureLab';

export default function PictureLabPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="min-h-screen bg-slate-950"><PictureLab /></main>;
}
