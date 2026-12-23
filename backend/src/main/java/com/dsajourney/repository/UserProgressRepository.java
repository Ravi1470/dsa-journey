package com.dsajourney.repository;

import com.dsajourney.entity.UserProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface UserProgressRepository extends JpaRepository<UserProgress, Long> {

    List<UserProgress> findByUserId(Long userId);

    @Query("SELECT up FROM UserProgress up JOIN FETCH up.question q JOIN FETCH q.topic JOIN FETCH q.subtopic WHERE up.user.id = :userId")
    List<UserProgress> findByUserIdWithQuestions(Long userId);

    Optional<UserProgress> findByUserIdAndQuestionId(Long userId, Long questionId);

    @Query("SELECT up FROM UserProgress up WHERE up.user.id = :userId AND up.question.topic.id = :topicId")
    List<UserProgress> findByUserIdAndTopicId(Long userId, Long topicId);

    long countByUserIdAndStatus(Long userId, UserProgress.Status status);

    @Query("SELECT up FROM UserProgress up JOIN FETCH up.question q JOIN FETCH q.topic WHERE up.user.id = :userId AND up.solvedAt IS NOT NULL ORDER BY up.solvedAt DESC")
    List<UserProgress> findRecentSolvedByUserId(Long userId);
}
