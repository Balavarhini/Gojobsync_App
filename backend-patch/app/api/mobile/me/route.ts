// GET /api/mobile/me   PUT /api/mobile/me   (candidate token required)
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { forward, requireCandidate } from '@/lib/mobileBridge';
import { PUT as webProfilePut } from '@/app/api/candidate-auth/profile/route';

const EDITABLE = [
  'name', 'phone', 'headline', 'summary', 'skills', 'experience', 'education', 'languages',
  'location', 'currentCompany', 'currentRole', 'expectedSalary', 'currentSalary',
  'noticePeriod', 'preferredRoles', 'preferredLocations', 'linkedinUrl', 'githubUrl',
  'portfolioUrl', 'willingToRelocate',
];

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const account = await (prisma as any).candidateAccount.findUnique({ where: { id: who.id } });
  if (!account) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { password: _pw, ...safe } = account;
  return NextResponse.json(safe);
}

export async function PUT(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const incoming = await req.json().catch(() => ({}));
  const body: Record<string, unknown> = { id: who.id };
  for (const k of EDITABLE) if (k in incoming) body[k] = incoming[k]; // whitelist
  // Reuse the web handler so the CRM "Candidate" row stays in sync.
  return webProfilePut(forward(req, '/api/candidate-auth/profile', { method: 'PUT', body }));
}
