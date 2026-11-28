package com.placement.controller;

import com.placement.dto.PortalDtos.JobView;
import com.placement.entity.*;
import com.placement.repository.*;
import com.placement.service.SkillMatchingService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class JobController {

    private final JobPostingRepository jobRepository;
    private final StudentProfileRepository profileRepository;
    private final ApplicationRepository applicationRepository;
    private final PlacementDriveRepository driveRepository;
    private final SkillMatchingService matchingService;

    @GetMapping("/jobs")
    public List<JobView> listOpenJobs(@AuthenticationPrincipal User user) {
        List<JobPosting> jobs = jobRepository.findByOpenTrueOrderByCreatedAtDesc();
        StudentProfile profile = (user != null && user.getRole() == Role.ROLE_STUDENT)
                ? profileRepository.findByUser(user).orElse(null)
                : null;

        Set<Long> appliedJobIds = new HashSet<>();
        if (user != null && user.getRole() == Role.ROLE_STUDENT) {
            applicationRepository.findByStudentOrderByAppliedAtDesc(user)
                    .forEach(app -> appliedJobIds.add(app.getJob().getId()));
        }

        List<JobView> views = new ArrayList<>();
        for (JobPosting job : jobs) {
            views.add(toJobView(job, user, profile, appliedJobIds.contains(job.getId())));
        }

        if (user != null && user.getRole() == Role.ROLE_STUDENT) {
            views.sort(Comparator.comparing(
                    (JobView v) -> v.studentMatchScore() != null ? v.studentMatchScore() : 0.0
            ).reversed());
        }
        return views;
    }

    @GetMapping("/drives")
    public List<PlacementDrive> listDrives() {
        return driveRepository.findAllByOrderByDriveDateAsc();
    }

    public JobView toJobView(JobPosting job, User student, StudentProfile profile, boolean alreadyApplied) {
        Double matchScore = null;
        Set<String> matched = Set.of();
        Set<String> missing = Set.of();
        boolean eligible = true;

        if (student != null && student.getRole() == Role.ROLE_STUDENT) {
            SkillMatchingService.MatchResult res = matchingService.evaluate(profile, job);
            matchScore = res.score();
            matched = res.matchedSkills();
            missing = res.missingSkills();
            boolean cgpaOk = student.getCgpa() == null || student.getCgpa() >= job.getMinCgpa();
            boolean branchOk = job.getEligibleBranches() == null
                    || job.getEligibleBranches().isEmpty()
                    || (student.getDepartment() != null && job.getEligibleBranches().stream()
                    .anyMatch(b -> b.equalsIgnoreCase(student.getDepartment())));
            eligible = cgpaOk && branchOk;
        }

        return new JobView(
                job.getId(),
                job.getTitle(),
                job.getCompany(),
                job.getLocation(),
                job.getJobType(),
                job.getStipendOrCtc(),
                job.getMinCgpa(),
                job.getEligibleBranches(),
                job.getDescription(),
                job.getRequiredSkills(),
                job.getPreferredSkills(),
                job.getDeadline(),
                job.isOpen(),
                job.getRecruiter().getFullName(),
                applicationRepository.countByJob(job),
                matchScore,
                matched,
                missing,
                eligible,
                alreadyApplied,
                job.getCreatedAt()
        );
    }
}
