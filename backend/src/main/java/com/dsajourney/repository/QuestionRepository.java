package com.dsajourney.repository;

import com.dsajourney.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface QuestionRepository extends JpaRepository<Question, Long>, JpaSpecificationExecutor<Question> {

    Optional<Question> findByExternalKey(String externalKey);

    @Query("SELECT q FROM Question q JOIN FETCH q.topic JOIN FETCH q.subtopic ORDER BY q.displayOrder ASC")
    List<Question> findAllWithTopicAndSubtopicOrderByDisplayOrderAsc();

    @Query("SELECT q FROM Question q JOIN FETCH q.topic JOIN FETCH q.subtopic WHERE q.topic.id = :topicId ORDER BY q.displayOrder ASC")
    List<Question> findByTopicIdWithDetails(Long topicId);

    long countByTopicId(Long topicId);
}
