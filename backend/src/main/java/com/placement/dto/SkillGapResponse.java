package com.placement.dto;

import java.util.List;

public record SkillGapResponse(
        double matchPercentage,
        String summary,
        List<MatchedSkill> matchedSkills,
        List<MissingSkill> missingSkills,
        List<RoadmapStep> personalizedRoadmap,
        List<YouTubeChannelSuggestion> youtubeRecommendations,
        List<String> targetedInterviewQuestions
) {
    public record MatchedSkill(String name, String proficiency) {}

    public record MissingSkill(String name, String priority, String reason) {}

    public record RoadmapStep(
            int week,
            String focus,
            String estimatedHours,
            String miniProject,
            List<String> tasks
    ) {}

    public record YouTubeChannelSuggestion(
            String skill,
            String channelName,
            String topicFocus,
            String reason,
            String searchUrl
    ) {}
}
