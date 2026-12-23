package com.dsajourney.service;

import com.dsajourney.dto.QuestionDtos.*;
import com.dsajourney.entity.*;
import com.dsajourney.exception.ApiException;
import com.dsajourney.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class TopicService {

    private final TopicRepository topicRepository;
    private final SubtopicRepository subtopicRepository;
    private final QuestionRepository questionRepository;
    private final UserProgressRepository userProgressRepository;
    private final RevisionRepository revisionRepository;
    private final DailyActivityRepository dailyActivityRepository;
    private final QuestionService questionService;
    private final AuthService authService;

    public TopicService(
            TopicRepository topicRepository,
            SubtopicRepository subtopicRepository,
            QuestionRepository questionRepository,
            UserProgressRepository userProgressRepository,
            RevisionRepository revisionRepository,
            DailyActivityRepository dailyActivityRepository,
            QuestionService questionService,
            AuthService authService
    ) {
        this.topicRepository = topicRepository;
        this.subtopicRepository = subtopicRepository;
        this.questionRepository = questionRepository;
        this.userProgressRepository = userProgressRepository;
        this.revisionRepository = revisionRepository;
        this.dailyActivityRepository = dailyActivityRepository;
        this.questionService = questionService;
        this.authService = authService;
    }

    public List<TopicSummaryDto> getAllTopicsForUser(User user) {
        List<Topic> topics = topicRepository.findAllByOrderByDisplayOrderAsc();
        List<Question> allQuestions = questionRepository.findAllWithTopicAndSubtopicOrderByDisplayOrderAsc();
        Map<Long, UserProgress> progressMap = userProgressRepository.findByUserId(user.getId())
                .stream().collect(Collectors.toMap(up -> up.getQuestion().getId(), Function.identity()));
        Set<Long> revisionIds = revisionRepository.findByUserIdWithQuestions(user.getId())
                .stream().map(r -> r.getQuestion().getId()).collect(Collectors.toSet());

        Map<Long, List<Question>> byTopic = allQuestions.stream()
                .collect(Collectors.groupingBy(q -> q.getTopic().getId()));

        return topics.stream().map(t -> buildTopicSummary(t, byTopic.getOrDefault(t.getId(), List.of()), progressMap, revisionIds)).toList();
    }

    public List<TopicSummaryDto> getAllTopics() {
        return getAllTopicsForUser(authService.getCurrentUserEntity());
    }

    public TopicDetailDto getTopicDetail(Long topicId) {
        User user = authService.getCurrentUserEntity();
        Topic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Topic not found"));

        List<Subtopic> subtopics = subtopicRepository.findByTopicIdOrderByDisplayOrderAsc(topicId);
        List<Question> questions = questionRepository.findByTopicIdWithDetails(topicId);
        Map<Long, UserProgress> progressMap = userProgressRepository.findByUserIdAndTopicId(user.getId(), topicId)
                .stream().collect(Collectors.toMap(up -> up.getQuestion().getId(), Function.identity()));
        Map<Long, Revision> revisionMap = revisionRepository.findByUserIdWithQuestions(user.getId())
                .stream().collect(Collectors.toMap(r -> r.getQuestion().getId(), Function.identity()));

        Set<Long> revisionIds = revisionMap.keySet();
        TopicSummaryDto summary = buildTopicSummary(topic, questions, progressMap, revisionIds);

        Map<Long, List<Question>> bySubtopic = questions.stream()
                .collect(Collectors.groupingBy(q -> q.getSubtopic().getId()));

        List<SubtopicGroupDto> groups = subtopics.stream().map(st -> {
            List<Question> subQs = bySubtopic.getOrDefault(st.getId(), List.of());
            List<QuestionItemDto> dtos = subQs.stream()
                    .map(q -> questionService.toDto(q, progressMap.get(q.getId()), revisionMap.get(q.getId())))
                    .toList();
            long solved = dtos.stream().filter(d -> "SOLVED".equals(d.status())).count();
            return new SubtopicGroupDto(st.getId(), st.getName(), st.getDisplayOrder(), dtos.size(), solved, dtos);
        }).toList();

        return new TopicDetailDto(summary, groups);
    }

    public List<QuestionItemDto> getTopicQuestions(Long topicId) {
        return getTopicDetail(topicId).subtopics().stream()
                .flatMap(st -> st.questions().stream())
                .toList();
    }

    @Transactional
    public TopicSummaryDto completeAllInTopic(Long topicId) {
        User user = authService.getCurrentUserEntity();
        Topic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Topic not found"));
        List<Question> questions = questionRepository.findByTopicIdWithDetails(topicId);
        Map<Long, UserProgress> existing = userProgressRepository.findByUserIdAndTopicId(user.getId(), topicId)
                .stream().collect(Collectors.toMap(up -> up.getQuestion().getId(), Function.identity()));

        int newlySolved = 0;
        Instant now = Instant.now();
        for (Question q : questions) {
            UserProgress up = existing.getOrDefault(q.getId(), new UserProgress());
            boolean wasSolved = up.getId() != null && up.getStatus() == UserProgress.Status.SOLVED;
            if (!wasSolved) newlySolved++;
            up.setUser(user);
            up.setQuestion(q);
            up.setStatus(UserProgress.Status.SOLVED);
            if (up.getSolvedAt() == null) up.setSolvedAt(now);
            userProgressRepository.save(up);
        }

        if (newlySolved > 0) {
            LocalDate today = LocalDate.now();
            DailyActivity da = dailyActivityRepository.findByUserIdAndActivityDate(user.getId(), today)
                    .orElseGet(() -> {
                        DailyActivity created = new DailyActivity();
                        created.setUser(user);
                        created.setActivityDate(today);
                        created.setQuestionsSolved(0);
                        created.setQuestionsRevised(0);
                        return created;
                    });
            da.setQuestionsSolved(da.getQuestionsSolved() + newlySolved);
            dailyActivityRepository.save(da);
        }

        return getTopicDetail(topic.getId()).topic();
    }

    @Transactional
    public TopicSummaryDto resetTopicProgress(Long topicId) {
        User user = authService.getCurrentUserEntity();
        Topic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Topic not found"));
        List<UserProgress> existing = userProgressRepository.findByUserIdAndTopicId(user.getId(), topicId);
        for (UserProgress up : existing) {
            up.setStatus(UserProgress.Status.NOT_STARTED);
            up.setSolvedAt(null);
            userProgressRepository.save(up);
        }
        return getTopicDetail(topic.getId()).topic();
    }

    private TopicSummaryDto buildTopicSummary(
            Topic t,
            List<Question> questions,
            Map<Long, UserProgress> progressMap,
            Set<Long> revisionIds
    ) {
        long total = questions.size();
        long solved = 0;
        long inProgress = 0;
        long revision = 0;
        for (Question q : questions) {
            UserProgress up = progressMap.get(q.getId());
            if (up != null) {
                if (up.getStatus() == UserProgress.Status.SOLVED) solved++;
                else if (up.getStatus() == UserProgress.Status.IN_PROGRESS) inProgress++;
                else if (up.getStatus() == UserProgress.Status.NEED_REVISION) revision++;
            }
            if (revisionIds.contains(q.getId()) && (up == null || up.getStatus() != UserProgress.Status.NEED_REVISION)) {
                revision++;
            }
        }
        long remaining = Math.max(0, total - solved);
        double pct = total == 0 ? 0.0 : Math.round(((double) solved * 1000.0) / total) / 10.0;
        return new TopicSummaryDto(
                t.getId(),
                t.getExternalKey(),
                t.getName(),
                t.getDescription(),
                t.getDisplayOrder(),
                total,
                solved,
                inProgress,
                revision,
                remaining,
                pct
        );
    }
}
