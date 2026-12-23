package com.dsajourney.service;

import com.dsajourney.dto.TrackerDtos.*;
import com.dsajourney.entity.*;
import com.dsajourney.exception.ApiException;
import com.dsajourney.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class RevisionService {

    private final RevisionRepository revisionRepository;
    private final QuestionRepository questionRepository;
    private final StudyGoalsRepository studyGoalsRepository;
    private final DailyActivityRepository dailyActivityRepository;
    private final AuthService authService;

    public RevisionService(
            RevisionRepository revisionRepository,
            QuestionRepository questionRepository,
            StudyGoalsRepository studyGoalsRepository,
            DailyActivityRepository dailyActivityRepository,
            AuthService authService
    ) {
        this.revisionRepository = revisionRepository;
        this.questionRepository = questionRepository;
        this.studyGoalsRepository = studyGoalsRepository;
        this.dailyActivityRepository = dailyActivityRepository;
        this.authService = authService;
    }

    public RevisionOverviewDto getRevisions() {
        User user = authService.getCurrentUserEntity();
        String intervals = getUserIntervals(user);
        List<Revision> list = revisionRepository.findByUserIdWithQuestions(user.getId());
        LocalDate today = LocalDate.now();

        long overdue = 0;
        long dueToday = 0;
        long upcoming = 0;
        List<RevisionItemDto> items = new ArrayList<>();

        for (Revision r : list) {
            String urgency = computeUrgency(r.getNextRevisionDate(), today);
            switch (urgency) {
                case "OVERDUE" -> overdue++;
                case "DUE_TODAY" -> dueToday++;
                default -> upcoming++;
            }
            Question q = r.getQuestion();
            items.add(new RevisionItemDto(
                    r.getId(),
                    q.getId(),
                    q.getQuestionNumber(),
                    q.getTitle(),
                    q.getTopic().getName(),
                    q.getSubtopic().getName(),
                    q.getDifficulty().name(),
                    q.getPlatform().name(),
                    q.getProblemUrl(),
                    r.getRevisionCount(),
                    r.getLastRevisionDate(),
                    r.getNextRevisionDate(),
                    r.getNotes(),
                    urgency
            ));
        }

        return new RevisionOverviewDto(items.size(), overdue, dueToday, upcoming, intervals, items);
    }

    @Transactional
    public RevisionItemDto markForRevision(Long questionId, RevisionActionRequest req) {
        User user = authService.getCurrentUserEntity();
        Question q = questionRepository.findById(questionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Question not found"));

        Revision rev = revisionRepository.findByUserIdAndQuestionId(user.getId(), questionId)
                .orElseGet(() -> {
                    Revision r = new Revision();
                    r.setUser(user);
                    r.setQuestion(q);
                    r.setRevisionCount(0);
                    return r;
                });

        List<Integer> intervals = parseIntervals(getUserIntervals(user));
        LocalDate today = LocalDate.now();

        if (req != null && req.notes() != null) {
            rev.setNotes(req.notes());
        }
        if (req != null && req.nextRevisionDate() != null) {
            rev.setNextRevisionDate(req.nextRevisionDate());
        } else if (rev.getNextRevisionDate() == null) {
            rev.setNextRevisionDate(today.plusDays(intervals.get(0)));
        }

        Revision saved = revisionRepository.save(rev);
        return toItemDto(saved, today);
    }

    @Transactional
    public RevisionItemDto updateRevision(Long questionId, RevisionActionRequest req) {
        User user = authService.getCurrentUserEntity();
        Revision rev = revisionRepository.findByUserIdAndQuestionId(user.getId(), questionId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Revision entry not found"));

        LocalDate today = LocalDate.now();
        List<Integer> intervals = parseIntervals(getUserIntervals(user));

        if (req != null && req.notes() != null) {
            rev.setNotes(req.notes());
        }

        if (req != null && Boolean.TRUE.equals(req.markCompleted())) {
            int nextCount = rev.getRevisionCount() + 1;
            rev.setRevisionCount(nextCount);
            rev.setLastRevisionDate(today);
            int intervalIdx = Math.min(nextCount, intervals.size() - 1);
            int days = intervals.get(intervalIdx);
            rev.setNextRevisionDate(req.nextRevisionDate() != null ? req.nextRevisionDate() : today.plusDays(days));
            incrementDailyRevised(user, today);
        } else if (req != null && req.nextRevisionDate() != null) {
            rev.setNextRevisionDate(req.nextRevisionDate());
        }

        Revision saved = revisionRepository.save(rev);
        return toItemDto(saved, today);
    }

    @Transactional
    public void removeRevision(Long questionId) {
        User user = authService.getCurrentUserEntity();
        revisionRepository.deleteByUserIdAndQuestionId(user.getId(), questionId);
    }

    private void incrementDailyRevised(User user, LocalDate date) {
        DailyActivity da = dailyActivityRepository.findByUserIdAndActivityDate(user.getId(), date)
                .orElseGet(() -> {
                    DailyActivity created = new DailyActivity();
                    created.setUser(user);
                    created.setActivityDate(date);
                    created.setQuestionsSolved(0);
                    created.setQuestionsRevised(0);
                    return created;
                });
        da.setQuestionsRevised(da.getQuestionsRevised() + 1);
        dailyActivityRepository.save(da);
    }

    private String getUserIntervals(User user) {
        return studyGoalsRepository.findByUserId(user.getId())
                .map(StudyGoals::getRevisionIntervals)
                .filter(s -> s != null && !s.isBlank())
                .orElse("1,3,7,14");
    }

    private List<Integer> parseIntervals(String raw) {
        List<Integer> list = new ArrayList<>();
        for (String p : raw.split(",")) {
            try {
                int v = Integer.parseInt(p.trim());
                if (v > 0) list.add(v);
            } catch (NumberFormatException ignored) {}
        }
        if (list.isEmpty()) return List.of(1, 3, 7, 14);
        return list;
    }

    private String computeUrgency(LocalDate nextDate, LocalDate today) {
        if (nextDate == null) return "UPCOMING";
        if (nextDate.isBefore(today)) return "OVERDUE";
        if (nextDate.isEqual(today)) return "DUE_TODAY";
        return "UPCOMING";
    }

    private RevisionItemDto toItemDto(Revision r, LocalDate today) {
        Question q = r.getQuestion();
        return new RevisionItemDto(
                r.getId(),
                q.getId(),
                q.getQuestionNumber(),
                q.getTitle(),
                q.getTopic().getName(),
                q.getSubtopic().getName(),
                q.getDifficulty().name(),
                q.getPlatform().name(),
                q.getProblemUrl(),
                r.getRevisionCount(),
                r.getLastRevisionDate(),
                r.getNextRevisionDate(),
                r.getNotes(),
                computeUrgency(r.getNextRevisionDate(), today)
        );
    }
}
