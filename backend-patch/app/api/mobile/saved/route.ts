// GET / POST / DELETE /api/mobile/saved   (candidate token required)
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { JOB_SELECT, requireCandidate, toMobileJob } from '@/lib/mobileBridge';

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const rows = await prisma.candidateSavedJob.findMany({
    where: { candidateAccountId: who.id },
    select: { savedAt: true, requirement: { select: JOB_SELECT } },
    orderBy: { savedAt: 'desc' },
  });
  return NextResponse.json(rows.map((r) => ({ ...toMobileJob(r.requirement), savedAt: r.savedAt })));
}

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const { jobId } = await req.json().catch(() => ({}));
  if (!jobId) return NextResponse.json({ error: 'jobId required' }, { status: 400 });
  await prisma.candidateSavedJob.upsert({
    where: { candidateAccountId_requirementId: { candidateAccountId: who.id, requirementId: jobId } },
    create: { candidateAccountId: who.id, requirementId: jobId },
    update: {},
  });
  return NextResponse.json({ saved: true });
}

export async function DELETE(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const jobId = req.nextUrl.searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId required' }, { status: 400 });
  await prisma.candidateSavedJob.deleteMany({ where: { candidateAccountId: who.id, requirementId: jobId } });
  return NextResponse.json({ saved: false });
}
