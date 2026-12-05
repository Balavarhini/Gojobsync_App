// GET /api/mobile/jobs?q=&location=&page=1&limit=20   (public)
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { JOB_SELECT, toMobileJob } from '@/lib/mobileBridge';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get('q') || '').trim();
    const location = (sp.get('location') || '').trim();
    const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(sp.get('limit') || '20', 10) || 20));

    const and: any[] = [{ status: 'open' }];
    if (q) {
      and.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { skills: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { client: { companyName: { contains: q, mode: 'insensitive' } } },
        ],
      });
    }
    if (location) and.push({ location: { contains: location, mode: 'insensitive' } });
    const where = { AND: and };

    const [rows, total] = await Promise.all([
      prisma.jobRequirement.findMany({
        where, select: JOB_SELECT, orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.jobRequirement.count({ where }),
    ]);

    return NextResponse.json({
      jobs: rows.map(toMobileJob),
      page, limit, total, hasMore: page * limit < total,
    });
  } catch (e) {
    console.error('mobile jobs list error', e);
    return NextResponse.json({ error: 'Failed to load jobs' }, { status: 500 });
  }
}
