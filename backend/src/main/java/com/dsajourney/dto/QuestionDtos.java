package com.dsajourney.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class QuestionDtos {

    public record QuestionItemDto(
            Long id,
            String externalKey,
            Integer questionNumber,
            Integer displayOrder,
            Long topicId,
            String topicName,
            Long subtopicId,
            String subtopicName,
            String title,
            String difficulty,
            String platform,
            String problemUrl,
            String originalSourceUrl,
            String tufArticleUrl,
            String leetcodeUrl,
            String gfgUrl,
            String linkVerificationStatus,
            String status,
            String personalNotes,
            Instant solvedAt,
            boolean markedForRevision,
            Integer revisionCount,
            LocalDate nextRevisionDate,
            String revisionNotes
    ) {}

    public record PagedQuestionsResponse(
            List<QuestionItemDto> content,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}

    public record TopicSummaryDto(
            Long id,
            String externalKey,
            String name,
            String description,
            Integer displayOrder,
            long totalQuestions,
            long solvedQuestions,
            long inProgressQuestions,
            long revisionQuestions,
            long remainingQuestions,
            double completionPercentage
    ) {}

    public record SubtopicGroupDto(
            Long id,
            String name,
            Integer displayOrder,
            long totalQuestions,
            long solvedQuestions,
            List<QuestionItemDto> questions
    ) {}

    public record TopicDetailDto(
            TopicSummaryDto topic,
            List<SubtopicGroupDto> subtopics
    ) {}
}
