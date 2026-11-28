package com.placement.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.placement.dto.PortalDtos.SkillGapAnalyzeRequest;
import com.placement.dto.PortalDtos.SkillGapHistoryView;
import com.placement.dto.SkillGapResponse;
import com.placement.dto.SkillGapResponse.MatchedSkill;
import com.placement.dto.SkillGapResponse.MissingSkill;
import com.placement.dto.SkillGapResponse.RoadmapStep;
import com.placement.dto.SkillGapResponse.YouTubeChannelSuggestion;
import com.placement.entity.JobPosting;
import com.placement.entity.SkillGapAnalysis;
import com.placement.entity.StudentProfile;
import com.placement.entity.User;
import com.placement.repository.JobPostingRepository;
import com.placement.repository.SkillGapAnalysisRepository;
import com.placement.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiSkillGapService {

    private static final String GEMINI_OPENAI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";

    private static final Map<String, List<String>> CURATED_YOUTUBE_CHANNELS = Map.ofEntries(
            Map.entry("docker", List.of("TechWorld with Nana", "Docker & Containers Full Course")),
            Map.entry("kubernetes", List.of("TechWorld with Nana", "Kubernetes Tutorial for Beginners")),
            Map.entry("java", List.of("Telusko", "Java & Spring Boot Mastery")),
            Map.entry("spring boot", List.of("Java Brains", "Spring Boot Microservices & REST APIs")),
            Map.entry("react", List.of("freeCodeCamp.org", "React & TypeScript Crash Course")),
            Map.entry("typescript", List.of("Fireship", "TypeScript in Practice")),
            Map.entry("python", List.of("Corey Schafer", "Python Backend & Automation")),
            Map.entry("langchain", List.of("Sam Witteveen", "LangChain & RAG Agents")),
            Map.entry("vector databases", List.of("AssemblyAI", "Vector Search & Embeddings Explained")),
            Map.entry("aws", List.of("freeCodeCamp.org", "AWS Cloud Practitioner & Solutions Architect")),
            Map.entry("kafka", List.of("Confluent Developer", "Apache Kafka Event-Driven Architecture")),
            Map.entry("system design", List.of("ByteByteGo", "Scalable System Design Fundamentals")),
            Map.entry("sql", List.of("Alex The Analyst", "SQL & Database Optimization")),
            Map.entry("postgresql", List.of("Hussein Nasser", "PostgreSQL Indexing & Performance")),
            Map.entry("data structures", List.of("take U forward", "DSA & Coding Interview Patterns")),
            Map.entry("ci/cd", List.of("TechWorld with Nana", "GitHub Actions & CI/CD Pipelines")),
            Map.entry("terraform", List.of("freeCodeCamp.org", "Terraform Infrastructure as Code"))
    );

    private final ChatClient geminiChatClient;
    private final SkillGapAnalysisRepository analysisRepository;
    private final StudentProfileRepository profileRepository;
    private final JobPostingRepository jobRepository;
    private final ResumeParserService resumeParserService;
    private final ObjectMapper objectMapper;

    @Value("${app.ai.gemini.api-key:}")
    private String configuredGeminiKey;

    @Value("${app.ai.gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    public record LlmOutcome(SkillGapResponse response, String providerUsed) {}

    public ChatClient resolveClient(String runtimeApiKey) {
        String key = hasValidKey(runtimeApiKey) ? runtimeApiKey.trim() : configuredGeminiKey;
        if (!hasValidKey(key)) {
            return null;
        }
        if (hasValidKey(runtimeApiKey)) {
            OpenAiApi api = OpenAiApi.builder()
                    .baseUrl(GEMINI_OPENAI_BASE_URL)
                    .apiKey(key)
                    .build();
            OpenAiChatModel model = OpenAiChatModel.builder()
                    .openAiApi(api)
                    .defaultOptions(OpenAiChatOptions.builder()
                            .model(geminiModel)
                            .temperature(0.25)
                            .build())
                    .build();
            return ChatClient.create(model);
        }
        return geminiChatClient;
    }

    public SkillGapHistoryView analyzeAndSave(User student, SkillGapAnalyzeRequest req) {
        StudentProfile profile = profileRepository.findByUser(student).orElse(null);
        JobPosting job = req.jobId() != null ? jobRepository.findById(req.jobId()).orElse(null) : null;

        String targetRole = firstNonBlank(
                req.targetRole(),
                job != null ? job.getTitle() + " @ " + job.getCompany() : null,
                profile != null ? profile.getTargetRole() : null,
                "Software Engineer"
        );

        String jobDescription = firstNonBlank(
                req.jobDescription(),
                job != null ? formatJobContext(job) : null,
                "Role: " + targetRole + ". Build scalable web and cloud services, write clean tested code, collaborate with cross-functional teams."
        );

        String resumeText = firstNonBlank(
                req.resumeText(),
                profile != null ? buildResumeContext(profile) : null,
                "Student in " + student.getDepartment() + ", CGPA " + student.getCgpa()
        );

        LlmOutcome outcome = executeAnalysis(targetRole, jobDescription, resumeText, profile, job, req.apiKey());

        try {
            String json = objectMapper.writeValueAsString(outcome.response());
            SkillGapAnalysis saved = analysisRepository.save(SkillGapAnalysis.builder()
                    .student(student)
                    .jobId(job != null ? job.getId() : null)
                    .targetRole(targetRole)
                    .matchPercentage(outcome.response().matchPercentage())
                    .summary(outcome.response().summary())
                    .responseJson(json)
                    .providerUsed(outcome.providerUsed())
                    .build());

            if (profile != null) {
                profile.setReadinessScore(Math.max(profile.getReadinessScore(), outcome.response().matchPercentage()));
                profileRepository.save(profile);
            }

            return toHistoryView(saved);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to persist skill-gap analysis", ex);
        }
    }

    public LlmOutcome executeAnalysis(
            String targetRole,
            String jobDescription,
            String resumeText,
            StudentProfile profile,
            JobPosting job,
            String runtimeApiKey
    ) {
        ChatClient client = resolveClient(runtimeApiKey);
        if (client != null) {
            try {
                String prompt = buildPrompt(targetRole, jobDescription, resumeText);
                String raw = client.prompt()
                        .system("You are SkillBridge AI, an expert placement mentor. Return ONLY valid JSON with no markdown.")
                        .user(prompt)
                        .call()
                        .content();
                SkillGapResponse parsed = parseSkillGapJson(raw);
                SkillGapResponse enriched = ensureYouTubeLinks(parsed);
                return new LlmOutcome(enriched, "Spring AI · Gemini (" + geminiModel + ")");
            } catch (Exception ex) {
                log.warn("Spring AI Gemini call failed, falling back to Smart Heuristic engine: {}", ex.getMessage());
            }
        }

        SkillGapResponse fallback = buildDeterministicFallback(targetRole, jobDescription, resumeText, profile, job);
        return new LlmOutcome(fallback, "Smart Heuristic (Add Gemini Key for Live LLM)");
    }

    private SkillGapResponse ensureYouTubeLinks(SkillGapResponse resp) {
        if (resp.youtubeRecommendations() == null || resp.youtubeRecommendations().isEmpty()) {
            return new SkillGapResponse(
                    resp.matchPercentage(),
                    resp.summary(),
                    resp.matchedSkills(),
                    resp.missingSkills(),
                    resp.personalizedRoadmap(),
                    recommendYouTubeChannels(resp.missingSkills()),
                    resp.targetedInterviewQuestions()
            );
        }
        List<YouTubeChannelSuggestion> fixed = resp.youtubeRecommendations().stream()
                .map(yt -> new YouTubeChannelSuggestion(
                        yt.skill(),
                        yt.channelName(),
                        yt.topicFocus(),
                        yt.reason(),
                        (yt.searchUrl() != null && yt.searchUrl().startsWith("https://"))
                                ? yt.searchUrl()
                                : buildYoutubeSearchUrl(yt.channelName() + " " + yt.skill() + " tutorial")
                ))
                .toList();
        return new SkillGapResponse(
                resp.matchPercentage(),
                resp.summary(),
                resp.matchedSkills(),
                resp.missingSkills(),
                resp.personalizedRoadmap(),
                fixed,
                resp.targetedInterviewQuestions()
        );
    }

    SkillGapResponse parseSkillGapJson(String text) throws Exception {
        String cleaned = text == null ? "" : text.trim();
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceFirst("^```(?:json)?\\s*", "").replaceFirst("\\s*```$", "").trim();
        }
        return objectMapper.readValue(cleaned, SkillGapResponse.class);
    }

    private SkillGapResponse buildDeterministicFallback(
            String targetRole,
            String jobDescription,
            String resumeText,
            StudentProfile profile,
            JobPosting job
    ) {
        Set<String> studentSkills = new LinkedHashSet<>(resumeParserService.extractKnownSkills(resumeText));
        if (profile != null && profile.getSkills() != null) {
            studentSkills.addAll(profile.getSkills());
        }

        Set<String> targetSkills = new LinkedHashSet<>();
        if (job != null && job.getRequiredSkills() != null) {
            targetSkills.addAll(job.getRequiredSkills());
        }
        if (job != null && job.getPreferredSkills() != null) {
            targetSkills.addAll(job.getPreferredSkills());
        }
        targetSkills.addAll(resumeParserService.extractKnownSkills(jobDescription));
        if (targetSkills.isEmpty()) {
            targetSkills.addAll(List.of("Java", "Spring Boot", "React", "SQL", "Docker", "System Design", "Git"));
        }

        Set<String> studentLower = new HashSet<>();
        studentSkills.forEach(s -> studentLower.add(s.toLowerCase(Locale.ROOT)));

        List<MatchedSkill> matched = new ArrayList<>();
        List<MissingSkill> missing = new ArrayList<>();

        for (String skill : targetSkills) {
            if (studentLower.contains(skill.toLowerCase(Locale.ROOT))) {
                matched.add(new MatchedSkill(skill, "Verified in Profile"));
            } else {
                boolean isRequired = job != null && job.getRequiredSkills() != null && job.getRequiredSkills().contains(skill);
                missing.add(new MissingSkill(
                        skill,
                        isRequired ? "HIGH" : "MEDIUM",
                        "Required for " + targetRole + " readiness and shortlisting."
                ));
            }
        }

        double pct = targetSkills.isEmpty()
                ? 70.0
                : Math.round((matched.size() * 100.0 / targetSkills.size()) * 10.0) / 10.0;

        List<RoadmapStep> roadmap = buildFallbackRoadmap(targetRole, missing);
        List<YouTubeChannelSuggestion> youtube = recommendYouTubeChannels(missing);
        List<String> questions = buildFallbackQuestions(targetRole, matched, missing);

        String summary = String.format(
                "You match %.0f%% of the target skills for %s (%d matched, %d skill gaps). Follow the curated learning path and YouTube playlists below to close the high-priority gaps.",
                pct, targetRole, matched.size(), missing.size()
        );

        return new SkillGapResponse(pct, summary, matched, missing, roadmap, youtube, questions);
    }

    private List<RoadmapStep> buildFallbackRoadmap(String targetRole, List<MissingSkill> missing) {
        if (missing.isEmpty()) {
            return List.of(
                    new RoadmapStep(1, "Deepen Architecture & Edge Cases", "6 hrs",
                            "Production observability & load-test benchmark",
                            List.of("Review production failure modes for " + targetRole, "Benchmark and document your flagship project")),
                    new RoadmapStep(2, "Mock Interviews & Portfolio Polish", "5 hrs",
                            "ATS resume metric audit + 2 mock interviews",
                            List.of("Complete 2 timed technical mock interviews", "Quantify project impact metrics on your resume"))
            );
        }

        List<RoadmapStep> steps = new ArrayList<>();
        String first = missing.get(0).name();
        steps.add(new RoadmapStep(1, "Core Foundation: " + first, "8 hrs",
                "Hands-on " + first + " starter service on GitHub",
                List.of("Complete crash course & official quickstart for " + first,
                        "Build and push a mini-project using " + first)));

        if (missing.size() > 1) {
            String second = missing.get(1).name();
            steps.add(new RoadmapStep(2, "Applied Integration: " + second, "10 hrs",
                    "Integrate " + first + " + " + second + " end-to-end",
                    List.of("Connect " + second + " with " + first + " in a realistic workflow",
                            "Add automated tests and README architecture diagram")));
        }

        String third = missing.size() > 2 ? missing.get(2).name() : targetRole + " System Design";
        steps.add(new RoadmapStep(steps.size() + 1, "Interview Mastery & " + third, "6 hrs",
                "Mock interview & case-study walkthrough",
                List.of("Practice " + third + " scenarios and trade-off discussions",
                        "Run a timed mock interview tailored to " + targetRole)));
        return steps;
    }

    private List<YouTubeChannelSuggestion> recommendYouTubeChannels(List<MissingSkill> missing) {
        if (missing == null || missing.isEmpty()) {
            return List.of(
                    new YouTubeChannelSuggestion("System Design", "ByteByteGo", "High-Scale Architecture",
                            "Crisp visual breakdowns of real-world backend & distributed systems.",
                            buildYoutubeSearchUrl("ByteByteGo system design interview")),
                    new YouTubeChannelSuggestion("DSA", "take U forward", "Striver's A2Z DSA & Interview Patterns",
                            "Structured placement interview prep used across top engineering campuses.",
                            buildYoutubeSearchUrl("take U forward Striver DSA playlist"))
            );
        }
        List<YouTubeChannelSuggestion> suggestions = new ArrayList<>();
        for (MissingSkill gap : missing.stream().limit(4).toList()) {
            List<String> preset = CURATED_YOUTUBE_CHANNELS.get(gap.name().toLowerCase(Locale.ROOT));
            String channel = preset != null ? preset.get(0) : "freeCodeCamp.org";
            String topic = preset != null ? preset.get(1) : gap.name() + " Complete Hands-On Course";
            suggestions.add(new YouTubeChannelSuggestion(
                    gap.name(),
                    channel,
                    topic,
                    "Closes your " + gap.priority() + "-priority gap in " + gap.name() + " with project-based lessons.",
                    buildYoutubeSearchUrl(channel + " " + gap.name() + " tutorial")
            ));
        }
        return suggestions;
    }

    private List<String> buildFallbackQuestions(String targetRole, List<MatchedSkill> matched, List<MissingSkill> missing) {
        List<String> questions = new ArrayList<>();
        if (!matched.isEmpty()) {
            questions.add("Walk through a challenging feature you built with " + matched.get(0).name() + " and the trade-offs you made.");
        }
        if (!missing.isEmpty()) {
            questions.add("How would you introduce " + missing.get(0).name() + " into a " + targetRole + " stack to improve reliability or speed?");
        }
        questions.add("How do you design, test, and monitor a production service from local dev to cloud deployment?");
        return questions;
    }

    public SkillGapHistoryView toHistoryView(SkillGapAnalysis entity) {
        try {
            SkillGapResponse parsed = objectMapper.readValue(entity.getResponseJson(), SkillGapResponse.class);
            return new SkillGapHistoryView(
                    entity.getId(),
                    entity.getJobId(),
                    entity.getTargetRole(),
                    entity.getMatchPercentage(),
                    entity.getSummary(),
                    entity.getProviderUsed(),
                    parsed,
                    entity.getCompletedTasks(),
                    entity.getCreatedAt()
            );
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to deserialize saved analysis", ex);
        }
    }

    private String buildPrompt(String targetRole, String jobDescription, String resumeText) {
        return """
                Analyze the gap between the student's resume and the target role/job description.
                Target Role: %s

                Job Description:
                %s

                Candidate Resume & Skills:
                %s

                Respond ONLY with a valid JSON object matching this exact schema:
                {
                  "matchPercentage": <number 0 to 100>,
                  "summary": "<2-3 sentence actionable assessment>",
                  "matchedSkills": [{"name": "<skill>", "proficiency": "<Beginner|Intermediate|Advanced>"}],
                  "missingSkills": [{"name": "<skill>", "priority": "<HIGH|MEDIUM|LOW>", "reason": "<why it matters>"}],
                  "personalizedRoadmap": [
                    {
                      "week": 1,
                      "focus": "<milestone title>",
                      "estimatedHours": "<e.g. 8 hrs>",
                      "miniProject": "<concrete hands-on mini project>",
                      "tasks": ["<task 1>", "<task 2>"]
                    }
                  ],
                  "youtubeRecommendations": [
                    {
                      "skill": "<lacking skill>",
                      "channelName": "<real popular tech YouTube channel e.g. TechWorld with Nana, freeCodeCamp.org, Java Brains, ByteByteGo, Corey Schafer, take U forward>",
                      "topicFocus": "<playlist or video topic>",
                      "reason": "<why this channel fits the gap>",
                      "searchUrl": "https://www.youtube.com/results?search_query=<url-encoded query>"
                    }
                  ],
                  "targetedInterviewQuestions": ["<question 1>", "<question 2>", "<question 3>"]
                }
                """.formatted(targetRole, jobDescription, resumeText);
    }

    private String formatJobContext(JobPosting job) {
        return String.format("%s at %s (%s). Description: %s. Required skills: %s. Preferred skills: %s.",
                job.getTitle(),
                job.getCompany(),
                job.getJobType(),
                job.getDescription(),
                String.join(", ", job.getRequiredSkills()),
                String.join(", ", job.getPreferredSkills()));
    }

    private String buildResumeContext(StudentProfile profile) {
        return "Headline: " + nullSafe(profile.getHeadline())
                + "\nSkills: " + String.join(", ", profile.getSkills())
                + "\nResume: " + nullSafe(profile.getResumeText());
    }

    private String buildYoutubeSearchUrl(String query) {
        return "https://www.youtube.com/results?search_query=" + URLEncoder.encode(query, StandardCharsets.UTF_8);
    }

    public boolean hasValidKey(String key) {
        return key != null && !key.isBlank()
                && !"not-configured".equalsIgnoreCase(key.trim())
                && !"mock-key".equalsIgnoreCase(key.trim());
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v.trim();
            }
        }
        return "";
    }

    private String nullSafe(String s) {
        return s == null ? "" : s;
    }
}
