package com.placement.controller;

import com.placement.dto.PortalDtos.*;
import com.placement.entity.*;
import com.placement.repository.*;
import com.placement.service.AtsScoringService;
import com.placement.service.ResumeParserService;
import com.placement.service.SkillMatchingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/student")
@RequiredArgsConstructor
public class StudentController {

    private final StudentProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final JobPostingRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final ResumeParserService resumeParserService;
    private final SkillMatchingService matchingService;
    private final AtsScoringService atsScoringService;

    @GetMapping("/profile")
    public StudentProfileView getProfile(@AuthenticationPrincipal User user) {
        StudentProfile profile = getOrCreateProfile(user);
        return toProfileView(user, profile);
    }

    @PutMapping("/profile")
    public StudentProfileView updateProfile(
            @AuthenticationPrincipal User user,
            @RequestBody ProfileUpdateRequest req
    ) {
        if (req.department() != null && !req.department().isBlank()) {
            user.setDepartment(req.department().trim());
        }
        if (req.cgpa() != null) {
            user.setCgpa(req.cgpa());
        }
        if (req.graduationYear() != null) {
            user.setGraduationYear(req.graduationYear());
        }
        user = userRepository.save(user);

        StudentProfile profile = getOrCreateProfile(user);
        if (req.headline() != null) profile.setHeadline(req.headline());
        if (req.targetRole() != null) profile.setTargetRole(req.targetRole());
        if (req.githubUrl() != null) profile.setGithubUrl(req.githubUrl());
        if (req.linkedinUrl() != null) profile.setLinkedinUrl(req.linkedinUrl());
        if (req.resumeText() != null) profile.setResumeText(req.resumeText());

        if (req.skills() != null) {
            profile.setSkills(new LinkedHashSet<>(req.skills()));
        } else if (req.resumeText() != null) {
            Set<String> extracted = resumeParserService.extractKnownSkills(req.resumeText());
            profile.getSkills().addAll(extracted);
        }

        refreshScores(user, profile);
        profile = profileRepository.save(profile);
        return toProfileView(user, profile);
    }

    @PostMapping("/resume")
    public StudentProfileView uploadResume(
            @AuthenticationPrincipal User user,
            @RequestParam("file") MultipartFile file
    ) {
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Uploaded file is empty");
        }
        try {
            String extractedText = resumeParserService.extractTextFromPdf(file);
            if (extractedText.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not extract text from PDF");
            }
            StudentProfile profile = getOrCreateProfile(user);
            profile.setResumeFileName(file.getOriginalFilename());
            profile.setResumeText(extractedText);

            Set<String> extractedSkills = resumeParserService.extractKnownSkills(extractedText);
            if (!extractedSkills.isEmpty()) {
                Set<String> merged = new LinkedHashSet<>(profile.getSkills());
                merged.addAll(extractedSkills);
                profile.setSkills(merged);
            }
            refreshScores(user, profile);
            profile = profileRepository.save(profile);
            return toProfileView(user, profile);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid PDF file: " + ex.getMessage());
        }
    }

    @GetMapping("/applications")
    public List<ApplicationView> myApplications(@AuthenticationPrincipal User user) {
        return applicationRepository.findByStudentOrderByAppliedAtDesc(user)
                .stream()
                .map(app -> toApplicationView(app, profileRepository.findByUser(app.getStudent()).orElse(null)))
                .toList();
    }

    @PostMapping("/applications")
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationView apply(
            @AuthenticationPrincipal User user,
            @RequestBody ApplyRequest req
    ) {
        JobPosting job = jobRepository.findById(req.jobId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));

        if (!job.isOpen()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Job is no longer accepting applications");
        }
        if (applicationRepository.findByJobAndStudent(job, user).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied to this role");
        }

        StudentProfile profile = getOrCreateProfile(user);
        SkillMatchingService.MatchResult match = matchingService.evaluate(profile, job);

        Application saved = applicationRepository.save(Application.builder()
                .job(job)
                .student(user)
                .matchScore(match.score())
                .matchedSkills(new LinkedHashSet<>(match.matchedSkills()))
                .missingSkills(new LinkedHashSet<>(match.missingSkills()))
                .status(Application.Status.APPLIED)
                .coverNote(req.coverNote())
                .build());

        return toApplicationView(saved, profile);
    }

    private StudentProfile getOrCreateProfile(User user) {
        return profileRepository.findByUser(user)
                .orElseGet(() -> {
                    StudentProfile fresh = StudentProfile.builder()
                            .user(user)
                            .headline("Campus Candidate")
                            .targetRole("Software Engineer")
                            .skills(new LinkedHashSet<>())
                            .readinessScore(40.0)
                            .build();
                    refreshScores(user, fresh);
                    return profileRepository.save(fresh);
                });
    }

    private void refreshScores(User user, StudentProfile profile) {
        AtsReport ats = atsScoringService.evaluate(user, profile);
        profile.setAtsScore(ats.overallScore());
        profile.setAtsBreakdownJson(atsScoringService.toJson(ats));

        int skillCount = profile.getSkills() != null ? profile.getSkills().size() : 0;
        boolean hasResume = profile.getResumeText() != null && profile.getResumeText().length() > 60;
        double readiness = Math.min(95.0, 28.0 + skillCount * 6.0 + (hasResume ? 12.0 : 0.0) + (ats.overallScore() * 0.2));
        profile.setReadinessScore(Math.max(profile.getReadinessScore(), Math.round(readiness * 10.0) / 10.0));
        profile.setUpdatedAt(Instant.now());
    }

    public StudentProfileView toProfileView(User user, StudentProfile profile) {
        AtsReport ats = atsScoringService.parseOrEvaluate(user, profile);
        return new StudentProfileView(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getCollegeName(),
                user.getRollNumber(),
                user.getDepartment(),
                user.getCgpa(),
                user.getGraduationYear(),
                profile.getHeadline(),
                profile.getTargetRole(),
                profile.getResumeFileName(),
                profile.getResumeText(),
                profile.getSkills(),
                profile.getGithubUrl(),
                profile.getLinkedinUrl(),
                profile.getReadinessScore(),
                profile.getAtsScore() > 0 ? profile.getAtsScore() : ats.overallScore(),
                ats,
                profile.getUpdatedAt()
        );
    }

    public static ApplicationView toApplicationView(Application app, StudentProfile profile) {
        User student = app.getStudent();
        return new ApplicationView(
                app.getId(),
                app.getJob().getId(),
                app.getJob().getTitle(),
                app.getJob().getCompany(),
                app.getJob().getJobType(),
                student.getId(),
                student.getFullName(),
                student.getEmail(),
                student.getCollegeName(),
                student.getRollNumber(),
                student.getDepartment(),
                student.getCgpa(),
                profile != null ? profile.getAtsScore() : 0,
                app.getMatchScore(),
                app.getMatchedSkills(),
                app.getMissingSkills(),
                app.getStatus(),
                app.getCoverNote(),
                app.getAppliedAt()
        );
    }
}
