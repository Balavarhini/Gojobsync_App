// GET / POST / DELETE /api/mobile/applications   (candidate token required)
// Delegates to the existing handlers so CRM sync, HR round-robin, WhatsApp/email
// and status mapping behave exactly like the website.
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { forward, requireCandidate } from '@/lib/mobileBridge';
import { GET as webList, POST as webApply } from '@/app/api/candidate-auth/applications/route';
import { DELETE as webWithdraw } from '@/app/api/candidate-auth/applications/[id]/route';

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  return webList(forward(req, '/api/candidate-auth/applications', {
    method: 'GET', query: { candidateAccountId: who.id },
  }));
}

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const { requirementId, coverNote } = await req.json().catch(() => ({}));
  if (!requirementId) return NextResponse.json({ error: 'requirementId required' }, { status: 400 });
  return webApply(forward(req, '/api/candidate-auth/applications', {
    method: 'POST', body: { candidateAccountId: who.id, requirementId, coverNote },
  }));
}

// DELETE /api/mobile/applications?id=<applicationId>  (withdraw)
export async function DELETE(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  // The web handler doesn't check ownership, so we do.
  const mine = await prisma.candidateApplication.findFirst({
    where: { id, candidateAccountId: who.id }, select: { id: true },
  });
  if (!mine) return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  return webWithdraw(req, { params: Promise.resolve({ id }) });
}
