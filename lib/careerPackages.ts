import { Ionicons } from '@expo/vector-icons';
import { Linking } from 'react-native';
import {
  ActiveSubscriptionSummary,
  api,
  API_URL,
  Candidate,
  CandidateEntitlements,
  CandidatePackage,
} from './api';

export type CareerToolKey = keyof CandidateEntitlements;

export type CareerToolDef = {
  key: CareerToolKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  path: string;
  recommendedPackageKey: string;
  requiresToolKey?: CareerToolKey;
};

export const CAREER_TOOLS: CareerToolDef[] = [
  {
    key: 'resumeBuilder',
    label: 'AI Resume Builder',
    icon: 'document-text-outline',
    path: '/careers/ats-resume',
    recommendedPackageKey: 'ats_resume_score',
  },
  {
    key: 'atsScore',
    label: 'ATS Resume Score',
    icon: 'analytics-outline',
    path: '/careers/ats-score',
    recommendedPackageKey: 'ats_resume_score',
    requiresToolKey: 'resumeBuilder',
  },
  {
    key: 'portfolio',
    label: 'Portfolio Generator',
    icon: 'globe-outline',
    path: '/careers/portfolio',
    recommendedPackageKey: 'portfolio_generator',
  },
];

export type BundleSubSection = {
  index: string;
  title: string;
  items: string[];
};

export type CareerPackageCatalogItem = {
  key: string;
  drawerLabel: string;
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  matchKeywords: string[];
  checkoutPlanName: string;
  defaultPackageId: string;
  knownPrice: number;
  knownGstRate: number;
  showInPackagesMenu: boolean;
  entitlementKeys: CareerToolKey[];
  requireAllEntitlements?: boolean;
  featureTokenPrefix?: string;
  statusKey?: 'resumeBuilder' | 'portfolio';
  description: string;
  benefits: string[];
  subSections?: BundleSubSection[];
};

export const CAREER_PACKAGE_CATALOG: CareerPackageCatalogItem[] = [
  {
    key: 'ats_resume_score',
    drawerLabel: 'ATS Resume Score',
    title: 'ATS Resume Score',
    icon: 'analytics-outline',
    matchKeywords: ['ats resume score', 'ats resume check', 'resume builder'],
    checkoutPlanName: 'ATS Resume Score',
    defaultPackageId: 'cmtciernl0001w2f8w3yga11i',
    knownPrice: 49,
    knownGstRate: 18,
    showInPackagesMenu: false,
    entitlementKeys: ['atsScore', 'resumeBuilder'],
    featureTokenPrefix: 'resume',
    statusKey: 'resumeBuilder',
    description: 'AI-powered ATS resume analysis, 90+ ATS template, and profile sync.',
    benefits: [
      'AI-powered ATS Score (0–100).',
      'Detailed keyword gap analysis.',
      'Resume strengths and improvement suggestions.',
      'ATS-optimized resume PDF.',
      'Professional 90+ ATS score resume template.',
      "PDF delivered to the user's email.",
      'Automatic synchronization with the GoJobSync profile.',
    ],
  },
  {
    key: 'portfolio_generator',
    drawerLabel: 'Portfolio Generator',
    title: 'Portfolio Generator',
    icon: 'globe-outline',
    matchKeywords: ['portfolio generator', 'dynamic portfolio'],
    checkoutPlanName: 'Portfolio Generator',
    defaultPackageId: 'cmtcib3dz0000w2f89n9fzb3i',
    knownPrice: 49,
    knownGstRate: 18,
    showInPackagesMenu: false,
    entitlementKeys: ['portfolio'],
    featureTokenPrefix: 'portfolio',
    statusKey: 'portfolio',
    description: 'Create a live, SEO-optimized personal portfolio website for recruiters.',
    benefits: [
      'Professional personal portfolio website.',
      'Public portfolio URL (gojobsync.com/portfolio/you).',
      'Premium personal website design.',
      'Skills, experience and project showcase.',
      'SEO-optimized portfolio.',
      'Direct contact links for recruiters.',
    ],
  },
  {
    key: 'career_pro_bundle',
    drawerLabel: 'Career Pro Bundle',
    title: 'Career Pro Bundle',
    subtitle: 'Includes all three career tools',
    icon: 'flash-outline',
    matchKeywords: ['career pro bundle', 'career boost'],
    checkoutPlanName: 'Career Pro Bundle',
    defaultPackageId: 'cmtbiu677000lw2w0ighvgrpz',
    knownPrice: 99,
    knownGstRate: 18,
    showInPackagesMenu: true,
    entitlementKeys: ['resumeBuilder', 'atsScore', 'portfolio', 'mockInterview'],
    requireAllEntitlements: true,
    description: 'Includes all three career tools: AI Mock Interview, Portfolio Generator, and ATS Resume Score.',
    benefits: [],
    subSections: [
      {
        index: '1',
        title: 'AI Mock Interview',
        items: [
          'Role and resume-based interview questions.',
          'AI evaluation and performance score.',
          'Personalized improvement suggestions.',
        ],
      },
      {
        index: '2',
        title: 'Portfolio Generator',
        items: [
          'Professional portfolio website.',
          'Skills, projects and experience showcase.',
          'SEO optimization and recruiter contact options.',
        ],
      },
      {
        index: '3',
        title: 'ATS Resume Score',
        items: [
          'AI-powered ATS Score (0–100).',
          'Keyword gap analysis.',
          'Resume improvement suggestions.',
          'ATS-optimized resume PDF.',
        ],
      },
    ],
  },
  {
    key: 'student_package',
    drawerLabel: 'Student Package',
    title: 'Student Package',
    subtitle: 'Career Pro + 2 HR Contacts + Premium Profile',
    icon: 'school-outline',
    matchKeywords: ['student package', 'student'],
    checkoutPlanName: 'Student Package',
    defaultPackageId: 'student_package',
    knownPrice: 199,
    knownGstRate: 18,
    showInPackagesMenu: true,
    entitlementKeys: ['resumeBuilder', 'atsScore', 'portfolio', 'mockInterview', 'hrContacts', 'premiumProfile'],
    requireAllEntitlements: true,
    description: 'All Career Pro features plus 5 AI Mock Interview sessions, 2 Verified HR Contacts, and Premium Profile Badge.',
    benefits: [
      'All Career Pro features',
      'AI Mock Interview (5 sessions)',
      '2 Verified HR Contacts',
      'Premium Profile Badge',
    ],
  },
  {
    key: 'ultimate_package',
    drawerLabel: 'Ultimate Package',
    title: 'Ultimate Package',
    subtitle: 'Everything + 5 HR Contacts + Priority Support',
    icon: 'diamond-outline',
    matchKeywords: ['ultimate package', 'ultimate'],
    checkoutPlanName: 'Ultimate Package',
    defaultPackageId: 'ultimate_package',
    knownPrice: 299,
    knownGstRate: 18,
    showInPackagesMenu: true,
    entitlementKeys: ['resumeBuilder', 'atsScore', 'portfolio', 'mockInterview', 'hrContacts', 'premiumProfile'],
    requireAllEntitlements: true,
    description: 'Everything in Student Package plus 10 AI Mock Interview sessions, 5 Verified HR Contacts, and Priority Career Support.',
    benefits: [
      'Everything in Student Package',
      'AI Mock Interview (10 sessions)',
      '5 Verified HR Contacts',
      'Priority Career Support',
    ],
  },
  {
    key: 'enrollment_package',
    drawerLabel: 'Enrollment Package',
    title: 'Enrollment Package',
    subtitle: 'GoJobSync Premium Profile',
    icon: 'star-outline',
    matchKeywords: ['enrollment package'],
    checkoutPlanName: 'Enrollment Package',
    defaultPackageId: 'cmtgxlcyr0000w2lw1wv0yxv4',
    knownPrice: 1,
    knownGstRate: 18,
    showInPackagesMenu: false,
    entitlementKeys: ['hrContacts', 'premiumProfile'],
    requireAllEntitlements: true,
    description: "Convert your profile into a GoJobSync Premium Profile with 5 HR/Recruiter Contacts.",
    benefits: [
      "Convert the user's profile into a Premium Profile.",
      'Access to 5 HR/Recruiter Contacts.',
      'View recruiter contact details.',
      'SEO-optimized profile for better Google visibility.',
      'Enhanced profile visibility to recruiters.',
      'Showcase skills, experience, education and achievements.',
      'Improve opportunities to connect with relevant recruiters.',
    ],
  },
];

export const MENU_CAREER_PACKAGES = CAREER_PACKAGE_CATALOG.filter((p) => p.showInPackagesMenu);

export type ResolvedPackageInfo = {
  item: CareerPackageCatalogItem;
  dbPackage: CandidatePackage | null;
  priceText: string;
  durationDays?: number | null;
  purchased: boolean;
  purchaseStatus?: string | null;
  expiresAt?: string | null;
  remainingText?: string | null;
  checkoutUrl: string;
};

function parseRemainingUsage(
  subs: ActiveSubscriptionSummary[] | undefined,
  featurePrefix?: string
): { expiresAt?: string | null; remainingText?: string | null } {
  if (!subs || subs.length === 0) return {};
  for (const sub of subs) {
    try {
      const feats: string[] = JSON.parse(sub.features || '[]');
      if (featurePrefix) {
        const token = feats.find((f) => f.startsWith(`__FEAT__:${featurePrefix}:`));
        if (token) {
          const parts = token.split(':');
          const attemptsPart = parts.find((p) => p.startsWith('attempts='));
          const usedPart = parts.find((p) => p.startsWith('used='));
          if (attemptsPart) {
            const attempts = Number(attemptsPart.split('=')[1]);
            const used = Number(usedPart?.split('=')[1] || 0);
            const left = Math.max(0, attempts - used);
            return {
              expiresAt: sub.expiresAt,
              remainingText: `${left} of ${attempts} uses remaining`,
            };
          }
        }
      }
      if (sub.expiresAt) {
        return { expiresAt: sub.expiresAt };
      }
    } catch {
      /* ignore malformed JSON */
    }
  }
  return { expiresAt: subs[0]?.expiresAt };
}

export function resolvePackageInfo(
  item: CareerPackageCatalogItem,
  livePackages: CandidatePackage[],
  candidate?: Candidate | null
): ResolvedPackageInfo {
  const entitlements = candidate?.entitlements;
  const activeSubscriptions = candidate?.activeSubscriptions;
  const dbPackage =
    livePackages.find((p) => {
      const n = (p.name || '').toLowerCase();
      if (p.id === item.defaultPackageId) return true;
      return item.matchKeywords.some((kw) => n.includes(kw));
    }) || null;

  const price = dbPackage?.price ?? item.knownPrice;
  const gstRate = dbPackage?.gstRate ?? item.knownGstRate;
  const priceText = gstRate > 0 ? `₹${price} + GST` : `₹${price}`;

  const matchingSubs = (activeSubscriptions || []).filter((s) => {
    const n = (s.planName || '').toLowerCase();
    return (
      (dbPackage && s.packageId === dbPackage.id) ||
      s.packageId === item.defaultPackageId ||
      item.matchKeywords.some((kw) => n.includes(kw))
    );
  });

  const hasEnt = item.requireAllEntitlements
    ? item.entitlementKeys.every((k) => Boolean(entitlements?.[k]))
    : item.entitlementKeys.some((k) => Boolean(entitlements?.[k]));

  const purchased = matchingSubs.length > 0 || hasEnt;
  const purchaseStatus = item.statusKey ? candidate?.purchaseStatuses?.[item.statusKey] || null : null;

  const { expiresAt, remainingText } = purchased
    ? parseRemainingUsage(
      matchingSubs.length > 0 ? matchingSubs : activeSubscriptions,
      item.featureTokenPrefix
    )
    : {};

  const pkgId = dbPackage?.id || item.defaultPackageId;
  const planName = dbPackage?.name || item.checkoutPlanName;
  const checkoutUrl = `${API_URL}/careers/checkout?plan=${encodeURIComponent(
    planName
  )}&packageId=${encodeURIComponent(pkgId)}&amount=${price}`;

  return {
    item,
    dbPackage,
    priceText,
    durationDays: dbPackage?.duration ?? 30,
    purchased,
    purchaseStatus,
    expiresAt,
    remainingText,
    checkoutUrl,
  };
}

export async function fetchCandidatePackages(): Promise<CandidatePackage[]> {
  if (!API_URL) return [];
  try {
    const res = await fetch(`${API_URL}/api/packages?type=candidate`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function openAuthenticatedCareerPath(path = '/careers/portfolio'): Promise<void> {
  if (!API_URL) return;
  try {
    const res = await api<{ ok: boolean; handoffUrl: string }>('/api/mobile/me/web-session', {
      method: 'POST',
      body: { redirectPath: path },
    });
    const target = res?.handoffUrl ? `${API_URL}${res.handoffUrl}` : `${API_URL}${path}`;
    await Linking.openURL(target);
  } catch {
    await Linking.openURL(`${API_URL}${path}`);
  }
}
