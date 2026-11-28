export type Role =
  | 'ROLE_STUDENT'
  | 'ROLE_RECRUITER'
  | 'ROLE_ADMIN';

export interface UserSummary {
  id: number;
  fullName: string;
  email: string;
  role: Role;

  collegeName?: string;
  rollNumber?: string;
  department?: string;
  cgpa?: number;
  graduationYear?: number;

  companyName?: string;
  industry?: string;
  companyLocation?: string;
}

export interface AuthResponse {
  token: string;
  user: UserSummary;
}

export interface AtsReport {
  overallScore: number;
  keywordScore: number;
  formattingScore: number;
  impactScore: number;
  completenessScore: number;
  suggestions: string[];
}

export interface StudentProfile {
  userId: number;
  fullName: string;
  email: string;

  collegeName?: string;
  rollNumber?: string;

  department: string;
  cgpa: number;
  graduationYear: number;

  headline: string;
  targetRole: string;

  resumeFileName?: string;
  resumeText?: string;

  skills: string[];

  githubUrl?: string;
  linkedinUrl?: string;

  readinessScore: number;
  atsScore: number;

  atsReport: AtsReport;

  updatedAt: string;
}

export type JobType =
  | 'INTERNSHIP'
  | 'FULL_TIME';

export interface JobView {
  id: number;

  title: string;
  company: string;
  location: string;

  jobType: JobType;

  stipendOrCtc: string;

  minCgpa: number;

  eligibleBranches: string[];

  description: string;

  requiredSkills: string[];
  preferredSkills: string[];

  deadline?: string;

  open: boolean;

  recruiterName: string;

  applicantCount: number;

  studentMatchScore?: number | null;

  studentMatchedSkills: string[];
  studentMissingSkills: string[];

  eligibleForStudent: boolean;
  alreadyApplied: boolean;

  createdAt: string;
}

export type ApplicationStatus =
  | 'APPLIED'
  | 'SHORTLISTED'
  | 'INTERVIEW'
  | 'OFFERED'
  | 'REJECTED';

export interface ApplicationView {
  id: number;

  jobId: number;
  jobTitle: string;
  company: string;

  jobType: JobType;

  studentId: number;
  studentName: string;
  studentEmail: string;

  studentCollegeName?: string;
  studentRollNumber?: string;

  studentDepartment: string;
  studentCgpa: number;

  studentAtsScore?: number;

  matchScore: number;

  matchedSkills: string[];
  missingSkills: string[];

  status: ApplicationStatus;

  coverNote?: string;

  appliedAt: string;
}

export interface MatchedSkill {
  name: string;
  proficiency: string;
}

export interface MissingSkill {
  name: string;

  priority:
    | 'HIGH'
    | 'MEDIUM'
    | 'LOW'
    | string;

  reason: string;
}

export interface RoadmapStep {
  week: number;
  focus: string;

  estimatedHours?: string;
  miniProject?: string;

  tasks: string[];
}

export interface YouTubeChannelSuggestion {
  skill: string;
  channelName: string;
  topicFocus: string;
  reason: string;
  searchUrl: string;
}

export interface SkillGapResponse {
  matchPercentage: number;

  summary: string;

  matchedSkills: MatchedSkill[];
  missingSkills: MissingSkill[];

  personalizedRoadmap: RoadmapStep[];

  youtubeRecommendations?: YouTubeChannelSuggestion[];

  targetedInterviewQuestions: string[];
}

export interface SkillGapHistoryView {
  id: number;

  jobId?: number | null;

  targetRole: string;

  matchPercentage: number;

  summary: string;

  providerUsed: string;

  analysis: SkillGapResponse;

  completedTasks: string[];

  createdAt: string;
}

export type DriveStatus =
  | 'UPCOMING'
  | 'ONGOING'
  | 'COMPLETED';

export interface PlacementDrive {
  id: number;

  company: string;
  title: string;

  driveDate?: string;
  venueOrLink?: string;

  minCgpa: number;

  eligibleBranches: string[];

  status: DriveStatus;

  description?: string;
}

export interface SkillDemandStat {
  skill: string;
  demandCount: number;
  studentCount: number;
  gapCount: number;
}

export interface DepartmentStat {
  department: string;

  studentCount: number;

  avgReadiness: number;

  placedFullTimeCount: number;
  internshipCount: number;
}

export interface AdminOverviewResponse {
  collegeName: string;

  totalStudents: number;
  totalRecruiters: number;
  openJobs: number;
  totalApplications: number;

  placedFullTimeCount: number;
  internshipCount: number;

  avgReadinessScore: number;
  avgAtsScore: number;

  skillGapHeatmap: SkillDemandStat[];

  departmentStats: DepartmentStat[];

  drives: PlacementDrive[];
}

export type PlacementStatus =
  | 'PLACED'
  | 'INTERNSHIP'
  | 'IN_PROCESS'
  | 'UNPLACED';

export interface TpoStudentRosterView {
  userId: number;

  fullName: string;
  email: string;

  collegeName: string;
  rollNumber: string;

  department: string;

  cgpa: number;
  graduationYear: number;

  targetRole: string;

  skills: string[];

  readinessScore: number;
  atsScore: number;

  placementStatus: PlacementStatus;

  offerCompany?: string;
  offerRole?: string;

  applicationCount: number;
}

export interface ChatMessageTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiChatResponse {
  reply: string;
  modelUsed: string;
  liveGemini: boolean;
}