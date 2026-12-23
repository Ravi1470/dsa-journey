package com.dsajourney.controller;

import com.dsajourney.dto.QuestionDtos.TopicSummaryDto;
import com.dsajourney.dto.TrackerDtos.*;
import com.dsajourney.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardAnalyticsDto> getDashboard() {
        return ResponseEntity.ok(analyticsService.getDashboard());
    }

    @GetMapping("/topics")
    public ResponseEntity<List<TopicSummaryDto>> getTopics() {
        return ResponseEntity.ok(analyticsService.getTopicsAnalytics());
    }

    @GetMapping("/activity")
    public ResponseEntity<AnalyticsDetailDto> getActivity() {
        return ResponseEntity.ok(analyticsService.getDetailedActivity());
    }
}
