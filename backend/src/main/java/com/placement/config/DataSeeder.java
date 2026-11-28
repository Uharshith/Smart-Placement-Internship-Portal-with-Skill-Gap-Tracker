package com.placement.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.placement.dto.PortalDtos.AtsReport;
import com.placement.dto.SkillGapResponse;
import com.placement.entity.*;
import com.placement.repository.*;
import com.placement.service.AtsScoringService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final JobPostingRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final PlacementDriveRepository driveRepository;
    private final SkillGapAnalysisRepository analysisRepository;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;
    private final AtsScoringService atsScoringService;

    @Override
    public void run(String... args) throws Exception {
        if (userRepository.count() > 0) {
            return;
        }

        String demoHash = passwordEncoder.encode("demo123");
        String college = "RV College of Engineering";

        User tpo = userRepository.save(User.builder()
                .fullName("Dr. Kavita Rao (T&P)")
                .email("tpo@campus.edu")
                .passwordHash(demoHash)
                .role(Role.ROLE_ADMIN)
                .collegeName(college)
                .department("Training & Placement Cell")
                .build());

        User aarav = userRepository.save(User.builder()
                .fullName("Aarav Sharma")
                .email("aarav.student@campus.edu")
                .passwordHash(demoHash)
                .role(Role.ROLE_STUDENT)
                .collegeName(college)
                .rollNumber("1RV23CS014")
                .department("Computer Science")
                .cgpa(8.75)
                .graduationYear(2027)
                .registeredByTpoEmail(tpo.getEmail())
                .build());

        User priya = userRepository.save(User.builder()
                .fullName("Priya Nair")
                .email("priya.student@campus.edu")
                .passwordHash(demoHash)
                .role(Role.ROLE_STUDENT)
                .collegeName(college)
                .rollNumber("1RV23AI029")
                .department("AI & Data Science")
                .cgpa(9.10)
                .graduationYear(2027)
                .registeredByTpoEmail(tpo.getEmail())
                .build());

        User rohan = userRepository.save(User.builder()
                .fullName("Rohan Verma")
                .email("rohan.student@campus.edu")
                .passwordHash(demoHash)
                .role(Role.ROLE_STUDENT)
                .collegeName(college)
                .rollNumber("1RV23EC042")
                .department("Electronics & Comm")
                .cgpa(7.65)
                .graduationYear(2027)
                .registeredByTpoEmail(tpo.getEmail())
                .build());

        User meera = userRepository.save(User.builder()
                .fullName("Meera Iyer")
                .email("meera.student@campus.edu")
                .passwordHash(demoHash)
                .role(Role.ROLE_STUDENT)
                .collegeName(college)
                .rollNumber("1RV23IS018")
                .department("Information Tech")
                .cgpa(8.40)
                .graduationYear(2027)
                .registeredByTpoEmail(tpo.getEmail())
                .build());

        User recruiter1 = userRepository.save(User.builder()
                .fullName("Ananya Kapoor")
                .email("talent@techcorp.io")
                .passwordHash(demoHash)
                .role(Role.ROLE_RECRUITER)
                .companyName("TechCorp Cloud")
                .industry("Cloud & Enterprise SaaS")
                .companyWebsite("https://techcorp.io")
                .companyLocation("Bengaluru")
                .build());

        User recruiter2 = userRepository.save(User.builder()
                .fullName("Vikram Mehta")
                .email("hiring@quantai.dev")
                .passwordHash(demoHash)
                .role(Role.ROLE_RECRUITER)
                .companyName("QuantAI Labs")
                .industry("Applied AI & FinTech")
                .companyWebsite("https://quantai.dev")
                .companyLocation("Hyderabad")
                .build());

        seedProfile(aarav,
                "Full-Stack Java & React Developer | Hackathon Finalist",
                "Backend & Cloud Engineer",
                "Aarav_Sharma_Resume.pdf",
                "Aarav Sharma - B.Tech Computer Science (CGPA 8.75). GitHub & LinkedIn verified. "
                        + "Skills: Java, Spring Boot, React, TypeScript, PostgreSQL, REST APIs, Git. "
                        + "Projects: Built a Campus Placement portal using Spring Boot and React supporting 500+ users; "
                        + "Optimized REST API latency by 38% and deployed JWT microservice prototype.",
                Set.of("Java", "Spring Boot", "React", "TypeScript", "PostgreSQL", "REST APIs", "Git"),
                "https://github.com/aarav-dev",
                "https://linkedin.com/in/aarav-sharma",
                76.0);

        seedProfile(priya,
                "ML & Applied AI Researcher | Python & PyTorch",
                "AI / ML Engineer",
                "Priya_Nair_CV.pdf",
                "Priya Nair - B.Tech AI & Data Science (CGPA 9.10). "
                        + "Skills: Python, PyTorch, LangChain, FastAPI, SQL, Docker, Scikit-Learn, Pandas, Vector Databases. "
                        + "Experience: ML Intern where I engineered RAG pipelines, improved retrieval accuracy by 28%, and deployed low-latency inference APIs.",
                Set.of("Python", "PyTorch", "LangChain", "FastAPI", "SQL", "Docker", "Pandas"),
                "https://github.com/priya-ml",
                "https://linkedin.com/in/priya-nair",
                88.0);

        seedProfile(rohan,
                "Embedded & Backend Enthusiast learning Cloud",
                "Software Engineer Intern",
                "Rohan_Verma_Resume.pdf",
                "Rohan Verma - B.Tech ECE (CGPA 7.65). "
                        + "Skills: C++, Python, Linux, SQL, Git, Data Structures. "
                        + "Projects: Built IoT Smart Energy Meter with MQTT and Flask dashboard.",
                Set.of("C++", "Python", "Linux", "SQL", "Git", "Data Structures"),
                null,
                null,
                58.0);

        seedProfile(meera,
                "Full-Stack Product & UI Engineer | React & Spring Boot",
                "Full-Stack Product Engineer",
                "Meera_Iyer_Resume.pdf",
                "Meera Iyer - B.Tech IT (CGPA 8.40). "
                        + "Skills: JavaScript, TypeScript, React, Next.js, Tailwind CSS, Java, Spring Boot, PostgreSQL, Git. "
                        + "Built accessible design systems and analytics dashboards serving 1200+ students, cutting page load by 45%.",
                Set.of("JavaScript", "TypeScript", "React", "Next.js", "Tailwind CSS", "Java", "Spring Boot", "PostgreSQL", "Git"),
                "https://github.com/meera-ui",
                "https://linkedin.com/in/meera-iyer",
                84.0);

        JobPosting job1 = jobRepository.save(JobPosting.builder()
                .recruiter(recruiter1)
                .title("Backend & Cloud Software Intern")
                .company("TechCorp Cloud")
                .location("Bengaluru / Hybrid")
                .jobType(JobPosting.JobType.INTERNSHIP)
                .stipendOrCtc("INR 45,000 / month")
                .minCgpa(7.5)
                .eligibleBranches(new LinkedHashSet<>(Set.of("Computer Science", "Information Tech", "AI & Data Science")))
                .description("Build scalable distributed microservices with Java 21, Spring Boot, Docker, Kubernetes, Kafka, and PostgreSQL.")
                .requiredSkills(new LinkedHashSet<>(Set.of("Java", "Spring Boot", "PostgreSQL", "Docker", "REST APIs", "Kubernetes")))
                .preferredSkills(new LinkedHashSet<>(Set.of("Kafka", "AWS", "CI/CD", "Redis")))
                .deadline(LocalDate.now().plusDays(21))
                .open(true)
                .build());

        JobPosting job2 = jobRepository.save(JobPosting.builder()
                .recruiter(recruiter2)
                .title("Applied AI & LLM Engineer")
                .company("QuantAI Labs")
                .location("Hyderabad / Remote")
                .jobType(JobPosting.JobType.FULL_TIME)
                .stipendOrCtc("18 LPA")
                .minCgpa(8.0)
                .eligibleBranches(new LinkedHashSet<>(Set.of("Computer Science", "AI & Data Science", "Information Tech")))
                .description("Design production RAG architectures, evaluate LLM agents, optimize vector search, and deploy inference services with Python, FastAPI, Docker, and Kubernetes.")
                .requiredSkills(new LinkedHashSet<>(Set.of("Python", "LangChain", "FastAPI", "Docker", "SQL", "Vector Databases")))
                .preferredSkills(new LinkedHashSet<>(Set.of("PyTorch", "Kubernetes", "System Design", "TypeScript")))
                .deadline(LocalDate.now().plusDays(30))
                .open(true)
                .build());

        JobPosting job3 = jobRepository.save(JobPosting.builder()
                .recruiter(recruiter1)
                .title("Full-Stack Product Engineer")
                .company("TechCorp Cloud")
                .location("Pune")
                .jobType(JobPosting.JobType.FULL_TIME)
                .stipendOrCtc("14.5 LPA")
                .minCgpa(7.0)
                .eligibleBranches(new LinkedHashSet<>(Set.of("Computer Science", "Information Tech", "Electronics & Comm", "AI & Data Science")))
                .description("Own end-to-end developer portal experiences using React, TypeScript, Tailwind CSS, Spring Boot, PostgreSQL, and CI/CD.")
                .requiredSkills(new LinkedHashSet<>(Set.of("React", "TypeScript", "Java", "Spring Boot", "PostgreSQL", "Git")))
                .preferredSkills(new LinkedHashSet<>(Set.of("Docker", "Tailwind CSS", "System Design")))
                .deadline(LocalDate.now().plusDays(18))
                .open(true)
                .build());

        JobPosting job4 = jobRepository.save(JobPosting.builder()
                .recruiter(recruiter2)
                .title("Platform & DevOps Intern")
                .company("QuantAI Labs")
                .location("Remote")
                .jobType(JobPosting.JobType.INTERNSHIP)
                .stipendOrCtc("INR 40,000 / month")
                .minCgpa(7.0)
                .eligibleBranches(new LinkedHashSet<>(Set.of("Computer Science", "Information Tech", "Electronics & Comm")))
                .description("Automate cloud infrastructure using Terraform, Docker, Kubernetes, Linux scripting, and GitHub Actions CI/CD pipelines.")
                .requiredSkills(new LinkedHashSet<>(Set.of("Linux", "Docker", "Kubernetes", "CI/CD", "Git")))
                .preferredSkills(new LinkedHashSet<>(Set.of("Terraform", "AWS", "Python")))
                .deadline(LocalDate.now().plusDays(14))
                .open(true)
                .build());

        applicationRepository.save(Application.builder()
                .job(job1)
                .student(aarav)
                .matchScore(67.0)
                .matchedSkills(new LinkedHashSet<>(Set.of("Java", "Spring Boot", "PostgreSQL", "REST APIs")))
                .missingSkills(new LinkedHashSet<>(Set.of("Docker", "Kubernetes")))
                .status(Application.Status.OFFERED)
                .coverNote("Built Spring Boot microservices in hackathons and ready to contribute immediately.")
                .build());

        applicationRepository.save(Application.builder()
                .job(job2)
                .student(priya)
                .matchScore(83.0)
                .matchedSkills(new LinkedHashSet<>(Set.of("Python", "LangChain", "FastAPI", "Docker", "SQL")))
                .missingSkills(new LinkedHashSet<>(Set.of("Vector Databases")))
                .status(Application.Status.INTERVIEW)
                .coverNote("Previously built RAG pipelines and vector search prototypes during summer internship.")
                .build());

        applicationRepository.save(Application.builder()
                .job(job3)
                .student(meera)
                .matchScore(100.0)
                .matchedSkills(new LinkedHashSet<>(Set.of("React", "TypeScript", "Java", "Spring Boot", "PostgreSQL", "Git")))
                .missingSkills(new LinkedHashSet<>())
                .status(Application.Status.OFFERED)
                .coverNote("Full-stack React + Spring Boot builder with strong UI systems experience.")
                .build());

        driveRepository.save(PlacementDrive.builder()
                .company("TechCorp Cloud")
                .title("TechCorp Campus Pool Drive 2027")
                .driveDate(LocalDate.now().plusDays(10))
                .venueOrLink("Auditorium Block A & HackerRank")
                .minCgpa(7.5)
                .eligibleBranches(new LinkedHashSet<>(Set.of("Computer Science", "Information Tech", "AI & Data Science")))
                .status(PlacementDrive.DriveStatus.UPCOMING)
                .description("Online DSA + System Design assessment followed by 2 technical rounds for Intern + PPO.")
                .build());

        driveRepository.save(PlacementDrive.builder()
                .company("QuantAI Labs")
                .title("QuantAI Applied AI Hiring Sprint")
                .driveDate(LocalDate.now().plusDays(3))
                .venueOrLink("https://meet.quantai.dev/campus-sprint")
                .minCgpa(8.0)
                .eligibleBranches(new LinkedHashSet<>(Set.of("Computer Science", "AI & Data Science")))
                .status(PlacementDrive.DriveStatus.ONGOING)
                .description("Live coding + LLM evaluation take-home review.")
                .build());

        SkillGapResponse sampleGap = new SkillGapResponse(
                67.0,
                "Strong Java, Spring Boot, and PostgreSQL core. Closing Docker & Kubernetes containerization gaps will boost your readiness for Backend & Cloud engineering roles.",
                List.of(
                        new SkillGapResponse.MatchedSkill("Java", "Advanced"),
                        new SkillGapResponse.MatchedSkill("Spring Boot", "Intermediate"),
                        new SkillGapResponse.MatchedSkill("PostgreSQL", "Intermediate"),
                        new SkillGapResponse.MatchedSkill("REST APIs", "Advanced")
                ),
                List.of(
                        new SkillGapResponse.MissingSkill("Docker", "HIGH", "Required to containerize Spring Boot microservices consistently."),
                        new SkillGapResponse.MissingSkill("Kubernetes", "MEDIUM", "Core orchestration skill mentioned for TechCorp platform teams."),
                        new SkillGapResponse.MissingSkill("Kafka", "LOW", "Preferred event-streaming skill for asynchronous service pipelines.")
                ),
                List.of(
                        new SkillGapResponse.RoadmapStep(1, "Containerize Spring Boot with Docker", "8 hrs",
                                "Dockerized Spring Boot + MySQL Compose Stack",
                                List.of("Write a multi-stage Dockerfile for your Spring Boot API", "Connect Spring Boot + MySQL via docker-compose")),
                        new SkillGapResponse.RoadmapStep(2, "Kubernetes & Cloud Deployment Basics", "10 hrs",
                                "2-Pod Kubernetes Service on Minikube",
                                List.of("Deploy a 2-pod Deployment + Service locally on minikube/kind", "Configure readiness/liveness probes via Spring Actuator")),
                        new SkillGapResponse.RoadmapStep(3, "Event-Driven Microservices & Mock Prep", "6 hrs",
                                "Kafka Producer-Consumer Demo + Design Notes",
                                List.of("Build a small Kafka producer/consumer demo in Spring Boot", "Practice 5 backend system design scenarios"))
                ),
                List.of(
                        new SkillGapResponse.YouTubeChannelSuggestion("Docker", "TechWorld with Nana", "Docker Tutorial for Beginners (Full Course)",
                                "Clear visual explanation of Dockerfiles, images, volumes, and Docker Compose.",
                                "https://www.youtube.com/results?search_query=TechWorld+with+Nana+Docker+tutorial"),
                        new SkillGapResponse.YouTubeChannelSuggestion("Kubernetes", "TechWorld with Nana", "Kubernetes Crash Course & Pods/Services",
                                "Practical walkthrough of Kubernetes Deployments, Services, and ConfigMaps.",
                                "https://www.youtube.com/results?search_query=TechWorld+with+Nana+Kubernetes+tutorial"),
                        new SkillGapResponse.YouTubeChannelSuggestion("Kafka", "Confluent Developer", "Apache Kafka 101 & Spring Boot Integration",
                                "Industry-standard lessons on topics, partitions, consumer groups, and event streaming.",
                                "https://www.youtube.com/results?search_query=Confluent+Developer+Apache+Kafka+101")
                ),
                List.of(
                        "How does a multi-stage Docker build reduce Spring Boot container image size?",
                        "Explain how Kubernetes readiness probes prevent downtime during rolling updates.",
                        "How would you design an idempotent REST API backed by a relational database?"
                )
        );

        analysisRepository.save(SkillGapAnalysis.builder()
                .student(aarav)
                .jobId(job1.getId())
                .targetRole("Backend & Cloud Software Intern @ TechCorp Cloud")
                .matchPercentage(67.0)
                .summary(sampleGap.summary())
                .responseJson(objectMapper.writeValueAsString(sampleGap))
                .providerUsed("Seeded Demo (Add Gemini Key for Live Spring AI)")
                .completedTasks(new LinkedHashSet<>(Set.of("W1-T0")))
                .build());

        log.info("Seeded SkillBridge AI dataset for {} (T&P Admin, 4 students, 2 companies, 4 jobs, 2 drives).", college);
    }

    private void seedProfile(
            User student,
            String headline,
            String targetRole,
            String resumeFileName,
            String resumeText,
            Set<String> skills,
            String github,
            String linkedin,
            double readiness
    ) {
        StudentProfile profile = StudentProfile.builder()
                .user(student)
                .headline(headline)
                .targetRole(targetRole)
                .resumeFileName(resumeFileName)
                .resumeText(resumeText)
                .skills(new LinkedHashSet<>(skills))
                .githubUrl(github)
                .linkedinUrl(linkedin)
                .readinessScore(readiness)
                .build();
        AtsReport ats = atsScoringService.evaluate(student, profile);
        profile.setAtsScore(ats.overallScore());
        profile.setAtsBreakdownJson(atsScoringService.toJson(ats));
        profileRepository.save(profile);
    }
}
