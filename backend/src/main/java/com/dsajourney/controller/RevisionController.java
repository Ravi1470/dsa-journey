package com.dsajourney.controller;

import com.dsajourney.dto.TrackerDtos.*;
import com.dsajourney.service.RevisionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/revision")
public class RevisionController {

    private final RevisionService revisionService;

    public RevisionController(RevisionService revisionService) {
        this.revisionService = revisionService;
    }

    @GetMapping
    public ResponseEntity<RevisionOverviewDto> getRevisions() {
        return ResponseEntity.ok(revisionService.getRevisions());
    }

    @PostMapping("/{questionId}")
    public ResponseEntity<RevisionItemDto> markForRevision(
            @PathVariable Long questionId,
            @RequestBody(required = false) RevisionActionRequest req
    ) {
        return ResponseEntity.ok(revisionService.markForRevision(questionId, req));
    }

    @PutMapping("/{questionId}")
    public ResponseEntity<RevisionItemDto> updateRevision(
            @PathVariable Long questionId,
            @RequestBody(required = false) RevisionActionRequest req
    ) {
        return ResponseEntity.ok(revisionService.updateRevision(questionId, req));
    }

    @DeleteMapping("/{questionId}")
    public ResponseEntity<Map<String, String>> removeRevision(@PathVariable Long questionId) {
        revisionService.removeRevision(questionId);
        return ResponseEntity.ok(Map.of("message", "Removed from revision"));
    }
}
