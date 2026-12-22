import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiSummaryModal } from '../../components/AiSummaryModal';
import {
  EducationModal,
  ExperienceModal,
  ResumeReviewModal,
  ReviewedResumePayload,
} from '../../components/ProfileModals';
import {
  CollapsibleSection,
  DatePickerField,
  SearchableSelect,
} from '../../components/ProfilePickers';
import {
  AuthGate,
  Avatar,
  Button,
  Chip,
  Field,
  FormLock,
  ScreenBackground,
  SectionHeader,
} from '../../components/ui';
import { AppHeader } from '../../components/AppHeader';
import {
  api,
  API_URL,
  CandidateEducation,
  CandidateExperience,
  CandidateSkill,
  parseSkills,
  ResumeExtraction,
  uploadWithProgress,
} from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { showAlert, showRequestErrorAlert, showToast } from '../../lib/feedback';
import {
  calculateProfileCompletion,
  CompletionKey,
  CURRENCIES,
  EMPLOYMENT_TYPES,
  GENDER_OPTIONS,
  getAllCountryNames,
  getCityNamesForState,
  getPhoneRuleForCountry,
  getStateNamesForCountry,
  getSuggestedJobRoles,
  LOCATION_TREE,
  lookupPostalCodeByLocality,
  NOTICE_PERIODS,
  PREFERRED_DEPARTMENTS,
  PREFERRED_INDUSTRIES,
  PREFERRED_LOCATIONS,
  SALARY_PERIODS,
  sanitizePhoneInput,
  SUGGESTED_SKILLS,
  validatePhoneForCountry,
  validatePostalCode,
  WORK_MODES,
} from '../../lib/profileData';
import { useTheme } from '../../lib/theme';

const MAX_BYTES = 5 * 1024 * 1024;

const SALARY_RANGES = [
  '0 - 2 LPA',
  '2 - 5 LPA',
  '5 - 8 LPA',
  '8 - 12 LPA',
  '12 - 18 LPA',
  '18 - 25 LPA',
  '25+ LPA',
];

function formatSalaryDisplay(amount?: string, currency?: string, period?: string): string {
  if (!amount) return 'Not added';
  if (/lpa/i.test(amount)) return amount;
  return `${currency || 'INR'} ${amount} (${period || 'Annual'})`;
}

function formatBytes(bytes?: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseJsonList(val?: string | null): string[] {
  if (!val) return [];
  try {
    const p = JSON.parse(val);
    if (Array.isArray(p)) return p.map(String);
  } catch {
    /* csv */
  }
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

type SectionKey = 'personal' | 'skills' | 'location' | 'preferences' | null;

function ProfileForm() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { candidate, saveProfile, refreshProfile, completeAlreadyVerified, logout, entitlementsData } = useAuth();
  const { colors, brand, radius, spacing, typography, shadows, fontFamily } = useTheme();
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [verifyBannerDismissed, setVerifyBannerDismissed] = useState(false);
  const [verifySending, setVerifySending] = useState(false);

  // Which inline section is in edit mode
  const [editingSection, setEditingSection] = useState<SectionKey>(null);
  const [photoPreviewOpen, setPhotoPreviewOpen] = useState(false);

  // Personal
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [headline, setHeadline] = useState('');
  const [gender, setGender] = useState('');
  const [dob, setDob] = useState('');
  const [summary, setSummary] = useState('');
  const [languages, setLanguages] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // Location
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [lookingUpPostal, setLookingUpPostal] = useState(false);

  // Skills, Experience, Education
  const [skills, setSkills] = useState<CandidateSkill[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [experiences, setExperiences] = useState<CandidateExperience[]>([]);
  const [educations, setEducations] = useState<CandidateEducation[]>([]);

  // Salary & Preferences
  const [currentSalaryCurrency, setCurrentSalaryCurrency] = useState('INR');
  const [currentSalary, setCurrentSalary] = useState('');
  const [currentSalaryPeriod, setCurrentSalaryPeriod] = useState('Annual');
  const [expectedSalaryCurrency, setExpectedSalaryCurrency] = useState('INR');
  const [expectedSalary, setExpectedSalary] = useState('');
  const [expectedSalaryPeriod, setExpectedSalaryPeriod] = useState('Annual');
  const [noticePeriod, setNoticePeriod] = useState('');
  const [prefLocations, setPrefLocations] = useState<string[]>([]);
  const [prefLocInput, setPrefLocInput] = useState('');
  const [prefDepartments, setPrefDepartments] = useState<string[]>([]);
  const [preferredRoles, setPreferredRoles] = useState('');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [preferredWorkMode, setPreferredWorkMode] = useState('Hybrid');
  const [preferredIndustries, setPreferredIndustries] = useState('');
  const [isFresher, setIsFresher] = useState(false);

  // Upload & Modals
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [resumeBusy, setResumeBusy] = useState(false);
  const [deletingResume, setDeletingResume] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [extraction, setExtraction] = useState<ResumeExtraction | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [aiSummaryOpen, setAiSummaryOpen] = useState(false);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExpIdx, setEditingExpIdx] = useState<number | null>(null);
  const [eduModalOpen, setEduModalOpen] = useState(false);
  const [editingEduIdx, setEditingEduIdx] = useState<number | null>(null);

  const syncFromCandidate = () => {
    if (!candidate) return;
    setName(candidate.name || '');
    setPhone(candidate.phone || '');
    setHeadline(candidate.headline || '');
    setGender(candidate.gender || '');
    setDob(candidate.dob || '');
    setSummary(candidate.summary || '');
    setLanguages(candidate.languages || '');
    setLinkedinUrl(candidate.linkedinUrl || '');
    setGithubUrl(candidate.githubUrl || '');
    setPortfolioUrl(candidate.portfolioUrl || '');

    setCountry(candidate.country || 'India');
    setStateName(candidate.state || '');
    setCity(candidate.city || candidate.location || '');
    setLocality(candidate.locality || '');
    setFullAddress(candidate.fullAddress || '');
    setPostalCode(candidate.postalCode || '');

    if (candidate.skillItems && candidate.skillItems.length > 0) {
      setSkills(candidate.skillItems);
    } else {
      setSkills(
        parseSkills(candidate.skills).map((s) => ({
          skillName: s,
          source: 'manual',
          verifiedByUser: true,
        }))
      );
    }

    setExperiences(candidate.experiences || []);
    setEducations(
      [...(candidate.educations || [])].sort((a, b) => b.yearOfPassing - a.yearOfPassing)
    );

    setCurrentSalaryCurrency(candidate.currentSalaryCurrency || 'INR');
    setCurrentSalary(candidate.currentSalary || '');
    setCurrentSalaryPeriod(candidate.currentSalaryPeriod || 'Annual');
    setExpectedSalaryCurrency(candidate.expectedSalaryCurrency || 'INR');
    setExpectedSalary(candidate.expectedSalary || '');
    setExpectedSalaryPeriod(candidate.expectedSalaryPeriod || 'Annual');
    setNoticePeriod(candidate.noticePeriod || '');
    setPrefLocations(parseJsonList(candidate.preferredLocations));
    setPrefDepartments(parseJsonList(candidate.preferredDepartments));
    setPreferredRoles(candidate.preferredRoles || '');
    setEmploymentType(candidate.employmentType || 'Full-time');
    setPreferredWorkMode(candidate.preferredWorkMode || 'Hybrid');
    setPreferredIndustries(candidate.preferredIndustries || '');
    setIsFresher(/\bfresher\b/i.test(candidate.experience || ''));
  };

  useEffect(() => {
    if (!editingSection) {
      syncFromCandidate();
    }
  }, [candidate, editingSection]);

  const startEmailVerification = async () => {
    if (!candidate?.email || verifySending) return;
    setVerifySending(true);
    try {
      const res = await api<{ ok?: boolean; alreadyVerified?: boolean; token?: string; user?: any }>(
        '/api/mobile/auth/resend-verification',
        { method: 'POST', body: { email: candidate.email.trim().toLowerCase() } }
      );
      if (res?.alreadyVerified) {
        await completeAlreadyVerified({ token: res.token, user: res.user });
        showToast({ type: 'success', title: 'Email verified' });
        return;
      }
      router.push({ pathname: '/verify-email', params: { email: candidate.email, sent: '1' } });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Could not send code', onRetry: startEmailVerification });
    } finally {
      setVerifySending(false);
    }
  };

  const showSuccessToast = (msg: string) => {
    showToast({ type: 'success', title: msg.replace(/\s*✓$/, '') });
  };

  const cancelSectionEdit = () => {
    showAlert({
      type: 'warning',
      title: 'Discard changes?',
      message: 'Any unsaved edits in this section will be reverted.',
      primaryText: 'Discard',
      onPrimary: () => {
        syncFromCandidate();
        setEditingSection(null);
      },
      secondaryText: 'Keep editing',
    });
  };

  const completion = useMemo(() => calculateProfileCompletion(candidate), [candidate]);

  const countryOptions = useMemo(() => getAllCountryNames(), []);
  const stateOptions = useMemo(() => getStateNamesForCountry(country), [country]);
  const cityOptions = useMemo(() => getCityNamesForState(country, stateName), [country, stateName]);
  const phoneRule = useMemo(() => getPhoneRuleForCountry(country || 'India'), [country]);

  useEffect(() => {
    if (editingSection !== 'location') return;
    const cleanLoc = locality.trim();
    if (cleanLoc.length < 3) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLookingUpPostal(true);
      try {
        const found = await lookupPostalCodeByLocality({
          locality: cleanLoc,
          city,
          stateName,
          country,
        });
        if (active && found) {
          setPostalCode(found);
        }
      } finally {
        if (active) setLookingUpPostal(false);
      }
    }, 600);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [editingSection, locality, city, stateName, country]);

  const filteredSuggestions = useMemo(() => {
    const q = skillInput.trim().toLowerCase();
    const existing = new Set(skills.map((s) => s.skillName.toLowerCase()));
    return SUGGESTED_SKILLS.filter(
      (s) => !existing.has(s.toLowerCase()) && (!q || s.toLowerCase().includes(q))
    );
  }, [skillInput, skills]);

  const addSkill = (raw: string, source: 'resume' | 'manual' = 'manual') => {
    const clean = raw.trim();
    if (!clean) return;
    if (skills.some((s) => s.skillName.toLowerCase() === clean.toLowerCase())) {
      setSkillInput('');
      return;
    }
    setSkills((prev) => [...prev, { skillName: clean, source, verifiedByUser: true }]);
    setSkillInput('');
  };

  const removeSkill = (nameToRemove: string) => {
    setSkills((prev) => prev.filter((s) => s.skillName !== nameToRemove));
  };

  const togglePrefItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const suggestedRoles = useMemo(
    () => getSuggestedJobRoles(headline, preferredIndustries, prefDepartments),
    [headline, preferredIndustries, prefDepartments]
  );

  const selectedRoleList = useMemo(
    () =>
      preferredRoles
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean),
    [preferredRoles]
  );

  const toggleSuggestedRole = (role: string) => {
    const exists = selectedRoleList.some((r) => r.toLowerCase() === role.toLowerCase());
    const next = exists
      ? selectedRoleList.filter((r) => r.toLowerCase() !== role.toLowerCase())
      : [...selectedRoleList, role];
    setPreferredRoles(next.join(', '));
  };

  const pickAndUploadPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return showAlert({
        type: 'warning',
        title: 'Permission needed',
        message: 'Allow photo library access to upload a profile photo.',
      });
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const ext = (asset.fileName || asset.uri).split('.').pop()?.toLowerCase() || 'jpg';
    if (!['jpg', 'jpeg', 'png'].includes(ext)) {
      return showAlert({
        type: 'warning',
        title: 'Unsupported format',
        message: 'Please choose a JPG, JPEG, or PNG image.',
      });
    }
    setPhotoBusy(true);
    try {
      const sourceWidth = asset.width || 512;
      const sourceHeight = asset.height || 512;
      const scale = Math.min(1, 512 / Math.max(sourceWidth, sourceHeight));
      const actions =
        scale < 1
          ? [{ resize: { width: Math.round(sourceWidth * scale), height: Math.round(sourceHeight * scale) } }]
          : [];
      const compressed = await ImageManipulator.manipulateAsync(asset.uri, actions, {
        compress: 0.82,
        format: ImageManipulator.SaveFormat.JPEG,
      });
      const form = new FormData();
      form.append('file', {
        uri: compressed.uri,
        name: `avatar_${Date.now()}.jpg`,
        type: 'image/jpeg',
      } as any);
      await uploadWithProgress('/api/mobile/me/photo', form);
      await saveProfile({});
      showToast({ type: 'success', title: 'Photo updated' });
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Photo upload failed' });
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = () => {
    showAlert({
      type: 'warning',
      title: 'Remove photo?',
      message: 'Your avatar will revert to your initials.',
      primaryText: 'Remove',
      onPrimary: async () => {
        setPhotoBusy(true);
        try {
          await api('/api/mobile/me/photo', { method: 'DELETE' });
          await saveProfile({});
          showToast({ type: 'success', title: 'Photo removed' });
        } catch (e: any) {
          showRequestErrorAlert(e, { title: 'Could not remove photo' });
        } finally {
          setPhotoBusy(false);
        }
      },
      secondaryText: 'Cancel',
    });
  };

  const pickAndUploadResume = async () => {
    if (resumeBusy) return;
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf'],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const file = res.assets[0];
    const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
    const mimeLower = (file.mimeType || '').toLowerCase();
    const isPdfMime = !mimeLower || mimeLower === 'application/pdf' || mimeLower === 'application/x-pdf';
    if (ext !== 'pdf' || !isPdfMime) {
      return showAlert({
        type: 'warning',
        title: 'PDF files only',
        message: 'Only PDF (.pdf) resumes are allowed. DOC, DOCX, and image files are not accepted.',
      });
    }
    if (file.size && file.size > MAX_BYTES) {
      return showAlert({
        type: 'warning',
        title: 'File too large',
        message: 'Resume file size must be 5 MB or less.',
      });
    }

    setResumeBusy(true);
    setUploadPct(0);
    try {
      const form = new FormData();
      form.append('file', {
        uri: file.uri,
        name: file.name,
        type: 'application/pdf',
      } as any);
      const data = await uploadWithProgress<{ resume: any; extractedData: ResumeExtraction }>(
        '/api/mobile/me/resume',
        form,
        setUploadPct
      );
      await refreshProfile();
      setExtraction(data.extractedData);
      setReviewOpen(true);
      showSuccessToast('Resume uploaded');
    } catch (e: any) {
      if (e?.code !== 'EMAIL_NOT_VERIFIED') {
        showRequestErrorAlert(e, { title: 'Resume upload failed' });
      }
    } finally {
      setResumeBusy(false);
    }
  };

  const removeResume = () => {
    showAlert({
      type: 'warning',
      title: 'Remove resume?',
      message: 'This will delete your uploaded resume.',
      primaryText: 'Remove',
      onPrimary: async () => {
        setDeletingResume(true);
        try {
          await api('/api/mobile/me/resume', { method: 'DELETE' });
          await refreshProfile();
          showSuccessToast('Resume deleted');
        } catch (e: any) {
          showRequestErrorAlert(e, { title: 'Could not remove resume' });
        } finally {
          setDeletingResume(false);
        }
      },
      secondaryText: 'Cancel',
    });
  };

  const previewOrDownloadResume = async (mode: 'preview' | 'download') => {
    try {
      if (!candidate?.id) throw new Error('Sign in to view your resume.');
      const query = mode === 'download' ? '?download=1' : '';
      const result = await api<{ url: string }>(
        `/api/mobile/me/resume/url${query}`
      );
      const targetUrl = result.url.startsWith('/') ? `${API_URL}${result.url}` : result.url;
      await Linking.openURL(targetUrl);
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Resume unavailable', fallbackMessage: 'Could not load resume.' });
    }
  };

  const applyExtracted = async (accepted: ReviewedResumePayload) => {
    if (!extraction) return;
    const nextName = accepted.applyPersonal && accepted.fullName ? accepted.fullName : name;
    const nextPhone = accepted.applyPersonal && accepted.phone ? accepted.phone : phone;
    const nextHeadline = accepted.applyPersonal && accepted.headline ? accepted.headline : headline;
    const nextSummary =
      accepted.applyPersonal && accepted.summary && !summary.trim() ? accepted.summary : summary;
    const nextCity = accepted.applyPersonal && accepted.location ? accepted.location : city;
    const nextLinkedin =
      accepted.applyPersonal && accepted.linkedinUrl
        ? linkedinUrl.trim() || accepted.linkedinUrl
        : linkedinUrl;
    const nextGithub =
      accepted.applyPersonal && accepted.githubUrl
        ? githubUrl.trim() || accepted.githubUrl
        : githubUrl;
    const nextPortfolio =
      accepted.applyPersonal && accepted.portfolioUrl
        ? portfolioUrl.trim() || accepted.portfolioUrl
        : portfolioUrl;
    const nextLanguages =
      accepted.applyPersonal && accepted.languages?.length ? accepted.languages.join(', ') : languages;

    if (accepted.applyPersonal) {
      if (accepted.fullName && !name.trim()) setName(accepted.fullName);
      if (accepted.phone && !phone.trim()) setPhone(accepted.phone);
      if (accepted.headline) setHeadline(accepted.headline);
      if (accepted.summary && !summary.trim()) setSummary(accepted.summary);
      if (accepted.location) setCity(accepted.location);
      if (accepted.linkedinUrl && !linkedinUrl.trim()) setLinkedinUrl(accepted.linkedinUrl);
      if (accepted.githubUrl && !githubUrl.trim()) setGithubUrl(accepted.githubUrl);
      if (accepted.portfolioUrl && !portfolioUrl.trim()) setPortfolioUrl(accepted.portfolioUrl);
      if (accepted.languages?.length) setLanguages(accepted.languages.join(', '));
    }

    let nextSkills = skills;
    if (accepted.skills.length > 0) {
      const seen = new Set(skills.map((x) => x.skillName.toLowerCase()));
      const added = accepted.skills
        .filter((s) => !seen.has(s.toLowerCase()))
        .map((s) => ({ skillName: s, source: 'resume' as const, verifiedByUser: true }));
      nextSkills = [...skills, ...added];
      setSkills(nextSkills);
    }

    let nextEdu = educations;
    if (accepted.applyEducation && accepted.educations.length > 0) {
      const existingEduKeys = new Set(
        educations.map((e) => `${e.degree.toLowerCase()}|${e.institutionName.toLowerCase()}|${e.yearOfPassing}`)
      );
      const added: CandidateEducation[] = accepted.educations
        .map((e) => {
          const deg = e.qualification || '';
          const inst = e.institution || '';
          const yr = Number(e.end_year) || new Date().getFullYear();
          const level =
            e.education_level ||
            (/m\.?tech|mba|mca|m\.?sc|m\.?e/i.test(deg)
              ? 'Postgraduate'
              : /diploma/i.test(deg)
                ? 'Diploma'
                : 'Undergraduate');
          return {
            educationLevel: level,
            degree: deg,
            specialization: e.specialization || null,
            institutionName: inst,
            gradingType: e.grading_type || (e.percentage?.includes('%') ? 'Percentage' : 'CGPA'),
            gradeValue: (e.percentage || '').replace('%', '').trim() || null,
            yearOfPassing: yr,
          };
        })
        .filter(
          (e) =>
            e.degree &&
            !existingEduKeys.has(`${e.degree.toLowerCase()}|${e.institutionName.toLowerCase()}|${e.yearOfPassing}`)
        );
      nextEdu = [...added, ...educations].sort((a, b) => b.yearOfPassing - a.yearOfPassing);
      setEducations(nextEdu);
    }

    let nextExp = experiences;
    if (accepted.applyExperience && accepted.experiences.length > 0) {
      const existingExpKeys = new Set(
        experiences.map((x) => `${x.companyName.toLowerCase()}|${x.jobTitle.toLowerCase()}|${x.startDate.toLowerCase()}`)
      );
      const added: CandidateExperience[] = accepted.experiences
        .map((e) => ({
          companyName: e.company_name || '',
          jobTitle: e.designation || '',
          employmentType: e.employment_type || 'Full-time',
          startDate: e.start_date || '',
          endDate: e.is_current ? null : e.end_date || null,
          currentlyWorking: Boolean(e.is_current),
          jobDescription: e.description || null,
        }))
        .filter(
          (e) =>
            (e.companyName || e.jobTitle) &&
            !existingExpKeys.has(`${e.companyName.toLowerCase()}|${e.jobTitle.toLowerCase()}|${e.startDate.toLowerCase()}`)
        );
      nextExp = [...added, ...experiences];
      setExperiences(nextExp);
      if (nextExp.length > 0) setIsFresher(false);
    }

    setReviewOpen(false);
    await persistChanges({
      name: nextName,
      phone: nextPhone,
      headline: nextHeadline || null,
      summary: nextSummary || null,
      city: nextCity || null,
      location: nextCity || location,
      linkedinUrl: nextLinkedin || null,
      githubUrl: nextGithub || null,
      portfolioUrl: nextPortfolio || null,
      languages: nextLanguages || null,
      skillItems: nextSkills,
      educations: nextEdu,
      experiences: nextExp,
      ...(nextExp.length > 0 ? { experience: `${nextExp.length} role${nextExp.length > 1 ? 's' : ''}` } : {}),
    });
  };

  const persistChanges = async (overrides: Record<string, unknown> = {}): Promise<boolean> => {
    if (saving) return false;
    if (!name.trim() || !phone.trim()) {
      showAlert({
        type: 'warning',
        title: 'Required fields',
        message: 'Full name and mobile number are required.',
      });
      return false;
    }
    const phoneErr = validatePhoneForCountry(country || 'India', phone);
    if (phoneErr) {
      showAlert({
        type: 'warning',
        title: 'Invalid mobile number',
        message: phoneErr,
      });
      return false;
    }
    const postalErr = validatePostalCode(country, postalCode);
    if (postalErr) {
      showAlert({
        type: 'warning',
        title: 'Invalid postal code',
        message: postalErr,
      });
      return false;
    }

    setSaving(true);
    try {
      const locationDisplay = [city, stateName].filter(Boolean).join(', ') || city || stateName || '';
      const activeExp = (overrides.experiences as CandidateExperience[] | undefined) || experiences;
      const activeEdu = (overrides.educations as CandidateEducation[] | undefined) || educations;
      const activeSkills = (overrides.skillItems as CandidateSkill[] | undefined) || skills;

      const latestExp = activeExp.find((x) => x.currentlyWorking) || activeExp[0];
      const topEdu = activeEdu[0];

      await saveProfile({
        name: name.trim(),
        phone: phone.trim(),
        headline: headline.trim() || null,
        gender: gender || null,
        dob: dob || null,
        summary: summary.trim() || null,
        languages: languages.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
        githubUrl: githubUrl.trim() || null,
        portfolioUrl: portfolioUrl.trim() || null,
        country: country || null,
        state: stateName || null,
        city: city || null,
        locality: locality.trim() || null,
        fullAddress: fullAddress.trim() || null,
        postalCode: postalCode.trim() || null,
        location: locationDisplay,
        skillItems: activeSkills,
        skills: JSON.stringify(activeSkills.map((s) => s.skillName)),
        experiences: activeExp,
        experience: isFresher
          ? 'Fresher'
          : activeExp.length > 0
            ? `${activeExp.length} role${activeExp.length > 1 ? 's' : ''}`
            : '',
        currentCompany: latestExp?.companyName || null,
        currentRole: latestExp?.jobTitle || null,
        educations: activeEdu,
        education: topEdu
          ? `${topEdu.degree} - ${topEdu.institutionName}`
          : candidate?.education || '',
        currentSalaryCurrency,
        currentSalary: currentSalary.trim() || null,
        currentSalaryPeriod,
        expectedSalaryCurrency,
        expectedSalary: expectedSalary.trim() || null,
        expectedSalaryPeriod,
        noticePeriod: noticePeriod || null,
        preferredLocations: JSON.stringify(prefLocations),
        preferredDepartments: JSON.stringify(prefDepartments),
        preferredRoles: preferredRoles.trim() || null,
        employmentType,
        preferredWorkMode,
        preferredIndustries: preferredIndustries.trim() || null,
        ...overrides,
      });
      setEditingSection(null);
      showSuccessToast('Profile updated');
      return true;
    } catch (e: any) {
      showRequestErrorAlert(e, { title: 'Could not save', onRetry: () => persistChanges(overrides) });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleJump = (key: CompletionKey) => {
    if (key === 'resume') return pickAndUploadResume();
    if (key === 'education') {
      setEditingEduIdx(educations.length > 0 ? 0 : null);
      return setEduModalOpen(true);
    }
    if (key === 'experience') {
      setEditingExpIdx(experiences.length > 0 ? 0 : null);
      return setExpModalOpen(true);
    }
    if (key === 'skills') return setEditingSection('skills');
    return setEditingSection('personal');
  };

  if (!candidate) return null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: 'transparent' }}
      contentContainerStyle={{ paddingBottom: insets.bottom + 88 }}
      keyboardShouldPersistTaps="handled"
    >
      <AppHeader
        title="Profile"
        actionIcon="settings-outline"
        actionLabel="Open settings"
        onAction={() => router.push('/settings')}
      >
        <View style={styles.heroRow}>
          <View>
            <Pressable
              onPress={() => {
                if (candidate.photoUrl) setPhotoPreviewOpen(true);
              }}
              disabled={!candidate.photoUrl}
              accessibilityLabel={candidate.photoUrl ? 'View profile photo' : undefined}
              accessibilityRole={candidate.photoUrl ? 'button' : undefined}
            >
              <Avatar name={candidate.name} size={60} tone="lightBlue" imageUri={candidate.photoUrl} />
            </Pressable>
            <Pressable
              onPress={pickAndUploadPhoto}
              disabled={photoBusy}
              style={[styles.cameraBadge, { backgroundColor: colors.primaryButtonBg }]}
              accessibilityLabel="Edit profile photo"
            >
              {photoBusy ? (
                <ActivityIndicator size="small" color={colors.primaryButtonText} />
              ) : (
                <Ionicons name="camera-outline" size={14} color={colors.primaryButtonText} />
              )}
            </Pressable>
          </View>

          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={[typography.heading, { color: '#FFFFFF', fontSize: 18 }]} numberOfLines={1}>
              {candidate.name}
            </Text>
            <Text style={[typography.caption, { color: '#E2E8F0', marginTop: 2 }]} numberOfLines={1}>
              {candidate.email}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              {candidate.emailVerified ? (
                <View
                  style={{
                    backgroundColor: '#E6F7EC',
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 3,
                  }}
                >
                  <Text style={{ color: '#1E8E4A', fontFamily: fontFamily.bold, fontSize: 11 }}>
                    ✓ Verified
                  </Text>
                </View>
              ) : (
                <>
                  <View
                    style={{
                      backgroundColor: '#FFF4E5',
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 3,
                    }}
                  >
                    <Text style={{ color: '#B45309', fontFamily: fontFamily.bold, fontSize: 11 }}>
                      Not verified
                    </Text>
                  </View>
                  <Pressable
                    onPress={startEmailVerification}
                    disabled={verifySending}
                    style={{
                      backgroundColor: '#98E8DE',
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 3,
                      opacity: verifySending ? 0.7 : 1,
                    }}
                  >
                    <Text style={{ color: '#1F3266', fontFamily: fontFamily.bold, fontSize: 11 }}>
                      {verifySending ? 'Sending...' : 'Verify now'}
                    </Text>
                  </Pressable>
                </>
              )}
              <Text style={[typography.caption, { color: '#CBD5E1' }]} numberOfLines={1}>
                {`• ${completion.percentage}% complete`}
              </Text>
            </View>
            {candidate.headline ? (
              <Text style={[typography.caption, { color: '#D5E2E9', marginTop: 4 }]} numberOfLines={1}>
                {candidate.headline}
              </Text>
            ) : null}
            {entitlementsData?.isActive && entitlementsData.activePlanName ? (
              <Pressable
                onPress={() => router.push('/packages')}
                style={{
                  marginTop: 8,
                  alignSelf: 'flex-start',
                  backgroundColor: 'rgba(152, 232, 222, 0.16)',
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                }}
              >
                <Text style={{ color: '#98E8DE', fontFamily: fontFamily.semibold, fontSize: 11 }}>
                  {entitlementsData.activePlanName} • Active until{' '}
                  {entitlementsData.expiresAt
                    ? new Date(entitlementsData.expiresAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : ''}
                  {` (${entitlementsData.limits.mockInterviewsLeft} of ${entitlementsData.limits.mockInterviewsLimit} mock interviews left)`}
                </Text>
              </Pressable>
            ) : null}
            {candidate.photoUrl ? (
              <Pressable onPress={removePhoto} style={{ marginTop: 4, alignSelf: 'flex-start' }}>
                <Text style={{ color: '#FCA5A5', fontFamily: fontFamily.semibold, fontSize: 12 }}>
                  Remove photo
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </AppHeader>

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm }}>
        {!candidate.emailVerified && !verifyBannerDismissed ? (
          <View
            style={{
              backgroundColor: '#FFF4E5',
              borderColor: '#F59E0B',
              borderWidth: 1,
              borderRadius: 14,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm + 2,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#B45309', fontFamily: fontFamily.semibold, fontSize: 13, lineHeight: 18 }}>
                Verify your email to apply for jobs and upload your resume.
              </Text>
              <Pressable
                onPress={startEmailVerification}
                disabled={verifySending}
                style={{
                  alignSelf: 'flex-start',
                  marginTop: 6,
                  backgroundColor: '#98E8DE',
                  borderRadius: 8,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                }}
              >
                <Text style={{ color: '#1F3266', fontFamily: fontFamily.bold, fontSize: 12 }}>
                  {verifySending ? 'Sending...' : 'Verify now'}
                </Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => setVerifyBannerDismissed(true)}
              hitSlop={10}
              accessibilityLabel="Dismiss verification banner"
            >
              <Ionicons name="close" size={18} color="#B45309" />
            </Pressable>
          </View>
        ) : null}
        {toastMsg ? (
          <View
            style={{
              backgroundColor: colors.successBg,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs,
            }}
          >
            <Ionicons name="checkmark-circle" size={16} color={colors.successText} />
            <Text style={[typography.caption, { color: colors.successText, fontFamily: fontFamily.semibold }]}>
              {toastMsg}
            </Text>
          </View>
        ) : null}
        {/* 1. Upload Resume & Auto Extraction */}
        <CollapsibleSection
          title="Upload Resume"
          subtitle={
            candidate.resume?.fileName
              ? `${candidate.resume.fileName} (${formatBytes(candidate.resume.fileSize)})`
              : 'PDF format only • Max 5 MB'
          }
          icon="document-attach-outline"
          complete={completion.hasResume}
          defaultOpen
        >
          {deletingResume ? (
            <View style={{ paddingVertical: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[typography.caption, { color: colors.textPrimary }]}>
                Deleting resume...
              </Text>
            </View>
          ) : resumeBusy ? (
            <View style={{ paddingVertical: spacing.md, gap: spacing.xs }}>
              <Text style={[typography.caption, { color: colors.textPrimary }]}>
                Uploading & analyzing PDF resume...
              </Text>
              <View style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${uploadPct}%`, backgroundColor: colors.primary, borderRadius: radius.pill },
                  ]}
                />
              </View>
            </View>
          ) : candidate.resume?.fileName ? (
            <View style={{ gap: spacing.md }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: radius.sm,
                  padding: spacing.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: spacing.sm,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: radius.sm,
                    backgroundColor: colors.chipBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="document-text" size={22} color={colors.link} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamily.semibold }]} numberOfLines={1}>
                    {candidate.resume.fileName}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
                    PDF • {formatBytes(candidate.resume.fileSize)} •{' '}
                    {candidate.resume.uploadedAt
                      ? new Date(candidate.resume.uploadedAt).toLocaleDateString()
                      : 'Uploaded'}
                  </Text>
                </View>
              </View>
              <View style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Button title="View Resume" variant="primary" icon="eye-outline" compact onPress={() => previewOrDownloadResume('preview')} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Button title="Download PDF" variant="outline" icon="download-outline" compact onPress={() => previewOrDownloadResume('download')} />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Button title="Replace Resume" variant="outline" icon="create-outline" compact onPress={pickAndUploadResume} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Button title="Delete Resume" variant="danger" icon="trash-outline" compact onPress={removeResume} />
                  </View>
                </View>
              </View>
            </View>
          ) : (
            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.surfaceAlt,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                padding: spacing.lg,
                gap: spacing.sm,
              }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: colors.chipBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="cloud-upload-outline" size={24} color={colors.link} />
              </View>
              <Text style={[typography.heading, { color: colors.textPrimary, textAlign: 'center' }]}>
                Upload your PDF resume
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center', lineHeight: 18 }]}>
                PDF format only • Max 5 MB. Preview in-app, auto-extract profile details & generate an AI summary.
              </Text>
              <View style={{ width: '100%', marginTop: spacing.xs }}>
                <Button title="Upload Resume" icon="cloud-upload-outline" onPress={pickAndUploadResume} />
              </View>
            </View>
          )}
        </CollapsibleSection>

        {/* 2. Personal Information */}
        <CollapsibleSection
          title="Personal Information"
          subtitle={gender && dob ? `${gender} • DOB: ${dob}` : 'Name, contact, headline, summary, gender & DOB'}
          icon="person-outline"
          complete={Boolean(name && phone && gender && dob)}
          onEdit={() => setEditingSection('personal')}
          defaultOpen
        >
          {editingSection === 'personal' ? (
            <FormLock locked={saving}>
              <Field label="Full Name *" value={name} onChangeText={setName} />
              <Field label="Email Address" value={candidate.email} editable={false} style={{ opacity: 0.7 }} />
              <Field
                label={`Mobile Number * (${phoneRule.dialCode ? `${phoneRule.dialCode} • ` : ''}${
                  phoneRule.minDigits === phoneRule.maxDigits
                    ? `${phoneRule.maxDigits} digits`
                    : `${phoneRule.minDigits}-${phoneRule.maxDigits} digits`
                })`}
                value={phone}
                onChangeText={(txt) => setPhone(sanitizePhoneInput(txt, phoneRule.maxDigits))}
                maxLength={phoneRule.maxDigits}
                placeholder={phoneRule.example}
                keyboardType="phone-pad"
              />
              <Field label="Professional Headline" value={headline} onChangeText={setHeadline} placeholder="e.g. React Native Developer" />
              <SearchableSelect
                label="Gender"
                value={gender}
                options={GENDER_OPTIONS}
                onSelect={setGender}
                placeholder="Select gender"
              />
              <DatePickerField label="Date of Birth" value={dob} onChange={setDob} />
              <Field
                label="Profile Summary"
                value={summary}
                onChangeText={setSummary}
                multiline
                maxLength={1000}
                placeholder="Brief overview of your career goals..."
              />
              {completion.hasResume ? (
                <Button
                  title="Suggest Profile Summary"
                  variant="outline"
                  icon="sparkles-outline"
                  onPress={() => setAiSummaryOpen(true)}
                />
              ) : null}
              <Field label="Languages" value={languages} onChangeText={setLanguages} placeholder="e.g. English, Tamil, Hindi" />
              <Field label="LinkedIn URL" value={linkedinUrl} onChangeText={setLinkedinUrl} autoCapitalize="none" placeholder="https://linkedin.com/in/..." />
              <Field label="GitHub URL" value={githubUrl} onChangeText={setGithubUrl} autoCapitalize="none" placeholder="https://github.com/..." />
              <Field label="Portfolio / Website URL" value={portfolioUrl} onChangeText={setPortfolioUrl} autoCapitalize="none" placeholder="https://..." />
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Button title="Cancel" variant="outline" disabled={saving} onPress={cancelSectionEdit} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Save" onPress={() => persistChanges()} loading={saving} />
                </View>
              </View>
            </FormLock>
          ) : (
            <View style={{ gap: spacing.xs }}>
              <ReadRow label="Full Name" value={name} />
              <ReadRow label="Email" value={candidate.email} />
              <ReadRow label="Mobile" value={phone} />
              <ReadRow label="Headline" value={headline || 'Not added'} />
              <ReadRow label="Gender" value={gender || 'Not added'} />
              <ReadRow label="Date of Birth" value={dob || 'Not added'} />
              <ReadRow label="Summary" value={summary || 'Not added'} />
              {completion.hasResume ? (
                <View style={{ marginTop: spacing.xs }}>
                  <Button
                    title="Suggest Profile Summary"
                    variant="outline"
                    icon="sparkles-outline"
                    onPress={() => setAiSummaryOpen(true)}
                  />
                </View>
              ) : null}
              <ReadRow label="Languages" value={languages || 'Not added'} />
              <ReadRow label="Links" value={[linkedinUrl, githubUrl, portfolioUrl].filter(Boolean).join(' • ') || 'Not added'} />
            </View>
          )}
        </CollapsibleSection>

        {/* 3. Skills */}
        <CollapsibleSection
          title="Skills"
          subtitle={`${skills.length} skill(s) added`}
          icon="sparkles-outline"
          complete={skills.length > 0}
          onEdit={() => setEditingSection('skills')}
        >
          {editingSection === 'skills' ? (
            <FormLock locked={saving}>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
                <TextInput
                  value={skillInput}
                  onChangeText={setSkillInput}
                  onSubmitEditing={() => addSkill(skillInput)}
                  placeholder="Search or add a skill (e.g. React)"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    typography.body,
                    {
                      flex: 1,
                      backgroundColor: colors.background,
                      borderWidth: 1,
                      borderColor: colors.border,
                      borderRadius: radius.sm,
                      paddingHorizontal: spacing.md,
                      color: colors.textPrimary,
                      minHeight: 46,
                    },
                  ]}
                />
                <Pressable
                  onPress={() => addSkill(skillInput)}
                  style={{
                    backgroundColor: colors.primary,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    justifyContent: 'center',
                    minHeight: 46,
                  }}
                >
                  <Text style={{ color: colors.primaryText, fontFamily: fontFamily.bold }}>Add</Text>
                </Pressable>
              </View>

              {skills.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2, marginBottom: spacing.md }}>
                  {skills.map((s) => (
                    <Pressable
                      key={s.skillName}
                      onPress={() => removeSkill(s.skillName)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: colors.chipBg,
                        borderRadius: radius.pill,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.xs + 2,
                      }}
                    >
                      <Text style={{ color: colors.chipText, fontFamily: fontFamily.semibold, fontSize: 12 }}>
                        {s.skillName}
                      </Text>
                      <Ionicons name="close" size={14} color={colors.chipText} style={{ marginLeft: 4 }} />
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {filteredSuggestions.length > 0 ? (
                <View style={{ marginBottom: spacing.md }}>
                  <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: 6 }]}>
                    Suggested skills (tap to add):
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {filteredSuggestions.slice(0, 8).map((s) => (
                      <Pressable
                        key={s}
                        onPress={() => addSkill(s)}
                        style={{
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderRadius: radius.pill,
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                        }}
                      >
                        <Text style={{ color: colors.textSecondary, fontSize: 12, fontFamily: fontFamily.medium }}>
                          + {s}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Button title="Cancel" variant="outline" disabled={saving} onPress={cancelSectionEdit} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Save" onPress={() => persistChanges()} loading={saving} />
                </View>
              </View>
            </FormLock>
          ) : skills.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {skills.map((s) => (
                <Chip key={s.skillName} text={s.skillName} />
              ))}
            </View>
          ) : (
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              No skills added yet. Tap the pencil icon to add skills.
            </Text>
          )}
        </CollapsibleSection>

        {/* 4. Work Experience */}
        <CollapsibleSection
          title="Work Experience"
          subtitle={
            isFresher && experiences.length === 0
              ? 'Fresher (Entry-level candidate)'
              : experiences.length > 0
                ? `${experiences[0].jobTitle} at ${experiences[0].companyName}`
                : 'Current company, designation & history'
          }
          icon="briefcase-outline"
          complete={Boolean(completion.items.find((i) => i.key === 'experience')?.completed)}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: colors.surfaceAlt,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              marginBottom: spacing.sm,
            }}
          >
            <View style={{ flex: 1, paddingRight: spacing.sm }}>
              <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamily.semibold }]}>
                I am a Fresher
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                No prior full-time experience — grants full Work Experience strength
              </Text>
            </View>
            <Switch
              value={isFresher}
              onValueChange={(v) => {
                setIsFresher(v);
                persistChanges({ experience: v ? 'Fresher' : experiences.length > 0 ? `${experiences.length} role${experiences.length > 1 ? 's' : ''}` : '' });
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
          {experiences.map((exp, idx) => (
            <View
              key={`${exp.companyName}-${idx}`}
              style={{
                backgroundColor: colors.background,
                borderRadius: radius.sm,
                padding: spacing.md,
                marginBottom: spacing.sm,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, paddingRight: spacing.sm }}>
                  <Text style={[typography.heading, { color: colors.textPrimary, fontSize: 15 }]}>
                    {exp.jobTitle}
                  </Text>
                  <Text style={[typography.caption, { color: colors.link, fontFamily: fontFamily.semibold, marginTop: 2 }]}>
                    {exp.companyName}{exp.department ? ` • ${exp.department}` : ''}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                    {exp.startDate} – {exp.currentlyWorking ? 'Present' : exp.endDate || ''}
                  </Text>
                  {exp.jobDescription ? (
                    <Text
                      style={[typography.caption, { color: colors.textSecondary, marginTop: 6, lineHeight: 18 }]}
                      numberOfLines={3}
                    >
                      {exp.jobDescription}
                    </Text>
                  ) : null}
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    onPress={() => {
                      setEditingExpIdx(idx);
                      setExpModalOpen(true);
                    }}
                    hitSlop={8}
                    style={{ padding: 6 }}
                    accessibilityLabel="Edit experience"
                  >
                    <Ionicons name="create-outline" size={19} color={colors.link} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const next = experiences.filter((_, i) => i !== idx);
                      setExperiences(next);
                      persistChanges({
                        experiences: next,
                        experience: isFresher
                          ? 'Fresher'
                          : next.length > 0
                            ? `${next.length} role${next.length > 1 ? 's' : ''}`
                            : '',
                      });
                    }}
                    hitSlop={8}
                    style={{ padding: 6 }}
                    accessibilityLabel="Delete experience"
                  >
                    <Ionicons name="trash-outline" size={19} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
          <Button
            title="Add Work Experience"
            variant="outline"
            icon="add-circle-outline"
            onPress={() => {
              setEditingExpIdx(null);
              setExpModalOpen(true);
            }}
          />
        </CollapsibleSection>

        {/* 5. Education */}
        <CollapsibleSection
          title="Education"
          subtitle={`${educations.length} education record(s)`}
          icon="school-outline"
          complete={educations.length > 0}
        >
          {educations.map((edu, idx) => (
            <View
              key={`${edu.institutionName}-${idx}`}
              style={{
                backgroundColor: colors.background,
                borderRadius: radius.sm,
                padding: spacing.md,
                marginBottom: spacing.sm,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.heading, { color: colors.textPrimary, fontSize: 15 }]}>
                    {edu.degree} {edu.specialization ? `(${edu.specialization})` : ''}
                  </Text>
                  <Text style={[typography.caption, { color: colors.link, fontFamily: fontFamily.semibold }]}>
                    {edu.institutionName}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                    {edu.educationLevel} • Class of {edu.yearOfPassing}
                    {edu.gradeValue ? ` • ${edu.gradeValue} ${edu.gradingType}` : ''}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    onPress={() => {
                      setEditingEduIdx(idx);
                      setEduModalOpen(true);
                    }}
                    hitSlop={8}
                    style={{ padding: 6 }}
                    accessibilityLabel="Edit education"
                  >
                    <Ionicons name="create-outline" size={19} color={colors.link} />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const next = educations.filter((_, i) => i !== idx);
                      setEducations(next);
                      persistChanges({ educations: next });
                    }}
                    hitSlop={8}
                    style={{ padding: 6 }}
                    accessibilityLabel="Delete education"
                  >
                    <Ionicons name="trash-outline" size={19} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
          <Button
            title="Add Education"
            variant="outline"
            icon="add-circle-outline"
            onPress={() => {
              setEditingEduIdx(null);
              setEduModalOpen(true);
            }}
          />
        </CollapsibleSection>

        {/* 6. Location Details */}
        <CollapsibleSection
          title="Location Details"
          subtitle={[city, stateName, country].filter(Boolean).join(', ') || 'Country, state, city & address'}
          icon="location-outline"
          complete={Boolean(country && stateName && city)}
          onEdit={() => setEditingSection('location')}
        >
          {editingSection === 'location' ? (
            <FormLock locked={saving}>
              <SearchableSelect
                label="Country"
                value={country}
                options={countryOptions}
                allowCustom
                onSelect={(val) => {
                  setCountry(val);
                  setStateName('');
                  setCity('');
                  setLocality('');
                }}
              />
              <SearchableSelect
                label="State"
                value={stateName}
                options={stateOptions}
                allowCustom
                placeholder="Select or type state"
                onSelect={(val) => {
                  setStateName(val);
                  setCity('');
                  setLocality('');
                }}
              />
              <SearchableSelect
                label="City"
                value={city}
                options={cityOptions}
                allowCustom
                placeholder="Select or type city"
                onSelect={setCity}
              />
              <Field label="Locality / Area" value={locality} onChangeText={setLocality} placeholder="e.g. T. Nagar" />
              {lookingUpPostal ? (
                <Text style={[typography.caption, { color: colors.link, marginTop: -6, marginBottom: spacing.xs }]}>
                  Looking up postal code...
                </Text>
              ) : null}
              <Field label="Full Address" value={fullAddress} onChangeText={setFullAddress} multiline placeholder="Street, apartment, landmark" />
              <Field label="Postal Code / PIN Code" value={postalCode} onChangeText={setPostalCode} placeholder="e.g. 600001" />
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Button title="Cancel" variant="outline" disabled={saving} onPress={cancelSectionEdit} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Save" onPress={() => persistChanges()} loading={saving} />
                </View>
              </View>
            </FormLock>
          ) : (
            <View style={{ gap: spacing.xs }}>
              <ReadRow label="Country" value={country || 'Not added'} />
              <ReadRow label="State" value={stateName || 'Not added'} />
              <ReadRow label="City" value={city || 'Not added'} />
              <ReadRow label="Locality" value={locality || 'Not added'} />
              <ReadRow label="Address" value={fullAddress || 'Not added'} />
              <ReadRow label="Postal Code" value={postalCode || 'Not added'} />
            </View>
          )}
        </CollapsibleSection>

        {/* 7. Salary & Job Preferences */}
        <CollapsibleSection
          title="Salary & Job Preferences"
          subtitle={
            expectedSalary
              ? `Expected: ${formatSalaryDisplay(expectedSalary, expectedSalaryCurrency, expectedSalaryPeriod)}`
              : 'Salary, notice period, roles & locations'
          }
          icon="options-outline"
          complete={Boolean(expectedSalary && noticePeriod)}
          onEdit={() => setEditingSection('preferences')}
        >
          {editingSection === 'preferences' ? (
            <FormLock locked={saving}>
              <SearchableSelect
                label="Current Salary"
                value={currentSalary}
                options={SALARY_RANGES}
                onSelect={(val) => {
                  setCurrentSalary(val);
                  setCurrentSalaryCurrency('INR');
                  setCurrentSalaryPeriod('Annual');
                }}
                placeholder="Select Current Salary"
              />

              <SearchableSelect
                label="Expected Salary *"
                value={expectedSalary}
                options={SALARY_RANGES}
                onSelect={(val) => {
                  setExpectedSalary(val);
                  setExpectedSalaryCurrency('INR');
                  setExpectedSalaryPeriod('Annual');
                }}
                placeholder="Select Expected Salary"
              />

              <SearchableSelect
                label="Notice Period *"
                value={noticePeriod}
                options={NOTICE_PERIODS}
                onSelect={setNoticePeriod}
                placeholder="Select notice period"
              />

              <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamily.semibold, marginBottom: 6 }]}>
                Preferred Work Locations
              </Text>
              <TextInput
                value={prefLocInput}
                onChangeText={setPrefLocInput}
                onSubmitEditing={() => {
                  if (prefLocInput.trim() && !prefLocations.includes(prefLocInput.trim())) {
                    setPrefLocations([...prefLocations, prefLocInput.trim()]);
                  }
                  setPrefLocInput('');
                }}
                placeholder="Add custom location & press enter"
                placeholderTextColor={colors.textSecondary}
                style={[
                  typography.caption,
                  {
                    backgroundColor: colors.background,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.md,
                    color: colors.textPrimary,
                    minHeight: 42,
                    marginBottom: spacing.sm,
                  },
                ]}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md }}>
                {Array.from(new Set([...PREFERRED_LOCATIONS, ...prefLocations])).map((loc) => {
                  const active = prefLocations.includes(loc);
                  return (
                    <Pressable
                      key={loc}
                      onPress={() => togglePrefItem(prefLocations, setPrefLocations, loc)}
                      style={{
                        backgroundColor: active ? colors.primary : colors.chipBg,
                        borderRadius: radius.pill,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                      }}
                    >
                      <Text style={{ color: active ? colors.primaryText : colors.chipText, fontSize: 12, fontFamily: fontFamily.semibold }}>
                        {loc}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[typography.caption, { color: colors.textSecondary, fontFamily: fontFamily.semibold, marginBottom: 6 }]}>
                Preferred Departments
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md }}>
                {PREFERRED_DEPARTMENTS.map((dept) => {
                  const active = prefDepartments.includes(dept);
                  return (
                    <Pressable
                      key={dept}
                      onPress={() => togglePrefItem(prefDepartments, setPrefDepartments, dept)}
                      style={{
                        backgroundColor: active ? colors.primary : colors.chipBg,
                        borderRadius: radius.pill,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                      }}
                    >
                      <Text style={{ color: active ? colors.primaryText : colors.chipText, fontSize: 12, fontFamily: fontFamily.semibold }}>
                        {dept}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Field label="Preferred Job Roles" value={preferredRoles} onChangeText={setPreferredRoles} placeholder="e.g. Full Stack Engineer" />
              {suggestedRoles.length > 0 && (
                <View style={{ marginTop: -4, marginBottom: spacing.md }}>
                  <Text style={[typography.caption, { color: colors.textSecondary, fontSize: 11, marginBottom: 6 }]}>
                    Suggested based on your {headline.trim() || preferredIndustries.trim() ? 'headline & industry' : 'profile'}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {suggestedRoles.map((role) => {
                      const active = selectedRoleList.some((r) => r.toLowerCase() === role.toLowerCase());
                      return (
                        <Pressable
                          key={role}
                          onPress={() => toggleSuggestedRole(role)}
                          style={{
                            backgroundColor: active ? colors.primary : colors.chipBg,
                            borderRadius: radius.pill,
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                          }}
                        >
                          <Text style={{ color: active ? colors.primaryText : colors.chipText, fontSize: 12, fontFamily: fontFamily.semibold }}>
                            {active ? `✓ ${role}` : `+ ${role}`}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
              <SearchableSelect label="Preferred Employment Type" value={employmentType} options={EMPLOYMENT_TYPES} onSelect={setEmploymentType} />
              <SearchableSelect label="Preferred Work Mode" value={preferredWorkMode} options={WORK_MODES} onSelect={setPreferredWorkMode} />
              <SearchableSelect
                label="Preferred Industry"
                value={preferredIndustries}
                options={PREFERRED_INDUSTRIES}
                onSelect={setPreferredIndustries}
                placeholder="Select preferred industry"
              />

              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <View style={{ flex: 1 }}>
                  <Button title="Cancel" variant="outline" disabled={saving} onPress={cancelSectionEdit} />
                </View>
                <View style={{ flex: 1 }}>
                  <Button title="Save" onPress={() => persistChanges()} loading={saving} />
                </View>
              </View>
            </FormLock>
          ) : (
            <View style={{ gap: spacing.xs }}>
              <ReadRow label="Current Salary" value={formatSalaryDisplay(currentSalary, currentSalaryCurrency, currentSalaryPeriod)} />
              <ReadRow label="Expected Salary" value={formatSalaryDisplay(expectedSalary, expectedSalaryCurrency, expectedSalaryPeriod)} />
              <ReadRow label="Notice Period" value={noticePeriod || 'Not added'} />
              <ReadRow label="Preferred Roles" value={preferredRoles || 'Not added'} />
              <ReadRow label="Locations" value={prefLocations.length ? prefLocations.join(', ') : 'Not added'} />
              <ReadRow label="Work Mode" value={preferredWorkMode || 'Not added'} />
            </View>
          )}
        </CollapsibleSection>

        {/* Settings Shortcut Card */}
        <Pressable
          onPress={() => router.push('/settings')}
          style={[
            shadows.card,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              padding: spacing.lg,
              flexDirection: 'row',
              alignItems: 'center',
            },
          ]}
        >
          <View style={[styles.toolIcon, { backgroundColor: colors.chipBg, borderRadius: radius.sm }]}>
            <Ionicons name="settings-outline" size={20} color={colors.link} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={[typography.heading, { color: colors.textPrimary }]}>Settings & Privacy</Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Password, notifications, theme, security & support
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </Pressable>

        {/* Profile Visibility */}
        <Button
          title="Log out"
          variant="danger"
          icon="log-out-outline"
          onPress={() =>
            showAlert({
              type: 'warning',
              title: 'Log out?',
              message: 'You can sign back in anytime.',
              primaryText: 'Log out',
              onPrimary: logout,
              secondaryText: 'Cancel',
            })
          }
        />
      </View>

      <ResumeReviewModal
        visible={reviewOpen}
        extraction={extraction}
        existingName={name}
        existingPhone={phone}
        existingLinkedin={linkedinUrl}
        existingGithub={githubUrl}
        existingPortfolio={portfolioUrl}
        onClose={() => setReviewOpen(false)}
        onApply={applyExtracted}
      />

      <Modal
        visible={photoPreviewOpen && Boolean(candidate.photoUrl)}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoPreviewOpen(false)}
      >
        <Pressable
          onPress={() => setPhotoPreviewOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.88)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <Pressable
            onPress={() => setPhotoPreviewOpen(false)}
            accessibilityLabel="Close"
            accessibilityRole="button"
            hitSlop={10}
            style={{
              position: 'absolute',
              top: insets.top + 14,
              right: 18,
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.16)',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10,
            }}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
          {candidate.photoUrl ? (
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{ width: '100%', height: '75%', alignItems: 'center', justifyContent: 'center' }}
            >
              <Image
                source={{ uri: candidate.photoUrl }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="contain"
              />
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>

      <AiSummaryModal
        visible={aiSummaryOpen}
        existingSummary={summary}
        onClose={() => setAiSummaryOpen(false)}
        onAccept={async (approvedSummary) => {
          setSummary(approvedSummary);
          await persistChanges({ summary: approvedSummary });
        }}
      />

      <ExperienceModal
        visible={expModalOpen}
        initial={editingExpIdx !== null ? experiences[editingExpIdx] : null}
        onClose={() => setExpModalOpen(false)}
        onSave={async (exp) => {
          const next =
            editingExpIdx !== null
              ? experiences.map((x, i) => (i === editingExpIdx ? exp : x))
              : [exp, ...experiences];
          const ok = await persistChanges({ experiences: next });
          if (ok) setExperiences(next);
          return ok;
        }}
      />

      <EducationModal
        visible={eduModalOpen}
        initial={editingEduIdx !== null ? educations[editingEduIdx] : null}
        onClose={() => setEduModalOpen(false)}
        onSave={async (edu) => {
          const next = (
            editingEduIdx !== null
              ? educations.map((x, i) => (i === editingEduIdx ? edu : x))
              : [edu, ...educations]
          ).sort((a, b) => b.yearOfPassing - a.yearOfPassing);
          const ok = await persistChanges({ educations: next });
          if (ok) setEducations(next);
          return ok;
        }}
      />
    </ScrollView>
  );
}

function ReadRow({ label, value }: { label: string; value: string }) {
  const { colors, typography, fontFamily, spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', paddingVertical: spacing.xs }}>
      <Text style={[typography.caption, { width: 112, color: colors.textSecondary }]}>{label}</Text>
      <Text
        style={[typography.body, { flex: 1, color: colors.textPrimary, fontFamily: fontFamily.medium, fontSize: 14 }]}
        numberOfLines={3}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressTrack: {
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%' },
  visRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    width: '48.5%',
    minHeight: 96,
    justifyContent: 'space-between',
  },
  toolIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default function Profile() {
  const router = useRouter();
  const { candidate } = useAuth();
  return (
    <ScreenBackground>
      {candidate ? (
        <ProfileForm />
      ) : (
        <View style={{ flex: 1 }}>
          <AppHeader
            title="Profile"
            actionIcon="settings-outline"
            actionLabel="Open settings"
            onAction={() => router.push('/settings')}
          />
          <AuthGate>
            <ProfileForm />
          </AuthGate>
        </View>
      )}
    </ScreenBackground>
  );
}
