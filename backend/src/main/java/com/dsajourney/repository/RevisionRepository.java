package com.dsajourney.repository;

import com.dsajourney.entity.Revision;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface RevisionRepository extends JpaRepository<Revision, Long> {

    @Query("SELECT r FROM Revision r JOIN FETCH r.question q JOIN FETCH q.topic JOIN FETCH q.subtopic WHERE r.user.id = :userId ORDER BY r.nextRevisionDate ASC")
    List<Revision> findByUserIdWithQuestions(Long userId);

    Optional<Revision> findByUserIdAndQuestionId(Long userId, Long questionId);

    void deleteByUserIdAndQuestionId(Long userId, Long questionId);

    long countByUserId(Long userId);
}
