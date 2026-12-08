import * as SecureStore from 'expo-secure-store';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'jobsync_token';
let memToken: string | null = null;

export async function loadToken() {
  memToken = await SecureStore.getItemAsync(TOKEN_KEY);
  return memToken;
}
export async function saveToken(t: string | null) {
  memToken = t;
  if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  endpoint?: string;
  method?: string;
  constructor(message: string, status: number, endpoint?: string, method?: string) {
    super(message);
    this.status = status;
    this.endpoint = endpoint;
    this.method = method;
  }
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown } = {}
): Promise<T> {
  if (!API_URL) throw new ApiError('EXPO_PUBLIC_API_URL is not set (see README).', 0, path, opts.method || 'GET');
  const method = opts.method || 'GET';
  const url = `${API_URL}${path}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (memToken) headers.Authorization = `Bearer ${memToken}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (err) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.error(`[API Network Error] ${method} ${url}`, err);
    }
    throw new ApiError('Please check your internet connection and try again.', 0, path, method);
  }
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
  if (!res.ok) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      const snippet = text ? text.slice(0, 300) : '(empty body)';
      console.error(`[API Error] ${method} ${url} -> ${res.status}`, snippet);
    }
    const fallbackMsg =
      res.status >= 500
        ? 'Please try again in a moment.'
        : 'Could not complete your request. Please try again.';
    throw new ApiError(data?.error || data?.message || fallbackMsg, res.status, path, method);
  }
  return data as T;
}

// ---- types (match /api/mobile/* responses) ----
export type Job = {
  id: string; title: string; company: string | null; industry: string | null;
  location: string; salaryRange: string; experience: string; skills: string[];
  positions: number; deadline: string; createdAt: string; description: string;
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
  updatedAt?: string;
};

export function uploadWithProgress<T = any>(
  path: string,
  formData: FormData,
  onProgress?: (pct: number) => void
): Promise<T> {
  if (!API_URL) return Promise.reject(new ApiError('EXPO_PUBLIC_API_URL is not set (see README).', 0));
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}${path}`);
    if (memToken) xhr.setRequestHeader('Authorization', `Bearer ${memToken}`);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };
    xhr.onload = () => {
      let data: any = null;
      try { data = xhr.responseText ? JSON.parse(xhr.responseText) : null; } catch { /* non-JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as T);
      } else {
        if (typeof __DEV__ !== 'undefined' && __DEV__) {
          const snippet = xhr.responseText ? xhr.responseText.slice(0, 300) : '(empty body)';
          console.error(`[API Upload Error] POST ${API_URL}${path} -> ${xhr.status}`, snippet);
        }
        const fallbackMsg =
          xhr.status >= 500
            ? 'Please try again in a moment.'
            : 'Upload could not be completed. Please try again.';
        reject(new ApiError(data?.error || data?.message || fallbackMsg, xhr.status, path, 'POST'));
      }
    };
    xhr.onerror = () => reject(new ApiError('Network error during upload.', 0));
    xhr.send(formData);
  });
}

export const parseSkills = (s?: string | null): string[] => {
  if (!s) return [];
  try { const p = JSON.parse(s); if (Array.isArray(p)) return p.map(String); } catch { /* csv */ }
  return s.split(',').map((x) => x.trim()).filter(Boolean);
};

export function formatSalaryDisplay(raw?: string | null): string {
  const s = (raw || '').trim();
  if (!s) return '';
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
