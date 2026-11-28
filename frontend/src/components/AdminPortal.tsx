import { useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  BarChart3,
  Briefcase,
  Calendar,
  FileCheck2,
  GraduationCap,
  Plus,
  School,
  Search,
  UserPlus,
} from 'lucide-react';

import { api } from '../api';
import type {
  AdminOverviewResponse,
  PlacementDrive,
  TpoStudentRosterView,
} from '../types';

export function AdminPortal() {
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [students, setStudents] = useState<TpoStudentRosterView[]>([]);
  const [branchFilter, setBranchFilter] = useState('ALL');

  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'PLACED' | 'INTERNSHIP' | 'IN_PROCESS' | 'UNPLACED'
  >('ALL');

  const [minCgpaFilter, setMinCgpaFilter] = useState('0');
  const [searchQuery, setSearchQuery] = useState('');

  const [showStudentForm, setShowStudentForm] = useState(false);
  const [showDriveForm, setShowDriveForm] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Register student state
  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sRoll, setSRoll] = useState('');
  const [sDept, setSDept] = useState('Computer Science');
  const [sCgpa, setSCgpa] = useState('8.2');
  const [sGradYear, setSGradYear] = useState('2027');
  const [sPassword, setSPassword] = useState('student123');
  const [sTargetRole, setSTargetRole] = useState('Software Engineer');

  // Placement drive state
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [driveDate, setDriveDate] = useState('');
  const [venueOrLink, setVenueOrLink] = useState('');
  const [minCgpa, setMinCgpa] = useState('7.0');
  const [description, setDescription] = useState('');

  async function loadAll() {
    const [ov, st] = await Promise.all([
      api.getAdminOverview(),
      api.getAdminStudents(),
    ]);

    setOverview(ov);
    setStudents(st);
  }

  useEffect(() => {
    loadAll().catch((e) => setError(e.message));
  }, []);

  async function handleRegisterStudent(e: FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const created = await api.registerStudentByTpo({
        fullName: sName,
        email: sEmail,
        rollNumber: sRoll,
        department: sDept,
        cgpa: Number(sCgpa) || 7.5,
        graduationYear: Number(sGradYear) || 2027,
        initialPassword: sPassword || 'student123',
        targetRole: sTargetRole,
      });

      setNotice(
        `Registered ${created.fullName} (${created.rollNumber})! They can now sign in with ${created.email}.`
      );

      setSName('');
      setSEmail('');
      setSRoll('');
      setShowStudentForm(false);

      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to register student'
      );
    }
  }

  async function handleCreateDrive(e: FormEvent) {
    e.preventDefault();

    await api.createDrive({
      company,
      title,
      driveDate: driveDate || undefined,
      venueOrLink,
      minCgpa: Number(minCgpa) || 7.0,
      eligibleBranches: [
        'Computer Science',
        'Information Tech',
        'AI & Data Science',
      ],
      status: 'UPCOMING',
      description,
    });

    setCompany('');
    setTitle('');
    setVenueOrLink('');
    setDescription('');

    setShowDriveForm(false);
    setNotice('Campus placement drive created!');

    await loadAll();
  }

  async function cycleDriveStatus(drive: PlacementDrive) {
    const next: Record<
      PlacementDrive['status'],
      PlacementDrive['status']
    > = {
      UPCOMING: 'ONGOING',
      ONGOING: 'COMPLETED',
      COMPLETED: 'UPCOMING',
    };

    await api.updateDriveStatus(drive.id, next[drive.status]);
    await loadAll();
  }

  if (!overview) {
    return (
      <div className="theme-admin min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <div className="loading-spinner" />
          <span className="text-sm font-medium">
            Loading College T&amp;P Dashboard...
          </span>
        </div>
      </div>
    );
  }

  const branches = [
    'ALL',
    ...Array.from(
      new Set(students.map((s) => s.department).filter(Boolean))
    ),
  ];

  const minCgpaNum = Number(minCgpaFilter) || 0;

  const filteredStudents = students.filter((s) => {
    if (branchFilter !== 'ALL' && s.department !== branchFilter) {
      return false;
    }

    if (
      statusFilter !== 'ALL' &&
      s.placementStatus !== statusFilter
    ) {
      return false;
    }

    if ((s.cgpa || 0) < minCgpaNum) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();

      return (
        s.fullName.toLowerCase().includes(q) ||
        (s.rollNumber || '').toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.skills.some((sk) => sk.toLowerCase().includes(q))
      );
    }

    return true;
  });

  const STATUS_BADGE: Record<
    TpoStudentRosterView['placementStatus'],
    string
  > = {
    PLACED: 'admin-status-placed',
    INTERNSHIP: 'admin-status-internship',
    IN_PROCESS: 'admin-status-progress',
    UNPLACED: 'admin-status-unplaced',
  };

  return (
    <div className="theme-admin admin-portal min-h-screen p-4 md:p-7 space-y-7 animate-fade-up">

      {/* =====================================
          HEADER
      ===================================== */}

      <section className="admin-header flex flex-wrap items-center justify-between gap-5">

        <div>
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 mb-2">
            <School className="w-4 h-4" />
            {overview.collegeName} · Training &amp; Placement Cell
          </div>

          <h2 className="text-2xl md:text-3xl font-bold text-slate-900">
            College T&amp;P Command Center
          </h2>

          <p className="text-sm text-slate-500 mt-2 max-w-2xl">
            Register verified college students, track full-time placements
            and internships, and monitor student readiness.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            onClick={() => setShowStudentForm((v) => !v)}
            className="admin-primary-button"
          >
            <UserPlus className="w-4 h-4" />
            {showStudentForm ? 'Close Form' : 'Register Student'}
          </button>

          <button
            onClick={() => setShowDriveForm((v) => !v)}
            className="admin-secondary-button"
          >
            <Plus className="w-4 h-4" />
            Schedule Drive
          </button>

        </div>
      </section>

      {/* =====================================
          NOTIFICATIONS
      ===================================== */}

      {notice && (
        <div className="admin-notice admin-notice-success">
          <span>{notice}</span>

          <button
            onClick={() => setNotice(null)}
            className="text-xs font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="admin-notice admin-notice-error">
          <span>{error}</span>

          <button
            onClick={() => setError(null)}
            className="text-xs font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* =====================================
          KPI STATISTICS
      ===================================== */}

      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 stagger-children">

        {[
          {
            label: 'Registered Students',
            value: overview.totalStudents,
            icon: GraduationCap,
            color: 'admin-kpi-blue',
          },
          {
            label: 'Placed (Full-Time)',
            value: overview.placedFullTimeCount,
            icon: Award,
            color: 'admin-kpi-green',
          },
          {
            label: 'Got Internships',
            value: overview.internshipCount,
            icon: Briefcase,
            color: 'admin-kpi-cyan',
          },
          {
            label: 'Avg Resume ATS',
            value: `${Math.round(overview.avgAtsScore)}/100`,
            icon: FileCheck2,
            color: 'admin-kpi-purple',
          },
          {
            label: 'Avg Readiness',
            value: `${overview.avgReadinessScore}%`,
            icon: BarChart3,
            color: 'admin-kpi-green',
          },
          {
            label: 'Open Company Roles',
            value: overview.openJobs,
            icon: Calendar,
            color: 'admin-kpi-orange',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;

          return (
            <div key={kpi.label} className="admin-kpi-card">

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  {kpi.label}
                </span>

                <div className={`admin-kpi-icon ${kpi.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className={`text-2xl font-extrabold mt-4 ${kpi.color}`}>
                {kpi.value}
              </div>

            </div>
          );
        })}

      </section>

      {/* =====================================
          REGISTER STUDENT FORM
      ===================================== */}

      {showStudentForm && (
        <form
          onSubmit={handleRegisterStudent}
          className="admin-panel space-y-5 animate-fade-up"
        >

          <div>
            <h3 className="text-xl font-bold text-slate-900">
              Register Student
            </h3>

            <p className="text-sm text-slate-500 mt-1">
              Register a verified student from {overview.collegeName}.
              Registered students can access jobs, ATS scoring and Gemini AI.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">

            <input
              required
              placeholder="Student Full Name"
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              className="admin-input"
            />

            <input
              required
              type="email"
              placeholder="College Email"
              value={sEmail}
              onChange={(e) => setSEmail(e.target.value)}
              className="admin-input"
            />

            <input
              required
              placeholder="Roll Number (e.g. 1RV23CS101)"
              value={sRoll}
              onChange={(e) => setSRoll(e.target.value)}
              className="admin-input"
            />

            <input
              required
              placeholder="Department (e.g. Computer Science)"
              value={sDept}
              onChange={(e) => setSDept(e.target.value)}
              className="admin-input"
            />

            <input
              type="number"
              step="0.01"
              placeholder="CGPA"
              value={sCgpa}
              onChange={(e) => setSCgpa(e.target.value)}
              className="admin-input"
            />

            <input
              type="number"
              placeholder="Graduation Year"
              value={sGradYear}
              onChange={(e) => setSGradYear(e.target.value)}
              className="admin-input"
            />

            <input
              placeholder="Target Role"
              value={sTargetRole}
              onChange={(e) => setSTargetRole(e.target.value)}
              className="admin-input"
            />

            <input
              placeholder="Initial Password"
              value={sPassword}
              onChange={(e) => setSPassword(e.target.value)}
              className="admin-input"
            />

          </div>

          <button type="submit" className="admin-primary-button">
            <UserPlus className="w-4 h-4" />
            Enroll Student into Portal
          </button>

        </form>
      )}

      {/* =====================================
          CREATE PLACEMENT DRIVE
      ===================================== */}

      {showDriveForm && (
        <form
          onSubmit={handleCreateDrive}
          className="admin-panel space-y-5 animate-fade-up"
        >

          <div>
            <h3 className="text-xl font-bold text-slate-900">
              New Campus Placement Drive
            </h3>

            <p className="text-sm text-slate-500 mt-1">
              Add a company placement drive for eligible students.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">

            <input
              required
              placeholder="Company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="admin-input"
            />

            <input
              required
              placeholder="Drive Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="admin-input"
            />

            <input
              type="date"
              value={driveDate}
              onChange={(e) => setDriveDate(e.target.value)}
              className="admin-input"
            />

            <input
              placeholder="Venue or Online Link"
              value={venueOrLink}
              onChange={(e) => setVenueOrLink(e.target.value)}
              className="admin-input"
            />

            <input
              type="number"
              step="0.1"
              placeholder="Minimum CGPA"
              value={minCgpa}
              onChange={(e) => setMinCgpa(e.target.value)}
              className="admin-input"
            />

          </div>

          <textarea
            rows={3}
            placeholder="Drive notes and interview rounds..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="admin-input"
          />

          <button
            type="submit"
            className="admin-primary-button"
          >
            <Plus className="w-4 h-4" />
            Create Placement Drive
          </button>

        </form>
      )}

      {/* =====================================
          STUDENT FILTER AND TRACKER
      ===================================== */}

      <section className="admin-panel space-y-5">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>
            <h3 className="text-xl font-bold text-slate-900">
              College Student Filter &amp; Placement Tracker
            </h3>

            <p className="text-sm text-slate-500 mt-1">
              Filter students by placement status, internship offers,
              department, CGPA or skills.
            </p>
          </div>

          <span className="admin-result-count">
            Showing {filteredStudents.length} of {students.length} students
          </span>

        </div>

        {/* FILTER BAR */}

        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">

          <div className="relative">

            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, roll no, skill..."
              className="admin-input pl-10"
            />

          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as typeof statusFilter)
            }
            className="admin-input"
          >
            <option value="ALL">All Outcomes</option>
            <option value="PLACED">Placed (Full-Time Offer)</option>
            <option value="INTERNSHIP">Got Internship Offer</option>
            <option value="IN_PROCESS">In Shortlist / Interview</option>
            <option value="UNPLACED">Not Yet Placed</option>
          </select>

          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="admin-input"
          >
            {branches.map((b) => (
              <option key={b} value={b}>
                {b === 'ALL' ? 'All Departments' : b}
              </option>
            ))}
          </select>

          <select
            value={minCgpaFilter}
            onChange={(e) => setMinCgpaFilter(e.target.value)}
            className="admin-input"
          >
            <option value="0">Any CGPA</option>
            <option value="7.0">CGPA ≥ 7.0</option>
            <option value="7.5">CGPA ≥ 7.5</option>
            <option value="8.0">CGPA ≥ 8.0</option>
            <option value="8.5">CGPA ≥ 8.5</option>
          </select>

        </div>

        {/* STUDENT TABLE */}

        <div className="admin-table-wrapper">

          <table className="w-full text-left text-sm">

            <thead>
              <tr>
                <th>Student &amp; Roll No</th>
                <th>Department</th>
                <th>CGPA</th>
                <th>ATS Score</th>
                <th>Status &amp; Offer</th>
                <th>Top Skills</th>
                <th className="text-right">Readiness</th>
              </tr>
            </thead>

            <tbody>

              {filteredStudents.map((s) => (
                <tr key={s.userId}>

                  <td>
                    <div className="font-semibold text-slate-900">
                      {s.fullName}
                    </div>

                    <div className="text-xs text-slate-500 font-mono mt-1">
                      {s.rollNumber || s.email}
                    </div>
                  </td>

                  <td className="text-slate-600 text-xs">
                    {s.department}
                  </td>

                  <td className="font-semibold text-slate-800">
                    {s.cgpa}
                  </td>

                  <td>
                    <span className="font-bold text-blue-600">
                      {s.atsScore}/100
                    </span>
                  </td>

                  <td>

                    <span className={`admin-status-badge ${STATUS_BADGE[s.placementStatus]}`}>
                      {s.placementStatus}
                    </span>

                    {s.offerCompany && (
                      <div className="text-xs text-slate-500 mt-2">
                        {s.offerCompany} · {s.offerRole}
                      </div>
                    )}

                  </td>

                  <td>
                    <div className="flex flex-wrap gap-1.5">

                      {s.skills.slice(0, 3).map((sk) => (
                        <span key={sk} className="admin-skill-tag">
                          {sk}
                        </span>
                      ))}

                    </div>
                  </td>

                  <td className="text-right">
                    <span className="font-bold text-emerald-600">
                      {Math.round(s.readinessScore)}%
                    </span>
                  </td>

                </tr>
              ))}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-10">
                    <div className="text-slate-500 font-medium">
                      No students found.
                    </div>

                    <p className="text-xs text-slate-400 mt-1">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>

      </section>

      {/* =====================================
          HEATMAP AND DEPARTMENT BREAKDOWN
      ===================================== */}

      <section className="grid lg:grid-cols-12 gap-6">

        {/* SKILL GAP HEATMAP */}

        <div className="lg:col-span-7 admin-panel space-y-5">

          <div>
            <h3 className="text-xl font-bold text-slate-900">
              Campus Skill-Gap Heatmap
            </h3>

            <p className="text-sm text-slate-500 mt-1">
              Skills demanded by open company jobs versus students
              currently ready.
            </p>
          </div>

          <div className="space-y-5">

            {overview.skillGapHeatmap.map((item) => {

              const total = Math.max(1, overview.totalStudents);

              const coveragePct = Math.round(
                (item.studentCount / total) * 100
              );

              return (
                <div key={item.skill} className="space-y-2">

                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">

                    <span className="font-semibold text-slate-800">
                      {item.skill}
                    </span>

                    <span className="text-xs text-slate-500">
                      {item.studentCount}/{overview.totalStudents} ready
                      <span className="mx-1.5">·</span>
                      <span className="text-amber-600 font-semibold">
                        {item.gapCount} need training
                      </span>
                    </span>

                  </div>

                  <div className="admin-progress-track">

                    <div
                      className="admin-progress-fill"
                      style={{ width: `${coveragePct}%` }}
                    />

                  </div>

                </div>
              );
            })}

          </div>

        </div>

        {/* RIGHT SIDE */}

        <div className="lg:col-span-5 space-y-6">

          {/* DEPARTMENT BREAKDOWN */}

          <div className="admin-panel space-y-4">

            <h3 className="text-xl font-bold text-slate-900">
              Department Placement Breakdown
            </h3>

            {overview.departmentStats.map((d) => (

              <div
                key={d.department}
                className="admin-department-card"
              >

                <div>

                  <div className="text-sm font-semibold text-slate-900">
                    {d.department}
                  </div>

                  <div className="text-xs text-slate-500 mt-1">
                    {d.studentCount} students · {d.placedFullTimeCount} placed
                    · {d.internshipCount} interns
                  </div>

                </div>

                <div className="text-lg font-bold text-blue-600">
                  {d.avgReadiness}%
                </div>

              </div>

            ))}

          </div>

          {/* PLACEMENT DRIVES */}

          <div className="admin-panel space-y-4">

            <h3 className="text-xl font-bold text-slate-900">
              Campus Placement Drives
            </h3>

            {overview.drives.map((drive) => (

              <div
                key={drive.id}
                className="admin-drive-card"
              >

                <div className="flex items-center justify-between gap-3">

                  <span className="text-sm font-semibold text-slate-900">
                    {drive.title}
                  </span>

                  <button
                    onClick={() => cycleDriveStatus(drive)}
                    className={`admin-drive-status admin-drive-${drive.status.toLowerCase()}`}
                  >
                    {drive.status}
                  </button>

                </div>

                <div className="text-xs text-slate-500 mt-2">
                  {drive.company} · {drive.driveDate || 'TBD'} · Min CGPA {drive.minCgpa}
                </div>

              </div>

            ))}

            {overview.drives.length === 0 && (
              <p className="text-sm text-slate-500">
                No placement drives available.
              </p>
            )}

          </div>

        </div>

      </section>

    </div>
  );
}