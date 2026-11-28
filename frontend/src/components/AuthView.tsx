import { useState, type FormEvent } from 'react';

import {
  ArrowRight,
  GraduationCap,
  Building2,
  School,
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  BriefcaseBusiness,
  FileCheck2,
  Users,
} from 'lucide-react';

import { api } from '../api';
import { ThemeToggle } from './ThemeToggle';
import type { AuthResponse } from '../types';

interface AuthViewProps {
  onSuccess: (auth: AuthResponse) => void;
}

type UserMode = 'student' | 'company' | 'tpo';

type FormMode = 'login' | 'register';

export function AuthView({ onSuccess }: AuthViewProps) {
  const [userMode, setUserMode] = useState<UserMode>('student');
  const [formMode, setFormMode] = useState<FormMode>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const [collegeName, setCollegeName] = useState('');
  const [designation, setDesignation] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companyLocation, setCompanyLocation] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function changeUserMode(mode: UserMode) {
    setUserMode(mode);
    setFormMode('login');
    setError(null);
    setSuccess(null);
  }

  function changeFormMode(mode: FormMode) {
    setFormMode(mode);
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // LOGIN
      if (formMode === 'login') {
        const response = await api.login(email, password);

        const expectedRole =
          userMode === 'student'
            ? 'ROLE_STUDENT'
            : userMode === 'company'
              ? 'ROLE_RECRUITER'
              : 'ROLE_ADMIN';

        if (response.user.role !== expectedRole) {
          throw new Error(
            'This account does not belong to the selected portal. Please select the correct user type.'
          );
        }

        onSuccess(response);
        return;
      }

      // COMPANY REGISTRATION
      if (userMode === 'company') {
        const response = await api.register({
          fullName,
          email,
          password,
          role: 'ROLE_RECRUITER',
          companyName,
          industry,
          companyWebsite,
          companyLocation,
        });
        onSuccess(response);
        return;
      }

      // TPO REGISTRATION REQUEST
      if (userMode === 'tpo') {
        const result = await api.requestTpoAccess({
          fullName,
          email,
          password,
          collegeName,
          designation,
        });

        setSuccess(
          result.message ||
            'Your College T&P registration request has been submitted for approval.'
        );

        setFormMode('login');
        setPassword('');
        return;
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  const portalTitle =
    userMode === 'student'
      ? 'Student Portal'
      : userMode === 'company'
        ? 'Recruiter Portal'
        : 'College T&P Portal';

  const portalDescription =
    userMode === 'student'
      ? 'Access your profile, placement opportunities and skill development.'
      : userMode === 'company'
        ? 'Connect with students and manage your recruitment activities.'
        : 'Manage student registrations, placement drives and college placement activities.';

  return (
    <div className="auth-view min-h-screen flex flex-col">

      {/* HEADER */}
      <header className="auth-header">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">

          <div className="flex items-center gap-3">
            <div className="auth-logo-mark w-10 h-10 rounded-xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>

            <div>
              <h1 className="text-lg font-extrabold tracking-tight auth-ink">
                Smart Job Portal
              </h1>
              <p className="text-[10px] font-semibold uppercase tracking-wider auth-muted">
                Placement Management Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold auth-muted">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Secure Portal Access
            </div>
            <ThemeToggle />
          </div>

        </div>
      </header>

      {/* MAIN */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-5 md:px-10 py-10 lg:py-14">

        <div className="grid lg:grid-cols-2 gap-12 items-center">

          {/* LEFT INFORMATION SECTION */}
          <section className="auth-hero-section">

            <div className="auth-pill-badge inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-5">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <span className="text-xs font-bold">
                Smart Campus Placement Platform
              </span>
            </div>

            <h2 className="auth-hero-title text-4xl md:text-5xl font-extrabold leading-tight">
              Connecting talent
              <br />
              with opportunities.
            </h2>

            <p className="mt-5 max-w-xl auth-body-text leading-relaxed text-[15px]">
              SkillBridge brings students, college placement teams and
              recruiters together. Manage placements, identify skill gaps
              and discover career opportunities through one intelligent platform.
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mt-9 auth-features-grid">

              <FeatureCard
                icon={<FileCheck2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
                title="Resume Assessment"
                description="Evaluate resumes with instant ATS scoring and actionable improvements."
              />

              <FeatureCard
                icon={<BriefcaseBusiness className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
                title="Skill-Matched Jobs"
                description="Explore internships and full-time roles calibrated to your skill fit."
              />

              <FeatureCard
                icon={<Users className="w-5 h-5 text-violet-600 dark:text-violet-400" />}
                title="Student Management"
                description="Maintain student records and monitor real-time placement progress."
              />

              <FeatureCard
                icon={<School className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
                title="College Placement"
                description="Orchestrate campus drives and streamlined recruitment workflows."
              />

            </div>

          </section>

          {/* RIGHT AUTH SECTION */}
          <section className="w-full max-w-lg mx-auto auth-card-wrapper">

            <div className="auth-card p-6 sm:p-8">

              <div className="mb-6">
                <h2 className="text-2xl font-extrabold auth-ink">
                  Access SkillBridge
                </h2>

                <p className="text-sm auth-muted mt-1.5">
                  Select your portal role to continue.
                </p>
              </div>

              {/* USER TYPE TABS */}
              <div className="grid grid-cols-3 gap-2.5 mb-6 auth-role-tabs">

                <PortalTab
                  active={userMode === 'student'}
                  icon={<GraduationCap className="w-5 h-5" />}
                  label="Student"
                  roleType="student"
                  onClick={() => changeUserMode('student')}
                />

                <PortalTab
                  active={userMode === 'company'}
                  icon={<Building2 className="w-5 h-5" />}
                  label="Company"
                  roleType="company"
                  onClick={() => changeUserMode('company')}
                />

                <PortalTab
                  active={userMode === 'tpo'}
                  icon={<School className="w-5 h-5" />}
                  label="College T&P"
                  roleType="tpo"
                  onClick={() => changeUserMode('tpo')}
                />

              </div>

              {/* PORTAL INFORMATION */}
              <div className="auth-portal-banner p-4 mb-6">

                <h3 className="font-bold text-sm auth-ink">
                  {portalTitle}
                </h3>

                <p className="text-xs auth-muted mt-1 leading-relaxed">
                  {portalDescription}
                </p>

              </div>

              {/* LOGIN / REGISTRATION SWITCH */}
              <div className="auth-segmented grid grid-cols-2 gap-1 p-1 mb-6">

                <button
                  type="button"
                  onClick={() => changeFormMode('login')}
                  className={`py-2.5 rounded-lg text-sm font-bold transition ${
                    formMode === 'login' ? 'auth-segmented-active' : 'auth-muted'
                  }`}
                >
                  Sign In
                </button>

                <button
                  type="button"
                  onClick={() => changeFormMode('register')}
                  disabled={userMode === 'student'}
                  title={
                    userMode === 'student'
                      ? 'Student accounts are created by college T&P officers.'
                      : ''
                  }
                  className={`py-2.5 rounded-lg text-sm font-bold transition ${
                    formMode === 'register' ? 'auth-segmented-active' : 'auth-muted'
                  } ${
                    userMode === 'student'
                      ? 'opacity-40 cursor-not-allowed'
                      : ''
                  }`}
                >
                  Register
                </button>

              </div>

              {/* STUDENT NOTICE */}
              {userMode === 'student' && formMode === 'login' && (
                <Notice>
                  Student accounts are created by your college placement
                  department. Sign in using the credentials provided by
                  your institution.
                </Notice>
              )}

              {/* TPO NOTICE */}
              {userMode === 'tpo' && formMode === 'login' && (
                <Notice>
                  Only authorized College T&P officers can access the
                  administration dashboard. Use your registered college
                  account.
                </Notice>
              )}

              {/* TPO REGISTRATION NOTICE */}
              {userMode === 'tpo' && formMode === 'register' && (
                <Notice>
                  College T&P registration requires institutional
                  verification. Your account will not receive administrator
                  access until it is approved.
                </Notice>
              )}

              {/* ERROR */}
              {error && (
                <div
                  role="alert"
                  className="auth-alert-error mb-5 p-3.5 rounded-xl text-sm font-medium"
                >
                  {error}
                </div>
              )}

              {/* SUCCESS */}
              {success && (
                <div
                  role="status"
                  className="auth-alert-success mb-5 p-3.5 rounded-xl text-sm font-medium"
                >
                  {success}
                </div>
              )}

              {/* FORM */}
              <form onSubmit={handleSubmit} className="space-y-4">

                {/* REGISTRATION FIELDS */}
                {formMode === 'register' && (
                  <>

                    <FormField label="Full Name">
                      <input
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        autoComplete="name"
                        className="auth-input"
                      />
                    </FormField>

                    {userMode === 'company' && (
                      <>
                        <FormField label="Company Name">
                          <input
                            required
                            value={companyName}
                            onChange={(e) => setCompanyName(e.target.value)}
                            placeholder="Enter company name"
                            className="auth-input"
                          />
                        </FormField>

                        <FormField label="Industry">
                          <input
                            value={industry}
                            onChange={(e) => setIndustry(e.target.value)}
                            placeholder="Information Technology"
                            className="auth-input"
                          />
                        </FormField>

                        <FormField label="Company Location">
                          <input
                            value={companyLocation}
                            onChange={(e) => setCompanyLocation(e.target.value)}
                            placeholder="Hyderabad"
                            className="auth-input"
                          />
                        </FormField>

                        <FormField label="Company Website">
                          <input
                            type="url"
                            value={companyWebsite}
                            onChange={(e) => setCompanyWebsite(e.target.value)}
                            placeholder="https://company.com"
                            className="auth-input"
                          />
                        </FormField>
                      </>
                    )}

                    {userMode === 'tpo' && (
                      <>
                        <FormField label="College / Institution Name">
                          <input
                            required
                            value={collegeName}
                            onChange={(e) => setCollegeName(e.target.value)}
                            placeholder="Enter your institution name"
                            className="auth-input"
                          />
                        </FormField>

                        <FormField label="Designation">
                          <input
                            required
                            value={designation}
                            onChange={(e) => setDesignation(e.target.value)}
                            placeholder="Training and Placement Officer"
                            className="auth-input"
                          />
                        </FormField>
                      </>
                    )}

                  </>
                )}

                {/* EMAIL */}
                <FormField label="Official Email Address">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.edu"
                    autoComplete="email"
                    className="auth-input"
                  />
                </FormField>

                {/* PASSWORD */}
                <FormField label="Password">

                  <div className="relative">

                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete={
                        formMode === 'login'
                          ? 'current-password'
                          : 'new-password'
                      }
                      className="auth-input pr-11"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 auth-muted hover:opacity-80"
                    >
                      {showPassword
                        ? <EyeOff className="w-5 h-5" />
                        : <Eye className="w-5 h-5" />
                      }
                    </button>

                  </div>

                </FormField>

                {/* SUBMIT */}
                <button
                  type="submit"
                  disabled={loading}
                  className="auth-submit-btn w-full flex items-center justify-center gap-2 py-3.5 px-4 text-white text-sm font-bold"
                >
                  {loading
                    ? 'Please wait...'
                    : formMode === 'login'
                      ? 'Sign In'
                      : userMode === 'tpo'
                        ? 'Submit Registration Request'
                        : 'Create Recruiter Account'
                  }

                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>

              </form>

              <div className="flex items-center justify-center gap-2 mt-6 pt-5 border-t auth-divider">
                <LockKeyhole className="w-3.5 h-3.5 auth-muted" />
                <span className="text-xs auth-muted">
                  Secure account authentication
                </span>
              </div>

            </div>

          </section>

        </div>

      </main>

      {/* FOOTER */}
      <footer className="auth-footer">
        <div className="max-w-7xl mx-auto px-6 py-5 text-center text-xs auth-muted">
          © {new Date().getFullYear()} SkillBridge AI. Smart Placement Management Platform.
        </div>
      </footer>

    </div>
  );
}


// ==========================================
// REUSABLE COMPONENTS
// ==========================================

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-bold uppercase tracking-wide auth-label mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function PortalTab({
  active,
  icon,
  label,
  roleType,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  roleType: UserMode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`auth-role-tab auth-role-tab--${roleType} flex flex-col items-center justify-center gap-2 p-3 text-xs font-bold transition ${
        active ? 'auth-role-tab--active' : ''
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-notice p-3.5 mb-5 text-xs leading-relaxed">
      {children}
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="auth-feature-card p-5">
      <div className="auth-feature-icon w-10 h-10 flex items-center justify-center mb-4">
        {icon}
      </div>

      <h3 className="font-bold text-[15px] auth-ink mb-1">
        {title}
      </h3>

      <p className="text-sm leading-relaxed auth-muted">
        {description}
      </p>
    </div>
  );
}
