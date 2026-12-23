package com.dsajourney.service;

import com.dsajourney.dto.QuestionDtos.PagedQuestionsResponse;
import com.dsajourney.dto.QuestionDtos.QuestionItemDto;
import com.dsajourney.entity.Question;
import com.dsajourney.entity.Revision;
import com.dsajourney.entity.User;
import com.dsajourney.entity.UserProgress;
import com.dsajourney.exception.ApiException;
import com.dsajourney.repository.QuestionRepository;
import com.dsajourney.repository.RevisionRepository;
import com.dsajourney.repository.UserProgressRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final UserProgressRepository userProgressRepository;
    private final RevisionRepository revisionRepository;
    private final AuthService authService;

    public QuestionService(
            QuestionRepository questionRepository,
            UserProgressRepository userProgressRepository,
            RevisionRepository revisionRepository,
            AuthService authService
    ) {
        this.questionRepository = questionRepository;
        this.userProgressRepository = userProgressRepository;
        this.revisionRepository = revisionRepository;
        this.authService = authService;
    }

    public PagedQuestionsResponse getQuestions(
            String search,
            String statusFilter,
            String difficultyFilter,
            String platformFilter,
            Long topicId,
            Boolean verifiedLeetcodeOnly,
            String sortBy,
            int page,
            int size
    ) {
        User user = authService.getCurrentUserEntity();
        List<Question> allQuestions = questionRepository.findAllWithTopicAndSubtopicOrderByDisplayOrderAsc();
        Map<Long, UserProgress> progressMap = userProgressRepository.findByUserId(user.getId())
                .stream().collect(Collectors.toMap(up -> up.getQuestion().getId(), Function.identity()));
        Map<Long, Revision> revisionMap = revisionRepository.findByUserIdWithQuestions(user.getId())
                .stream().collect(Collectors.toMap(r -> r.getQuestion().getId(), Function.identity()));

        List<QuestionItemDto> mapped = allQuestions.stream()
                .map(q -> toDto(q, progressMap.get(q.getId()), revisionMap.get(q.getId())))
                .filter(dto -> matchesFilters(dto, search, statusFilter, difficultyFilter, platformFilter, topicId, verifiedLeetcodeOnly))
                .sorted(getComparator(sortBy))
                .toList();

        int safeSize = Math.max(1, Math.min(size, 500));
        int safePage = Math.max(0, page);
        int totalElements = mapped.size();
        int totalPages = (int) Math.ceil((double) totalElements / safeSize);
        int fromIdx = Math.min(safePage * safeSize, totalElements);
        int toIdx = Math.min(fromIdx + safeSize, totalElements);

        return new PagedQuestionsResponse(
                mapped.subList(fromIdx, toIdx),
                safePage,
                safeSize,
                totalElements,
                totalPages
        );
    }

    public QuestionItemDto getQuestion(Long id) {
        User user = authService.getCurrentUserEntity();
        Question q = questionRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Question not found"));
        UserProgress up = userProgressRepository.findByUserIdAndQuestionId(user.getId(), id).orElse(null);
        Revision rev = revisionRepository.findByUserIdAndQuestionId(user.getId(), id).orElse(null);
        return toDto(q, up, rev);
    }

    public List<QuestionItemDto> searchQuestions(String query) {
        return getQuestions(query, null, null, null, null, false, "order", 0, 100).content();
    }

    public QuestionItemDto toDto(Question q, UserProgress up, Revision rev) {
        String status = up != null ? up.getStatus().name() : UserProgress.Status.NOT_STARTED.name();
        return new QuestionItemDto(
                q.getId(),
                q.getExternalKey(),
                q.getQuestionNumber(),
                q.getDisplayOrder(),
                q.getTopic().getId(),
                q.getTopic().getName(),
                q.getSubtopic().getId(),
                q.getSubtopic().getName(),
                q.getTitle(),
                q.getDifficulty().name(),
                q.getPlatform().name(),
                q.getProblemUrl(),
                q.getOriginalSourceUrl(),
                q.getTufArticleUrl(),
                q.getLeetcodeUrl(),
                q.getGfgUrl(),
                q.getLinkVerificationStatus().name(),
                status,
                up != null ? up.getPersonalNotes() : null,
                up != null ? up.getSolvedAt() : null,
                rev != null || UserProgress.Status.NEED_REVISION.name().equals(status),
                rev != null ? rev.getRevisionCount() : 0,
                rev != null ? rev.getNextRevisionDate() : null,
                rev != null ? rev.getNotes() : null
        );
    }

    private boolean matchesFilters(
            QuestionItemDto dto,
            String search,
            String statusFilter,
            String difficultyFilter,
            String platformFilter,
            Long topicId,
            Boolean verifiedLeetcodeOnly
    ) {
        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            boolean hit = dto.title().toLowerCase().contains(q)
                    || String.valueOf(dto.questionNumber()).equals(q)
                    || dto.topicName().toLowerCase().contains(q)
                    || dto.subtopicName().toLowerCase().contains(q);
            if (!hit) return false;
        }
        if (topicId != null && !topicId.equals(dto.topicId())) {
            return false;
        }
        if (Boolean.TRUE.equals(verifiedLeetcodeOnly)) {
            if (!"LEETCODE".equals(dto.platform()) || !"VERIFIED".equals(dto.linkVerificationStatus())) {
                return false;
            }
        }
        if (difficultyFilter != null && !difficultyFilter.isBlank() && !"ALL".equalsIgnoreCase(difficultyFilter)) {
            if (!dto.difficulty().equalsIgnoreCase(difficultyFilter)) return false;
        }
        if (platformFilter != null && !platformFilter.isBlank() && !"ALL".equalsIgnoreCase(platformFilter)) {
            if (!dto.platform().equalsIgnoreCase(platformFilter)) return false;
        }
        if (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter)) {
            String f = statusFilter.toUpperCase();
            if ("UNSOLVED".equals(f)) {
                if ("SOLVED".equals(dto.status())) return false;
            } else if ("REVISION".equals(f) || "NEED_REVISION".equals(f)) {
                if (!dto.markedForRevision() && !"NEED_REVISION".equals(dto.status())) return false;
            } else {
                if (!dto.status().equalsIgnoreCase(f)) return false;
            }
        }
        return true;
    }

    private Comparator<QuestionItemDto> getComparator(String sortBy) {
        if (sortBy == null) return Comparator.comparing(QuestionItemDto::displayOrder);
        return switch (sortBy.toLowerCase()) {
            case "alphabetical", "title" -> Comparator.comparing(QuestionItemDto::title, String.CASE_INSENSITIVE_ORDER);
            case "difficulty" -> Comparator.comparingInt(q -> difficultyRank(q.difficulty()));
            case "recent", "recently_solved" -> Comparator.comparing(
                    QuestionItemDto::solvedAt,
                    Comparator.nullsLast(Comparator.reverseOrder())
            ).thenComparing(QuestionItemDto::displayOrder);
            default -> Comparator.comparing(QuestionItemDto::displayOrder);
        };
    }

    private int difficultyRank(String diff) {
        return switch (diff) {
            case "EASY" -> 1;
            case "MEDIUM" -> 2;
            case "HARD" -> 3;
            default -> 4;
        };
    }
}
