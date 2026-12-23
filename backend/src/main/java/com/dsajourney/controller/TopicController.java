package com.dsajourney.controller;

import com.dsajourney.dto.QuestionDtos.*;
import com.dsajourney.service.TopicService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/topics")
public class TopicController {

    private final TopicService topicService;

    public TopicController(TopicService topicService) {
        this.topicService = topicService;
    }

    @GetMapping
    public ResponseEntity<List<TopicSummaryDto>> getAllTopics() {
        return ResponseEntity.ok(topicService.getAllTopics());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TopicDetailDto> getTopic(@PathVariable Long id) {
        return ResponseEntity.ok(topicService.getTopicDetail(id));
    }

    @GetMapping("/{id}/questions")
    public ResponseEntity<List<QuestionItemDto>> getTopicQuestions(@PathVariable Long id) {
        return ResponseEntity.ok(topicService.getTopicQuestions(id));
    }

    @PostMapping("/{id}/complete-all")
    public ResponseEntity<TopicSummaryDto> completeAll(@PathVariable Long id) {
        return ResponseEntity.ok(topicService.completeAllInTopic(id));
    }

    @PostMapping("/{id}/reset")
    public ResponseEntity<TopicSummaryDto> resetTopic(@PathVariable Long id) {
        return ResponseEntity.ok(topicService.resetTopicProgress(id));
    }
}
