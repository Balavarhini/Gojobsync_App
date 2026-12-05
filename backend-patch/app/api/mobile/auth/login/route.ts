// POST /api/mobile/auth/login  -> { token, candidate }
// Re-uses the existing login handler (bcrypt check, legacy-password migration,
// lastLoginAt) and just returns the JWT in the body instead of only a cookie.
import { NextRequest, NextResponse } from 'next/server';
import { POST as webLogin } from '@/app/api/candidate-auth/login/route';

export async function POST(req: NextRequest) {
  const res = await webLogin(req);
  if (!res.ok) return res;
  const token = res.cookies.get('candidate_token')?.value;
  if (!token) return NextResponse.json({ error: 'Could not create session' }, { status: 500 });
  const candidate = await res.json();
  return NextResponse.json({ token, candidate });
}
