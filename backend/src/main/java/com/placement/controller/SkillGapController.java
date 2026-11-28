package com.placement.controller;

import com.placement.dto.PortalDtos.SkillGapAnalyzeRequest;
import com.placement.dto.PortalDtos.SkillGapHistoryView;
import com.placement.entity.SkillGapAnalysis;
import com.placement.entity.StudentProfile;
import com.placement.entity.User;
import com.placement.repository.SkillGapAnalysisRepository;
import com.placement.repository.StudentProfileRepository;
import com.placement.service.AiSkillGapService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/skill-gap")
@RequiredArgsConstructor
public class SkillGapController {

    private final AiSkillGapService aiSkillGapService;
    private final SkillGapAnalysisRepository analysisRepository;
    private final StudentProfileRepository profileRepository;

    @PostMapping("/analyze")
    public SkillGapHistoryView analyze(
            @AuthenticationPrincipal User user,
            @RequestBody SkillGapAnalyzeRequest req
    ) {
        return aiSkillGapService.analyzeAndSave(user, req);
    }

    @GetMapping("/history")
    public List<SkillGapHistoryView> history(@AuthenticationPrincipal User user) {
        return analysisRepository.findByStudentOrderByCreatedAtDesc(user)
                .stream()
                .map(aiSkillGapService::toHistoryView)
                .toList();
    }

    @PostMapping("/{analysisId}/tasks/{taskKey}/toggle")
    public SkillGapHistoryView toggleTask(
            @AuthenticationPrincipal User user,
            @PathVariable Long analysisId,
            @PathVariable String taskKey
    ) {
        SkillGapAnalysis analysis = analysisRepository.findById(analysisId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Analysis not found"));

        if (!analysis.getStudent().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed");
        }

        if (analysis.getCompletedTasks().contains(taskKey)) {
            analysis.getCompletedTasks().remove(taskKey);
        } else {
            analysis.getCompletedTasks().add(taskKey);
            StudentProfile profile = profileRepository.findByUser(user).orElse(null);
            if (profile != null) {
                profile.setReadinessScore(Math.min(100.0, Math.round((profile.getReadinessScore() + 2.5) * 10.0) / 10.0));
                profileRepository.save(profile);
            }
        }

        analysis = analysisRepository.save(analysis);
        return aiSkillGapService.toHistoryView(analysis);
    }
}
