package com.placement.controller;

import com.placement.dto.PortalDtos.AiChatRequest;
import com.placement.dto.PortalDtos.AiChatResponse;
import com.placement.dto.PortalDtos.ChatMessageTurn;
import com.placement.entity.Role;
import com.placement.entity.StudentProfile;
import com.placement.entity.User;
import com.placement.repository.JobPostingRepository;
import com.placement.repository.StudentProfileRepository;
import com.placement.service.AiSkillGapService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;

/**
 * Spring AI powered Doubt-Clarification & Placement Assistant Chatbot.
 * Uses Google Gemini via Spring AI ChatClient with personalized student/recruiter/TPO context.
 */
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Slf4j
public class AiChatController {

    private final AiSkillGapService aiSkillGapService;
    private final StudentProfileRepository profileRepository;
    private final JobPostingRepository jobRepository;

    @Value("${app.ai.gemini.model:gemini-2.5-flash}")
    private String geminiModel;

    @PostMapping("/chat")
    public AiChatResponse chat(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody AiChatRequest req
    ) {
        String contextPrompt = buildUserContext(user);
        String historyText = formatHistory(req.history());

        ChatClient client = aiSkillGapService.resolveClient(req.apiKey());
        if (client != null) {
            try {
                String answer = client.prompt()
                        .system("""
                                You are SkillBridge Copilot, an encouraging and practical AI Placement & Career Doubt Assistant.
                                Give concise, accurate, step-by-step answers (with learning tips or YouTube channel ideas when relevant).
                                Active User Context:
                                %s
                                """.formatted(contextPrompt))
                        .user(historyText + "\nUser Question: " + req.message())
                        .call()
                        .content();

                return new AiChatResponse(answer, "Spring AI · " + geminiModel, true);
            } catch (Exception ex) {
                log.warn("Spring AI Gemini chat call failed, returning smart offline answer: {}", ex.getMessage());
            }
        }

        return new AiChatResponse(
                buildOfflineClarification(user, req.message()),
                "Smart Offline Mentor (Add Gemini Key for Live Spring AI)",
                false
        );
    }

    private String buildUserContext(User user) {
        if (user == null) {
            return "Guest user";
        }
        StringBuilder sb = new StringBuilder();
        sb.append("Name: ").append(user.getFullName())
                .append(", Role: ").append(user.getRole())
                .append(", College: ").append(user.getCollegeName() != null ? user.getCollegeName() : "N/A");

        if (user.getRole() == Role.ROLE_STUDENT) {
            StudentProfile p = profileRepository.findByUser(user).orElse(null);
            sb.append(", Dept: ").append(user.getDepartment())
                    .append(", CGPA: ").append(user.getCgpa());
            if (p != null) {
                sb.append(", Target Role: ").append(p.getTargetRole())
                        .append(", ATS Score: ").append(p.getAtsScore()).append("/100")
                        .append(", Skills: ").append(String.join(", ", p.getSkills()));
            }
        } else if (user.getRole() == Role.ROLE_RECRUITER) {
            sb.append(", Company: ").append(user.getCompanyName());
        }
        sb.append(", Open Campus Jobs: ").append(jobRepository.findByOpenTrueOrderByCreatedAtDesc().size());
        return sb.toString();
    }

    private String formatHistory(List<ChatMessageTurn> history) {
        if (history == null || history.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder("Recent Conversation:\n");
        int start = Math.max(0, history.size() - 6);
        for (int i = start; i < history.size(); i++) {
            ChatMessageTurn turn = history.get(i);
            sb.append(turn.role()).append(": ").append(turn.content()).append("\n");
        }
        return sb.toString();
    }

    private String buildOfflineClarification(User user, String question) {
        String q = question.toLowerCase(Locale.ROOT);
        if (q.contains("ats")) {
            StudentProfile p = user != null ? profileRepository.findByUser(user).orElse(null) : null;
            int ats = p != null ? p.getAtsScore() : 70;
            return "Your current ATS Score is " + ats + "/100. To boost it above 85: (1) Include measurable metrics like '% latency reduction' or 'users served', (2) Use strong action verbs (Architected, Deployed, Automated), and (3) Ensure GitHub/LinkedIn links and target job keywords appear cleanly in your PDF resume.";
        }
        if (q.contains("youtube") || q.contains("learn") || q.contains("docker") || q.contains("kubernetes") || q.contains("roadmap")) {
            return "For fast placement upskilling, try these top YouTube channels: TechWorld with Nana (Docker/Kubernetes/CI-CD), Java Brains & Telusko (Java/Spring Boot), freeCodeCamp.org (React/AWS/Python), ByteByteGo (System Design), and take U forward (DSA). Run the Skill-Gap Tracker to get a tailored week-by-week plan!";
        }
        if (q.contains("register") || q.contains("t&p") || q.contains("college")) {
            return "Students are registered exclusively by their College T&P Faculty so campus eligibility, CGPA, and placement/internship counts stay verified. Once your T&P Faculty adds your college email, you can sign in and upload your resume.";
        }
        return "Great question! Add your Gemini API key in the top Gemini Settings bar for full Spring AI (gemini-2.5-flash) responses. Meanwhile, you can upload your PDF resume to check your ATS score, run the Skill-Gap Tracker for YouTube learning paths, or browse matched jobs.";
    }
}
