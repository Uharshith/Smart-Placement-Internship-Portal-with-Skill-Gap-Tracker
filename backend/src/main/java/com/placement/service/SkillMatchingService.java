package com.placement.service;

import com.placement.entity.JobPosting;
import com.placement.entity.StudentProfile;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class SkillMatchingService {

    public record MatchResult(
            double score,
            Set<String> matchedSkills,
            Set<String> missingSkills
    ) {}

    public MatchResult evaluate(StudentProfile profile, JobPosting job) {
        Set<String> studentSkills = new LinkedHashSet<>();
        if (profile != null && profile.getSkills() != null) {
            studentSkills.addAll(profile.getSkills());
        }
        String resumeLower = profile != null && profile.getResumeText() != null
                ? profile.getResumeText().toLowerCase(Locale.ROOT)
                : "";

        Set<String> studentNormalized = studentSkills.stream()
                .map(s -> s.trim().toLowerCase(Locale.ROOT))
                .collect(Collectors.toSet());

        Set<String> required = job.getRequiredSkills() != null ? job.getRequiredSkills() : Set.of();
        Set<String> preferred = job.getPreferredSkills() != null ? job.getPreferredSkills() : Set.of();

        Set<String> matched = new LinkedHashSet<>();
        Set<String> missing = new LinkedHashSet<>();

        int totalWeight = 0;
        int matchedWeight = 0;

        for (String req : required) {
            totalWeight += 2;
            if (hasSkill(req, studentNormalized, resumeLower)) {
                matched.add(req);
                matchedWeight += 2;
            } else {
                missing.add(req);
            }
        }

        for (String pref : preferred) {
            totalWeight += 1;
            if (hasSkill(pref, studentNormalized, resumeLower)) {
                matched.add(pref);
                matchedWeight += 1;
            }
        }

        double score = totalWeight == 0 ? 75.0 : Math.round((matchedWeight * 100.0 / totalWeight) * 10.0) / 10.0;
        return new MatchResult(score, matched, missing);
    }

    private boolean hasSkill(String skill, Set<String> studentNormalized, String resumeLower) {
        String norm = skill.trim().toLowerCase(Locale.ROOT);
        if (studentNormalized.contains(norm)) {
            return true;
        }
        return !resumeLower.isBlank() && resumeLower.contains(norm);
    }
}
