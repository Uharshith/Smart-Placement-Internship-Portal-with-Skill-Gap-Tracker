package com.placement.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    @Value("${app.ai.gemini.api-key:}")
    private String geminiKey;

    @Value("${app.ai.gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    @GetMapping
    public Map<String, Object> health() {
        boolean configured = geminiKey != null && !geminiKey.isBlank() && !"not-configured".equalsIgnoreCase(geminiKey);
        return Map.of(
                "status", "UP",
                "service", "SkillBridge AI Placement Portal",
                "geminiConfigured", configured,
                "geminiModel", geminiModel
        );
    }
}
