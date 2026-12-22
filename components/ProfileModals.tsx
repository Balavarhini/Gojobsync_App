import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CandidateEducation,
  CandidateExperience,
  ResumeExtraction,
} from '../lib/api';
import {
  DEGREES,
  DEPARTMENT_CATEGORIES,
  EDUCATION_LEVELS,
  EMPLOYMENT_TYPES,
} from '../lib/profileData';
import { useTheme } from '../lib/theme';
import { showAlert } from '../lib/feedback';
import { MonthYearPicker, SearchableSelect } from './ProfilePickers';
import { Button, Field, FormLock } from './ui';

export type ReviewedResumePayload = {
  applyPersonal: boolean;
  fullName?: string;
  phone?: string;
  location?: string;
  headline?: string;
  summary?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  languages?: string[];
  totalExperience?: string;
  skills: string[];
  applyEducation: boolean;
  educations: Array<{
    qualification: string;
    education_level: string;
    specialization: string;
    institution: string;
    start_year: string;
    end_year: string;
    percentage: string;
    grading_type: 'CGPA' | 'Percentage';
  }>;
  applyExperience: boolean;
  experiences: Array<{
    company_name: string;
    designation: string;
    employment_type: string;
    start_date: string;
    end_date: string;
    is_current: boolean;
    description: string;
  }>;
};

export function ResumeReviewModal({
  visible,
  extraction,
  existingName,
  existingPhone,
  existingLinkedin,
  existingGithub,
  existingPortfolio,
  onClose,
  onApply,
}: {
  visible: boolean;
  extraction: ResumeExtraction | null;
  existingName: string;
  existingPhone: string;
  existingLinkedin?: string;
  existingGithub?: string;
  existingPortfolio?: string;
  onClose: () => void;
  onApply: (accepted: ReviewedResumePayload) => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors, radius, spacing, typography, fontFamily } = useTheme();

  const [applyPersonal, setApplyPersonal] = useState(true);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [applyEducation, setApplyEducation] = useState(true);
  const [eduDrafts, setEduDrafts] = useState<ReviewedResumePayload['educations']>([]);
  const [applyExperience, setApplyExperience] = useState(true);
  const [expDrafts, setExpDrafts] = useState<ReviewedResumePayload['experiences']>([]);

  const projectList = extraction?.projects || [];
  const certList = extraction?.certifications || [];
  const warnings = extraction?.warnings || [];

  useEffect(() => {
    if (!extraction) return;
    setFullName(existingName?.trim() ? existingName : extraction.fullName || '');
    setPhone(existingPhone?.trim() ? existingPhone : extraction.phone || '');
    setLocation(extraction.location || '');
    setHeadline(extraction.headline || '');
    setSummary(extraction.summary || '');
    setLinkedinUrl(existingLinkedin?.trim() ? existingLinkedin : extraction.linkedinUrl || '');
    setGithubUrl(existingGithub?.trim() ? existingGithub : extraction.githubUrl || '');
    setPortfolioUrl(existingPortfolio?.trim() ? existingPortfolio : extraction.portfolioUrl || '');
    setApplyPersonal(
      Boolean(
        extraction.fullName ||
          extraction.phone ||
          extraction.location ||
          extraction.headline ||
          extraction.summary ||
          extraction.linkedinUrl ||
          extraction.githubUrl ||
          extraction.portfolioUrl
      )
    );
    setSelectedSkills(extraction.skills || extraction.skillsArr || []);

    const mappedEdu = (extraction.education || []).map((e) => ({
      qualification: e.qualification || e.degree || '',
      education_level: e.education_level || 'Undergraduate',
      specialization: e.specialization || '',
      institution: e.institution || e.institutionName || '',
      start_year: e.start_year || '',
      end_year: e.end_year || (e.yearOfPassing ? String(e.yearOfPassing) : ''),
      percentage: e.percentage || e.gradeValue || '',
      grading_type: (e.grading_type || e.gradingType || 'Percentage') as 'CGPA' | 'Percentage',
    }));
    setEduDrafts(mappedEdu);
    setApplyEducation(mappedEdu.length > 0);

    const mappedExp = (extraction.work_experience || []).map((w) => ({
      company_name: w.company_name || '',
      designation: w.designation || '',
      employment_type: w.employment_type || 'Full-time',
      start_date: w.start_date || '',
      end_date: w.end_date || '',
      is_current: Boolean(w.is_current),
      description: [w.description, w.achievements].filter(Boolean).join('\n'),
    }));
    setExpDrafts(mappedExp);
    setApplyExperience(mappedExp.length > 0);
  }, [extraction, existingName, existingPhone, existingLinkedin, existingGithub, existingPortfolio]);

  if (!extraction) return null;

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const updateEdu = (idx: number, patch: Partial<ReviewedResumePayload['educations'][number]>) => {
    setEduDrafts((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const updateExp = (idx: number, patch: Partial<ReviewedResumePayload['experiences'][number]>) => {
    setExpDrafts((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + spacing.md,
        }}
      >
        <View style={[styles.modalHead, { paddingHorizontal: spacing.lg, paddingBottom: spacing.md }]}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.title, { color: colors.textPrimary }]}>Review extracted data</Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Edit, add or remove any extracted details before saving
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
          {warnings.length > 0 ? (
            <View
              style={{
                backgroundColor: colors.warningBg,
                borderRadius: radius.md,
                padding: spacing.md,
                gap: 4,
              }}
            >
              {warnings.map((w, i) => (
                <Text key={i} style={{ color: colors.warningText, fontSize: 13, fontFamily: fontFamily.medium }}>
                  ⚠️ {w}
                </Text>
              ))}
            </View>
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <ToggleRow
              label="Personal Information"
              hint="Review and apply name, phone, location, headline & summary"
              checked={applyPersonal}
              onToggle={() => setApplyPersonal((v) => !v)}
            />
            {applyPersonal ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: spacing.md,
                  gap: spacing.sm,
                }}
              >
                <Field label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Full name" />
                <Field label="Phone" value={phone} onChangeText={setPhone} placeholder="Phone number" keyboardType="phone-pad" />
                <Field label="Location" value={location} onChangeText={setLocation} placeholder="City, State" />
                <Field label="Headline / Role" value={headline} onChangeText={setHeadline} placeholder="e.g. Full Stack Developer" />
                <Field label="Summary" value={summary} onChangeText={setSummary} placeholder="Professional summary" multiline />
                <Field
                  label="LinkedIn URL"
                  value={linkedinUrl}
                  onChangeText={setLinkedinUrl}
                  autoCapitalize="none"
                  placeholder="https://linkedin.com/in/username"
                />
                <Field
                  label="GitHub URL"
                  value={githubUrl}
                  onChangeText={setGithubUrl}
                  autoCapitalize="none"
                  placeholder="https://github.com/username"
                />
                <Field
                  label="Portfolio / Website URL"
                  value={portfolioUrl}
                  onChangeText={setPortfolioUrl}
                  autoCapitalize="none"
                  placeholder="https://yourportfolio.com"
                />
                {extraction.otherLinks?.length ? (
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    Other links detected: {extraction.otherLinks.join(', ')}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>

          <View>
            <Text style={[typography.heading, { color: colors.textPrimary, marginBottom: spacing.xs }]}>
              Extracted skills ({selectedSkills.length} selected)
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
              Tap to select or deselect skills before adding
            </Text>
            {(extraction.skills || extraction.skillsArr).length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs + 2 }}>
                {(extraction.skills || extraction.skillsArr).map((skill) => {
                  const active = selectedSkills.includes(skill);
                  return (
                    <Pressable
                      key={skill}
                      onPress={() => toggleSkill(skill)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: active ? colors.primary : colors.surfaceAlt,
                        borderRadius: radius.pill,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.xs + 2,
                      }}
                    >
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'add-circle-outline'}
                        size={14}
                        color={active ? colors.primaryText : colors.textSecondary}
                        style={{ marginRight: 4 }}
                      />
                      <Text
                        style={{
                          color: active ? colors.primaryText : colors.textPrimary,
                          fontFamily: fontFamily.semibold,
                          fontSize: 12,
                        }}
                      >
                        {skill}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                No skills detected automatically. You can add skills manually in the Skills section.
              </Text>
            )}
          </View>

          <View style={{ gap: spacing.sm }}>
            <ToggleRow
              label={`Work Experience (${expDrafts.length} record${expDrafts.length === 1 ? '' : 's'})`}
              hint="Review, edit, add or remove work experience entries"
              checked={applyExperience}
              onToggle={() => setApplyExperience((v) => !v)}
            />
            {applyExperience ? (
              <View style={{ gap: spacing.sm }}>
                {expDrafts.map((exp, idx) => (
                  <View
                    key={idx}
                    style={{
                      backgroundColor: colors.surface,
                      borderRadius: radius.md,
                      borderWidth: 1,
                      borderColor: colors.border,
                      padding: spacing.md,
                      gap: spacing.xs,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={[typography.caption, { color: colors.primaryDark, fontFamily: fontFamily.bold }]}>
                        {exp.designation || 'Work Experience'}
                      </Text>
                      <Pressable
                        onPress={() => setExpDrafts((prev) => prev.filter((_, i) => i !== idx))}
                        hitSlop={8}
                      >
                        <Ionicons name="trash-outline" size={18} color={colors.dangerText} />
                      </Pressable>
                    </View>
                    <Field
                      label="Job Title"
                      value={exp.designation}
                      onChangeText={(v) => updateExp(idx, { designation: v })}
                      placeholder="e.g. Software Engineer"
                    />
                    <Field
                      label="Company"
                      value={exp.company_name}
                      onChangeText={(v) => updateExp(idx, { company_name: v })}
                      placeholder="Company name"
                    />
                    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                      <View style={{ flex: 1 }}>
                        <Field
                          label="Start Date"
                          value={exp.start_date}
                          onChangeText={(v) => updateExp(idx, { start_date: v })}
                          placeholder="e.g. Jan 2022"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field
                          label="End Date"
                          value={exp.is_current ? 'Present' : exp.end_date}
                          onChangeText={(v) => updateExp(idx, { end_date: v, is_current: /present/i.test(v) })}
                          placeholder="Present or Dec 2024"
                        />
                      </View>
                    </View>
                    <Field
                      label="Responsibilities & Achievements"
                      value={exp.description}
                      onChangeText={(v) => updateExp(idx, { description: v })}
                      placeholder="Key responsibilities"
                      multiline
                    />
                  </View>
                ))}
                <Button
                  title="+ Add Experience Entry"
                  variant="outline"
                  onPress={() =>
                    setExpDrafts((prev) => [
                      ...prev,
                      {
                        company_name: '',
                        designation: '',
                        employment_type: 'Full-time',
                        start_date: '',
                        end_date: 'Present',
                        is_current: true,
                        description: '',
                      },
                    ])
                  }
                />
              </View>
            ) : null}
          </View>

          <View style={{ gap: spacing.sm }}>
            <ToggleRow
              label={`Education (${eduDrafts.length} record${eduDrafts.length === 1 ? '' : 's'})`}
              hint="Review, edit, add or remove education entries"
              checked={applyEducation}
              onToggle={() => setApplyEducation((v) => !v)}
            />
            {applyEducation ? (
              <View style={{ gap: spacing.sm }}>
                {eduDrafts.map((edu, idx) => (
                  <View
                    key={idx}
                    style={{
                      backgroundColor: colors.surface,
                      borderRadius: radius.md,
                      borderWidth: 1,
                      borderColor: colors.border,
                      padding: spacing.md,
                      gap: spacing.xs,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={[typography.caption, { color: colors.primaryDark, fontFamily: fontFamily.bold }]}>
                        {edu.qualification || 'Education'}
                      </Text>
                      <Pressable
                        onPress={() => setEduDrafts((prev) => prev.filter((_, i) => i !== idx))}
                        hitSlop={8}
                      >
                        <Ionicons name="trash-outline" size={18} color={colors.dangerText} />
                      </Pressable>
                    </View>
                    <Field
                      label="Degree / Qualification"
                      value={edu.qualification}
                      onChangeText={(v) => updateEdu(idx, { qualification: v })}
                      placeholder="e.g. B.Tech"
                    />
                    <Field
                      label="Specialization / Field"
                      value={edu.specialization}
                      onChangeText={(v) => updateEdu(idx, { specialization: v })}
                      placeholder="e.g. Computer Science"
                    />
                    <Field
                      label="Institution"
                      value={edu.institution}
                      onChangeText={(v) => updateEdu(idx, { institution: v })}
                      placeholder="University or College"
                    />
                    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                      <View style={{ flex: 1 }}>
                        <Field
                          label="Graduation Year"
                          value={edu.end_year}
                          onChangeText={(v) => updateEdu(idx, { end_year: v })}
                          placeholder="e.g. 2023"
                          keyboardType="number-pad"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field
                          label="CGPA / %"
                          value={edu.percentage}
                          onChangeText={(v) => updateEdu(idx, { percentage: v })}
                          placeholder="e.g. 8.5 or 85%"
                        />
                      </View>
                    </View>
                  </View>
                ))}
                <Button
                  title="+ Add Education Entry"
                  variant="outline"
                  onPress={() =>
                    setEduDrafts((prev) => [
                      ...prev,
                      {
                        qualification: '',
                        education_level: 'Undergraduate',
                        specialization: '',
                        institution: '',
                        start_year: '',
                        end_year: '',
                        percentage: '',
                        grading_type: 'Percentage',
                      },
                    ])
                  }
                />
              </View>
            ) : null}
          </View>

          {projectList.length > 0 ? (
            <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md }}>
              <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamily.bold, marginBottom: 4 }]}>
                Projects detected ({projectList.length}) — kept separate from Work Experience:
              </Text>
              {projectList.map((p, i) => (
                <Text key={i} style={[typography.caption, { color: colors.textSecondary }]}>
                  • {p.title}
                </Text>
              ))}
            </View>
          ) : null}

          {certList.length > 0 ? (
            <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md }}>
              <Text style={[typography.caption, { color: colors.textPrimary, fontFamily: fontFamily.bold, marginBottom: 4 }]}>
                Certifications detected ({certList.length}):
              </Text>
              {certList.map((c, i) => (
                <Text key={i} style={[typography.caption, { color: colors.textSecondary }]}>
                  • {c.name}
                </Text>
              ))}
            </View>
          ) : null}
        </ScrollView>

        <View style={{ flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button title="Skip" variant="outline" onPress={onClose} />
          </View>
          <View style={{ flex: 1.5 }}>
            <Button
              title="Confirm & Save"
              onPress={() =>
                onApply({
                  applyPersonal,
                  fullName: fullName.trim() || undefined,
                  phone: phone.trim() || undefined,
                  location: location.trim() || undefined,
                  headline: headline.trim() || undefined,
                  summary: summary.trim() || undefined,
                  linkedinUrl: linkedinUrl.trim() || undefined,
                  githubUrl: githubUrl.trim() || undefined,
                  portfolioUrl: portfolioUrl.trim() || undefined,
                  languages: extraction.languages,
                  totalExperience: extraction.total_experience,
                  skills: selectedSkills,
                  applyEducation,
                  educations: eduDrafts.filter((e) => e.qualification.trim() || e.institution.trim()),
                  applyExperience,
                  experiences: expDrafts.filter((e) => e.company_name.trim() || e.designation.trim()),
                })
              }
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onToggle,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onToggle: () => void;
}) {
  const { colors, radius, spacing, typography, fontFamily } = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        padding: spacing.md,
        borderWidth: 1,
        borderColor: checked ? colors.primary : colors.border,
      }}
    >
      <Ionicons
        name={checked ? 'checkbox' : 'square-outline'}
        size={22}
        color={checked ? colors.primary : colors.textSecondary}
      />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={[typography.body, { color: colors.textPrimary, fontFamily: fontFamily.semibold }]}>
          {label}
        </Text>
        {hint ? (
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]} numberOfLines={2}>
            {hint}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function ExperienceModal({
  visible,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  initial: CandidateExperience | null;
  onClose: () => void;
  onSave: (exp: CandidateExperience) => Promise<boolean | void> | boolean | void;
}) {
  const insets = useSafeAreaInsets();
  const { colors, spacing, typography, radius, fontFamily } = useTheme();
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [department, setDepartment] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentlyWorking, setCurrentlyWorking] = useState(false);
  const [salary, setSalary] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCompanyName(initial?.companyName || '');
    setJobTitle(initial?.jobTitle || '');
    setEmploymentType(initial?.employmentType || 'Full-time');
    setDepartment(initial?.department || '');
    setStartDate(initial?.startDate || '');
    setEndDate(initial?.endDate || '');
    setCurrentlyWorking(Boolean(initial?.currentlyWorking));
    setSalary(initial?.salary || '');
    setJobDescription(initial?.jobDescription || '');
  }, [initial, visible]);

  const submit = async () => {
    if (saving) return;
    if (!companyName.trim() || !jobTitle.trim() || !startDate.trim()) {
      return showAlert({
        type: 'warning',
        title: 'Required fields',
        message: 'Please enter company name, job title, and start date.',
      });
    }
    if (!currentlyWorking && !endDate.trim()) {
      return showAlert({
        type: 'warning',
        title: 'End date required',
        message: 'Select an end date or check "I currently work here".',
      });
    }
    setSaving(true);
    try {
      const ok = await onSave({
        id: initial?.id,
        companyName: companyName.trim(),
        jobTitle: jobTitle.trim(),
        employmentType,
        department: department || null,
        startDate,
        endDate: currentlyWorking ? null : endDate,
        currentlyWorking,
        salary: salary.trim() || null,
        jobDescription: jobDescription.trim() || null,
      });
      if (ok !== false) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => { if (!saving) onClose(); }}>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + spacing.md,
        }}
      >
        <View style={[styles.modalHead, { paddingHorizontal: spacing.lg, paddingBottom: spacing.md }]}>
          <Text style={[typography.title, { color: colors.textPrimary, flex: 1 }]}>
            {initial ? 'Edit experience' : 'Add work experience'}
          </Text>
          <Pressable onPress={() => { if (!saving) onClose(); }} disabled={saving} hitSlop={8} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
          <FormLock locked={saving}>
          <Field label="Company Name *" value={companyName} onChangeText={setCompanyName} placeholder="e.g. Infosys" />
          <Field label="Job Title *" value={jobTitle} onChangeText={setJobTitle} placeholder="e.g. Frontend Developer" />
          <SearchableSelect
            label="Employment Type"
            value={employmentType}
            options={EMPLOYMENT_TYPES}
            onSelect={setEmploymentType}
          />
          <SearchableSelect
            label="Department / Industry / Job Category"
            value={department}
            options={DEPARTMENT_CATEGORIES}
            onSelect={setDepartment}
            allowCustom
            placeholder="Search department or category"
          />
          <MonthYearPicker label="From (Start Month/Year) *" value={startDate} onChange={setStartDate} />

          <Pressable
            onPress={() => setCurrentlyWorking((v) => !v)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: spacing.md,
              paddingVertical: spacing.xs,
              minHeight: 44,
            }}
          >
            <Ionicons
              name={currentlyWorking ? 'checkbox' : 'square-outline'}
              size={22}
              color={currentlyWorking ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                typography.body,
                { marginLeft: spacing.sm, color: colors.textPrimary, fontFamily: fontFamily.semibold },
              ]}
            >
              I currently work here
            </Text>
          </Pressable>

          {!currentlyWorking ? (
            <MonthYearPicker label="To (End Month/Year) *" value={endDate} onChange={setEndDate} />
          ) : (
            <View
              style={{
                backgroundColor: colors.chipBg,
                borderRadius: radius.sm,
                padding: spacing.md,
                marginBottom: spacing.md,
              }}
            >
              <Text style={{ color: colors.chipText, fontFamily: fontFamily.semibold, fontSize: 13 }}>
                End Date: Present
              </Text>
            </View>
          )}

          <Field
            label="Current / Drawn Salary (Optional)"
            value={salary}
            onChangeText={setSalary}
            placeholder="e.g. 6 LPA"
          />
          <Field
            label="Job Responsibilities / Description"
            value={jobDescription}
            onChangeText={setJobDescription}
            multiline
            placeholder="Key achievements and responsibilities..."
          />
          </FormLock>
          <Button title="Save experience" onPress={submit} loading={saving} />
        </ScrollView>
      </View>
    </Modal>
  );
}

export function EducationModal({
  visible,
  initial,
  onClose,
  onSave,
}: {
  visible: boolean;
  initial: CandidateEducation | null;
  onClose: () => void;
  onSave: (edu: CandidateEducation) => Promise<boolean | void> | boolean | void;
}) {
  const insets = useSafeAreaInsets();
  const { colors, spacing, typography, radius, fontFamily } = useTheme();
  const [educationLevel, setEducationLevel] = useState('Undergraduate');
  const [degree, setDegree] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [gradingType, setGradingType] = useState<'CGPA' | 'Percentage'>('CGPA');
  const [gradeValue, setGradeValue] = useState('');
  const [yearOfPassing, setYearOfPassing] = useState(String(new Date().getFullYear()));
  const [saving, setSaving] = useState(false);

  const years = React.useMemo(() => {
    const arr: string[] = [];
    const maxY = new Date().getFullYear() + 5;
    for (let y = maxY; y >= 1975; y--) arr.push(String(y));
    return arr;
  }, []);

  useEffect(() => {
    setEducationLevel(initial?.educationLevel || 'Undergraduate');
    setDegree(initial?.degree || '');
    setSpecialization(initial?.specialization || '');
    setInstitutionName(initial?.institutionName || '');
    setGradingType(initial?.gradingType || 'CGPA');
    setGradeValue(initial?.gradeValue || '');
    setYearOfPassing(String(initial?.yearOfPassing || new Date().getFullYear()));
  }, [initial, visible]);

  const submit = async () => {
    if (saving) return;
    if (!educationLevel || !degree.trim() || !institutionName.trim() || !yearOfPassing) {
      return showAlert({
        type: 'warning',
        title: 'Required fields',
        message: 'Fill in level, degree, institution, and year of passing.',
      });
    }
    if (gradeValue.trim()) {
      const num = Number(gradeValue.trim());
      if (Number.isNaN(num) || num < 0 || (gradingType === 'CGPA' && num > 10) || (gradingType === 'Percentage' && num > 100)) {
        return showAlert({
          type: 'warning',
          title: 'Invalid grade',
          message: gradingType === 'CGPA' ? 'CGPA must be between 0 and 10.' : 'Percentage must be between 0 and 100.',
        });
      }
    }
    setSaving(true);
    try {
      const ok = await onSave({
        id: initial?.id,
        educationLevel,
        degree: degree.trim(),
        specialization: specialization.trim() || null,
        institutionName: institutionName.trim(),
        gradingType,
        gradeValue: gradeValue.trim() || null,
        yearOfPassing: Number(yearOfPassing),
      });
      if (ok !== false) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => { if (!saving) onClose(); }}>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + spacing.md,
        }}
      >
        <View style={[styles.modalHead, { paddingHorizontal: spacing.lg, paddingBottom: spacing.md }]}>
          <Text style={[typography.title, { color: colors.textPrimary, flex: 1 }]}>
            {initial ? 'Edit education' : 'Add education'}
          </Text>
          <Pressable onPress={() => { if (!saving) onClose(); }} disabled={saving} hitSlop={8} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
          <FormLock locked={saving}>
          <SearchableSelect
            label="Education Level *"
            value={educationLevel}
            options={EDUCATION_LEVELS}
            onSelect={setEducationLevel}
          />
          <SearchableSelect
            label="Degree / Qualification *"
            value={degree}
            options={DEGREES}
            onSelect={setDegree}
            allowCustom
            placeholder="e.g. B.Tech., B.Sc., MBA"
          />
          <Field
            label="Specialization / Field of Study"
            value={specialization}
            onChangeText={setSpecialization}
            placeholder="e.g. Computer Science"
          />
          <Field
            label="College / University / Institution Name *"
            value={institutionName}
            onChangeText={setInstitutionName}
            placeholder="e.g. Anna University"
          />

          <Text
            style={[
              typography.caption,
              { color: colors.textSecondary, fontFamily: fontFamily.semibold, marginBottom: 6 },
            ]}
          >
            Grading Type
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md }}>
            {(['CGPA', 'Percentage'] as const).map((t) => {
              const active = gradingType === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setGradingType(t)}
                  style={{
                    flex: 1,
                    minHeight: 44,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? colors.chipBg : colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      color: active ? colors.primary : colors.textPrimary,
                      fontFamily: active ? fontFamily.bold : fontFamily.medium,
                    }}
                  >
                    {t}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Field
            label={gradingType === 'CGPA' ? 'CGPA (0 - 10)' : 'Percentage (0 - 100)'}
            value={gradeValue}
            onChangeText={setGradeValue}
            keyboardType="decimal-pad"
            placeholder={gradingType === 'CGPA' ? 'e.g. 8.5' : 'e.g. 84'}
          />
          <SearchableSelect
            label="Year of Passing *"
            value={yearOfPassing}
            options={years}
            onSelect={setYearOfPassing}
          />
          </FormLock>

          <Button title="Save education" onPress={submit} loading={saving} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalHead: { flexDirection: 'row', alignItems: 'center' },
  closeBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});

