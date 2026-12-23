package com.dsajourney.repository;

import com.dsajourney.entity.Subtopic;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SubtopicRepository extends JpaRepository<Subtopic, Long> {
    List<Subtopic> findByTopicIdOrderByDisplayOrderAsc(Long topicId);
    Optional<Subtopic> findByTopicIdAndExternalKey(Long topicId, String externalKey);
}
