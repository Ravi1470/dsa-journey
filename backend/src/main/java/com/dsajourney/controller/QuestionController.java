package com.dsajourney.controller;

import com.dsajourney.dto.QuestionDtos.*;
import com.dsajourney.service.QuestionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/questions")
public class QuestionController {

    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    @GetMapping
    public ResponseEntity<PagedQuestionsResponse> getQuestions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String difficulty,
            @RequestParam(required = false) String platform,
            @RequestParam(required = false) Long topicId,
            @RequestParam(required = false, defaultValue = "false") Boolean verifiedLeetcodeOnly,
            @RequestParam(required = false, defaultValue = "order") String sortBy,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size
    ) {
        return ResponseEntity.ok(questionService.getQuestions(
                search, status, difficulty, platform, topicId, verifiedLeetcodeOnly, sortBy, page, size
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuestionItemDto> getQuestion(@PathVariable Long id) {
        return ResponseEntity.ok(questionService.getQuestion(id));
    }

    @GetMapping("/search")
    public ResponseEntity<List<QuestionItemDto>> searchQuestions(@RequestParam(defaultValue = "") String q) {
        return ResponseEntity.ok(questionService.searchQuestions(q));
    }
}
