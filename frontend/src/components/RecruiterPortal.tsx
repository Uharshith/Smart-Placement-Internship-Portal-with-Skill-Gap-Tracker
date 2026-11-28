import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  Plus,
  Users,
  CheckCircle2,
  XCircle,
  Sparkles,
  FileCheck2,
} from 'lucide-react';
import { api } from '../api';
import type {
  ApplicationStatus,
  ApplicationView,
  JobView,
  UserSummary,
} from '../types';

interface RecruiterPortalProps {
  user: UserSummary;
}

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  APPLIED: 'recruiter-status-applied',
  SHORTLISTED: 'recruiter-status-shortlisted',
  INTERVIEW: 'recruiter-status-interview',
  OFFERED: 'recruiter-status-offered',
  REJECTED: 'recruiter-status-rejected',
};

export function RecruiterPortal({ user }: RecruiterPortalProps) {
  const [jobs, setJobs] = useState<JobView[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobView | null>(null);
  const [applicants, setApplicants] = useState<ApplicationView[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState(user.companyName || 'TechCorp Cloud');
  const [location, setLocation] = useState(
    user.companyLocation || 'Bengaluru / Hybrid'
  );
  const [jobType, setJobType] = useState<'INTERNSHIP' | 'FULL_TIME'>(
    'INTERNSHIP'
  );
  const [stipendOrCtc, setStipendOrCtc] = useState('INR 45,000 / month');
  const [minCgpa, setMinCgpa] = useState('7.0');
  const [branches, setBranches] = useState(
    'Computer Science, Information Tech, AI & Data Science'
  );
  const [requiredSkills, setRequiredSkills] = useState(
    'Java, Spring Boot, MySQL, Docker'
  );
  const [preferredSkills, setPreferredSkills] = useState('Kubernetes, AWS');
  const [description, setDescription] = useState('');

  async function loadJobs() {
    setLoading(true);

    try {
      const list = await api.getRecruiterJobs();

      setJobs(list);

      if (list.length > 0 && !selectedJob) {
        selectJob(list[0]);
      }
    } finally {
      setLoading(false);
    }
  }

  async function selectJob(job: JobView) {
    setSelectedJob(job);

    const list = await api.getJobApplicants(job.id);

    setApplicants(list);
  }

  useEffect(() => {
    loadJobs();
  }, []);

  async function handleCreateJob(e: FormEvent) {
    e.preventDefault();

    const created = await api.createJob({
      title,
      company,
      location,
      jobType,
      stipendOrCtc,
      minCgpa: Number(minCgpa) || 6.5,
      eligibleBranches: branches
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      requiredSkills: requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      preferredSkills: preferredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description,
    });

    setShowCreate(false);
    setTitle('');
    setDescription('');

    setNotice(`Published "${created.title}"!`);

    await loadJobs();
    await selectJob(created);
  }

  async function handleStatusChange(
    appId: number,
    status: ApplicationStatus
  ) {
    const updated = await api.updateApplicationStatus(appId, status);

    setApplicants((prev) =>
      prev.map((a) => (a.id === appId ? updated : a))
    );

    setNotice(
      `Updated ${updated.studentName} to ${status} (synced with College T&P portal)`
    );
  }

  async function handleToggleJob(jobId: number) {
    const updated = await api.toggleJobOpen(jobId);

    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? updated : j))
    );

    if (selectedJob?.id === jobId) {
      setSelectedJob(updated);
    }
  }

  return (
    <div className="recruiter-portal">

      {/* HEADER */}
      <div className="recruiter-header">
        <div className="recruiter-header-content">
          <div className="recruiter-company-label">
            <span className="recruiter-company-icon">
              <Building2 size={16} />
            </span>

            <span>
              {user.companyName || 'Company Portal'}
              {user.industry ? ` · ${user.industry}` : ''}
            </span>
          </div>

          <h2 className="recruiter-page-title">
            Hiring & Candidate Management
          </h2>

          <p className="recruiter-page-description">
            Publish internships and full-time opportunities. Review
            college-verified applicants ranked by skill match and ATS score.
          </p>
        </div>

        <button
          onClick={() => setShowCreate((v) => !v)}
          className="recruiter-primary-button"
        >
          <Plus size={17} />

          {showCreate ? 'Close Form' : 'Post Internship / Job'}
        </button>
      </div>

      {/* NOTIFICATION */}
      {notice && (
        <div className="recruiter-notice">
          <div className="recruiter-notice-content">
            <CheckCircle2 size={18} />
            <span>{notice}</span>
          </div>

          <button
            onClick={() => setNotice(null)}
            className="recruiter-dismiss-button"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* CREATE JOB FORM */}
      {showCreate && (
        <form
          onSubmit={handleCreateJob}
          className="recruiter-create-card recruiter-animate"
        >
          <div className="recruiter-section-heading">
            <div className="recruiter-section-icon">
              <Plus size={19} />
            </div>

            <div>
              <h3>Create Job / Internship</h3>
              <p>Enter the opportunity details below.</p>
            </div>
          </div>

          <div className="recruiter-form-grid">
            <div className="recruiter-form-field">
              <label>Role Title</label>

              <input
                required
                placeholder="e.g. Cloud Backend Intern"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="recruiter-input"
              />
            </div>

            <div className="recruiter-form-field">
              <label>Company</label>

              <input
                required
                placeholder="Company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="recruiter-input"
              />
            </div>

            <div className="recruiter-form-field">
              <label>Job Type</label>

              <select
                value={jobType}
                onChange={(e) =>
                  setJobType(
                    e.target.value as 'INTERNSHIP' | 'FULL_TIME'
                  )
                }
                className="recruiter-input"
              >
                <option value="INTERNSHIP">Internship</option>
                <option value="FULL_TIME">Full-Time Placement</option>
              </select>
            </div>

            <div className="recruiter-form-field">
              <label>Location</label>

              <input
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="recruiter-input"
              />
            </div>

            <div className="recruiter-form-field">
              <label>Stipend / CTC</label>

              <input
                placeholder="Stipend / CTC"
                value={stipendOrCtc}
                onChange={(e) => setStipendOrCtc(e.target.value)}
                className="recruiter-input"
              />
            </div>

            <div className="recruiter-form-field">
              <label>Minimum CGPA</label>

              <input
                type="number"
                step="0.1"
                placeholder="Minimum CGPA"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
                className="recruiter-input"
              />
            </div>
          </div>

          <div className="recruiter-form-grid recruiter-form-grid-two">
            <div className="recruiter-form-field">
              <label>Required Skills</label>

              <input
                value={requiredSkills}
                onChange={(e) => setRequiredSkills(e.target.value)}
                placeholder="Java, Spring Boot, MySQL"
                className="recruiter-input"
              />

              <small>Separate skills using commas.</small>
            </div>

            <div className="recruiter-form-field">
              <label>Preferred Skills</label>

              <input
                value={preferredSkills}
                onChange={(e) => setPreferredSkills(e.target.value)}
                placeholder="AWS, Docker, Kubernetes"
                className="recruiter-input"
              />

              <small>Additional skills are optional.</small>
            </div>
          </div>

          <div className="recruiter-form-field">
            <label>Eligible Branches</label>

            <input
              value={branches}
              onChange={(e) => setBranches(e.target.value)}
              placeholder="Computer Science, Information Technology"
              className="recruiter-input"
            />

            <small>Separate branches using commas.</small>
          </div>

          <div className="recruiter-form-field">
            <label>Job Description</label>

            <textarea
              required
              rows={4}
              placeholder="Describe role responsibilities, requirements and technology stack..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="recruiter-input recruiter-textarea"
            />
          </div>

          <div className="recruiter-form-actions">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="recruiter-secondary-button"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="recruiter-primary-button"
            >
              <Plus size={16} />
              Publish Role
            </button>
          </div>
        </form>
      )}

      {/* JOBS AND APPLICANTS */}
      {loading ? (
        <div className="recruiter-loading">
          <div className="recruiter-spinner" />
          <span>Loading your job postings...</span>
        </div>
      ) : (
        <div className="recruiter-dashboard-grid">

          {/* JOB LIST */}
          <div className="recruiter-jobs-column">
            <div className="recruiter-column-heading">
              <div>
                <h3>Your Job Postings</h3>
                <p>Manage your active opportunities.</p>
              </div>

              <span className="recruiter-count-badge">
                {jobs.length}
              </span>
            </div>

            {jobs.length === 0 ? (
              <div className="recruiter-empty-card">
                <Building2 size={32} />
                <h4>No job postings yet</h4>
                <p>Create your first internship or job opportunity.</p>

                <button
                  onClick={() => setShowCreate(true)}
                  className="recruiter-primary-button"
                >
                  <Plus size={16} />
                  Create Posting
                </button>
              </div>
            ) : (
              <div className="recruiter-job-list">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    onClick={() => selectJob(job)}
                    className={`recruiter-job-card ${
                      selectedJob?.id === job.id
                        ? 'recruiter-job-card-active'
                        : ''
                    }`}
                  >
                    <div className="recruiter-job-card-top">
                      <div className="recruiter-job-tags">
                        <span className="recruiter-job-type">
                          {job.jobType === 'INTERNSHIP'
                            ? 'Internship'
                            : 'Full-Time'}
                        </span>

                        <span
                          className={`recruiter-job-status ${
                            job.open
                              ? 'recruiter-job-open'
                              : 'recruiter-job-closed'
                          }`}
                        >
                          <span className="recruiter-status-dot" />
                          {job.open ? 'Open' : 'Closed'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleJob(job.id);
                        }}
                        className={`recruiter-toggle-button ${
                          job.open
                            ? 'recruiter-toggle-close'
                            : 'recruiter-toggle-reopen'
                        }`}
                      >
                        {job.open ? 'Close Job' : 'Reopen Job'}
                      </button>
                    </div>

                    <h4 className="recruiter-job-title">
                      {job.title}
                    </h4>

                    <p className="recruiter-job-company">
                      {job.company}
                    </p>

                    <div className="recruiter-job-card-footer">
                      <span>
                        <Users size={15} />
                        {job.applicantCount} Applicants
                      </span>

                      <span>Min CGPA: {job.minCgpa}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RANKED APPLICANTS */}
          <div className="recruiter-applicants-panel">
            {selectedJob ? (
              <div className="recruiter-applicants-content">

                <div className="recruiter-applicants-header">
                  <div>
                    <div className="recruiter-ai-label">
                      <Sparkles size={15} />
                      AI-Ranked Applicants
                    </div>

                    <h3>{selectedJob.title}</h3>
                    <p>{selectedJob.company}</p>
                  </div>

                  <span className="recruiter-candidate-count">
                    {applicants.length} Candidates
                  </span>
                </div>

                {applicants.length === 0 ? (
                  <div className="recruiter-empty-applicants">
                    <div className="recruiter-empty-icon">
                      <Users size={28} />
                    </div>

                    <h4>No applicants yet</h4>

                    <p>
                      Applications will appear here when students apply
                      for this posting.
                    </p>
                  </div>
                ) : (
                  <div className="recruiter-applicant-list">
                    {applicants.map((app) => (
                      <div
                        key={app.id}
                        className="recruiter-applicant-card"
                      >

                        {/* CANDIDATE INFORMATION */}
                        <div className="recruiter-applicant-top">
                          <div className="recruiter-student-info">
                            <div className="recruiter-student-avatar">
                              {app.studentName.charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <div className="recruiter-student-name-row">
                                <h4>{app.studentName}</h4>

                                {app.studentRollNumber && (
                                  <span className="recruiter-roll-number">
                                    {app.studentRollNumber}
                                  </span>
                                )}
                              </div>

                              <p>
                                {app.studentCollegeName || 'Campus'}
                                {' · '}
                                {app.studentDepartment}
                              </p>

                              <span className="recruiter-cgpa">
                                CGPA: {app.studentCgpa}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`recruiter-application-status ${
                              STATUS_STYLES[app.status]
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>

                        {/* ATS AND MATCH SCORES */}
                        <div className="recruiter-score-grid">
                          <div className="recruiter-score-card recruiter-ats-score">
                            <div className="recruiter-score-icon">
                              <FileCheck2 size={17} />
                            </div>

                            <div>
                              <strong>
                                {app.studentAtsScore ?? 0}
                                <small>/100</small>
                              </strong>
                              <span>ATS Score</span>
                            </div>
                          </div>

                          <div className="recruiter-score-card recruiter-match-score">
                            <div className="recruiter-score-icon">
                              <Sparkles size={17} />
                            </div>

                            <div>
                              <strong>
                                {Math.round(app.matchScore)}%
                              </strong>
                              <span>Skill Match</span>
                            </div>
                          </div>
                        </div>

                        {/* COVER NOTE */}
                        {app.coverNote && (
                          <div className="recruiter-cover-note">
                            <span>Candidate's Note</span>
                            <p>"{app.coverNote}"</p>
                          </div>
                        )}

                        {/* MATCHED AND MISSING SKILLS */}
                        <div className="recruiter-skills-section">
                          <div className="recruiter-skills-heading">
                            Skills Assessment
                          </div>

                          <div className="recruiter-skills-list">
                            {app.matchedSkills.map((s) => (
                              <span
                                key={s}
                                className="recruiter-skill-matched"
                              >
                                <CheckCircle2 size={13} />
                                {s}
                              </span>
                            ))}

                            {app.missingSkills.map((s) => (
                              <span
                                key={s}
                                className="recruiter-skill-missing"
                              >
                                <XCircle size={13} />
                                Missing: {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* APPLICATION STATUS ACTIONS */}
                        <div className="recruiter-action-section">
                          <span>Update Application Status</span>

                          <div className="recruiter-status-actions">
                            {(
                              [
                                'SHORTLISTED',
                                'INTERVIEW',
                                'OFFERED',
                                'REJECTED',
                              ] as ApplicationStatus[]
                            ).map((st) => (
                              <button
                                key={st}
                                disabled={app.status === st}
                                onClick={() =>
                                  handleStatusChange(app.id, st)
                                }
                                className={`recruiter-status-button ${
                                  app.status === st
                                    ? 'recruiter-status-button-active'
                                    : ''
                                } ${
                                  st === 'REJECTED'
                                    ? 'recruiter-status-reject'
                                    : ''
                                }`}
                              >
                                {st === 'SHORTLISTED' && (
                                  <CheckCircle2 size={13} />
                                )}

                                {st === 'INTERVIEW' && (
                                  <Users size={13} />
                                )}

                                {st === 'OFFERED' && (
                                  <CheckCircle2 size={13} />
                                )}

                                {st === 'REJECTED' && (
                                  <XCircle size={13} />
                                )}

                                {st}
                              </button>
                            ))}
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="recruiter-select-placeholder">
                <div className="recruiter-placeholder-icon">
                  <Users size={30} />
                </div>

                <h3>Select a Job Posting</h3>

                <p>
                  Choose one of your job postings to review and manage
                  ranked student applications.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}