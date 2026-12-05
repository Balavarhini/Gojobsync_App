// GET /api/mobile/jobs/:id   (public)
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { JOB_SELECT, toMobileJob } from '@/lib/mobileBridge';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const job = await prisma.jobRequirement.findUnique({ where: { id }, select: { ...JOB_SELECT, status: true } });
  if (!job || job.status !== 'open') return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  return NextResponse.json(toMobileJob(job));
}
