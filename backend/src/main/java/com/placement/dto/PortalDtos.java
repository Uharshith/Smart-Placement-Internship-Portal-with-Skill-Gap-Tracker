package com.placement.dto;

import com.placement.entity.Application;
import com.placement.entity.JobPosting;
import com.placement.entity.PlacementDrive;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public class PortalDtos {

    public record AtsReport(
            int overallScore,
            int keywordScore,
            int formattingScore,
            int impactScore,
            int completenessScore,
            List<String> suggestions
    ) {}

    public record JobRequest(
            @NotBlank String title,
            @NotBlank String company,
            String location,
            JobPosting.JobType jobType,
            String stipendOrCtc,
            Double minCgpa,
            Set<String> eligibleBranches,
            @NotBlank String description,
            Set<String> requiredSkills,
            Set<String> preferredSkills,
            LocalDate deadline
    ) {}

    public record JobView(
            Long id,
            String title,
            String company,
            String location,
            JobPosting.JobType jobType,
            String stipendOrCtc,
            double minCgpa,
            Set<String> eligibleBranches,
            String description,
            Set<String> requiredSkills,
            Set<String> preferredSkills,
            LocalDate deadline,
            boolean open,
            String recruiterName,
            long applicantCount,
            Double studentMatchScore,
            Set<String> studentMatchedSkills,
            Set<String> studentMissingSkills,
            boolean eligibleForStudent,
            boolean alreadyApplied,
            Instant createdAt
    ) {}

    public record ProfileUpdateRequest(
            String headline,
            String targetRole,
            String resumeText,
            Set<String> skills,
            String githubUrl,
            String linkedinUrl,
            String department,
            Double cgpa,
            Integer graduationYear
    ) {}

    public record StudentProfileView(
            Long userId,
            String fullName,
            String email,
            String collegeName,
            String rollNumber,
            String department,
            Double cgpa,
            Integer graduationYear,
            String headline,
            String targetRole,
            String resumeFileName,
            String resumeText,
            Set<String> skills,
            String githubUrl,
            String linkedinUrl,
            double readinessScore,
            int atsScore,
            AtsReport atsReport,
            Instant updatedAt
    ) {}

    public record ApplyRequest(
            Long jobId,
            String coverNote
    ) {}

    public record ApplicationView(
            Long id,
            Long jobId,
            String jobTitle,
            String company,
            JobPosting.JobType jobType,
            Long studentId,
            String studentName,
            String studentEmail,
            String studentCollegeName,
            String studentRollNumber,
            String studentDepartment,
            Double studentCgpa,
            Integer studentAtsScore,
            double matchScore,
            Set<String> matchedSkills,
            Set<String> missingSkills,
            Application.Status status,
            String coverNote,
            Instant appliedAt
    ) {}

    public record StatusUpdateRequest(
            Application.Status status
    ) {}

    public record SkillGapAnalyzeRequest(
            Long jobId,
            String targetRole,
            String jobDescription,
            String resumeText,
            String apiKey // optional runtime Gemini API key override
    ) {}

    public record SkillGapHistoryView(
            Long id,
            Long jobId,
            String targetRole,
            double matchPercentage,
            String summary,
            String providerUsed,
            SkillGapResponse analysis,
            Set<String> completedTasks,
            Instant createdAt
    ) {}

    public record TpoRegisterStudentRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String rollNumber,
            @NotBlank String department,
            Double cgpa,
            Integer graduationYear,
            String initialPassword,
            String targetRole
    ) {}

    public record TpoStudentRosterView(
            Long userId,
            String fullName,
            String email,
            String collegeName,
            String rollNumber,
            String department,
            Double cgpa,
            Integer graduationYear,
            String targetRole,
            Set<String> skills,
            double readinessScore,
            int atsScore,
            String placementStatus, // PLACED, INTERNSHIP, IN_PROCESS, UNPLACED
            String offerCompany,
            String offerRole,
            long applicationCount
    ) {}

    public record DriveRequest(
            @NotBlank String company,
            @NotBlank String title,
            LocalDate driveDate,
            String venueOrLink,
            Double minCgpa,
            Set<String> eligibleBranches,
            PlacementDrive.DriveStatus status,
            String description
    ) {}

    public record SkillDemandStat(
            String skill,
            long demandCount,
            long studentCount,
            long gapCount
    ) {}

    public record DepartmentStat(
            String department,
            long studentCount,
            double avgReadiness,
            long placedFullTimeCount,
            long internshipCount
    ) {}

    public record AdminOverviewResponse(
            String collegeName,
            long totalStudents,
            long totalRecruiters,
            long openJobs,
            long totalApplications,
            long placedFullTimeCount,
            long internshipCount,
            double avgReadinessScore,
            double avgAtsScore,
            List<SkillDemandStat> skillGapHeatmap,
            List<DepartmentStat> departmentStats,
            List<PlacementDrive> drives
    ) {}

    public record ChatMessageTurn(
            String role, // "user" or "assistant"
            String content
    ) {}

    public record AiChatRequest(
            @NotBlank String message,
            List<ChatMessageTurn> history,
            String apiKey // optional runtime Gemini API key override
    ) {}

    public record AiChatResponse(
            String reply,
            String modelUsed,
            boolean liveGemini
    ) {}
}
