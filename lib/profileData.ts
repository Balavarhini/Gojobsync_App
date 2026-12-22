import { City, Country, State } from 'country-state-city';
import { Candidate } from './api';

export const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'] as const;

export const DEPARTMENT_CATEGORIES = [
  'IT / Software Development',
  'Software Engineering',
  'Web Development',
  'Mobile Application Development',
  'Data Science & Analytics',
  'AI / Machine Learning',
  'DevOps / Cloud',
  'Cybersecurity',
  'Product Management',
  'Project Management',
  'UI / UX Design',
  'Quality Assurance / Testing',
  'Business Analysis',
  'Sales',
  'Marketing',
  'Human Resources',
  'Finance & Accounting',
  'Customer Support',
  'Operations',
  'Logistics & Supply Chain',
  'Manufacturing',
  'Healthcare',
  'Education',
  'Hospitality',
  'Construction',
  'Government',
  'Other',
] as const;

export const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'] as const;
export const WORK_MODES = ['Office', 'Hybrid', 'Remote'] as const;
export const PREFERRED_INDUSTRIES = [
  'IT / Software Development',
  'FinTech',
  'Banking & Financial Services',
  'E-Commerce & Retail',
  'Healthcare & Pharma',
  'Engineering & Manufacturing',
  'Logistics & Supply Chain',
  'Sales & Marketing',
  'Consulting & Advisory',
  'Education & EdTech',
  'Telecommunications',
  'Media & Entertainment',
  'Automotive',
  'Real Estate & Construction',
  'Hospitality & Travel',
  'Human Resources & Staffing',
  'Government & Public Sector',
  'Other',
] as const;
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'] as const;
export const SALARY_PERIODS = ['Annual', 'Monthly'] as const;

export const NOTICE_PERIODS = [
  'Immediate',
  '7 Days',
  '15 Days',
  '30 Days',
  '45 Days',
  '60 Days',
  '90 Days',
  'More than 90 Days',
  'Negotiable',
] as const;

export const EDUCATION_LEVELS = [
  '10th / Secondary',
  '12th / Higher Secondary',
  'Diploma',
  'Undergraduate',
  'Postgraduate',
  "Master's Degree",
  'Doctorate / PhD',
  'Certification',
  'Other',
] as const;

export const DEGREES = [
  'B.E.',
  'B.Tech.',
  'B.Sc.',
  'B.Com.',
  'BBA',
  'BCA',
  'BA',
  'M.E.',
  'M.Tech.',
  'M.Sc.',
  'MBA',
  'MCA',
  'MA',
  'PhD',
  'Diploma',
  'Other',
] as const;

export const PREFERRED_LOCATIONS = [
  'Chennai',
  'Bengaluru',
  'Hyderabad',
  'Mumbai',
  'Pune',
  'Delhi NCR',
  'Coimbatore',
  'Kochi',
  'Remote',
  'Hybrid',
] as const;

export const PREFERRED_DEPARTMENTS = [
  'IT',
  'Software Development',
  'Engineering',
  'Data Analytics',
  'Marketing',
  'Sales',
  'Finance',
  'HR',
  'Operations',
  'Design',
  'Customer Support',
] as const;

export const SUGGESTED_SKILLS = [
  'React',
  'React Native',
  'JavaScript',
  'TypeScript',
  'HTML',
  'CSS',
  'Node.js',
  'Next.js',
  'Python',
  'Java',
  'SQL',
  'PostgreSQL',
  'MongoDB',
  'AWS',
  'Docker',
  'Git',
  'UI/UX',
  'Figma',
  'Spring Boot',
  'Flutter',
] as const;

export const LOCATION_TREE: Record<string, Record<string, string[]>> = {
  India: {
    'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Salem', 'Hosur'],
    Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
    Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane'],
    Telangana: ['Hyderabad', 'Warangal', 'Nizamabad'],
    'Delhi NCR': ['New Delhi', 'Gurugram', 'Noida', 'Faridabad', 'Ghaziabad'],
    Kerala: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'],
    'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Tirupati'],
    Gujarat: ['Ahmedabad', 'Surat', 'Vadodara'],
    'West Bengal': ['Kolkata', 'Siliguri', 'Durgapur'],
    Rajasthan: ['Jaipur', 'Udaipur', 'Jodhpur'],
  },
  'United States': {
    California: ['San Francisco', 'Los Angeles', 'San Jose', 'San Diego'],
    'New York': ['New York City', 'Buffalo', 'Albany'],
    Texas: ['Austin', 'Dallas', 'Houston'],
    Washington: ['Seattle', 'Bellevue', 'Redmond'],
  },
  'United Kingdom': {
    England: ['London', 'Manchester', 'Birmingham', 'Leeds'],
    Scotland: ['Edinburgh', 'Glasgow'],
  },
  'United Arab Emirates': {
    Dubai: ['Dubai'],
    'Abu Dhabi': ['Abu Dhabi'],
    Sharjah: ['Sharjah'],
  },
  Singapore: {
    Singapore: ['Singapore'],
  },
};

export function getAllCountryNames(): string[] {
  const names = Country.getAllCountries().map((c) => c.name);
  const rest = names.filter((n) => n !== 'India').sort((a, b) => a.localeCompare(b));
  return ['India', ...rest, 'Other'];
}

export function getStateNamesForCountry(countryName: string): string[] {
  if (!countryName || countryName === 'Other') return [];
  const matched = Country.getAllCountries().find(
    (c) => c.name.toLowerCase() === countryName.trim().toLowerCase()
  );
  if (!matched) {
    return LOCATION_TREE[countryName] ? Object.keys(LOCATION_TREE[countryName]) : [];
  }
  return State.getStatesOfCountry(matched.isoCode)
    .map((s) => s.name)
    .sort((a, b) => a.localeCompare(b));
}

export function getCityNamesForState(countryName: string, stateName: string): string[] {
  if (!countryName || countryName === 'Other' || !stateName) return [];
  const matchedCountry = Country.getAllCountries().find(
    (c) => c.name.toLowerCase() === countryName.trim().toLowerCase()
  );
  if (!matchedCountry) {
    return LOCATION_TREE[countryName]?.[stateName] || [];
  }
  const matchedState = State.getStatesOfCountry(matchedCountry.isoCode).find(
    (s) => s.name.toLowerCase() === stateName.trim().toLowerCase()
  );
  if (!matchedState) {
    return City.getCitiesOfCountry(matchedCountry.isoCode)
      ?.map((c) => c.name)
      .sort((a, b) => a.localeCompare(b)) || [];
  }
  return City.getCitiesOfState(matchedCountry.isoCode, matchedState.isoCode)
    .map((c) => c.name)
    .sort((a, b) => a.localeCompare(b));
}

export async function lookupPostalCodeByLocality(params: {
  locality: string;
  city?: string;
  stateName?: string;
  country?: string;
}): Promise<string | null> {
  const loc = params.locality.trim();
  if (loc.length < 3) return null;
  const countryLower = (params.country || '').trim().toLowerCase();
  const cityLower = (params.city || '').trim().toLowerCase();
  const stateLower = (params.stateName || '').trim().toLowerCase();

  // India Post PIN code lookup when country is India (or unspecified)
  if (!countryLower || countryLower === 'india') {
    try {
      const res = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(loc)}`);
      if (res.ok) {
        const json = await res.json();
        const postOffices: Array<{
          Name?: string;
          District?: string;
          State?: string;
          Pincode?: string;
        }> = Array.isArray(json) && json[0]?.Status === 'Success' ? json[0]?.PostOffice || [] : [];
        if (postOffices.length > 0) {
          const best =
            postOffices.find(
              (po) =>
                (cityLower && (po.District || '').toLowerCase().includes(cityLower)) ||
                (stateLower && (po.State || '').toLowerCase().includes(stateLower))
            ) || postOffices[0];
          if (best?.Pincode) return String(best.Pincode).trim();
        }
      }
    } catch {
      /* fallback to Nominatim */
    }
  }

  // Global fallback via OpenStreetMap Nominatim
  try {
    const query = [loc, params.city, params.stateName, params.country].filter(Boolean).join(', ');
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(query)}`,
      { headers: { Accept: 'application/json', 'User-Agent': 'GoJobSyncMobile/1.0' } }
    );
    if (res.ok) {
      const list = await res.json();
      const postcode = Array.isArray(list) ? list[0]?.address?.postcode : null;
      if (postcode) return String(postcode).trim();
    }
  } catch {
    /* ignore */
  }
  return null;
}

const COUNTRY_PHONE_DIGITS: Record<string, { min: number; max: number; example: string }> = {
  india: { min: 10, max: 10, example: '9876543210' },
  'united states': { min: 10, max: 10, example: '4155552671' },
  canada: { min: 10, max: 10, example: '4165550199' },
  'united kingdom': { min: 10, max: 11, example: '7911123456' },
  'united arab emirates': { min: 9, max: 9, example: '501234567' },
  singapore: { min: 8, max: 8, example: '81234567' },
  australia: { min: 9, max: 9, example: '412345678' },
  malaysia: { min: 9, max: 10, example: '123456789' },
  'saudi arabia': { min: 9, max: 9, example: '501234567' },
  qatar: { min: 8, max: 8, example: '33123456' },
  kuwait: { min: 8, max: 8, example: '50123456' },
  oman: { min: 8, max: 8, example: '91234567' },
  bahrain: { min: 8, max: 8, example: '36123456' },
  germany: { min: 10, max: 11, example: '15123456789' },
  france: { min: 9, max: 9, example: '612345678' },
};

export function getPhoneRuleForCountry(countryName?: string): {
  dialCode: string;
  minDigits: number;
  maxDigits: number;
  example: string;
} {
  const clean = (countryName || 'India').trim();
  const matched = Country.getAllCountries().find(
    (c) => c.name.toLowerCase() === clean.toLowerCase()
  );
  const dialCode = matched?.phonecode
    ? `+${matched.phonecode.replace(/^\+/, '')}`
    : clean.toLowerCase() === 'india'
      ? '+91'
      : '';
  const rule = COUNTRY_PHONE_DIGITS[clean.toLowerCase()] || {
    min: 7,
    max: 15,
    example: 'Enter mobile number',
  };
  return {
    dialCode,
    minDigits: rule.min,
    maxDigits: rule.max,
    example: rule.example,
  };
}

export function sanitizePhoneInput(raw: string, maxDigits: number): string {
  return raw.replace(/\D/g, '').slice(0, maxDigits);
}

export function validatePhoneForCountry(countryName: string | undefined, phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return 'Mobile number is required.';
  const rule = getPhoneRuleForCountry(countryName);
  if (digits.length < rule.minDigits || digits.length > rule.maxDigits) {
    const label = countryName?.trim() || 'India';
    return rule.minDigits === rule.maxDigits
      ? `Mobile number for ${label} must be ${rule.maxDigits} digits.`
      : `Mobile number for ${label} must be ${rule.minDigits}–${rule.maxDigits} digits.`;
  }
  return null;
}

export function validatePostalCode(country: string, code: string): string | null {
  const c = code.trim();
  if (!c) return null;
  if (country === 'India' && !/^\d{6}$/.test(c)) {
    return 'Indian PIN code must be 6 digits';
  }
  if (country === 'United States' && !/^\d{5}(-\d{4})?$/.test(c)) {
    return 'US ZIP code must be 5 digits';
  }
  if (c.length < 3 || c.length > 12) {
    return 'Enter a valid postal code';
  }
  return null;
}

export type CompletionKey =
  | 'resume'
  | 'personal'
  | 'skills'
  | 'experience'
  | 'education';

export type CompletionItem = {
  key: CompletionKey;
  shortLabel: string;
  label: string;
  weight: number;
  earned: number;
  sectionPercentage: number;
  completed: boolean;
  prompt: string;
  missingFields: string[];
};

export type CompletionSummary = {
  percentage: number;
  completedSections: number;
  totalSections: number;
  items: CompletionItem[];
  prompts: string[];
  missingChecklist: string[];
  hasResume: boolean;
  isFresher: boolean;
};

const isReal = (v?: string | null) => {
  if (!v) return false;
  const clean = v.trim().toLowerCase();
  return Boolean(clean && clean !== 'na' && clean !== 'n/a' && clean !== 'none' && clean !== 'null');
};

export function calculateProfileCompletion(c: Candidate | null): CompletionSummary {
  if (!c) {
    return {
      percentage: 0,
      completedSections: 0,
      totalSections: 5,
      items: [],
      prompts: [],
      missingChecklist: [],
      hasResume: false,
      isFresher: false,
    };
  }

  // 1. Main Resume Upload (20%) — complete only when a valid PDF is uploaded
  const hasResume = Boolean(
    (c.hasResume || c.resume?.fileName) &&
      (!c.resume?.fileType || c.resume.fileType.toUpperCase() === 'PDF')
  );
  const resumeEarned = hasResume ? 20 : 0;

  // 2. Personal Information (20% = 4% each for name, email, phone, location, headline/summary)
  const hasName = isReal(c.name);
  const hasEmail = isReal(c.email);
  const hasPhone = isReal(c.phone);
  const hasLocation = isReal(c.location) || isReal(c.city) || (isReal(c.state) && isReal(c.country));
  const hasHeadlineOrSummary = isReal(c.headline) || isReal(c.summary);
  const personalChecks = [
    { ok: hasName, label: 'Full Name' },
    { ok: hasEmail, label: 'Email Address' },
    { ok: hasPhone, label: 'Phone Number' },
    { ok: hasLocation, label: 'Location' },
    { ok: hasHeadlineOrSummary, label: 'Headline / Summary' },
  ];
  const personalCount = personalChecks.filter((p) => p.ok).length;
  const personalEarned = Math.round((personalCount / 5) * 20);
  const personalMissing = personalChecks.filter((p) => !p.ok).map((p) => p.label);

  // 3. Skills (20%, proportional up to 5 skills; 0% if empty)
  let skillCount = c.skillItems?.length ?? 0;
  if (skillCount === 0 && isReal(c.skills) && c.skills !== '[]') {
    try {
      const arr = JSON.parse(c.skills);
      if (Array.isArray(arr)) skillCount = arr.filter((s) => isReal(String(s))).length;
    } catch {
      skillCount = c.skills.split(',').filter((s) => isReal(s)).length;
    }
  }
  const skillsRatio = skillCount === 0 ? 0 : Math.min(1, skillCount / 5);
  const skillsEarned = Math.round(skillsRatio * 20);
  const skillsMissing =
    skillCount === 0
      ? ['Add at least 1 skill']
      : skillCount < 5
        ? [`Add ${5 - skillCount} more skill${5 - skillCount > 1 ? 's' : ''} for full 20%`]
        : [];

  // 5. Education (15% — proportional on degree, institution, graduation year, and specialization if available)
  let eduEarned = 0;
  const eduMissing: string[] = [];
  if ((c.educations?.length ?? 0) > 0) {
    const best = c.educations!.reduce((maxRatio, edu) => {
      const hasReq = [
        isReal(edu.degree),
        isReal(edu.institutionName),
        Boolean(edu.yearOfPassing && edu.yearOfPassing > 1950),
      ];
      const reqCount = hasReq.filter(Boolean).length;
      const ratio = reqCount === 3 ? 1 : (reqCount + (isReal(edu.specialization) ? 0.5 : 0)) / 3.5;
      return Math.max(maxRatio, Math.min(1, ratio));
    }, 0);
    eduEarned = Math.round(best * 15);
    const first = c.educations![0];
    if (!isReal(first.degree)) eduMissing.push('Degree');
    if (!isReal(first.institutionName)) eduMissing.push('Institution');
    if (!first.yearOfPassing) eduMissing.push('Graduation Year');
  } else if (isReal(c.education)) {
    eduEarned = 8;
    eduMissing.push('Structured Degree, Institution & Graduation Year');
  } else {
    eduMissing.push('Education details');
  }

  // 4. Work Experience (25% — Completed when at least 1 valid experience exists OR Fresher is selected)
  const isFresher = /\bfresher\b/i.test(c.experience || '');
  let expEarned = 0;
  const expMissing: string[] = [];
  let hasValidExperience = false;
  if ((c.experiences?.length ?? 0) > 0) {
    const validEntry = c.experiences!.find(
      (exp) =>
        isReal(exp.companyName) &&
        isReal(exp.jobTitle) &&
        isReal(exp.startDate) &&
        Boolean(exp.currentlyWorking || isReal(exp.endDate))
    );
    if (validEntry) {
      hasValidExperience = true;
      expEarned = 25;
    } else {
      const best = c.experiences!.reduce((maxRatio, exp) => {
        const checks = [
          isReal(exp.companyName),
          isReal(exp.jobTitle),
          isReal(exp.startDate),
          Boolean(exp.currentlyWorking || isReal(exp.endDate)),
        ];
        return Math.max(maxRatio, checks.filter(Boolean).length / 4);
      }, 0);
      expEarned = Math.round(best * 25);
      const first = c.experiences![0];
      if (!isReal(first.companyName)) expMissing.push('Company Name');
      if (!isReal(first.jobTitle)) expMissing.push('Job Title');
      if (!isReal(first.startDate)) expMissing.push('Start Date');
      if (!first.currentlyWorking && !isReal(first.endDate)) expMissing.push('End Date');
    }
  } else if (isFresher) {
    expEarned = 25;
  } else {
    expMissing.push('Work Experience (or select Fresher)');
  }

  const items: CompletionItem[] = [
    {
      key: 'resume',
      shortLabel: 'Main Resume Upload',
      label: '1. Main Resume Upload',
      weight: 20,
      earned: resumeEarned,
      sectionPercentage: Math.round((resumeEarned / 20) * 100),
      completed: resumeEarned === 20,
      prompt: 'Upload your main resume (PDF, DOC, or DOCX up to 5 MB).',
      missingFields: hasResume ? [] : ['Main Resume'],
    },
    {
      key: 'personal',
      shortLabel: 'Personal Information',
      label: '2. Personal Information',
      weight: 20,
      earned: personalEarned,
      sectionPercentage: Math.round((personalEarned / 20) * 100),
      completed: personalEarned === 20,
      prompt: personalMissing.length > 0 ? `Complete Personal Info: ${personalMissing.join(', ')}.` : '',
      missingFields: personalMissing,
    },
    {
      key: 'skills',
      shortLabel: 'Skills',
      label: '3. Skills',
      weight: 20,
      earned: skillsEarned,
      sectionPercentage: Math.round((skillsEarned / 20) * 100),
      completed: skillsEarned === 20,
      prompt: skillsMissing[0] || '',
      missingFields: skillsMissing,
    },
    {
      key: 'experience',
      shortLabel: 'Work Experience',
      label: '4. Work Experience',
      weight: 25,
      earned: expEarned,
      sectionPercentage: Math.round((expEarned / 25) * 100),
      completed: expEarned === 25,
      prompt: expMissing.length > 0 ? `Complete Work Experience: ${expMissing.join(', ')}.` : '',
      missingFields: expMissing,
    },
    {
      key: 'education',
      shortLabel: 'Education',
      label: '5. Education',
      weight: 15,
      earned: eduEarned,
      sectionPercentage: Math.round((eduEarned / 15) * 100),
      completed: eduEarned === 15,
      prompt: eduMissing.length > 0 ? `Complete Education: ${eduMissing.join(', ')}.` : '',
      missingFields: eduMissing,
    },
  ];

  const totalPercentage = Math.min(100, resumeEarned + personalEarned + skillsEarned + expEarned + eduEarned);
  const done = items.filter((x) => x.completed).length;
  const prompts = items.filter((x) => !x.completed && x.prompt).map((x) => x.prompt);
  const missingChecklist = items.flatMap((x) => x.missingFields);

  return {
    percentage: totalPercentage,
    completedSections: done,
    totalSections: items.length,
    items,
    prompts,
    missingChecklist,
    hasResume,
    isFresher,
  };
}

const ROLE_SUGGESTION_RULES: Array<{ keywords: string[]; roles: string[] }> = [
  {
    keywords: ['react native', 'mobile', 'android', 'ios', 'flutter'],
    roles: ['React Native Developer', 'Mobile App Developer', 'Android Developer', 'iOS Developer', 'Cross-Platform Developer'],
  },
  {
    keywords: ['frontend', 'front-end', 'react', 'next.js', 'angular', 'vue', 'web'],
    roles: ['Frontend Developer', 'React Developer', 'UI Developer', 'Web Developer', 'Full Stack Developer'],
  },
  {
    keywords: ['backend', 'back-end', 'node', 'java', 'spring', 'python', 'django', 'golang', 'api'],
    roles: ['Backend Developer', 'Node.js Developer', 'Java Developer', 'Python Developer', 'API Engineer'],
  },
  {
    keywords: ['full stack', 'fullstack', 'mern', 'mean', 'software', 'it', 'tech', 'saas', 'fintech'],
    roles: ['Full Stack Engineer', 'Software Engineer', 'Software Developer', 'Frontend Developer', 'Backend Developer'],
  },
  {
    keywords: ['data', 'analyst', 'analytics', 'bi', 'sql', 'power bi', 'tableau'],
    roles: ['Data Analyst', 'Business Intelligence Analyst', 'Data Engineer', 'Analytics Engineer'],
  },
  {
    keywords: ['ai', 'ml', 'machine learning', 'deep learning', 'nlp', 'data scientist'],
    roles: ['Machine Learning Engineer', 'Data Scientist', 'AI Engineer', 'NLP Engineer'],
  },
  {
    keywords: ['devops', 'cloud', 'aws', 'azure', 'gcp', 'kubernetes', 'docker', 'sre'],
    roles: ['DevOps Engineer', 'Cloud Engineer', 'Site Reliability Engineer', 'Platform Engineer'],
  },
  {
    keywords: ['qa', 'test', 'testing', 'sdet', 'automation', 'selenium'],
    roles: ['QA Engineer', 'Automation Test Engineer', 'SDET', 'Manual Tester'],
  },
  {
    keywords: ['ui', 'ux', 'design', 'figma', 'product design', 'graphic'],
    roles: ['UI/UX Designer', 'Product Designer', 'UX Researcher', 'Graphic Designer'],
  },
  {
    keywords: ['product manager', 'product management', 'scrum', 'agile', 'project manager'],
    roles: ['Product Manager', 'Associate Product Manager', 'Project Manager', 'Scrum Master'],
  },
  {
    keywords: ['sales', 'business development', 'bd', 'account executive', 'b2b', 'crm'],
    roles: ['Business Development Executive', 'Sales Executive', 'Account Executive', 'Inside Sales Specialist'],
  },
  {
    keywords: ['marketing', 'seo', 'sem', 'social media', 'content', 'growth', 'digital'],
    roles: ['Digital Marketing Specialist', 'Performance Marketer', 'SEO Specialist', 'Content Strategist'],
  },
  {
    keywords: ['hr', 'human resource', 'recruit', 'talent', 'people'],
    roles: ['HR Executive', 'Talent Acquisition Specialist', 'HR Generalist', 'Technical Recruiter'],
  },
  {
    keywords: ['finance', 'account', 'audit', 'tax', 'gst', 'chartered', 'banking'],
    roles: ['Accountant', 'Financial Analyst', 'Accounts Executive', 'Finance Manager'],
  },
  {
    keywords: ['healthcare', 'medical', 'pharma', 'nurse', 'clinical', 'hospital'],
    roles: ['Healthcare Coordinator', 'Medical Representative', 'Clinical Research Associate', 'Staff Nurse'],
  },
  {
    keywords: ['mechanical', 'civil', 'electrical', 'manufacturing', 'autocad', 'cad', 'engineering'],
    roles: ['Mechanical Engineer', 'Design Engineer', 'Production Engineer', 'Quality Engineer'],
  },
  {
    keywords: ['logistics', 'supply chain', 'warehouse', 'procurement', 'operations'],
    roles: ['Operations Executive', 'Supply Chain Analyst', 'Logistics Coordinator', 'Procurement Specialist'],
  },
  {
    keywords: ['support', 'customer', 'bpo', 'helpdesk', 'service'],
    roles: ['Customer Support Executive', 'Technical Support Engineer', 'Client Success Associate'],
  },
];

const DEFAULT_SUGGESTED_ROLES = [
  'Software Engineer',
  'Full Stack Developer',
  'Business Analyst',
  'Product Manager',
  'UI/UX Designer',
  'Sales Executive',
  'HR Executive',
  'Operations Executive',
];

function extractHeadlineRole(headline?: string | null): string | null {
  if (!headline) return null;
  const cleaned = headline
    .split(/\s+(?:at|@)\s+|\s*[|•–—-]\s*/i)[0]
    ?.replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length < 3 || cleaned.length > 48) return null;
  return cleaned;
}

/** Suggests preferred job roles based on the candidate's headline, preferred industry, and departments. */
export function getSuggestedJobRoles(
  headline?: string | null,
  preferredIndustry?: string | null,
  preferredDepartments: string[] = []
): string[] {
  const context = [headline, preferredIndustry, ...preferredDepartments]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const suggestions: string[] = [];
  const seen = new Set<string>();
  const pushRole = (role?: string | null) => {
    const trimmed = role?.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    suggestions.push(trimmed);
  };

  pushRole(extractHeadlineRole(headline));

  if (context) {
    for (const rule of ROLE_SUGGESTION_RULES) {
      if (rule.keywords.some((kw) => context.includes(kw))) {
        for (const role of rule.roles) {
          pushRole(role);
        }
      }
    }
  }

  if (suggestions.length < 4) {
    for (const role of DEFAULT_SUGGESTED_ROLES) {
      pushRole(role);
    }
  }

  return suggestions.slice(0, 8);
}

