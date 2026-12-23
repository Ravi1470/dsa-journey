package com.dsajourney;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class DsaJourneyIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullUserJourneyAndDatasetVerification() throws Exception {
        // 1. Register User A
        MvcResult regA = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Alice\",\"email\":\"alice@example.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        String tokenA = objectMapper.readTree(regA.getResponse().getContentAsString()).get("token").asText();

        // 2. Verify all 495 A2Z items are seeded
        MvcResult reportRes = mockMvc.perform(get("/api/dataset/report")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode report = objectMapper.readTree(reportRes.getResponse().getContentAsString());
        assertThat(report.get("totalQuestions").asLong()).isEqualTo(495L);
        assertThat(report.get("totalTopics").asLong()).isEqualTo(20L);
        assertThat(report.get("verifiedLeetCode").asLong()).isEqualTo(291L);
        assertThat(report.get("missingLinks").asLong()).isEqualTo(0L);

        // 3. Get first question and mark SOLVED for Alice
        MvcResult qRes = mockMvc.perform(get("/api/questions?page=0&size=5")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();
        long qId = objectMapper.readTree(qRes.getResponse().getContentAsString()).get("content").get(0).get("id").asLong();

        mockMvc.perform(put("/api/progress/" + qId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SOLVED\",\"personalNotes\":\"Solved cleanly!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SOLVED"));

        // 4. Mark question for revision and record a revision
        mockMvc.perform(post("/api/revision/" + qId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"notes\":\"Review edge cases\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questionId").value(qId));

        mockMvc.perform(put("/api/revision/" + qId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"markCompleted\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revisionCount").value(1));

        // 5. Verify dashboard reflects Alice's progress
        mockMvc.perform(get("/api/analytics/dashboard")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.solvedQuestions").value(1))
                .andExpect(jsonPath("$.summary.totalQuestions").value(495));

        // 6. Register User B and verify progress isolation (0 solved)
        MvcResult regB = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bob\",\"email\":\"bob@example.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        String tokenB = objectMapper.readTree(regB.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/analytics/dashboard")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.solvedQuestions").value(0));
    }
}
