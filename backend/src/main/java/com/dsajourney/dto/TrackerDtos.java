package com.dsajourney.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class TrackerDtos {

    public record UpdateProgressRequest(
            String status,
            String personalNotes
    ) {}

    public record ProgressResponse(
            Long questionId,
            String status,
            String personalNotes,
            Instant solvedAt,
            Instant updatedAt
    ) {}

    public record ProgressSummaryDto(
            long totalQuestions,
            long solvedQuestions,
            long unsolvedQuestions,
            long inProgressQuestions,
            long revisionQuestions,
            double completionPercentage
    ) {}

    public record RevisionActionRequest(
            String notes,
            LocalDate nextRevisionDate,
            Boolean markCompleted
    ) {}

    public record RevisionItemDto(
            Long id,
            Long questionId,
            Integer questionNumber,
            String title,
            String topicName,
            String subtopicName,
            String difficulty,
            String platform,
            String problemUrl,
            Integer revisionCount,
            LocalDate lastRevisionDate,
            LocalDate nextRevisionDate,
            String notes,
            String urgency // OVERDUE, DUE_TODAY, UPCOMING
    ) {}

    public record RevisionOverviewDto(
            long totalMarked,
            long overdueCount,
            long dueTodayCount,
            long upcomingCount,
            String revisionIntervals,
            List<RevisionItemDto> items
    ) {}

    public record UpdateGoalsRequest(
            @NotNull @Min(1) @Max(50) Integer dailyTarget,
            @NotNull @Min(1) @Max(350) Integer weeklyTarget,
            LocalDate targetCompletionDate,
            String revisionIntervals
    ) {}

    public record PlannerDto(
            Integer dailyTarget,
            Integer weeklyTarget,
            LocalDate targetCompletionDate,
            String revisionIntervals,
            long todayCompleted,
            long remainingDailyTarget,
            long weekCompleted,
            long remainingWeeklyTarget,
            long totalQuestions,
            long solvedQuestions,
            long remainingQuestions,
            double requiredDailyPace,
            int currentStreak,
            int longestStreak
    ) {}

    public record HeatmapPointDto(
            LocalDate date,
            int questionsSolved,
            int questionsRevised
    ) {}

    public record RecentActivityItemDto(
            Long questionId,
            Integer questionNumber,
            String title,
            String topicName,
            String difficulty,
            String platform,
            String problemUrl,
            String activityType, // SOLVED or REVISED
            String activityDate
    ) {}

    public record DashboardAnalyticsDto(
            ProgressSummaryDto summary,
            List<QuestionDtos.TopicSummaryDto> topics,
            List<HeatmapPointDto> heatmap,
            int currentStreak,
            int longestStreak,
            List<RecentActivityItemDto> recentSolved,
            List<RecentActivityItemDto> recentRevised,
            LocalDate lastActivityDate,
            Integer dailyTarget,
            long todayCompleted,
            long remainingDailyTarget,
            long overdueRevisions,
            long dueTodayRevisions
    ) {}

    public record ActivityBucketDto(
            String label,
            long solved,
            long revised
    ) {}

    public record AnalyticsDetailDto(
            ProgressSummaryDto summary,
            List<QuestionDtos.TopicSummaryDto> topics,
            Map<String, Long> difficultyTotal,
            Map<String, Long> difficultySolved,
            Map<String, Long> platformDistribution,
            List<ActivityBucketDto> weeklyActivity,
            List<ActivityBucketDto> monthlyActivity,
            double dailyAverage,
            int currentStreak,
            int longestStreak,
            long totalRevisionsCompleted,
            long totalQuestionsInRevision,
            long overdueRevisions
    ) {}

    public record DatasetReportDto(
            long totalQuestions,
            long totalTopics,
            long verifiedLeetCode,
            long verifiedGfg,
            long verifiedTuf,
            long unverifiedLinks,
            long missingLinks
    ) {}
}
