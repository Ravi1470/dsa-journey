package com.dsajourney.controller;

import com.dsajourney.dto.TrackerDtos.*;
import com.dsajourney.service.ProgressService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    private final ProgressService progressService;

    public ProgressController(ProgressService progressService) {
        this.progressService = progressService;
    }

    @GetMapping
    public ResponseEntity<List<ProgressResponse>> getProgress() {
        return ResponseEntity.ok(progressService.getAllProgress());
    }

    @PutMapping("/{questionId}")
    public ResponseEntity<ProgressResponse> updateProgress(
            @PathVariable Long questionId,
            @RequestBody UpdateProgressRequest req
    ) {
        return ResponseEntity.ok(progressService.updateProgress(questionId, req));
    }

    @GetMapping("/summary")
    public ResponseEntity<ProgressSummaryDto> getSummary() {
        return ResponseEntity.ok(progressService.getSummary());
    }

    @GetMapping("/export/csv")
    public ResponseEntity<byte[]> exportCsv() throws Exception {
        String csv = progressService.exportProgressCsv();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"dsa-journey-progress.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    @GetMapping("/export/json")
    public ResponseEntity<Map<String, Object>> exportJson() {
        return ResponseEntity.ok(progressService.exportBackupJson());
    }

    @PostMapping("/import/json")
    public ResponseEntity<Map<String, Object>> importJson(@RequestParam("file") MultipartFile file) throws Exception {
        String content = new String(file.getBytes(), StandardCharsets.UTF_8);
        return ResponseEntity.ok(progressService.importBackupJson(content));
    }
}
