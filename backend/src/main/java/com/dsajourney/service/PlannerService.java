package com.dsajourney.service;

import com.dsajourney.dto.TrackerDtos.*;
import com.dsajourney.entity.DailyActivity;
import com.dsajourney.entity.StudyGoals;
import com.dsajourney.entity.User;
import com.dsajourney.repository.DailyActivityRepository;
import com.dsajourney.repository.StudyGoalsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class PlannerService {

    private final StudyGoalsRepository studyGoalsRepository;
    private final DailyActivityRepository dailyActivityRepository;
    private final ProgressService progressService;
    private final AnalyticsService analyticsService;
    private final AuthService authService;

    public PlannerService(
            StudyGoalsRepository studyGoalsRepository,
            DailyActivityRepository dailyActivityRepository,
            ProgressService progressService,
            AnalyticsService analyticsService,
            AuthService authService
    ) {
        this.studyGoalsRepository = studyGoalsRepository;
        this.dailyActivityRepository = dailyActivityRepository;
        this.progressService = progressService;
        this.analyticsService = analyticsService;
        this.authService = authService;
    }

    public PlannerDto getPlanner() {
        User user = authService.getCurrentUserEntity();
        StudyGoals goals = getOrCreateGoals(user);
        ProgressSummaryDto summary = progressService.getSummaryForUser(user);
        List<DailyActivity> activities = dailyActivityRepository.findByUserIdOrderByActivityDateAsc(user.getId());

        LocalDate today = LocalDate.now();
        LocalDate weekStart = today.with(DayOfWeek.MONDAY);

        long todayCompleted = activities.stream()
                .filter(a -> a.getActivityDate().equals(today))
                .mapToLong(DailyActivity::getQuestionsSolved)
                .sum();

        long weekCompleted = activities.stream()
                .filter(a -> !a.getActivityDate().isBefore(weekStart) && !a.getActivityDate().isAfter(today))
                .mapToLong(DailyActivity::getQuestionsSolved)
                .sum();

        long remainingDaily = Math.max(0, goals.getDailyTarget() - todayCompleted);
        long remainingWeekly = Math.max(0, goals.getWeeklyTarget() - weekCompleted);

        double requiredPace = goals.getDailyTarget();
        if (goals.getTargetCompletionDate() != null) {
            long daysLeft = Math.max(1, ChronoUnit.DAYS.between(today, goals.getTargetCompletionDate()));
            requiredPace = Math.round(((double) summary.unsolvedQuestions() * 10.0) / daysLeft) / 10.0;
        }

        int[] streaks = analyticsService.computeStreaks(activities);
        return new PlannerDto(
                goals.getDailyTarget(),
                goals.getWeeklyTarget(),
                goals.getTargetCompletionDate(),
                goals.getRevisionIntervals(),
                todayCompleted,
                remainingDaily,
                weekCompleted,
                remainingWeekly,
                summary.totalQuestions(),
                summary.solvedQuestions(),
                summary.unsolvedQuestions(),
                requiredPace,
                streaks[0],
                streaks[1]
        );
    }

    @Transactional
    public PlannerDto saveGoals(UpdateGoalsRequest req) {
        User user = authService.getCurrentUserEntity();
        StudyGoals goals = getOrCreateGoals(user);
        goals.setDailyTarget(req.dailyTarget());
        goals.setWeeklyTarget(req.weeklyTarget());
        goals.setTargetCompletionDate(req.targetCompletionDate());
        if (req.revisionIntervals() != null && !req.revisionIntervals().isBlank()) {
            goals.setRevisionIntervals(req.revisionIntervals().trim());
        }
        studyGoalsRepository.save(goals);
        return getPlanner();
    }

    private StudyGoals getOrCreateGoals(User user) {
        return studyGoalsRepository.findByUserId(user.getId()).orElseGet(() -> {
            StudyGoals g = new StudyGoals();
            g.setUser(user);
            g.setDailyTarget(3);
            g.setWeeklyTarget(21);
            g.setRevisionIntervals("1,3,7,14");
            return studyGoalsRepository.save(g);
        });
    }
}
