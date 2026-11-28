package com.placement.controller;

import com.placement.dto.PortalDtos.*;
import com.placement.entity.*;
import com.placement.repository.*;
import com.placement.service.AtsScoringService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final JobPostingRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final PlacementDriveRepository driveRepository;
    private final PasswordEncoder passwordEncoder;
    private final AtsScoringService atsScoringService;

    @GetMapping("/overview")
    public AdminOverviewResponse overview(@AuthenticationPrincipal User tpoAdmin) {
        String collegeName = resolveCollegeName(tpoAdmin);
        List<User> students = getCollegeStudents(collegeName);
        List<User> recruiters = userRepository.findByRole(Role.ROLE_RECRUITER);
        List<JobPosting> openJobs = jobRepository.findByOpenTrueOrderByCreatedAtDesc();

        Set<Long> studentIds = new HashSet<>();
        students.forEach(s -> studentIds.add(s.getId()));

        List<Application> collegeApps = applicationRepository.findAll().stream()
                .filter(a -> studentIds.contains(a.getStudent().getId()))
                .toList();

        List<StudentProfile> collegeProfiles = new ArrayList<>();
        for (User s : students) {
            profileRepository.findByUser(s).ifPresent(collegeProfiles::add);
        }

        double avgReadiness = collegeProfiles.isEmpty()
                ? 0.0
                : Math.round(collegeProfiles.stream().mapToDouble(StudentProfile::getReadinessScore).average().orElse(0.0) * 10.0) / 10.0;

        double avgAts = collegeProfiles.isEmpty()
                ? 0.0
                : Math.round(collegeProfiles.stream().mapToInt(StudentProfile::getAtsScore).average().orElse(0.0) * 10.0) / 10.0;

        Set<Long> placedFullTimeIds = new HashSet<>();
        Set<Long> internshipIds = new HashSet<>();
        for (Application a : collegeApps) {
            if (a.getStatus() == Application.Status.OFFERED) {
                if (a.getJob().getJobType() == JobPosting.JobType.FULL_TIME) {
                    placedFullTimeIds.add(a.getStudent().getId());
                } else {
                    internshipIds.add(a.getStudent().getId());
                }
            }
        }

        Map<String, Long> demandMap = new LinkedHashMap<>();
        for (JobPosting job : openJobs) {
            for (String skill : job.getRequiredSkills()) {
                demandMap.merge(skill, 1L, Long::sum);
            }
            for (String skill : job.getPreferredSkills()) {
                demandMap.merge(skill, 1L, Long::sum);
            }
        }

        Map<String, Long> supplyMap = new HashMap<>();
        for (StudentProfile profile : collegeProfiles) {
            for (String skill : profile.getSkills()) {
                supplyMap.merge(skill.toLowerCase(Locale.ROOT), 1L, Long::sum);
            }
        }

        long totalStudentCount = students.size();
        List<SkillDemandStat> heatmap = demandMap.entrySet().stream()
                .map(e -> {
                    long have = supplyMap.getOrDefault(e.getKey().toLowerCase(Locale.ROOT), 0L);
                    long gap = Math.max(0L, totalStudentCount - have);
                    return new SkillDemandStat(e.getKey(), e.getValue(), have, gap);
                })
                .sorted(Comparator.comparingLong(SkillDemandStat::gapCount).reversed()
                        .thenComparing(Comparator.comparingLong(SkillDemandStat::demandCount).reversed()))
                .limit(10)
                .toList();

        Map<String, List<User>> byDept = new LinkedHashMap<>();
        for (User s : students) {
            String dept = s.getDepartment() != null ? s.getDepartment() : "General";
            byDept.computeIfAbsent(dept, k -> new ArrayList<>()).add(s);
        }

        Map<Long, Double> readinessByUser = new HashMap<>();
        for (StudentProfile p : collegeProfiles) {
            readinessByUser.put(p.getUser().getId(), p.getReadinessScore());
        }

        List<DepartmentStat> deptStats = byDept.entrySet().stream()
                .map(e -> {
                    List<User> list = e.getValue();
                    double deptAvg = Math.round(list.stream()
                            .mapToDouble(u -> readinessByUser.getOrDefault(u.getId(), 50.0))
                            .average().orElse(0.0) * 10.0) / 10.0;
                    long placedFt = list.stream().filter(u -> placedFullTimeIds.contains(u.getId())).count();
                    long internCount = list.stream().filter(u -> internshipIds.contains(u.getId())).count();
                    return new DepartmentStat(e.getKey(), list.size(), deptAvg, placedFt, internCount);
                })
                .toList();

        return new AdminOverviewResponse(
                collegeName != null ? collegeName : "All Campus Colleges",
                students.size(),
                recruiters.size(),
                openJobs.size(),
                collegeApps.size(),
                placedFullTimeIds.size(),
                internshipIds.size(),
                avgReadiness,
                avgAts,
                heatmap,
                deptStats,
                driveRepository.findAllByOrderByDriveDateAsc()
        );
    }

    @GetMapping("/students")
    public List<TpoStudentRosterView> allStudents(@AuthenticationPrincipal User tpoAdmin) {
        String collegeName = resolveCollegeName(tpoAdmin);
        List<User> students = getCollegeStudents(collegeName);

        return students.stream()
                .map(u -> {
                    StudentProfile p = profileRepository.findByUser(u).orElse(StudentProfile.builder().user(u).build());
                    List<Application> apps = applicationRepository.findByStudentOrderByAppliedAtDesc(u);
                    return buildRosterItem(u, p, apps);
                })
                .sorted(Comparator.comparingDouble(TpoStudentRosterView::readinessScore).reversed())
                .toList();
    }

    /**
     * Only College T&P Faculty can register students into the portal.
     */
    @PostMapping("/students")
    @ResponseStatus(HttpStatus.CREATED)
    public TpoStudentRosterView registerStudentByTpo(
            @AuthenticationPrincipal User tpoAdmin,
            @Valid @RequestBody TpoRegisterStudentRequest req
    ) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A user with this email already exists");
        }

        String collegeName = resolveCollegeName(tpoAdmin);
        String rawPassword = (req.initialPassword() != null && !req.initialPassword().isBlank())
                ? req.initialPassword().trim()
                : "student123";

        User student = userRepository.save(User.builder()
                .fullName(req.fullName().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .role(Role.ROLE_STUDENT)
                .collegeName(collegeName != null ? collegeName : "Campus Institute of Technology")
                .rollNumber(req.rollNumber().trim().toUpperCase())
                .department(req.department().trim())
                .cgpa(req.cgpa() != null ? req.cgpa() : 7.5)
                .graduationYear(req.graduationYear() != null ? req.graduationYear() : 2027)
                .registeredByTpoEmail(tpoAdmin.getEmail())
                .build());

        StudentProfile profile = StudentProfile.builder()
                .user(student)
                .headline("B.Tech " + student.getDepartment() + " · " + student.getCollegeName())
                .targetRole(req.targetRole() != null && !req.targetRole().isBlank() ? req.targetRole().trim() : "Software Engineer")
                .skills(new LinkedHashSet<>(Set.of("Git", "SQL")))
                .readinessScore(42.0)
                .build();

        AtsReport ats = atsScoringService.evaluate(student, profile);
        profile.setAtsScore(ats.overallScore());
        profile.setAtsBreakdownJson(atsScoringService.toJson(ats));
        profile = profileRepository.save(profile);

        return buildRosterItem(student, profile, List.of());
    }

    @PostMapping("/drives")
    @ResponseStatus(HttpStatus.CREATED)
    public PlacementDrive createDrive(@Valid @RequestBody DriveRequest req) {
        PlacementDrive drive = PlacementDrive.builder()
                .company(req.company().trim())
                .title(req.title().trim())
                .driveDate(req.driveDate())
                .venueOrLink(req.venueOrLink())
                .minCgpa(req.minCgpa() != null ? req.minCgpa() : 6.5)
                .eligibleBranches(req.eligibleBranches() != null ? new LinkedHashSet<>(req.eligibleBranches()) : new LinkedHashSet<>())
                .status(req.status() != null ? req.status() : PlacementDrive.DriveStatus.UPCOMING)
                .description(req.description())
                .build();
        return driveRepository.save(drive);
    }

    @PatchMapping("/drives/{id}/status")
    public PlacementDrive updateDriveStatus(
            @PathVariable Long id,
            @RequestBody Map<String, PlacementDrive.DriveStatus> body
    ) {
        PlacementDrive drive = driveRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Drive not found"));
        PlacementDrive.DriveStatus status = body.get("status");
        if (status == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "status is required");
        }
        drive.setStatus(status);
        return driveRepository.save(drive);
    }

    private String resolveCollegeName(User tpoAdmin) {
        return (tpoAdmin != null && tpoAdmin.getCollegeName() != null && !tpoAdmin.getCollegeName().isBlank())
                ? tpoAdmin.getCollegeName().trim()
                : null;
    }

    private List<User> getCollegeStudents(String collegeName) {
        if (collegeName == null) {
            return userRepository.findByRole(Role.ROLE_STUDENT);
        }
        List<User> scoped = userRepository.findByRoleAndCollegeNameIgnoreCase(Role.ROLE_STUDENT, collegeName);
        return scoped;
    }

    private TpoStudentRosterView buildRosterItem(User u, StudentProfile p, List<Application> apps) {
        String placementStatus = "UNPLACED";
        String offerCompany = null;
        String offerRole = null;

        Optional<Application> ftOffer = apps.stream()
                .filter(a -> a.getStatus() == Application.Status.OFFERED && a.getJob().getJobType() == JobPosting.JobType.FULL_TIME)
                .findFirst();
        Optional<Application> internOffer = apps.stream()
                .filter(a -> a.getStatus() == Application.Status.OFFERED && a.getJob().getJobType() == JobPosting.JobType.INTERNSHIP)
                .findFirst();

        if (ftOffer.isPresent()) {
            placementStatus = "PLACED";
            offerCompany = ftOffer.get().getJob().getCompany();
            offerRole = ftOffer.get().getJob().getTitle();
        } else if (internOffer.isPresent()) {
            placementStatus = "INTERNSHIP";
            offerCompany = internOffer.get().getJob().getCompany();
            offerRole = internOffer.get().getJob().getTitle();
        } else if (apps.stream().anyMatch(a -> a.getStatus() == Application.Status.SHORTLISTED || a.getStatus() == Application.Status.INTERVIEW)) {
            placementStatus = "IN_PROCESS";
        }

        int atsScore = p.getAtsScore() > 0 ? p.getAtsScore() : atsScoringService.evaluate(u, p).overallScore();

        return new TpoStudentRosterView(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getCollegeName(),
                u.getRollNumber(),
                u.getDepartment(),
                u.getCgpa(),
                u.getGraduationYear(),
                p.getTargetRole(),
                p.getSkills(),
                p.getReadinessScore(),
                atsScore,
                placementStatus,
                offerCompany,
                offerRole,
                apps.size()
        );
    }
}
