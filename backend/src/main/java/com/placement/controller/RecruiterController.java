package com.placement.controller;

import com.placement.dto.PortalDtos.*;
import com.placement.entity.Application;
import com.placement.entity.JobPosting;
import com.placement.entity.Role;
import com.placement.entity.User;
import com.placement.repository.ApplicationRepository;
import com.placement.repository.JobPostingRepository;
import com.placement.repository.StudentProfileRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/recruiter")
@RequiredArgsConstructor
public class RecruiterController {

    private final JobPostingRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final StudentProfileRepository profileRepository;
    private final JobController jobController;

    @GetMapping("/jobs")
    public List<JobView> myJobs(@AuthenticationPrincipal User user) {
        List<JobPosting> jobs = user.getRole() == Role.ROLE_ADMIN
                ? jobRepository.findAllByOrderByCreatedAtDesc()
                : jobRepository.findByRecruiterOrderByCreatedAtDesc(user);
        return jobs.stream()
                .map(job -> jobController.toJobView(job, null, null, false))
                .toList();
    }

    @PostMapping("/jobs")
    @ResponseStatus(HttpStatus.CREATED)
    public JobView createJob(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody JobRequest req
    ) {
        JobPosting job = JobPosting.builder()
                .recruiter(user)
                .title(req.title().trim())
                .company(req.company().trim())
                .location(req.location() != null ? req.location() : "Remote / Hybrid")
                .jobType(req.jobType() != null ? req.jobType() : JobPosting.JobType.INTERNSHIP)
                .stipendOrCtc(req.stipendOrCtc() != null ? req.stipendOrCtc() : "Competitive")
                .minCgpa(req.minCgpa() != null ? req.minCgpa() : 6.5)
                .eligibleBranches(req.eligibleBranches() != null ? new LinkedHashSet<>(req.eligibleBranches()) : new LinkedHashSet<>(Set.of("Computer Science", "Information Tech")))
                .description(req.description().trim())
                .requiredSkills(req.requiredSkills() != null ? new LinkedHashSet<>(req.requiredSkills()) : new LinkedHashSet<>())
                .preferredSkills(req.preferredSkills() != null ? new LinkedHashSet<>(req.preferredSkills()) : new LinkedHashSet<>())
                .deadline(req.deadline())
                .open(true)
                .build();

        job = jobRepository.save(job);
        return jobController.toJobView(job, null, null, false);
    }

    @PatchMapping("/jobs/{jobId}/toggle")
    public JobView toggleJobOpen(@AuthenticationPrincipal User user, @PathVariable Long jobId) {
        JobPosting job = findOwnedJob(user, jobId);
        job.setOpen(!job.isOpen());
        job = jobRepository.save(job);
        return jobController.toJobView(job, null, null, false);
    }

    @GetMapping("/jobs/{jobId}/applicants")
    public List<ApplicationView> listRankedApplicants(@AuthenticationPrincipal User user, @PathVariable Long jobId) {
        JobPosting job = findOwnedJob(user, jobId);
        return applicationRepository.findByJobOrderByMatchScoreDesc(job)
                .stream()
                .map(app -> StudentController.toApplicationView(
                        app, profileRepository.findByUser(app.getStudent()).orElse(null)))
                .toList();
    }

    @PatchMapping("/applications/{applicationId}/status")
    public ApplicationView updateApplicationStatus(
            @AuthenticationPrincipal User user,
            @PathVariable Long applicationId,
            @RequestBody StatusUpdateRequest req
    ) {
        Application app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found"));

        if (user.getRole() != Role.ROLE_ADMIN && !app.getJob().getRecruiter().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed to update this application");
        }

        if (req.status() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status is required");
        }
        app.setStatus(req.status());
        app = applicationRepository.save(app);
        return StudentController.toApplicationView(
                app, profileRepository.findByUser(app.getStudent()).orElse(null));
    }

    private JobPosting findOwnedJob(User user, Long jobId) {
        JobPosting job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
        if (user.getRole() != Role.ROLE_ADMIN && !job.getRecruiter().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not own this job posting");
        }
        return job;
    }
}
