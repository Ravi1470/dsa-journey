package com.dsajourney.service;

import com.dsajourney.dto.TrackerDtos.DatasetReportDto;
import com.dsajourney.entity.Question;
import com.dsajourney.entity.Subtopic;
import com.dsajourney.entity.Topic;
import com.dsajourney.repository.QuestionRepository;
import com.dsajourney.repository.SubtopicRepository;
import com.dsajourney.repository.TopicRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@Service
public class DatasetImportService {

    private static final Logger log = LoggerFactory.getLogger(DatasetImportService.class);

    private final TopicRepository topicRepository;
    private final SubtopicRepository subtopicRepository;
    private final QuestionRepository questionRepository;
    private final ObjectMapper objectMapper;
    private final String seedPath;
    private final boolean autoSeed;

    public DatasetImportService(
            TopicRepository topicRepository,
            SubtopicRepository subtopicRepository,
            QuestionRepository questionRepository,
            ObjectMapper objectMapper,
            @Value("${app.dataset.seed-path}") String seedPath,
            @Value("${app.dataset.auto-seed:true}") boolean autoSeed
    ) {
        this.topicRepository = topicRepository;
        this.subtopicRepository = subtopicRepository;
        this.questionRepository = questionRepository;
        this.objectMapper = objectMapper;
        this.seedPath = seedPath;
        this.autoSeed = autoSeed;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void seedOnStartup() {
        if (!autoSeed) {
            return;
        }
        if (questionRepository.count() > 0) {
            log.info("Dataset already seeded ({} questions present).", questionRepository.count());
            return;
        }
        Path path = resolveSeedPath();
        if (path != null && Files.exists(path)) {
            try (InputStream is = Files.newInputStream(path)) {
                Map<String, Object> result = importJsonStream(is);
                log.info("Auto-seeded dataset from {}: {}", path, result);
                return;
            } catch (Exception e) {
                log.error("Failed to auto-seed dataset from {}", path, e);
            }
        }
        ClassPathResource classpathSeed = new ClassPathResource("seed-data/striver_a2z_dataset.json");
        if (classpathSeed.exists()) {
            try (InputStream is = classpathSeed.getInputStream()) {
                Map<String, Object> result = importJsonStream(is);
                log.info("Auto-seeded dataset from classpath seed-data/striver_a2z_dataset.json: {}", result);
            } catch (Exception e) {
                log.error("Failed to auto-seed dataset from classpath", e);
            }
        } else {
            log.warn("Dataset seed file not found at {} or classpath", seedPath);
        }
    }

    private Path resolveSeedPath() {
        Path direct = Paths.get(seedPath).normalize();
        if (Files.exists(direct)) return direct;
        Path alt = Paths.get("database/seed-data/striver_a2z_dataset.json").normalize();
        if (Files.exists(alt)) return alt;
        Path alt2 = Paths.get("../database/seed-data/striver_a2z_dataset.json").normalize();
        if (Files.exists(alt2)) return alt2;
        return null;
    }

    @Transactional
    public Map<String, Object> importJsonStream(InputStream is) throws Exception {
        JsonNode root = objectMapper.readTree(is);
        JsonNode topicsNode = root.get("topics");
        JsonNode questionsNode = root.get("questions");

        Map<String, Topic> topicCache = new HashMap<>();
        if (topicsNode != null && topicsNode.isArray()) {
            for (JsonNode tNode : topicsNode) {
                String extKey = tNode.path("externalKey").asText();
                Topic topic = topicRepository.findByExternalKey(extKey).orElseGet(Topic::new);
                topic.setExternalKey(extKey);
                topic.setName(tNode.path("name").asText());
                topic.setDescription(tNode.path("description").asText(""));
                topic.setDisplayOrder(tNode.path("displayOrder").asInt());
                topic = topicRepository.save(topic);
                topicCache.put(extKey, topic);
            }
        }

        return upsertQuestionsFromNodes(questionsNode, topicCache);
    }

    @Transactional
    public Map<String, Object> importCsvStream(InputStream is) throws Exception {
        CSVFormat format = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).build();
        try (CSVParser parser = new CSVParser(new InputStreamReader(is, StandardCharsets.UTF_8), format)) {
            List<Map<String, Object>> rows = new ArrayList<>();
            int seq = 0;
            for (CSVRecord rec : parser) {
                seq++;
                Map<String, Object> m = new HashMap<>();
                m.put("externalKey", rec.isMapped("externalKey") ? rec.get("externalKey") : "csv-" + seq);
                m.put("questionNumber", rec.isMapped("questionNumber") ? Integer.parseInt(rec.get("questionNumber")) : seq);
                m.put("displayOrder", seq);
                m.put("stepOrder", rec.isMapped("stepOrder") ? Integer.parseInt(rec.get("stepOrder")) : 1);
                m.put("topicExternalKey", "step-" + m.get("stepOrder"));
                m.put("topicName", rec.get("topicName"));
                m.put("subtopicName", rec.get("subtopicName"));
                m.put("title", rec.get("title"));
                m.put("difficulty", rec.isMapped("difficulty") ? rec.get("difficulty") : "MEDIUM");
                m.put("platform", rec.isMapped("platform") ? rec.get("platform") : "TUF");
                m.put("problemUrl", rec.isMapped("problemUrl") ? rec.get("problemUrl") : "");
                m.put("originalSourceUrl", rec.isMapped("originalSourceUrl") ? rec.get("originalSourceUrl") : "");
                m.put("tufArticleUrl", rec.isMapped("tufArticleUrl") ? rec.get("tufArticleUrl") : "");
                m.put("leetcodeUrl", rec.isMapped("leetcodeUrl") ? rec.get("leetcodeUrl") : "");
                m.put("gfgUrl", rec.isMapped("gfgUrl") ? rec.get("gfgUrl") : "");
                m.put("linkVerificationStatus", rec.isMapped("linkVerificationStatus") ? rec.get("linkVerificationStatus") : "UNVERIFIED");
                rows.add(m);
            }
            JsonNode arr = objectMapper.valueToTree(rows);
            return upsertQuestionsFromNodes(arr, new HashMap<>());
        }
    }

    private Map<String, Object> upsertQuestionsFromNodes(JsonNode questionsNode, Map<String, Topic> topicCache) {
        int inserted = 0;
        int updated = 0;
        int duplicatesSkipped = 0;
        int missingLinks = 0;
        Set<String> seenKeys = new HashSet<>();
        Map<String, Subtopic> subtopicCache = new HashMap<>();
        Map<Long, Integer> subtopicNextOrder = new HashMap<>();
        Map<String, Question> existingQuestionsByKey = new HashMap<>();
        for (Question eq : questionRepository.findAll()) {
            existingQuestionsByKey.put(eq.getExternalKey(), eq);
        }
        List<Question> toSave = new ArrayList<>();

        if (questionsNode == null || !questionsNode.isArray()) {
            return Map.of("inserted", 0, "updated", 0, "duplicatesSkipped", 0, "missingLinks", 0);
        }

        for (JsonNode qNode : questionsNode) {
            String extKey = qNode.path("externalKey").asText("").trim();
            if (extKey.isEmpty() || !seenKeys.add(extKey)) {
                duplicatesSkipped++;
                continue;
            }

            int stepOrder = qNode.path("stepOrder").asInt(1);
            String topicKey = qNode.path("topicExternalKey").asText("step-" + stepOrder);
            String topicName = qNode.path("topicName").asText("Module " + stepOrder);

            Topic topic = topicCache.get(topicKey);
            if (topic == null) {
                topic = topicRepository.findByExternalKey(topicKey).orElseGet(() -> {
                    Topic t = new Topic();
                    t.setExternalKey(topicKey);
                    t.setName(topicName);
                    t.setDescription("Striver A2Z DSA Sheet - Step " + stepOrder + ": " + topicName);
                    t.setDisplayOrder(stepOrder);
                    return topicRepository.save(t);
                });
                topicCache.put(topicKey, topic);
            }

            String subName = qNode.path("subtopicName").asText(topicName).trim();
            String subKey = slugify(subName);
            String subCacheKey = topic.getId() + ":" + subKey;
            Subtopic subtopic = subtopicCache.get(subCacheKey);
            if (subtopic == null) {
                final Topic finalTopic = topic;
                subtopic = subtopicRepository.findByTopicIdAndExternalKey(topic.getId(), subKey).orElseGet(() -> {
                    int nextOrder = subtopicNextOrder.compute(finalTopic.getId(), (k, v) -> v == null ? (subtopicRepository.findByTopicIdOrderByDisplayOrderAsc(k).size() + 1) : v + 1);
                    Subtopic st = new Subtopic();
                    st.setTopic(finalTopic);
                    st.setExternalKey(subKey);
                    st.setName(subName);
                    st.setDisplayOrder(nextOrder);
                    return subtopicRepository.save(st);
                });
                subtopicCache.put(subCacheKey, subtopic);
            }

            Question existing = existingQuestionsByKey.get(extKey);
            Question q = existing != null ? existing : new Question();
            boolean isNew = existing == null;

            q.setExternalKey(extKey);
            q.setTopic(topic);
            q.setSubtopic(subtopic);
            q.setQuestionNumber(qNode.path("questionNumber").asInt(1));
            q.setDisplayOrder(qNode.path("displayOrder").asInt(q.getQuestionNumber()));
            q.setTitle(qNode.path("title").asText().trim());
            q.setDifficulty(parseDifficulty(qNode.path("difficulty").asText("MEDIUM")));

            String problemUrl = emptyToNull(qNode.path("problemUrl").asText(""));
            if (problemUrl == null || !isValidHttpUrl(problemUrl)) {
                missingLinks++;
                q.setPlatform(Question.Platform.UNAVAILABLE);
                q.setProblemUrl(null);
                q.setLinkVerificationStatus(Question.LinkVerificationStatus.UNAVAILABLE);
            } else {
                q.setPlatform(parsePlatform(qNode.path("platform").asText("TUF")));
                q.setProblemUrl(problemUrl);
                q.setLinkVerificationStatus(parseLinkStatus(qNode.path("linkVerificationStatus").asText("UNVERIFIED")));
            }

            q.setOriginalSourceUrl(emptyToNull(qNode.path("originalSourceUrl").asText("")));
            q.setTufArticleUrl(emptyToNull(qNode.path("tufArticleUrl").asText("")));
            q.setLeetcodeUrl(emptyToNull(qNode.path("leetcodeUrl").asText("")));
            q.setGfgUrl(emptyToNull(qNode.path("gfgUrl").asText("")));

            toSave.add(q);
            if (isNew) inserted++; else updated++;
        }

        questionRepository.saveAll(toSave);

        return Map.of(
                "inserted", inserted,
                "updated", updated,
                "duplicatesSkipped", duplicatesSkipped,
                "missingLinks", missingLinks,
                "totalInDatabase", questionRepository.count()
        );
    }

    public DatasetReportDto getDatasetReport() {
        List<Question> all = questionRepository.findAll();
        long total = all.size();
        long topics = topicRepository.count();
        long verifiedLc = all.stream().filter(q -> q.getPlatform() == Question.Platform.LEETCODE && q.getLinkVerificationStatus() == Question.LinkVerificationStatus.VERIFIED).count();
        long verifiedGfg = all.stream().filter(q -> q.getPlatform() == Question.Platform.GFG && q.getLinkVerificationStatus() == Question.LinkVerificationStatus.VERIFIED).count();
        long verifiedTuf = all.stream().filter(q -> q.getPlatform() == Question.Platform.TUF && q.getLinkVerificationStatus() == Question.LinkVerificationStatus.VERIFIED).count();
        long unverified = all.stream().filter(q -> q.getLinkVerificationStatus() == Question.LinkVerificationStatus.UNVERIFIED).count();
        long missing = all.stream().filter(q -> q.getLinkVerificationStatus() == Question.LinkVerificationStatus.UNAVAILABLE || q.getProblemUrl() == null).count();
        return new DatasetReportDto(total, topics, verifiedLc, verifiedGfg, verifiedTuf, unverified, missing);
    }

    private String emptyToNull(String s) {
        return (s == null || s.trim().isEmpty()) ? null : s.trim();
    }

    private boolean isValidHttpUrl(String u) {
        return u.startsWith("https://") || u.startsWith("http://");
    }

    private Question.Difficulty parseDifficulty(String s) {
        try {
            return Question.Difficulty.valueOf(s.trim().toUpperCase());
        } catch (Exception e) {
            return Question.Difficulty.MEDIUM;
        }
    }

    private Question.Platform parsePlatform(String s) {
        try {
            return Question.Platform.valueOf(s.trim().toUpperCase());
        } catch (Exception e) {
            return Question.Platform.OTHER;
        }
    }

    private Question.LinkVerificationStatus parseLinkStatus(String s) {
        try {
            return Question.LinkVerificationStatus.valueOf(s.trim().toUpperCase());
        } catch (Exception e) {
            return Question.LinkVerificationStatus.UNVERIFIED;
        }
    }

    private String slugify(String input) {
        String s = input.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        return s.length() > 140 ? s.substring(0, 140) : (s.isEmpty() ? "general" : s);
    }
}
