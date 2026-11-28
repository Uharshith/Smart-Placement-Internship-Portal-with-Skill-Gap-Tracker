import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCheck2,
  FileText,
  Lock,
  Plus,
  Search,
  Sparkles,
  Target,
  Upload,
  X,
  XCircle,
  Youtube,
} from 'lucide-react';
import { api } from '../api';
import { MatchRing } from './MatchRing';
import type {
  ApplicationView,
  JobView,
  PlacementDrive,
  SkillGapHistoryView,
  StudentProfile,
} from '../types';

type StudentTab = 'overview' | 'jobs' | 'skillgap' | 'profile';

const MIN_ELIGIBLE_MATCH = 60; // Must be strictly greater than 60% (> 60%)

export function StudentPortal() {
  const [tab, setTab] = useState<StudentTab>('overview');
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [jobs, setJobs] = useState<JobView[]>([]);
  const [applications, setApplications] = useState<ApplicationView[]>([]);
  const [drives, setDrives] = useState<PlacementDrive[]>([]);
  const [analyses, setAnalyses] = useState<SkillGapHistoryView[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<SkillGapHistoryView | null>(null);

  const [jobFilter, setJobFilter] = useState<'ALL' | 'INTERNSHIP' | 'FULL_TIME'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [applyModalJob, setApplyModalJob] = useState<JobView | null>(null);
  const [coverNote, setCoverNote] = useState('');

  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [customRole, setCustomRole] = useState('');
  const [customJd, setCustomJd] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const [newSkill, setNewSkill] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function getMatchScore(job: JobView): number {
    return Math.round(job.studentMatchScore ?? 0);
  }

  function isSkillMatchEligible(job: JobView): boolean {
    return getMatchScore(job) > MIN_ELIGIBLE_MATCH;
  }

  function openApplyModal(job: JobView) {
    if (job.alreadyApplied) return;
    if (!isSkillMatchEligible(job)) {
      setError(
        `Not eligible to apply for "${job.title}" at ${job.company}: your skill match is ${getMatchScore(job)}%, which must be greater than ${MIN_ELIGIBLE_MATCH}%. Run a Skill-Gap analysis to close missing skills first.`
      );
      return;
    }
    setApplyModalJob(job);
  }

  async function loadAll() {
    const [p, j, a, d, h] = await Promise.all([
      api.getStudentProfile(),
      api.listJobs(),
      api.getMyApplications(),
      api.listDrives(),
      api.getSkillGapHistory(),
    ]);

    setProfile(p);
    setJobs(j);
    setApplications(a);
    setDrives(d);
    setAnalyses(h);

    if (h.length > 0 && !activeAnalysis) {
      setActiveAnalysis(h[0]);
    }
  }

  useEffect(() => {
    loadAll().catch((e) => setError(e.message));
  }, []);

  async function runSkillGapAnalysis(opts?: { job?: JobView }) {
    setAnalyzing(true);
    setError(null);

    try {
      const targetJob = opts?.job;
      const jobIdToUse = targetJob
        ? targetJob.id
        : selectedJobId
          ? Number(selectedJobId)
          : null;

      const result = await api.analyzeSkillGap({
        jobId: jobIdToUse,
        targetRole: targetJob
          ? `${targetJob.title} @ ${targetJob.company}`
          : customRole || undefined,
        jobDescription: targetJob ? undefined : customJd || undefined,
      });

      setAnalyses((prev) => [result, ...prev]);
      setActiveAnalysis(result);

      const updatedProfile = await api.getStudentProfile();
      setProfile(updatedProfile);

      setNotice(
        `Gemini Skill-Gap & YouTube Learning Path generated (${result.providerUsed})`
      );

      if (targetJob) {
        setSelectedJobId(String(targetJob.id));
        setTab('skillgap');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleToggleTask(analysisId: number, taskKey: string) {
    const updated = await api.toggleRoadmapTask(analysisId, taskKey);

    setActiveAnalysis(updated);
    setAnalyses((prev) =>
      prev.map((a) => (a.id === analysisId ? updated : a))
    );

    const updatedProfile = await api.getStudentProfile();
    setProfile(updatedProfile);
  }

  async function handleApplySubmit(e: FormEvent) {
    e.preventDefault();
    if (!applyModalJob) return;

    if (!isSkillMatchEligible(applyModalJob)) {
      setError(
        `Not eligible to apply: skill match (${getMatchScore(applyModalJob)}%) must be greater than ${MIN_ELIGIBLE_MATCH}%.`
      );
      setApplyModalJob(null);
      return;
    }

    try {
      await api.applyToJob(applyModalJob.id, coverNote);

      setNotice(
        `Application submitted to ${applyModalJob.company} (${applyModalJob.title})!`
      );

      setApplyModalJob(null);
      setCoverNote('');

      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not apply');
    }
  }

  async function handlePdfUpload(file: File) {
    setUploadingPdf(true);
    setError(null);

    try {
      const updated = await api.uploadResumePdf(file);

      setProfile(updated);
      setJobs(await api.listJobs());

      setNotice(
        `Parsed "${updated.resumeFileName}" · ATS Score: ${updated.atsScore}/100 · ${updated.skills.length} skills synced!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF upload failed');
    } finally {
      setUploadingPdf(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;

    const updated = await api.updateStudentProfile({
      headline: profile.headline,
      targetRole: profile.targetRole,
      department: profile.department,
      cgpa: profile.cgpa,
      githubUrl: profile.githubUrl,
      linkedinUrl: profile.linkedinUrl,
      resumeText: profile.resumeText,
      skills: profile.skills,
    });

    setProfile(updated);
    setJobs(await api.listJobs());
    setNotice(`Profile saved! Updated ATS Score: ${updated.atsScore}/100`);
  }

  function addSkillChip() {
    if (!profile || !newSkill.trim()) return;

    const clean = newSkill.trim();

    if (!profile.skills.includes(clean)) {
      setProfile({ ...profile, skills: [...profile.skills, clean] });
    }

    setNewSkill('');
  }

  function removeSkillChip(skill: string) {
    if (!profile) return;

    setProfile({
      ...profile,
      skills: profile.skills.filter((s) => s !== skill),
    });
  }

  if (!profile) {
    return (
      <div className="student-loading">
        <div className="student-loading-spinner" />
        <span>Loading your student workspace...</span>
      </div>
    );
  }

  const filteredJobs = jobs.filter((job) => {
    if (jobFilter !== 'ALL' && job.jobType !== jobFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();

      return (
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    }

    return true;
  });

  const ats = profile.atsReport;

  return (
    <div className="student-portal">

      {/* STUDENT NAVIGATION */}

      <div className="student-topbar">
        <div className="student-tabs">
          {[
            { id: 'overview', label: 'Overview & ATS', icon: Compass },
            { id: 'jobs', label: `Jobs & Internships (${jobs.length})`, icon: Briefcase },
            { id: 'skillgap', label: 'Skill-Gap & YouTube Path', icon: Target },
            { id: 'profile', label: 'Resume & ATS Analyzer', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as StudentTab)}
                className={`student-tab ${tab === item.id ? 'student-tab-active' : ''}`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="student-identity">
          {profile.collegeName && (
            <span className="student-college">
              {profile.collegeName}
            </span>
          )}

          {profile.rollNumber && (
            <span className="student-roll">
              {profile.rollNumber}
            </span>
          )}

          <span className="student-cgpa">
            CGPA <strong>{profile.cgpa}</strong>
          </span>
        </div>
      </div>

      {/* NOTIFICATIONS */}

      {notice && (
        <div className="student-alert student-alert-success">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
          <button onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}

      {error && (
        <div className="student-alert student-alert-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
          <button onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      {/* OVERVIEW TAB */}

      {tab === 'overview' && (
        <div className="student-overview student-animate">

          <div className="student-overview-main">

            {/* WELCOME CARD */}

            <section className="student-welcome-card">
              <div className="student-welcome-content">
                <span className="student-eyebrow">
                  TARGET ROLE: {profile.targetRole}
                </span>

                <h2>Welcome back, {profile.fullName}</h2>

                <p>{profile.headline}</p>

                <div className="student-welcome-actions">
                  <button
                    onClick={() => setTab('skillgap')}
                    className="student-btn student-btn-primary"
                  >
                    <Sparkles size={16} />
                    Gemini Skill-Gap &amp; YouTube Path
                  </button>

                  <button
                    onClick={() => setTab('profile')}
                    className="student-btn student-btn-outline"
                  >
                    <FileCheck2 size={16} />
                    Inspect ATS Breakdown
                  </button>
                </div>
              </div>

              <div className="student-score-rings">
                <MatchRing
                  value={profile.atsScore}
                  size={96}
                  label="Resume ATS Score"
                  accent="cyan"
                />

                <MatchRing
                  value={profile.readinessScore}
                  size={96}
                  label="Placement Readiness"
                  accent="emerald"
                />
              </div>
            </section>

            {/* TOP MATCHED JOBS */}

            <section className="student-section-card">
              <div className="student-section-heading">
                <div>
                  <span className="student-section-kicker">OPPORTUNITIES · &gt;60% SKILL MATCH REQUIRED</span>
                  <h3>Top AI-Matched Jobs &amp; Internships</h3>
                </div>

                <button
                  onClick={() => setTab('jobs')}
                  className="student-text-link"
                >
                  Explore all →
                </button>
              </div>

              <div className="student-featured-jobs">
                {jobs.slice(0, 4).map((job) => {
                  const matchPct = getMatchScore(job);
                  const eligibleMatch = isSkillMatchEligible(job);

                  return (
                    <div
                      key={job.id}
                      className={`student-featured-job ${
                        !eligibleMatch && !job.alreadyApplied
                          ? 'student-job-locked'
                          : ''
                      }`}
                    >
                      <div className="student-job-heading">
                        <div>
                          <div className="student-badge-row">
                            <span className="student-badge student-badge-blue">
                              {job.jobType === 'INTERNSHIP' ? 'Internship' : 'Full-Time'}
                            </span>
                            {eligibleMatch ? (
                              <span className="student-badge student-badge-green">
                                Eligible ({matchPct}%)
                              </span>
                            ) : (
                              <span className="student-badge student-badge-locked">
                                <Lock size={11} />
                                Need &gt;60% Match
                              </span>
                            )}
                          </div>

                          <h4>{job.title}</h4>
                          <p>{job.company} · {job.stipendOrCtc}</p>
                        </div>

                        <span
                          className={`student-match-text ${
                            eligibleMatch
                              ? 'student-match-text--eligible'
                              : 'student-match-text--ineligible'
                          }`}
                        >
                          {matchPct}%
                        </span>
                      </div>

                      {!eligibleMatch && !job.alreadyApplied && (
                        <div className="student-eligibility-gate-banner">
                          <Lock size={13} />
                          <span>
                            Not eligible to apply ({matchPct}% match · requires &gt;60%)
                          </span>
                        </div>
                      )}

                      <div className="student-job-actions">
                        <button
                          onClick={() => runSkillGapAnalysis({ job })}
                          className="student-btn student-btn-outline student-btn-small"
                        >
                          Skill Gap
                        </button>

                        <button
                          disabled={job.alreadyApplied || !eligibleMatch}
                          onClick={() => openApplyModal(job)}
                          title={
                            job.alreadyApplied
                              ? 'Already applied'
                              : !eligibleMatch
                                ? `Skill match must be greater than ${MIN_ELIGIBLE_MATCH}% (current: ${matchPct}%)`
                                : 'Apply to this role'
                          }
                          className={`student-btn student-btn-small ${
                            job.alreadyApplied
                              ? 'student-btn-primary'
                              : eligibleMatch
                                ? 'student-btn-primary'
                                : 'student-btn-ineligible'
                          }`}
                        >
                          {job.alreadyApplied ? (
                            'Applied'
                          ) : eligibleMatch ? (
                            'Quick Apply'
                          ) : (
                            <>
                              <Lock size={13} />
                              Not Eligible
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* APPLICATIONS AND DRIVES */}

          <aside className="student-overview-sidebar">

            <section className="student-section-card">
              <div className="student-section-heading">
                <h3>My Applications ({applications.length})</h3>
              </div>

              {applications.length === 0 ? (
                <div className="student-empty-state">
                  <Briefcase size={24} />
                  <p>No applications yet.</p>
                  <span>Explore jobs with &gt;60% skill match to apply.</span>
                </div>
              ) : (
                <div className="student-list">
                  {applications.map((app) => (
                    <div key={app.id} className="student-application-item">
                      <div className="student-list-content">
                        <strong>{app.jobTitle}</strong>
                        <span>
                          {app.company} · {Math.round(app.matchScore)}% fit
                        </span>
                      </div>

                      <span
                        className={`student-status ${
                          app.status === 'OFFERED'
                            ? 'student-status-success'
                            : 'student-status-info'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="student-section-card">
              <div className="student-section-heading">
                <h3>
                  <Calendar size={18} />
                  Upcoming Campus Drives
                </h3>
              </div>

              {drives.length === 0 ? (
                <div className="student-empty-state">
                  <Calendar size={24} />
                  <p>No upcoming drives.</p>
                </div>
              ) : (
                <div className="student-list">
                  {drives.map((d) => (
                    <div key={d.id} className="student-drive-item">
                      <div className="student-drive-heading">
                        <strong>{d.company}</strong>
                        <span className="student-status student-status-info">
                          {d.status}
                        </span>
                      </div>

                      <p>{d.title}</p>

                      <span>
                        {d.driveDate || 'TBD'} · Min CGPA {d.minCgpa}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      )}

      {/* JOBS TAB */}

      {tab === 'jobs' && (
        <div className="student-page-section student-animate">

          <div className="student-eligibility-policy-bar">
            <div className="student-eligibility-policy-icon">
              <Target size={18} />
            </div>
            <div>
              <strong>Application Eligibility Policy:</strong>
              <span>
                Only roles with a Skill Match strictly greater than <strong>60%</strong> (&gt;60%) are unlocked for application. Roles at or below 60% display a skill-gap path so you can upskill and unlock them.
              </span>
            </div>
          </div>

          <div className="student-jobs-toolbar">
            <div className="student-search-box">
              <Search size={18} />

              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roles, companies, or skills..."
              />
            </div>

            <div className="student-filter-group">
              {(['ALL', 'INTERNSHIP', 'FULL_TIME'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setJobFilter(f)}
                  className={`student-filter-btn ${
                    jobFilter === f ? 'student-filter-active' : ''
                  }`}
                >
                  {f === 'ALL'
                    ? 'All Roles'
                    : f === 'INTERNSHIP'
                      ? 'Internships'
                      : 'Full-Time'}
                </button>
              ))}
            </div>
          </div>

          <div className="student-jobs-grid">
            {filteredJobs.map((job) => {
              const matchPct = getMatchScore(job);
              const eligibleMatch = isSkillMatchEligible(job);

              return (
                <article
                  key={job.id}
                  className={`student-job-card ${
                    !eligibleMatch && !job.alreadyApplied
                      ? 'student-job-locked'
                      : ''
                  }`}
                >
                  <div className="student-job-card-content">

                    <div className="student-job-card-top">
                      <div>
                        <div className="student-badge-row">
                          <span className="student-badge student-badge-blue">
                            {job.jobType === 'INTERNSHIP' ? 'Internship' : 'Full-Time'}
                          </span>

                          {eligibleMatch ? (
                            <span className="student-badge student-badge-green">
                              <CheckCircle2 size={12} />
                              Eligible to Apply ({matchPct}% &gt; 60%)
                            </span>
                          ) : (
                            <span className="student-badge student-badge-locked">
                              <Lock size={12} />
                              Not Eligible ({matchPct}% ≤ 60%)
                            </span>
                          )}

                          {!job.eligibleForStudent && (
                            <span className="student-badge student-badge-warning">
                              CGPA/Branch Check
                            </span>
                          )}
                        </div>

                        <h3>{job.title}</h3>

                        <p className="student-job-company">
                          {job.company} · {job.location} · {job.stipendOrCtc}
                        </p>
                      </div>

                      <MatchRing value={matchPct} size={68} />
                    </div>

                    <p className="student-job-description">
                      {job.description}
                    </p>

                    <div className="student-skill-tags">
                      {job.studentMatchedSkills.map((s) => (
                        <span key={s} className="student-skill-match">
                          <CheckCircle2 size={12} />
                          {s}
                        </span>
                      ))}

                      {job.studentMissingSkills.map((s) => (
                        <span key={s} className="student-skill-missing">
                          Gap: {s}
                        </span>
                      ))}
                    </div>

                    {!eligibleMatch && !job.alreadyApplied && (
                      <div className="student-eligibility-gate-banner mt-3">
                        <Sparkles size={15} />
                        <span>
                          <strong>Skill Boost Needed:</strong> Current match is{' '}
                          <strong>{matchPct}%</strong> (requires &gt;60% to apply). Use{' '}
                          <em>Skill Gap &amp; YouTube</em> to learn the missing skills.
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="student-job-card-actions">
                    <button
                      onClick={() => runSkillGapAnalysis({ job })}
                      className="student-btn student-btn-outline"
                    >
                      <Target size={15} />
                      Skill Gap &amp; YouTube
                    </button>

                    <button
                      disabled={job.alreadyApplied || !eligibleMatch}
                      onClick={() => openApplyModal(job)}
                      title={
                        job.alreadyApplied
                          ? 'Already applied'
                          : !eligibleMatch
                            ? `Skill match must be greater than ${MIN_ELIGIBLE_MATCH}% to apply`
                            : 'Submit job application'
                      }
                      className={`student-btn ${
                        job.alreadyApplied
                          ? 'student-btn-primary'
                          : eligibleMatch
                            ? 'student-btn-primary'
                            : 'student-btn-ineligible'
                      }`}
                    >
                      {job.alreadyApplied ? (
                        'Already Applied'
                      ) : eligibleMatch ? (
                        'Apply Now'
                      ) : (
                        <>
                          <Lock size={15} />
                          Not Eligible (&le;60%)
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}

            {filteredJobs.length === 0 && (
              <div className="student-empty-state student-empty-wide">
                <Search size={30} />
                <h3>No matching opportunities found</h3>
                <p>Try changing your search term or job filter.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SKILL GAP TAB */}

      {tab === 'skillgap' && (
        <div className="student-skillgap-layout student-animate">

          {/* LEFT PANEL */}

          <aside className="student-skillgap-sidebar">

            <section className="student-section-card student-analysis-form">
              <div className="student-card-title">
                <div className="student-icon-box">
                  <Sparkles size={19} />
                </div>

                <h3>Gemini Skill-Gap &amp; Learning Path</h3>
              </div>

              <p className="student-muted-text">
                Powered by Spring AI + Google Gemini 2.5 Flash. Compare your
                resume against any job or custom role.
              </p>

              <div className="student-form-group">
                <label>Compare against Campus Job</label>

                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                >
                  <option value="">-- Custom Target Role / JD --</option>

                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} @ {j.company} ({getMatchScore(j)}% match)
                    </option>
                  ))}
                </select>
              </div>

              {!selectedJobId && (
                <>
                  <div className="student-form-group">
                    <label>Target Role</label>

                    <input
                      value={customRole}
                      onChange={(e) => setCustomRole(e.target.value)}
                      placeholder="e.g. Cloud Backend Engineer"
                    />
                  </div>

                  <div className="student-form-group">
                    <label>Paste Job Description</label>

                    <textarea
                      rows={4}
                      value={customJd}
                      onChange={(e) => setCustomJd(e.target.value)}
                      placeholder="Paste JD requirements (Kubernetes, Docker, Kafka, System Design...)"
                    />
                  </div>
                </>
              )}

              <button
                disabled={analyzing}
                onClick={() => runSkillGapAnalysis()}
                className="student-btn student-btn-primary student-btn-full"
              >
                <Sparkles size={16} />

                {analyzing
                  ? 'Gemini Analyzing Resume & JD...'
                  : 'Generate Learning Path & YouTube'}
              </button>
            </section>

            <section className="student-section-card">
              <div className="student-section-heading">
                <h3>Saved Analyses</h3>
                <span className="student-count-badge">{analyses.length}</span>
              </div>

              {analyses.length === 0 ? (
                <div className="student-empty-state">
                  <Target size={24} />
                  <p>No saved analyses yet.</p>
                </div>
              ) : (
                <div className="student-analysis-list">
                  {analyses.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveAnalysis(item)}
                      className={`student-analysis-item ${
                        activeAnalysis?.id === item.id
                          ? 'student-analysis-active'
                          : ''
                      }`}
                    >
                      <div className="student-analysis-heading">
                        <strong>{item.targetRole}</strong>
                        <span>{Math.round(item.matchPercentage)}%</span>
                      </div>

                      <small>{item.providerUsed}</small>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </aside>

          {/* RIGHT PANEL */}

          <div className="student-analysis-content">
            {activeAnalysis ? (
              <div className="student-analysis-results">

                <section className="student-analysis-summary">
                  <div>
                    <div className="student-badge-row">
                      <span className="student-provider-badge">
                        {activeAnalysis.providerUsed}
                      </span>
                      {Math.round(activeAnalysis.matchPercentage) > MIN_ELIGIBLE_MATCH ? (
                        <span className="student-badge student-badge-green">
                          <CheckCircle2 size={12} />
                          Eligible to Apply (&gt;60%)
                        </span>
                      ) : (
                        <span className="student-badge student-badge-locked">
                          <Lock size={12} />
                          Not Eligible to Apply (≤60%)
                        </span>
                      )}
                    </div>

                    <h3>{activeAnalysis.targetRole}</h3>

                    <p>{activeAnalysis.summary}</p>
                  </div>

                  <MatchRing
                    value={activeAnalysis.matchPercentage}
                    size={102}
                    label="Role Match"
                  />
                </section>

                {/* MATCHED AND MISSING SKILLS */}

                <div className="student-skills-comparison">

                  <section className="student-section-card">
                    <div className="student-card-title student-title-green">
                      <CheckCircle2 size={19} />
                      <h4>
                        Matched Skills ({activeAnalysis.analysis.matchedSkills.length})
                      </h4>
                    </div>

                    <div className="student-analysis-skill-list">
                      {activeAnalysis.analysis.matchedSkills.map((sk) => (
                        <div key={sk.name} className="student-matched-skill">
                          <span>{sk.name}</span>

                          <span className="student-proficiency">
                            {sk.proficiency}
                          </span>
                        </div>
                      ))}

                      {activeAnalysis.analysis.matchedSkills.length === 0 && (
                        <p className="student-muted-text">No matched skills listed.</p>
                      )}
                    </div>
                  </section>

                  <section className="student-section-card">
                    <div className="student-card-title student-title-warning">
                      <AlertTriangle size={19} />

                      <h4>
                        Lacking Skills to Close ({activeAnalysis.analysis.missingSkills.length})
                      </h4>
                    </div>

                    <div className="student-analysis-skill-list">
                      {activeAnalysis.analysis.missingSkills.map((sk) => (
                        <div key={sk.name} className="student-missing-skill">
                          <div className="student-missing-heading">
                            <strong className="inline-flex items-center gap-1.5">
                              <XCircle size={14} />
                              {sk.name}
                            </strong>

                            <span
                              className={`student-priority ${
                                sk.priority === 'HIGH'
                                  ? 'student-priority-high'
                                  : 'student-priority-normal'
                              }`}
                            >
                              {sk.priority}
                            </span>
                          </div>

                          <p>{sk.reason}</p>
                        </div>
                      ))}

                      {activeAnalysis.analysis.missingSkills.length === 0 && (
                        <p className="student-muted-text">No missing skills listed.</p>
                      )}
                    </div>
                  </section>
                </div>

                {/* YOUTUBE RECOMMENDATIONS */}

                {activeAnalysis.analysis.youtubeRecommendations &&
                  activeAnalysis.analysis.youtubeRecommendations.length > 0 && (
                    <section className="student-section-card">
                      <div className="student-section-heading">
                        <h3>
                          <Youtube size={21} />
                          Recommended YouTube Channels
                        </h3>
                      </div>

                      <div className="student-youtube-grid">
                        {activeAnalysis.analysis.youtubeRecommendations.map((yt, idx) => (
                          <div key={idx} className="student-youtube-card">
                            <div>
                              <div className="student-youtube-heading">
                                <span>{yt.skill}</span>
                                <strong>{yt.channelName}</strong>
                              </div>

                              <h4>{yt.topicFocus}</h4>
                              <p>{yt.reason}</p>
                            </div>

                            <a
                              href={yt.searchUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="student-youtube-link"
                            >
                              Watch on YouTube
                              <ExternalLink size={14} />
                            </a>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                {/* LEARNING ROADMAP */}

                <section className="student-section-card">
                  <div className="student-section-heading student-roadmap-heading">
                    <h3>Personalized Learning Path &amp; Sprint Checklist</h3>

                    <span className="student-completion-label">
                      {activeAnalysis.completedTasks.length} completed
                      (+2.5% readiness each)
                    </span>
                  </div>

                  <div className="student-roadmap">
                    {activeAnalysis.analysis.personalizedRoadmap.map((step) => (
                      <div key={step.week} className="student-roadmap-week">
                        <div className="student-roadmap-week-heading">
                          <strong>
                            Week {step.week}: {step.focus}
                          </strong>

                          {step.estimatedHours && (
                            <span>~{step.estimatedHours}</span>
                          )}
                        </div>

                        {step.miniProject && (
                          <div className="student-mini-project">
                            <strong>Mini-Project:</strong> {step.miniProject}
                          </div>
                        )}

                        <div className="student-roadmap-tasks">
                          {step.tasks.map((task, idx) => {
                            const key = `W${step.week}-T${idx}`;
                            const done = activeAnalysis.completedTasks.includes(key);

                            return (
                              <label
                                key={key}
                                className={`student-roadmap-task ${
                                  done ? 'student-task-completed' : ''
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={done}
                                  onChange={() =>
                                    handleToggleTask(activeAnalysis.id, key)
                                  }
                                />

                                <span>{task}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* INTERVIEW QUESTIONS */}

                <section className="student-section-card">
                  <div className="student-section-heading">
                    <h3>Targeted Interview Prep Questions</h3>
                  </div>

                  <ul className="student-interview-list">
                    {activeAnalysis.analysis.targetedInterviewQuestions.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ul>
                </section>
              </div>
            ) : (
              <div className="student-empty-analysis">
                <Target size={42} />
                <h3>No analysis selected</h3>
                <p>
                  Select an analysis or generate a Gemini Skill-Gap &amp;
                  YouTube Learning Path.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PROFILE AND ATS TAB */}

      {tab === 'profile' && (
        <div className="student-profile-layout student-animate">

          <div className="student-profile-sidebar">

            {/* ATS BREAKDOWN */}

            <section className="student-section-card">
              <div className="student-section-heading">
                <div>
                  <h3>
                    <FileCheck2 size={20} />
                    Resume ATS Score
                  </h3>

                  <p>Applicant Tracking System audit</p>
                </div>

                <MatchRing
                  value={ats?.overallScore ?? profile.atsScore}
                  size={82}
                  accent="cyan"
                />
              </div>

              {ats && (
                <>
                  <div className="student-ats-bars">
                    {[
                      { label: 'Skill & Keyword Density', val: ats.keywordScore, max: 30 },
                      { label: 'Contact & Link Signals', val: ats.formattingScore, max: 20 },
                      { label: 'Action Verbs & Metrics', val: ats.impactScore, max: 25 },
                      { label: 'Section Completeness', val: ats.completenessScore, max: 25 },
                    ].map((bar) => (
                      <div key={bar.label} className="student-ats-item">
                        <div className="student-ats-label">
                          <span>{bar.label}</span>
                          <strong>{bar.val}/{bar.max}</strong>
                        </div>

                        <div className="student-progress-track">
                          <div
                            className="student-progress-fill"
                            style={{
                              width: `${Math.round((bar.val / bar.max) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="student-ats-tips">
                    <h4>ATS Improvement Tips</h4>

                    {ats.suggestions.map((tip, i) => (
                      <p key={i}>• {tip}</p>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* RESUME UPLOAD AND SKILLS */}

            <section className="student-section-card">
              <div className="student-section-heading">
                <h3>
                  <Upload size={19} />
                  Upload PDF Resume
                </h3>
              </div>

              <label className="student-upload-box">
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handlePdfUpload(file);
                  }}
                />

                <div className="student-upload-icon">
                  <FileText size={27} />
                </div>

                <strong>
                  {uploadingPdf
                    ? 'Parsing PDF & Computing ATS...'
                    : 'Click to upload Resume (.pdf)'}
                </strong>

                <span>PDF files only</span>

                {profile.resumeFileName && (
                  <small>Current: {profile.resumeFileName}</small>
                )}
              </label>

              <div className="student-skills-editor">
                <label>Verified Skill Tags</label>

                <div className="student-profile-skill-tags">
                  {profile.skills.map((skill) => (
                    <span key={skill} className="student-profile-skill">
                      {skill}

                      <button
                        type="button"
                        onClick={() => removeSkillChip(skill)}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="student-add-skill">
                  <input
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkillChip();
                      }
                    }}
                    placeholder="Add skill (e.g. Docker)"
                  />

                  <button type="button" onClick={addSkillChip}>
                    <Plus size={17} />
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* PROFILE FORM */}

          <form
            onSubmit={handleSaveProfile}
            className="student-section-card student-profile-form"
          >
            <div className="student-section-heading">
              <div>
                <h3>Student Academic &amp; Resume Details</h3>
                <p>Maintain your profile to improve job matching (&gt;60% unlocks applications).</p>
              </div>
            </div>

            <div className="student-profile-fields">
              <div className="student-form-group">
                <label>Headline</label>

                <input
                  value={profile.headline || ''}
                  onChange={(e) =>
                    setProfile({ ...profile, headline: e.target.value })
                  }
                />
              </div>

              <div className="student-form-group">
                <label>Target Role</label>

                <input
                  value={profile.targetRole || ''}
                  onChange={(e) =>
                    setProfile({ ...profile, targetRole: e.target.value })
                  }
                />
              </div>

              <div className="student-form-group">
                <label>GitHub URL</label>

                <input
                  value={profile.githubUrl || ''}
                  onChange={(e) =>
                    setProfile({ ...profile, githubUrl: e.target.value })
                  }
                  placeholder="https://github.com/username"
                />
              </div>

              <div className="student-form-group">
                <label>LinkedIn URL</label>

                <input
                  value={profile.linkedinUrl || ''}
                  onChange={(e) =>
                    setProfile({ ...profile, linkedinUrl: e.target.value })
                  }
                  placeholder="https://linkedin.com/in/username"
                />
              </div>

              <div className="student-form-group">
                <label>Department</label>

                <input
                  value={profile.department || ''}
                  onChange={(e) =>
                    setProfile({ ...profile, department: e.target.value })
                  }
                />
              </div>

              <div className="student-form-group">
                <label>CGPA</label>

                <input
                  type="number"
                  step="0.01"
                  value={profile.cgpa || 0}
                  onChange={(e) =>
                    setProfile({ ...profile, cgpa: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="student-form-group student-resume-text">
              <label>Resume Text (Synced with ATS Scorer &amp; Gemini)</label>

              <textarea
                rows={8}
                value={profile.resumeText || ''}
                onChange={(e) =>
                  setProfile({ ...profile, resumeText: e.target.value })
                }
              />
            </div>

            <button
              type="submit"
              className="student-btn student-btn-primary student-save-profile"
            >
              <FileCheck2 size={17} />
              Save Profile &amp; Recalculate ATS Score
            </button>
          </form>
        </div>
      )}

      {/* APPLY MODAL */}

      {applyModalJob && (
        <div className="student-modal-overlay">
          <form
            onSubmit={handleApplySubmit}
            className="student-apply-modal student-animate"
          >
            <div className="student-modal-heading">
              <div>
                <span className="student-section-kicker">JOB APPLICATION · ELIGIBLE (&gt;60%)</span>
                <h3>Apply to {applyModalJob.title}</h3>
              </div>

              <button
                type="button"
                onClick={() => setApplyModalJob(null)}
                className="student-modal-close"
              >
                <X size={19} />
              </button>
            </div>

            <p className="student-modal-description">
              {applyModalJob.company} · Skill Match:{' '}
              {getMatchScore(applyModalJob)}% · ATS:{' '}
              {profile.atsScore}/100
            </p>

            <div className="student-form-group">
              <label>Cover Note</label>

              <textarea
                rows={4}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Write a brief pitch highlighting relevant projects..."
              />
            </div>

            <div className="student-modal-actions">
              <button
                type="button"
                onClick={() => setApplyModalJob(null)}
                className="student-btn student-btn-outline"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="student-btn student-btn-primary"
              >
                Submit Application
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
