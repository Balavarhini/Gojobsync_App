// GET / POST /api/mobile/messages   (candidate token required)
import { NextRequest } from 'next/server';
import { forward, requireCandidate } from '@/lib/mobileBridge';
import { GET as webList, POST as webSend } from '@/app/api/candidate-auth/messages/route';

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const markRead = req.nextUrl.searchParams.get('markRead') === 'true';
  return webList(forward(req, '/api/candidate-auth/messages', {
    method: 'GET', query: { candidateAccountId: who.id, ...(markRead ? { markRead: 'true' } : {}) },
  }));
}

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;
  const { message } = await req.json().catch(() => ({}));
  return webSend(forward(req, '/api/candidate-auth/messages', {
    method: 'POST', body: { candidateAccountId: who.id, message },
  }));
}
