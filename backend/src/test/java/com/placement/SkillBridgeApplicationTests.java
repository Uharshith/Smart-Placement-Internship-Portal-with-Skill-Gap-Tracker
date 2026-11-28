package com.placement;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SkillBridgeApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetToken(String email, String password) throws Exception {
        String body = """
                {"email":"%s","password":"%s"}
                """.formatted(email, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void studentsCannotSelfRegisterWithoutTpoFaculty() throws Exception {
        String selfReg = """
                {
                  "fullName": "Unauthorized Student",
                  "email": "rogue@campus.edu",
                  "password": "password123",
                  "role": "ROLE_STUDENT"
                }
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(selfReg))
                .andExpect(status().isForbidden());
    }

    @Test
    void tpoRegistersStudentAndStudentUsesAtsSkillGapAndAiChat() throws Exception {
        String tpoToken = loginAndGetToken("tpo@campus.edu", "demo123");

        String regStudent = """
                {
                  "fullName": "Kiran Patel",
                  "email": "kiran.patel@rvce.edu",
                  "rollNumber": "1RV23CS099",
                  "department": "Computer Science",
                  "cgpa": 8.6,
                  "graduationYear": 2027,
                  "initialPassword": "kiran123",
                  "targetRole": "Cloud Backend Engineer"
                }
                """;
        mockMvc.perform(post("/api/admin/students")
                        .header("Authorization", "Bearer " + tpoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regStudent))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rollNumber").value("1RV23CS099"))
                .andExpect(jsonPath("$.collegeName").value("RV College of Engineering"));

        String studentToken = loginAndGetToken("kiran.patel@rvce.edu", "kiran123");

        mockMvc.perform(get("/api/student/profile")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.atsScore").isNumber())
                .andExpect(jsonPath("$.atsReport.overallScore").isNumber());

        String analyzeReq = """
                {
                  "targetRole": "Cloud DevOps Engineer",
                  "jobDescription": "Seeking engineer with Java, Spring Boot, Docker, Kubernetes, Terraform, AWS."
                }
                """;
        MvcResult res = mockMvc.perform(post("/api/skill-gap/analyze")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(analyzeReq))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.analysis.youtubeRecommendations").isArray())
                .andExpect(jsonPath("$.analysis.personalizedRoadmap").isArray())
                .andReturn();

        long analysisId = objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
        mockMvc.perform(post("/api/skill-gap/" + analysisId + "/tasks/W1-T0/toggle")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk());

        String chatReq = """
                {"message":"How do I improve my ATS score?"}
                """;
        mockMvc.perform(post("/api/ai/chat")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(chatReq))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").isNotEmpty());
    }

    @Test
    void recruiterAndTpoOverviewTrackPlacedAndInternships() throws Exception {
        String recruiterToken = loginAndGetToken("talent@techcorp.io", "demo123");
        MvcResult jobsRes = mockMvc.perform(get("/api/recruiter/jobs")
                        .header("Authorization", "Bearer " + recruiterToken))
                .andExpect(status().isOk())
                .andReturn();
        long firstJobId = objectMapper.readTree(jobsRes.getResponse().getContentAsString()).get(0).get("id").asLong();

        mockMvc.perform(get("/api/recruiter/jobs/" + firstJobId + "/applicants")
                        .header("Authorization", "Bearer " + recruiterToken))
                .andExpect(status().isOk());

        String adminToken = loginAndGetToken("tpo@campus.edu", "demo123");
        MvcResult overview = mockMvc.perform(get("/api/admin/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.placedFullTimeCount").value(1))
                .andExpect(jsonPath("$.internshipCount").value(1))
                .andReturn();

        JsonNode overviewJson = objectMapper.readTree(overview.getResponse().getContentAsString());
        assertThat(overviewJson.get("skillGapHeatmap").size()).isGreaterThan(0);
    }
}
