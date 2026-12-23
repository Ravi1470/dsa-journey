package com.dsajourney.service;

import com.dsajourney.dto.QuestionDtos.TopicSummaryDto;
import com.dsajourney.dto.TrackerDtos.*;
import com.dsajourney.entity.*;
import com.dsajourney.repository.*;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    private final QuestionRepository questionRepository;
    private final UserProgressRepository userProgressRepository;
    private final RevisionRepository revisionRepository;
    private final DailyActivityRepository dailyActivityRepository;
    private final StudyGoalsRepository studyGoalsRepository;
    private final TopicService topicService;
    private final ProgressService progressService;
    private final AuthService authService;

    public AnalyticsService(
            QuestionRepository questionRepository,
            UserProgressRepository userProgressRepository,
            RevisionRepository revisionRepository,
            DailyActivityRepository dailyActivityRepository,
            StudyGoalsRepository studyGoalsRepository,
            TopicService topicService,
            ProgressService progressService,
            AuthService authService
    ) {
        this.questionRepository = questionRepository;
        this.userProgressRepository = userProgressRepository;
        this.revisionRepository = revisionRepository;
        this.dailyActivityRepository = dailyActivityRepository;
        this.studyGoalsRepository = studyGoalsRepository;
        this.topicService = topicService;
        this.progressService = progressService;
        this.authService = authService;
    }

    public DashboardAnalyticsDto getDashboard() {
        User user = authService.getCurrentUserEntity();
        ProgressSummaryDto summary = progressService.getSummaryForUser(user);
        List<TopicSummaryDto> topics = topicService.getAllTopicsForUser(user);
        List<DailyActivity> activities = dailyActivityRepository.findByUserIdOrderByActivityDateAsc(user.getId());

        int[] streaks = computeStreaks(activities);
        List<HeatmapPointDto> heatmap = activities.stream()
                .map(a -> new HeatmapPointDto(a.getActivityDate(), a.getQuestionsSolved(), a.getQuestionsRevised()))
                .toList();

        LocalDate today = LocalDate.now();
        long todayCompleted = activities.stream()
                .filter(a -> a.getActivityDate().equals(today))
                .mapToLong(DailyActivity::getQuestionsSolved)
                .sum();

        int dailyTarget = studyGoalsRepository.findByUserId(user.getId())
                .map(StudyGoals::getDailyTarget)
                .orElse(3);
        long remainingDaily = Math.max(0, dailyTarget - todayCompleted);

        List<RecentActivityItemDto> recentSolved = userProgressRepository.findRecentSolvedByUserId(user.getId())
                .stream()
                .limit(8)
                .map(up -> {
                    Question q = up.getQuestion();
                    return new RecentActivityItemDto(
                            q.getId(), q.getQuestionNumber(), q.getTitle(), q.getTopic().getName(),
                            q.getDifficulty().name(), q.getPlatform().name(), q.getProblemUrl(),
                            "SOLVED", up.getSolvedAt().toString()
                    );
                }).toList();

        List<Revision> revisions = revisionRepository.findByUserIdWithQuestions(user.getId());
        List<RecentActivityItemDto> recentRevised = revisions.stream()
                .filter(r -> r.getLastRevisionDate() != null)
                .sorted(Comparator.comparing(Revision::getLastRevisionDate).reversed())
                .limit(8)
                .map(r -> {
                    Question q = r.getQuestion();
                    return new RecentActivityItemDto(
                            q.getId(), q.getQuestionNumber(), q.getTitle(), q.getTopic().getName(),
                            q.getDifficulty().name(), q.getPlatform().name(), q.getProblemUrl(),
                            "REVISED", r.getLastRevisionDate().toString()
                    );
                }).toList();

        long overdueRevs = revisions.stream()
                .filter(r -> r.getNextRevisionDate() != null && r.getNextRevisionDate().isBefore(today))
                .count();
        long dueTodayRevs = revisions.stream()
                .filter(r -> r.getNextRevisionDate() != null && r.getNextRevisionDate().isEqual(today))
                .count();

        LocalDate lastActivityDate = activities.isEmpty() ? null : activities.get(activities.size() - 1).getActivityDate();

        return new DashboardAnalyticsDto(
                summary, topics, heatmap, streaks[0], streaks[1],
                recentSolved, recentRevised, lastActivityDate,
                dailyTarget, todayCompleted, remainingDaily,
                overdueRevs, dueTodayRevs
        );
    }

    public List<TopicSummaryDto> getTopicsAnalytics() {
        return topicService.getAllTopics();
    }

    public AnalyticsDetailDto getDetailedActivity() {
        User user = authService.getCurrentUserEntity();
        ProgressSummaryDto summary = progressService.getSummaryForUser(user);
        List<TopicSummaryDto> topics = topicService.getAllTopicsForUser(user);
        List<Question> allQuestions = questionRepository.findAllWithTopicAndSubtopicOrderByDisplayOrderAsc();
        Map<Long, UserProgress> progressMap = userProgressRepository.findByUserId(user.getId())
                .stream().collect(Collectors.toMap(up -> up.getQuestion().getId(), Function.identity()));

        Map<String, Long> diffTotal = new LinkedHashMap<>(Map.of("EASY", 0L, "MEDIUM", 0L, "HARD", 0L));
        Map<String, Long> diffSolved = new LinkedHashMap<>(Map.of("EASY", 0L, "MEDIUM", 0L, "HARD", 0L));
        Map<String, Long> platformDist = new LinkedHashMap<>();

        for (Question q : allQuestions) {
            String d = q.getDifficulty().name();
            diffTotal.merge(d, 1L, Long::sum);
            UserProgress up = progressMap.get(q.getId());
            if (up != null && up.getStatus() == UserProgress.Status.SOLVED) {
                diffSolved.merge(d, 1L, Long::sum);
            }
            platformDist.merge(q.getPlatform().name(), 1L, Long::sum);
        }

        List<DailyActivity> activities = dailyActivityRepository.findByUserIdOrderByActivityDateAsc(user.getId());
        int[] streaks = computeStreaks(activities);

        LocalDate today = LocalDate.now();
        // Last 8 weeks
        List<ActivityBucketDto> weekly = new ArrayList<>();
        for (int w = 7; w >= 0; w--) {
            LocalDate start = today.minusWeeks(w).minusDays(today.getDayOfWeek().getValue() - 1L);
            LocalDate end = start.plusDays(6);
            long solved = activities.stream()
                    .filter(a -> !a.getActivityDate().isBefore(start) && !a.getActivityDate().isAfter(end))
                    .mapToLong(DailyActivity::getQuestionsSolved).sum();
            long revised = activities.stream()
                    .filter(a -> !a.getActivityDate().isBefore(start) && !a.getActivityDate().isAfter(end))
                    .mapToLong(DailyActivity::getQuestionsRevised).sum();
            weekly.add(new ActivityBucketDto(start.format(DateTimeFormatter.ofPattern("MMM dd")), solved, revised));
        }

        // Last 6 months
        List<ActivityBucketDto> monthly = new ArrayList<>();
        for (int m = 5; m >= 0; m--) {
            LocalDate monthStart = today.minusMonths(m).withDayOfMonth(1);
            LocalDate monthEnd = monthStart.withDayOfMonth(monthStart.lengthOfMonth());
            long solved = activities.stream()
                    .filter(a -> !a.getActivityDate().isBefore(monthStart) && !a.getActivityDate().isAfter(monthEnd))
                    .mapToLong(DailyActivity::getQuestionsSolved).sum();
            long revised = activities.stream()
                    .filter(a -> !a.getActivityDate().isBefore(monthStart) && !a.getActivityDate().isAfter(monthEnd))
                    .mapToLong(DailyActivity::getQuestionsRevised).sum();
            monthly.add(new ActivityBucketDto(monthStart.format(DateTimeFormatter.ofPattern("MMM yyyy")), solved, revised));
        }

        double dailyAvg = 0.0;
        if (!activities.isEmpty()) {
            LocalDate first = activities.get(0).getActivityDate();
            long spanDays = Math.max(1, ChronoUnit.DAYS.between(first, today) + 1);
            long totalSolvedAct = activities.stream().mapToLong(DailyActivity::getQuestionsSolved).sum();
            dailyAvg = Math.round(((double) totalSolvedAct * 10.0) / spanDays) / 10.0;
        }

        List<Revision> revisions = revisionRepository.findByUserIdWithQuestions(user.getId());
        long totalRevsCompleted = revisions.stream().mapToLong(Revision::getRevisionCount).sum();
        long overdueRevs = revisions.stream()
                .filter(r -> r.getNextRevisionDate() != null && r.getNextRevisionDate().isBefore(today))
                .count();

        return new AnalyticsDetailDto(
                summary, topics, diffTotal, diffSolved, platformDist,
                weekly, monthly, dailyAvg, streaks[0], streaks[1],
                totalRevsCompleted, revisions.size(), overdueRevs
        );
    }

    public int[] computeStreaks(List<DailyActivity> activities) {
        Set<LocalDate> activeDates = activities.stream()
                .filter(a -> a.getQuestionsSolved() > 0 || a.getQuestionsRevised() > 0)
                .map(DailyActivity::getActivityDate)
                .collect(Collectors.toSet());

        if (activeDates.isEmpty()) return new int[]{0, 0};

        // Current streak (allowing today or yesterday as start)
        int current = 0;
        LocalDate cursor = LocalDate.now();
        if (!activeDates.contains(cursor)) {
            cursor = cursor.minusDays(1);
        }
        while (activeDates.contains(cursor)) {
            current++;
            cursor = cursor.minusDays(1);
        }

        // Longest streak
        List<LocalDate> sorted = activeDates.stream().sorted().toList();
        int longest = 1;
        int run = 1;
        for (int i = 1; i < sorted.size(); i++) {
            if (sorted.get(i - 1).plusDays(1).equals(sorted.get(i))) {
                run++;
                longest = Math.max(longest, run);
            } else {
                run = 1;
            }
        }
        return new int[]{current, Math.max(longest, current)};
    }
}
