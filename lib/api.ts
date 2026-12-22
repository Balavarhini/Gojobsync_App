import { router } from 'expo-router';
import { showAlert } from '../components/AppAlert';
import { getItem, removeItem, saveItem, STORAGE_KEYS } from './secureStorage';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');

const INACTIVITY_LIMIT_MS = 30 * 24 * 60 * 60 * 1000;

function isInsecureReleaseApiUrl(url: string): boolean {
  if (typeof __DEV__ !== 'undefined' && __DEV__) return false;
  return /^http:\/\//i.test(url) || /(?:192\.168\.|10\.|127\.0\.0\.1|localhost)/i.test(url);
}

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('/')) return `${API_URL}${url}`;
  return url;
}
let memToken: string | null = null;
let verificationAlertOpen = false;
let sessionExpiredAlertOpen = false;

export function notifySessionExpired() {
  if (sessionExpiredAlertOpen) return;
  sessionExpiredAlertOpen = true;
  showAlert({
    type: 'warning',
    title: 'Session expired',
    message: 'Your session has expired. Please log in again.',
    primaryText: 'Log in',
    onPrimary: () => {
      sessionExpiredAlertOpen = false;
      router.replace('/login');
    },
  });
}

export async function loadToken() {
  try {
    memToken = await getItem(STORAGE_KEYS.AUTH_TOKEN);
    return memToken;
  } catch (error) {
    console.error('Could not read the saved authentication data. Clearing the saved session.', error);
    memToken = null;
    for (const key of [
      STORAGE_KEYS.AUTH_TOKEN,
      STORAGE_KEYS.BIOMETRIC_ENABLED,
      STORAGE_KEYS.BIOMETRIC_TOKEN,
    ]) {
      try {
        await removeItem(key);
      } catch (cleanupError) {
        console.error('Could not clear saved authentication data.', cleanupError);
      }
    }
    return null;
  }
}
export async function clearAllAuthStorage() {
  memToken = null;
  for (const key of [
    STORAGE_KEYS.AUTH_TOKEN,
    STORAGE_KEYS.REFRESH_TOKEN,
    STORAGE_KEYS.LAST_ACTIVE_AT,
    STORAGE_KEYS.READ_MESSAGES,
    STORAGE_KEYS.EMAIL_VERIFIED,
    STORAGE_KEYS.BIOMETRIC_ENABLED,
    STORAGE_KEYS.BIOMETRIC_TOKEN,
  ]) {
    try {
      await removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

export async function saveRefreshToken(rt: string | null) {
  if (rt) {
    await saveItem(STORAGE_KEYS.REFRESH_TOKEN, rt);
  } else {
    await removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  }
}

export async function touchSessionActivity() {
  await saveItem(STORAGE_KEYS.LAST_ACTIVE_AT, String(Date.now())).catch(() => { });
}

export async function isSessionInactiveExpired(): Promise<boolean> {
  try {
    const raw = await getItem(STORAGE_KEYS.LAST_ACTIVE_AT);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && ts > 0 && Date.now() - ts > INACTIVITY_LIMIT_MS;
  } catch {
    return false;
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshSession(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const rt = await getItem(STORAGE_KEYS.REFRESH_TOKEN);
      if (!rt) return null;
      const res = await fetch(`${API_URL}/api/mobile/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (!res.ok) {
        await clearAllAuthStorage();
        notifySessionExpired();
        return null;
      }
      const data = await res.json().catch(() => null);
      if (!data?.accessToken) return null;
      await saveToken(data.accessToken);
      if (data.refreshToken) await saveRefreshToken(data.refreshToken);
      await touchSessionActivity();
      return data.accessToken as string;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export function decodeTokenCandidateId(token: string | null): string | null {
  if (!token) return null;
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const json = typeof atob === 'function' ? atob(b64) : '';
    const parsed = json ? JSON.parse(json) : null;
    return parsed?.candidateId || parsed?.id || null;
  } catch {
    return null;
  }
}

export async function saveToken(t: string | null) {
  if (t) {
    try {
      await saveItem(STORAGE_KEYS.AUTH_TOKEN, t);
      memToken = t;
    } catch (error) {
      memToken = null;
      throw error;
    }
  } else {
    memToken = null;
    await removeItem(STORAGE_KEYS.AUTH_TOKEN);
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  endpoint?: string;
  method?: string;
  constructor(message: string, status: number, endpoint?: string, method?: string, code?: string) {
    super(message);
    this.status = status;
    this.endpoint = endpoint;
    this.method = method;
    this.code = code;
  }
}

function handleEmailNotVerified(code: unknown, email?: string): void {
  if (code !== 'EMAIL_NOT_VERIFIED' || verificationAlertOpen) return;
  verificationAlertOpen = true;
  showAlert({
    type: 'warning',
    title: 'Verify your email',
    message: 'Please verify your email to continue.',
    primaryText: 'Verify now',
    onPrimary: () => {
      verificationAlertOpen = false;
      router.push(email ? { pathname: '/verify-email', params: { email } } : '/verify-email');
    },
    secondaryText: 'Later',
    onSecondary: () => {
      verificationAlertOpen = false;
    },
  });
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown; _retried?: boolean } = {}
): Promise<T> {
  if (!API_URL) throw new ApiError('EXPO_PUBLIC_API_URL is not set (see README).', 0, path, opts.method || 'GET');
  if (isInsecureReleaseApiUrl(API_URL)) {
    throw new ApiError('Secure HTTPS connection is required.', 0, path, opts.method || 'GET');
  }
  const method = opts.method || 'GET';
  const requestEmail =
    opts.body && typeof opts.body === 'object' && 'email' in opts.body &&
      typeof (opts.body as { email?: unknown }).email === 'string'
      ? (opts.body as { email: string }).email
      : undefined;
  const url = `${API_URL}${path}`;
  const currentToken = memToken || (await getItem(STORAGE_KEYS.AUTH_TOKEN).catch(() => null));
  if (currentToken && !memToken) memToken = currentToken;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
  };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (currentToken) headers.Authorization = `Bearer ${currentToken}`;

  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      credentials: 'omit',
      cache: 'no-store',
      signal: controller.signal,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (err: any) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.log(`[API Network Error] ${method} ${url} (${Date.now() - startedAt}ms)`, err);
    }
    const isTimeout = err?.name === 'AbortError';
    const isWrite = method !== 'GET' && method !== 'HEAD';
    throw new ApiError(
      isTimeout
        ? isWrite
          ? 'Request timed out. The save status is unknown — please check before retrying.'
          : 'Request timed out. Please check your connection and try again.'
        : 'Please check your internet connection and try again.',
      0,
      path,
      method
    );
  } finally {
    clearTimeout(timeoutId);
  }
  const text = await res.text();
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.log(`[API] ${method} ${path} -> ${res.status} (${Date.now() - startedAt}ms, ${text.length}B)`);
  }
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
  if (!res.ok) {
    if (res.status === 401 && !opts._retried && !path.startsWith('/api/mobile/auth/')) {
      const nextTok = await tryRefreshSession();
      if (nextTok) {
        return api<T>(path, { ...opts, _retried: true });
      }
    }
    if (!path.startsWith('/api/mobile/auth/') && path !== '/api/mobile/me') {
      handleEmailNotVerified(data?.code, requestEmail);
    }
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      const snippet = text ? text.slice(0, 300) : '(empty body)';
      console.log(`[API Error] ${method} ${url} -> ${res.status}`, snippet);
    }
    const fallbackMsg =
      res.status >= 500
        ? 'Please try again in a moment.'
        : 'Could not complete your request. Please try again.';
    throw new ApiError(data?.error || data?.message || fallbackMsg, res.status, path, method, data?.code);
  }
  touchSessionActivity();
  return data as T;
}

// ---- types (match /api/mobile/* responses) ----
export type Job = {
  id: string; title: string; company: string | null; industry: string | null;
  location: string; salaryRange: string; experience: string; skills: string[];
  jobType?: string | null; employmentType?: string | null;
  positions: number; deadline: string; createdAt: string; description: string;
  status?: string;
  isExternal: boolean; applyUrl: string | null; savedAt?: string;
};
export type Application = {
  id: string; requirementId: string | null; status: string; appliedAt: string;
  requirement?: { title: string; location: string; salaryRange: string; experience: string; client?: { companyName: string } } | null;
};
export type Message = { id: string; sender: string; message: string; sentAt: string; isRead: boolean };
export type CandidateResume = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  parsingStatus: string;
  uploadedAt: string;
};

export type CandidateSkill = {
  id?: string;
  skillName: string;
  source: 'resume' | 'manual';
  verifiedByUser?: boolean;
};

export type CandidateEducation = {
  id?: string;
  educationLevel: string;
  degree: string;
  specialization?: string | null;
  institutionName: string;
  gradingType: 'CGPA' | 'Percentage';
  gradeValue?: string | null;
  yearOfPassing: number;
};

export type CandidateExperience = {
  id?: string;
  companyName: string;
  jobTitle: string;
  employmentType?: string | null;
  department?: string | null;
  startDate: string;
  endDate?: string | null;
  currentlyWorking: boolean;
  salary?: string | null;
  jobDescription?: string | null;
};

export type ResumeExtraction = {
  parsing_status?: 'parsed' | 'scanned' | 'failed';
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  headline?: string;
  summary?: string;
  total_experience?: string;
  languages?: string[];
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  otherLinks?: string[];
  skillsArr: string[];
  skills?: string[];
  technicalSkills?: string[];
  softSkills?: string[];
  education: Array<{
    qualification?: string;
    education_level?: string;
    specialization?: string;
    institution?: string;
    location?: string;
    start_year?: string;
    end_year?: string;
    percentage?: string;
    grading_type?: 'CGPA' | 'Percentage';
    // legacy compatibility
    degree?: string;
    institutionName?: string;
    yearOfPassing?: number;
    gradeValue?: string;
    gradingType?: 'CGPA' | 'Percentage';
  }>;
  work_experience?: Array<{
    company_name: string;
    designation: string;
    employment_type?: string;
    start_date: string;
    end_date: string;
    is_current: boolean;
    description: string;
    achievements?: string;
  }>;
  experience?: Array<{
    companyName: string;
    jobTitle: string;
    duration: string;
  }>;
  projects?: Array<{ title: string; description: string }>;
  certifications?: Array<{ name: string }>;
  warnings?: string[];
};

export type CandidateEntitlements = {
  atsScore: boolean;
  resumeBuilder: boolean;
  mockInterview: boolean;
  megaJobFair: boolean;
  videoIntro: boolean;
  portfolio: boolean;
  hrContacts?: boolean;
  premiumProfile?: boolean;
};

export type ActiveSubscriptionSummary = {
  id: string;
  packageId?: string | null;
  planName: string;
  status: string;
  expiresAt?: string | null;
  features?: string;
};

export type CandidatePackage = {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  gstRate?: number | null;
  duration?: number | null;
  candidateViews?: number | null;
  features?: string | null;
  packageType?: string | null;
  isActive?: boolean;
};

export type Candidate = {
  id: string; name: string; email: string; phone: string; headline?: string | null; summary?: string | null;
  skills: string; experience?: string | null; education?: string | null; location?: string | null;
  gender?: string | null; dob?: string | null; photoUrl?: string | null;
  country?: string | null; state?: string | null; city?: string | null;
  locality?: string | null; fullAddress?: string | null; postalCode?: string | null;
  currentCompany?: string | null; currentRole?: string | null; expectedSalary?: string | null;
  currentSalary?: string | null; noticePeriod?: string | null; atsScore?: number | null;
  languages?: string | null; linkedinUrl?: string | null; githubUrl?: string | null; portfolioUrl?: string | null;
  twoFactorEnabled?: boolean;
  currentSalaryCurrency?: string | null; currentSalaryPeriod?: string | null;
  expectedSalaryCurrency?: string | null; expectedSalaryPeriod?: string | null;
  preferredLocations?: string | null; preferredDepartments?: string | null;
  preferredRoles?: string | null; employmentType?: string | null;
  preferredWorkMode?: string | null; preferredIndustries?: string | null;
  profileVisible?: boolean;
  profileViews?: number;
  hasResume?: boolean;
  resume?: CandidateResume | null;
  entitlements?: CandidateEntitlements;
  purchaseStatuses?: {
    resumeBuilder?: string | null;
    portfolio?: string | null;
  };
  activeSubscriptions?: ActiveSubscriptionSummary[];
  skillItems?: CandidateSkill[];
  educations?: CandidateEducation[];
  experiences?: CandidateExperience[];
  emailVerified?: boolean;
  updatedAt?: string;
};

export async function uploadWithProgress<T = any>(
  path: string,
  formData: FormData,
  onProgress?: (pct: number) => void,
  retried = false
): Promise<T> {
  if (!API_URL) throw new ApiError('EXPO_PUBLIC_API_URL is not set (see README).', 0);
  if (isInsecureReleaseApiUrl(API_URL)) {
    throw new ApiError('Secure HTTPS connection is required.', 0, path, 'POST');
  }
  const token = memToken || (await getItem(STORAGE_KEYS.AUTH_TOKEN).catch(() => null));
  if (token && !memToken) memToken = token;

  const result = await new Promise<{ status: number; text: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}${path}`);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };
    xhr.onload = () => resolve({ status: xhr.status, text: xhr.responseText || '' });
    xhr.onerror = () => reject(new ApiError('Network error during upload.', 0, path, 'POST'));
    xhr.send(formData);
  });

  let data: any = null;
  try { data = result.text ? JSON.parse(result.text) : null; } catch { /* non-JSON */ }

  if (result.status >= 200 && result.status < 300) {
    touchSessionActivity();
    return data as T;
  }

  if (result.status === 401 && !retried) {
    const nextTok = await tryRefreshSession();
    if (nextTok) {
      return uploadWithProgress<T>(path, formData, onProgress, true);
    }
  }

  handleEmailNotVerified(data?.code);
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    const snippet = result.text ? result.text.slice(0, 300) : '(empty body)';
    console.log(`[API Upload Error] POST ${API_URL}${path} -> ${result.status}`, snippet);
  }
  const fallbackMsg =
    result.status >= 500
      ? 'Please try again in a moment.'
      : 'Upload could not be completed. Please try again.';
  throw new ApiError(data?.error || data?.message || fallbackMsg, result.status, path, 'POST', data?.code);
}

export const parseSkills = (s?: string | null): string[] => {
  if (!s) return [];
  try { const p = JSON.parse(s); if (Array.isArray(p)) return p.map(String); } catch { /* csv */ }
  return s.split(',').map((x) => x.trim()).filter(Boolean);
};

export function formatSalaryDisplay(raw?: string | null): string {
  const s = (raw || '').trim();
  if (!s || /discuss\s+in\s+interview/i.test(s)) return 'Not disclosed';
  if (/not disclosed|negotiable|competitive|as per/i.test(s)) return s;

  const isLpa = /\blpa\b|lakhs?\s*(?:per\s*annum|p\.?a\.?)/i.test(s);
  const cleaned = s
    .replace(/\s*(\/|per)\s*(month|mo|year|yr|annum)\b/gi, '')
    .replace(/\b(p\.?m\.?|p\.?a\.?)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const normalizedRange = cleaned
    .replace(/\s*(?:[-–—]|to)\s*/gi, ' – ')
    .replace(/^₹\s*/, '');

  if (isLpa) {
    const withLpa = /\blpa\b/i.test(normalizedRange)
      ? normalizedRange.replace(/\blpa\b/gi, 'LPA')
      : `${normalizedRange.replace(/lakhs?/gi, '').trim()} LPA`;
    return `₹${withLpa}`;
  }

  return `₹${normalizedRange} / month`;
}
