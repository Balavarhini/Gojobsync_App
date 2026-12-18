import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError, Application, Candidate, Job, parseSkills } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { showRequestErrorAlert } from '../../lib/feedback';

export type RecommendedJobItem = Job & { matchPercent: number };
export type TopCompanyItem = { name: string; jobCount: number };

export type UpcomingInterviewItem = {
  id: string;
  jobTitle: string;
  company: string;
  dateDay: string;
  dateMonth: string;
  timeText: string;
  joinUrl?: string | null;
};

type HomeApiResponse = {
  jobs: Job[];
  applications: Application[];
  nearbyCount: number;
  unreadMessages: number;
};

export function computeProfileCompletion(candidate: Candidate | null): number {
  if (!candidate) return 0;
  const checks = [
    Boolean(candidate.name?.trim()),
    Boolean(candidate.phone?.trim()),
    Boolean(candidate.headline?.trim() || candidate.photoUrl),
    Boolean(candidate.location?.trim() || candidate.city?.trim()),
    parseSkills(candidate.skills).length > 0 || (candidate.skillItems?.length || 0) > 0,
    Boolean(candidate.experience?.trim()) || (candidate.experiences?.length || 0) > 0,
    Boolean(candidate.education?.trim()) || (candidate.educations?.length || 0) > 0,
    Boolean(candidate.hasResume || candidate.resume),
    Boolean(candidate.noticePeriod?.trim()),
    Boolean(candidate.expectedSalary?.trim()),
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}

const STOP_WORDS = new Set([
  'and', 'the', 'for', 'with', 'from', 'that', 'this', 'your', 'into', 'years',
  'year', 'work', 'experience', 'using', 'based', 'role', 'team', 'senior', 'junior',
  'lead', 'associate', 'executive', 'intern', 'fresher',
]);

function tokenizeRoleText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function computeJobMatch(job: Job, candidate: Candidate | null): number {
  if (!candidate) return 75;

  const headline = (candidate.headline || '').trim();
  const currentRole = (candidate.currentRole || '').trim();
  const expTitles = (candidate.experiences || [])
    .map((e) => (e.jobTitle || '').trim())
    .filter(Boolean);
  const expDescriptions = (candidate.experiences || [])
    .map((e) => (e.jobDescription || '').trim())
    .filter(Boolean);

  const primaryRolePhrases = [headline, currentRole, ...expTitles]
    .map((s) => s.toLowerCase().trim())
    .filter((s) => s.length >= 3);

  const roleTokens = new Set(
    tokenizeRoleText([headline, currentRole, ...expTitles, candidate.experience || ''].join(' '))
  );
  const expContextTokens = new Set(tokenizeRoleText(expDescriptions.join(' ')));

  const prefText = [candidate.preferredRoles || '', candidate.preferredIndustries || '']
    .join(' ')
    .toLowerCase();
  const prefTokens = new Set(tokenizeRoleText(prefText));

  const userSkills = new Set(
    [
      ...parseSkills(candidate.skills),
      ...(candidate.skillItems?.map((s) => s.skillName) || []),
    ]
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  const jobSkills = (job.skills || []).map((s) => s.trim().toLowerCase()).filter(Boolean);

  const jobTitleLower = (job.title || '').toLowerCase();
  const jobIndustryLower = (job.industry || '').toLowerCase();
  const jobHaystack = `${jobTitleLower} ${jobIndustryLower} ${jobSkills.join(' ')} ${(job.description || '').toLowerCase()}`;

  let score = 45;

  // 1. Work experience & headline match (up to +35 pts)
  if (primaryRolePhrases.some((phrase) => jobTitleLower.includes(phrase) || phrase.includes(jobTitleLower))) {
    score += 35;
  } else if (roleTokens.size > 0) {
    const titleHits = Array.from(roleTokens).filter((t) => jobTitleLower.includes(t)).length;
    const bodyHits = Array.from(roleTokens).filter((t) => jobHaystack.includes(t)).length;
    const expHits = Array.from(expContextTokens).filter((t) => jobTitleLower.includes(t)).length;
    score += Math.min(32, titleHits * 12 + bodyHits * 4 + expHits * 6);
  }

  // 2. Preferred roles / industry match (up to +10 pts)
  if (prefTokens.size > 0) {
    const prefHits = Array.from(prefTokens).filter(
      (t) => jobTitleLower.includes(t) || jobIndustryLower.includes(t)
    ).length;
    score += Math.min(10, prefHits * 5);
  }

  // 3. Skills match (up to +20 pts)
  if (jobSkills.length > 0 && userSkills.size > 0) {
    const matched = jobSkills.filter(
      (js) => userSkills.has(js) || Array.from(userSkills).some((us) => js.includes(us) || us.includes(js))
    ).length;
    score += Math.round((matched / jobSkills.length) * 20);
  } else if (userSkills.size > 0) {
    const hits = Array.from(userSkills).filter((us) => jobHaystack.includes(us)).length;
    score += Math.min(18, hits * 6);
  }

  // 4. Location match (+8 pts)
  const userLoc = (candidate.city || candidate.location || '').trim().toLowerCase();
  const jobLoc = (job.location || '').trim().toLowerCase();
  if (userLoc && jobLoc && (jobLoc.includes(userLoc) || userLoc.includes(jobLoc) || jobLoc.includes('remote'))) {
    score += 8;
  }

  return Math.max(50, Math.min(98, score));
}

export function useHomeData() {
  const { candidate, unreadMessages, refreshProfile, refreshUnreadMessages } = useAuth();
  const candidateId = candidate?.id || '';
  const savedLocation = (candidate?.city || candidate?.location || '').trim();

  const {
    data,
    isLoading,
    isRefetching,
    refetch,
  } = useQuery<HomeApiResponse>({
    queryKey: ['mobile-home', candidateId],
    queryFn: async () => {
      try {
        return await api<HomeApiResponse>('/api/mobile/home');
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          const [jobsRes, appsRes, nearRes] = await Promise.all([
            api<{ jobs: Job[] }>('/api/mobile/jobs?page=1&limit=40'),
            candidateId
              ? api<Application[]>('/api/mobile/applications').catch(() => [] as Application[])
              : Promise.resolve([] as Application[]),
            savedLocation
              ? api<{ total?: number }>(
                  `/api/mobile/jobs?page=1&limit=1&location=${encodeURIComponent(savedLocation)}`
                ).catch(() => ({ total: 0 }))
              : Promise.resolve({ total: 0 }),
          ]);
          return {
            jobs: Array.isArray(jobsRes?.jobs) ? jobsRes.jobs : [],
            applications: Array.isArray(appsRes) ? appsRes : [],
            nearbyCount: nearRes?.total || 0,
            unreadMessages,
          };
        }
        showRequestErrorAlert(err, {
          title: 'Could not load Home',
          onRetry: () => { refetch(); },
        });
        throw err;
      }
    },
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });

  const jobs = data?.jobs ?? [];
  const applications = data?.applications ?? [];
  const nearbyCount = data?.nearbyCount ?? 0;
  const loading = isLoading && !data;
  const refreshing = isRefetching;

  const refresh = useCallback(async () => {
    await refetch();
    if (candidateId) {
      refreshProfile().catch(() => {});
      refreshUnreadMessages().catch(() => {});
    }
  }, [candidateId, refetch, refreshProfile, refreshUnreadMessages]);

  const profilePct = useMemo(() => computeProfileCompletion(candidate), [candidate]);

  const stats = useMemo(() => {
    const applied = applications.length;
    const shortlisted = applications.filter((a) => /shortlist/i.test(a.status)).length;
    const interviews = applications.filter((a) => /interview/i.test(a.status)).length;
    const profileViews = candidate?.profileViews ?? 0;
    return { applied, shortlisted, interviews, profileViews };
  }, [applications, candidate?.profileViews]);

  const recommendedJobs = useMemo<RecommendedJobItem[]>(() => {
    return jobs
      .map((j) => ({ ...j, matchPercent: computeJobMatch(j, candidate) }))
      .sort((a, b) => b.matchPercent - a.matchPercent)
      .slice(0, 10);
  }, [jobs, candidate]);

  const latestApplication = useMemo<Application | null>(() => {
    if (!applications.length) return null;
    const sorted = [...applications].sort(
      (a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
    );
    return sorted[0] || null;
  }, [applications]);

  const upcomingInterview = useMemo<UpcomingInterviewItem | null>(() => {
    const match = applications.find((a) => {
      const anyApp = a as any;
      return /interview/i.test(a.status) && (anyApp.interviewAt || anyApp.scheduledAt);
    });
    if (!match) return null;
    const anyApp = match as any;
    const dt = new Date(anyApp.interviewAt || anyApp.scheduledAt);
    if (Number.isNaN(dt.getTime())) return null;
    return {
      id: match.id,
      jobTitle: match.requirement?.title || 'Interview',
      company: match.requirement?.client?.companyName || 'GoJobSync Partner',
      dateDay: String(dt.getDate()).padStart(2, '0'),
      dateMonth: dt.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
      timeText: dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
      joinUrl: anyApp.meetingUrl || anyApp.joinUrl || null,
    };
  }, [applications]);

  const topCompanies = useMemo<TopCompanyItem[]>(() => {
    const counts = new Map<string, number>();
    for (const j of jobs) {
      const name = (j.company || '').trim();
      if (!name) continue;
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, jobCount]) => ({ name, jobCount }))
      .sort((a, b) => b.jobCount - a.jobCount)
      .slice(0, 3);
  }, [jobs]);

  return {
    candidate,
    unreadMessages,
    loading,
    refreshing,
    refresh,
    profilePct,
    stats,
    recommendedJobs,
    latestApplication,
    upcomingInterview,
    topCompanies,
    savedLocation,
    nearbyCount,
  };
}

