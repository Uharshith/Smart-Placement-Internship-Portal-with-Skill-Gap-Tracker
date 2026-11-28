package com.placement.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.placement.dto.PortalDtos.AtsReport;
import com.placement.entity.StudentProfile;
import com.placement.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Evaluates a student's resume against standard Applicant Tracking System (ATS) heuristics:
 * Keyword density, Formatting/Contact signals, Measurable Impact verbs/metrics, and Completeness.
 */
@Service
@RequiredArgsConstructor
public class AtsScoringService {

    private static final List<String> ACTION_VERBS = List.of(
            "built", "designed", "developed", "implemented", "architected", "deployed",
            "optimized", "reduced", "improved", "automated", "engineered", "integrated",
            "led", "created", "launched", "scaled", "tested", "mentored"
    );

    private static final Pattern METRIC_PATTERN = Pattern.compile("(\\d+%|\\d+x|\\d+\\s*(ms|users|requests|hours|days|k|mb))");

    private final ObjectMapper objectMapper;

    public AtsReport evaluate(User student, StudentProfile profile) {
        String resume = profile.getResumeText() != null ? profile.getResumeText() : "";
        String lower = resume.toLowerCase(Locale.ROOT);
        int skillCount = profile.getSkills() != null ? profile.getSkills().size() : 0;

        // 1. Keyword & Technical Skill Score (0 - 30)
        int keywordScore = Math.min(30, skillCount * 4 + (resume.length() > 150 ? 6 : 0));

        // 2. Formatting & Contact Links Score (0 - 20)
        int formattingScore = 6;
        if (student.getEmail() != null || lower.contains("@")) formattingScore += 4;
        if ((profile.getGithubUrl() != null && !profile.getGithubUrl().isBlank()) || lower.contains("github")) formattingScore += 5;
        if ((profile.getLinkedinUrl() != null && !profile.getLinkedinUrl().isBlank()) || lower.contains("linkedin")) formattingScore += 5;
        formattingScore = Math.min(20, formattingScore);

        // 3. Action Verbs & Quantifiable Impact Score (0 - 25)
        long verbHits = ACTION_VERBS.stream().filter(lower::contains).count();
        int metricHits = 0;
        Matcher m = METRIC_PATTERN.matcher(lower);
        while (m.find()) {
            metricHits++;
        }
        int impactScore = Math.min(25, (int) (verbHits * 3) + Math.min(10, metricHits * 4));

        // 4. Section Completeness & Academic Context Score (0 - 25)
        int completenessScore = 5;
        if (resume.length() >= 120) completenessScore += 6;
        if (lower.contains("project") || lower.contains("built")) completenessScore += 5;
        if (lower.contains("intern") || lower.contains("experience") || lower.contains("hackathon")) completenessScore += 5;
        if (student.getCgpa() != null || lower.contains("cgpa") || lower.contains("b.tech")) completenessScore += 4;
        completenessScore = Math.min(25, completenessScore);

        int overall = Math.min(100, keywordScore + formattingScore + impactScore + completenessScore);

        List<String> suggestions = new ArrayList<>();
        if (skillCount < 6) {
            suggestions.add("Add at least 6–8 verified technical skills matching your target role.");
        }
        if (metricHits == 0) {
            suggestions.add("Quantify project results with numbers (e.g., 'Reduced API latency by 35%' or 'Handled 500+ users').");
        }
        if (verbHits < 3) {
            suggestions.add("Start bullet points with strong ATS action verbs like Architected, Automated, Deployed, or Optimized.");
        }
        if (profile.getGithubUrl() == null || profile.getGithubUrl().isBlank()) {
            suggestions.add("Include your GitHub and LinkedIn URLs so ATS parsers and recruiters can verify projects.");
        }
        if (profile.getResumeFileName() == null || profile.getResumeFileName().isBlank()) {
            suggestions.add("Upload a clean, single-column PDF resume for full Apache PDFBox ATS verification.");
        }
        if (suggestions.isEmpty()) {
            suggestions.add("Strong ATS structure! Tailor your top 3 skills to each job description before applying.");
        }

        return new AtsReport(overall, keywordScore, formattingScore, impactScore, completenessScore, suggestions);
    }

    public String toJson(AtsReport report) {
        try {
            return objectMapper.writeValueAsString(report);
        } catch (Exception ex) {
            return "{}";
        }
    }

    public AtsReport parseOrEvaluate(User student, StudentProfile profile) {
        if (profile.getAtsBreakdownJson() != null && !profile.getAtsBreakdownJson().isBlank()) {
            try {
                return objectMapper.readValue(profile.getAtsBreakdownJson(), AtsReport.class);
            } catch (Exception ignored) {
            }
        }
        return evaluate(student, profile);
    }
}
