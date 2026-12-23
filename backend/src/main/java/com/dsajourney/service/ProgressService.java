package com.dsajourney.service;

import com.dsajourney.dto.TrackerDtos.*;
import com.dsajourney.entity.*;
import com.dsajourney.exception.ApiException;
import com.dsajourney.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.StringWriter;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ProgressService {

    private final UserProgressRepository userProgressRepository;
    private final QuestionRepository questionRepository;
    private final RevisionRepository revisionRepository;
    private final DailyActivityRepository dailyActivityRepository;
    private final StudyGoalsRepository studyGoalsRepository;
    private final AuthService authService;
    private final ObjectMapper objectMapper;

    public ProgressService(
            UserProgressRepository userProgressRepository,
            QuestionRepository questionRepository,
            RevisionRepository revisionRepository,
            DailyActivityRepository dailyActivityRepository,
            StudyGoalsRepository studyGoalsRepository,
            AuthService authService,
            ObjectMapper objectMapper
    ) {
        this.userProgressRepository = userProgressRepository;
        this.questionRepository = questionRepository;
        this.revisionRepository = revisionRepository;
        this.dailyActivityRepository = dailyActivityRepository;
        this.studyGoalsRepository = studyGoalsRepository;
        this.authService = authService;
        this.objectMapper = objectMapper;
    }

    public List<ProgressResponse> getAllProgress() {
        User user = authService.getCurrentUserEntity();
        return userProgressRepository.findByUserId(user.getId()).stream()
                .map(up -> new ProgressResponse(
                        up.getQuestion().getId(),
                        up.getStatus().name(),
                        up.getPersonalNotes(),
                        up.getSolvedAt(),
                        up.getUpdatedAt()
                ))
                .toList();
    }

    @Transactional
    public ProgressResponse updateProgress(Long questionId, UpdateProgressRequest req) {
        User user = authService.getCurrentUserEntity();
        Question question = questionRepository.findById(questionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Question not found"));

        UserProgress up = userProgressRepository.findByUserIdAndQuestionId(user.getId(), questionId)
                .orElseGet(() -> {
                    UserProgress created = new UserProgress();
                    created.setUser(user);
                    created.setQuestion(question);
                    created.setStatus(UserProgress.Status.NOT_STARTED);
                    return created;
                });

        UserProgress.Status oldStatus = up.getStatus();
        UserProgress.Status newStatus = oldStatus;
        if (req.status() != null && !req.status().isBlank()) {
            try {
                newStatus = UserProgress.Status.valueOf(req.status().trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid progress status: " + req.status());
            }
            up.setStatus(newStatus);
        }

        if (req.personalNotes() != null) {
            up.setPersonalNotes(req.personalNotes());
        }

        LocalDate today = LocalDate.now();
        if (newStatus == UserProgress.Status.SOLVED && oldStatus != UserProgress.Status.SOLVED) {
            up.setSolvedAt(Instant.now());
            adjustDailySolved(user, today, 1);
        } else if (newStatus == UserProgress.Status.NOT_STARTED && oldStatus == UserProgress.Status.SOLVED) {
            if (up.getSolvedAt() != null) {
                LocalDate solvedDay = up.getSolvedAt().atZone(ZoneId.systemDefault()).toLocalDate();
                if (solvedDay.equals(today)) {
                    adjustDailySolved(user, today, -1);
                }
            }
            up.setSolvedAt(null);
        }

        if (newStatus == UserProgress.Status.NEED_REVISION) {
            ensureRevisionEntry(user, question);
        }

        UserProgress saved = userProgressRepository.save(up);
        return new ProgressResponse(
                saved.getQuestion().getId(),
                saved.getStatus().name(),
                saved.getPersonalNotes(),
                saved.getSolvedAt(),
                saved.getUpdatedAt()
        );
    }

    public ProgressSummaryDto getSummaryForUser(User user) {
        long total = questionRepository.count();
        List<UserProgress> list = userProgressRepository.findByUserId(user.getId());
        long solved = list.stream().filter(up -> up.getStatus() == UserProgress.Status.SOLVED).count();
        long inProgress = list.stream().filter(up -> up.getStatus() == UserProgress.Status.IN_PROGRESS).count();
        Set<Long> revIds = revisionRepository.findByUserIdWithQuestions(user.getId())
                .stream().map(r -> r.getQuestion().getId()).collect(Collectors.toSet());
        long needRevProgress = list.stream()
                .filter(up -> up.getStatus() == UserProgress.Status.NEED_REVISION && !revIds.contains(up.getQuestion().getId()))
                .count();
        long revision = revIds.size() + needRevProgress;
        long unsolved = Math.max(0, total - solved);
        double pct = total == 0 ? 0.0 : Math.round(((double) solved * 1000.0) / total) / 10.0;
        return new ProgressSummaryDto(total, solved, unsolved, inProgress, revision, pct);
    }

    public ProgressSummaryDto getSummary() {
        return getSummaryForUser(authService.getCurrentUserEntity());
    }

    public String exportProgressCsv() throws Exception {
        User user = authService.getCurrentUserEntity();
        List<Question> questions = questionRepository.findAllWithTopicAndSubtopicOrderByDisplayOrderAsc();
        Map<Long, UserProgress> progressMap = userProgressRepository.findByUserId(user.getId())
                .stream().collect(Collectors.toMap(up -> up.getQuestion().getId(), Function.identity()));
        Map<Long, Revision> revMap = revisionRepository.findByUserIdWithQuestions(user.getId())
                .stream().collect(Collectors.toMap(r -> r.getQuestion().getId(), Function.identity()));

        StringWriter sw = new StringWriter();
        CSVFormat fmt = CSVFormat.DEFAULT.builder()
                .setHeader("Number", "Topic", "Subtopic", "Title", "Difficulty", "Platform", "Problem URL", "Status", "Solved At", "Marked For Revision", "Revision Count", "Personal Notes")
                .build();
        try (CSVPrinter printer = new CSVPrinter(sw, fmt)) {
            for (Question q : questions) {
                UserProgress up = progressMap.get(q.getId());
                Revision rev = revMap.get(q.getId());
                printer.printRecord(
                        q.getQuestionNumber(),
                        q.getTopic().getName(),
                        q.getSubtopic().getName(),
                        q.getTitle(),
                        q.getDifficulty().name(),
                        q.getPlatform().name(),
                        q.getProblemUrl() != null ? q.getProblemUrl() : "",
                        up != null ? up.getStatus().name() : "NOT_STARTED",
                        up != null && up.getSolvedAt() != null ? up.getSolvedAt().toString() : "",
                        rev != null ? "YES" : "NO",
                        rev != null ? rev.getRevisionCount() : 0,
                        up != null && up.getPersonalNotes() != null ? up.getPersonalNotes() : ""
                );
            }
        }
        return sw.toString();
    }

    public Map<String, Object> exportBackupJson() {
        User user = authService.getCurrentUserEntity();
        List<Map<String, Object>> progressItems = userProgressRepository.findByUserIdWithQuestions(user.getId()).stream()
                .map(up -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("externalKey", up.getQuestion().getExternalKey());
                    m.put("status", up.getStatus().name());
                    m.put("personalNotes", up.getPersonalNotes());
                    m.put("solvedAt", up.getSolvedAt() != null ? up.getSolvedAt().toString() : null);
                    return m;
                }).toList();

        List<Map<String, Object>> revisionItems = revisionRepository.findByUserIdWithQuestions(user.getId()).stream()
                .map(r -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("externalKey", r.getQuestion().getExternalKey());
                    m.put("revisionCount", r.getRevisionCount());
                    m.put("lastRevisionDate", r.getLastRevisionDate() != null ? r.getLastRevisionDate().toString() : null);
                    m.put("nextRevisionDate", r.getNextRevisionDate() != null ? r.getNextRevisionDate().toString() : null);
                    m.put("notes", r.getNotes());
                    return m;
                }).toList();

        StudyGoals goals = studyGoalsRepository.findByUserId(user.getId()).orElse(null);
        Map<String, Object> backup = new LinkedHashMap<>();
        backup.put("exportedAt", Instant.now().toString());
        backup.put("userEmail", user.getEmail());
        backup.put("progress", progressItems);
        backup.put("revisions", revisionItems);
        if (goals != null) {
            Map<String, Object> g = new LinkedHashMap<>();
            g.put("dailyTarget", goals.getDailyTarget());
            g.put("weeklyTarget", goals.getWeeklyTarget());
            g.put("targetCompletionDate", goals.getTargetCompletionDate() != null ? goals.getTargetCompletionDate().toString() : null);
            g.put("revisionIntervals", goals.getRevisionIntervals());
            backup.put("studyGoals", g);
        }
        return backup;
    }

    @Transactional
    public Map<String, Object> importBackupJson(String jsonContent) throws Exception {
        User user = authService.getCurrentUserEntity();
        JsonNode root = objectMapper.readTree(jsonContent);
        int restoredProgress = 0;
        int restoredRevisions = 0;

        JsonNode progressArr = root.get("progress");
        if (progressArr != null && progressArr.isArray()) {
            for (JsonNode p : progressArr) {
                String key = p.path("externalKey").asText("");
                Optional<Question> qOpt = questionRepository.findByExternalKey(key);
                if (qOpt.isEmpty()) continue;
                Question q = qOpt.get();
                UserProgress up = userProgressRepository.findByUserIdAndQuestionId(user.getId(), q.getId())
                        .orElseGet(() -> {
                            UserProgress c = new UserProgress();
                            c.setUser(user);
                            c.setQuestion(q);
                            return c;
                        });
                up.setStatus(UserProgress.Status.valueOf(p.path("status").asText("NOT_STARTED")));
                if (!p.path("personalNotes").isNull()) up.setPersonalNotes(p.path("personalNotes").asText(null));
                if (!p.path("solvedAt").isNull() && !p.path("solvedAt").asText("").isEmpty()) {
                    up.setSolvedAt(Instant.parse(p.path("solvedAt").asText()));
                }
                userProgressRepository.save(up);
                restoredProgress++;
            }
        }

        JsonNode revArr = root.get("revisions");
        if (revArr != null && revArr.isArray()) {
            for (JsonNode r : revArr) {
                String key = r.path("externalKey").asText("");
                Optional<Question> qOpt = questionRepository.findByExternalKey(key);
                if (qOpt.isEmpty()) continue;
                Question q = qOpt.get();
                Revision rev = revisionRepository.findByUserIdAndQuestionId(user.getId(), q.getId())
                        .orElseGet(() -> {
                            Revision c = new Revision();
                            c.setUser(user);
                            c.setQuestion(q);
                            return c;
                        });
                rev.setRevisionCount(r.path("revisionCount").asInt(0));
                if (!r.path("lastRevisionDate").isNull() && !r.path("lastRevisionDate").asText("").isEmpty()) {
                    rev.setLastRevisionDate(LocalDate.parse(r.path("lastRevisionDate").asText()));
                }
                if (!r.path("nextRevisionDate").isNull() && !r.path("nextRevisionDate").asText("").isEmpty()) {
                    rev.setNextRevisionDate(LocalDate.parse(r.path("nextRevisionDate").asText()));
                }
                if (!r.path("notes").isNull()) rev.setNotes(r.path("notes").asText(null));
                revisionRepository.save(rev);
                restoredRevisions++;
            }
        }

        return Map.of("restoredProgress", restoredProgress, "restoredRevisions", restoredRevisions);
    }

    private void adjustDailySolved(User user, LocalDate date, int delta) {
        DailyActivity da = dailyActivityRepository.findByUserIdAndActivityDate(user.getId(), date)
                .orElseGet(() -> {
                    DailyActivity created = new DailyActivity();
                    created.setUser(user);
                    created.setActivityDate(date);
                    created.setQuestionsSolved(0);
                    created.setQuestionsRevised(0);
                    return created;
                });
        da.setQuestionsSolved(Math.max(0, da.getQuestionsSolved() + delta));
        dailyActivityRepository.save(da);
    }

    private void ensureRevisionEntry(User user, Question question) {
        if (revisionRepository.findByUserIdAndQuestionId(user.getId(), question.getId()).isEmpty()) {
            int firstDays = 1;
            StudyGoals goals = studyGoalsRepository.findByUserId(user.getId()).orElse(null);
            if (goals != null && goals.getRevisionIntervals() != null) {
                String[] parts = goals.getRevisionIntervals().split(",");
                if (parts.length > 0) {
                    try {
                        firstDays = Math.max(1, Integer.parseInt(parts[0].trim()));
                    } catch (NumberFormatException ignored) {}
                }
            }
            Revision rev = new Revision();
            rev.setUser(user);
            rev.setQuestion(question);
            rev.setRevisionCount(0);
            rev.setNextRevisionDate(LocalDate.now().plusDays(firstDays));
            revisionRepository.save(rev);
        }
    }
}
