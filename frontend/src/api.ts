import type {
  AdminOverviewResponse,
  AiChatResponse,
  ApplicationStatus,
  ApplicationView,
  AuthResponse,
  ChatMessageTurn,
  JobView,
  PlacementDrive,
  Role,
  SkillGapHistoryView,
  StudentProfile,
  TpoStudentRosterView,
  UserSummary,
} from './types';

const API_BASE = '/api';

export function getStoredToken(): string | null {
  return localStorage.getItem('skillbridge_token');
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem('skillbridge_token', token);
  } else {
    localStorage.removeItem('skillbridge_token');
  }
}

export function getStoredGeminiKey(): string {
  return sessionStorage.getItem('sb_gemini_key') || '';
}

export function setStoredGeminiKey(key: string) {
  if (key.trim()) {
    sessionStorage.setItem('sb_gemini_key', key.trim());
  } else {
    sessionStorage.removeItem('sb_gemini_key');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.error) message = err.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () =>
    request<{ status: string; geminiConfigured: boolean; geminiModel: string }>('/health'),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: Role;
    collegeName?: string;
    department?: string;
    companyName?: string;
    industry?: string;
    companyWebsite?: string;
    companyLocation?: string;
  }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<UserSummary>('/auth/me'),

  listJobs: () => request<JobView[]>('/jobs'),
  listDrives: () => request<PlacementDrive[]>('/drives'),

  // Student
  getStudentProfile: () => request<StudentProfile>('/student/profile'),
  updateStudentProfile: (payload: Partial<StudentProfile>) =>
    request<StudentProfile>('/student/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  uploadResumePdf: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<StudentProfile>('/student/resume', {
      method: 'POST',
      body: form,
    });
  },
  getMyApplications: () => request<ApplicationView[]>('/student/applications'),
  applyToJob: (jobId: number, coverNote: string) =>
    request<ApplicationView>('/student/applications', {
      method: 'POST',
      body: JSON.stringify({ jobId, coverNote }),
    }),

  // Skill-Gap AI (Gemini)
  analyzeSkillGap: (payload: {
    jobId?: number | null;
    targetRole?: string;
    jobDescription?: string;
    resumeText?: string;
  }) =>
    request<SkillGapHistoryView>('/skill-gap/analyze', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        apiKey: getStoredGeminiKey() || undefined,
      }),
    }),
  getSkillGapHistory: () => request<SkillGapHistoryView[]>('/skill-gap/history'),
  toggleRoadmapTask: (analysisId: number, taskKey: string) =>
    request<SkillGapHistoryView>(`/skill-gap/${analysisId}/tasks/${encodeURIComponent(taskKey)}/toggle`, {
      method: 'POST',
    }),

  // Spring AI Doubt Chatbot (Gemini)
  askAiChat: (message: string, history: ChatMessageTurn[]) =>
    request<AiChatResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        history,
        apiKey: getStoredGeminiKey() || undefined,
      }),
    }),

    requestTpoAccess: (payload: {
    fullName: string;
    email: string;
    password: string;
    collegeName: string;
    designation: string;
}) =>
    request<{ message: string }>('/auth/tpo/register-request', {
        method: 'POST',
        body: JSON.stringify(payload),
    }),
  // Recruiter / Company
  getRecruiterJobs: () => request<JobView[]>('/recruiter/jobs'),
  createJob: (payload: {
    title: string;
    company: string;
    location: string;
    jobType: 'INTERNSHIP' | 'FULL_TIME';
    stipendOrCtc: string;
    minCgpa: number;
    eligibleBranches: string[];
    description: string;
    requiredSkills: string[];
    preferredSkills: string[];
    deadline?: string;
  }) =>
    request<JobView>('/recruiter/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleJobOpen: (jobId: number) =>
    request<JobView>(`/recruiter/jobs/${jobId}/toggle`, { method: 'PATCH' }),
  getJobApplicants: (jobId: number) =>
    request<ApplicationView[]>(`/recruiter/jobs/${jobId}/applicants`),
  updateApplicationStatus: (applicationId: number, status: ApplicationStatus) =>
    request<ApplicationView>(`/recruiter/applications/${applicationId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // College T&P Admin
  getAdminOverview: () => request<AdminOverviewResponse>('/admin/overview'),
  getAdminStudents: () => request<TpoStudentRosterView[]>('/admin/students'),
  registerStudentByTpo: (payload: {
    fullName: string;
    email: string;
    rollNumber: string;
    department: string;
    cgpa: number;
    graduationYear: number;
    initialPassword?: string;
    targetRole?: string;
  }) =>
    request<TpoStudentRosterView>('/admin/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createDrive: (payload: {
    company: string;
    title: string;
    driveDate?: string;
    venueOrLink?: string;
    minCgpa: number;
    eligibleBranches: string[];
    status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
    description?: string;
  }) =>
    request<PlacementDrive>('/admin/drives', {
      method: 'POST',
      body: JSON.stringify({ ...payload }),
    }),
  updateDriveStatus: (driveId: number, status: 'UPCOMING' | 'ONGOING' | 'COMPLETED') =>
    request<PlacementDrive>(`/admin/drives/${driveId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
