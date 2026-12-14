import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, Application, Candidate, Job, parseSkills } from '../../lib/api';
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

type JobsPageResponse = {
  jobs: Job[];
  page: number;
  hasMore: boolean;
  total: number;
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

function computeJobMatch(job: Job, candidate: Candidate | null): number {
  if (!candidate) return 75;
  const userSkills = new Set(
    [
      ...parseSkills(candidate.skills),
      ...(candidate.skillItems?.map((s) => s.skillName) || []),
    ].map((s) => s.trim().toLowerCase())
  );
  const jobSkills = (job.skills || []).map((s) => s.trim().toLowerCase()).filter(Boolean);

  let score = 62;
  if (jobSkills.length > 0 && userSkills.size > 0) {
    const matched = jobSkills.filter(
      (js) => userSkills.has(js) || Array.from(userSkills).some((us) => js.includes(us) || us.includes(js))
    ).length;
    score += Math.round((matched / jobSkills.length) * 28);
  } else if (userSkills.size > 0) {
    const hay = `${job.title} ${job.description || ''}`.toLowerCase();
    const hits = Array.from(userSkills).filter((us) => hay.includes(us)).length;
    score += Math.min(24, hits * 8);
  }

  const userLoc = (candidate.city || candidate.location || '').trim().toLowerCase();
  const jobLoc = (job.location || '').trim().toLowerCase();
  if (userLoc && jobLoc && (jobLoc.includes(userLoc) || userLoc.includes(jobLoc) || jobLoc.includes('remote'))) {
    score += 10;
  }

  return Math.max(55, Math.min(98, score));
}

export function useHomeData() {
  const { candidate, unreadMessages, refreshProfile, refreshUnreadMessages } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [nearbyCount, setNearbyCount] = useState<number>(0);
  const hasLoadedRef = useRef(false);

  const candidateId = candidate?.id || '';
  const savedLocation = (candidate?.city || candidate?.location || '').trim();

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else if (!hasLoadedRef.current) setLoading(true);

      try {
        const jobsPromise = api<JobsPageResponse>('/api/mobile/jobs?page=1&limit=20');
        const appsPromise = candidateId
          ? api<Application[]>('/api/mobile/applications').catch(() => [] as Application[])
          : Promise.resolve([] as Application[]);
        const nearbyPromise = savedLocation
          ? api<JobsPageResponse>(
              `/api/mobile/jobs?page=1&limit=1&location=${encodeURIComponent(savedLocation)}`
            )
              .then((r) => r.total || 0)
              .catch(() => 0)
          : Promise.resolve(0);

        const [jobsRes, appsRes, nearTotal] = await Promise.all([
          jobsPromise,
          appsPromise,
          nearbyPromise,
        ]);

        setJobs(Array.isArray(jobsRes?.jobs) ? jobsRes.jobs : []);
        setApplications(Array.isArray(appsRes) ? appsRes : []);
        setNearbyCount(nearTotal);
        hasLoadedRef.current = true;

        if (isRefresh && candidateId) {
          refreshProfile().catch(() => {});
          refreshUnreadMessages().catch(() => {});
        }
      } catch (err) {
        showRequestErrorAlert(err, {
          title: 'Could not load Home',
          onRetry: () => load(isRefresh),
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [candidateId, refreshProfile, refreshUnreadMessages, savedLocation]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const profilePct = useMemo(() => computeProfileCompletion(candidate), [candidate]);

  const stats = useMemo(() => {
    const applied = applications.length;
    const shortlisted = applications.filter((a) => /shortlist/i.test(a.status)).length;
    const interviews = applications.filter((a) => /interview/i.test(a.status)).length;
    // Not available from /api/mobile/me yet — fallback to 0
    const profileViews = 0;
    return { applied, shortlisted, interviews, profileViews };
  }, [applications]);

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
    refresh: () => load(true),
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

