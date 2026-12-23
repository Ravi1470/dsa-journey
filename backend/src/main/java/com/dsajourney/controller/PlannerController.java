package com.dsajourney.controller;

import com.dsajourney.dto.TrackerDtos.*;
import com.dsajourney.service.PlannerService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/planner")
public class PlannerController {

    private final PlannerService plannerService;

    public PlannerController(PlannerService plannerService) {
        this.plannerService = plannerService;
    }

    @GetMapping
    public ResponseEntity<PlannerDto> getPlanner() {
        return ResponseEntity.ok(plannerService.getPlanner());
    }

    @PostMapping("/goals")
    public ResponseEntity<PlannerDto> createGoals(@Valid @RequestBody UpdateGoalsRequest req) {
        return ResponseEntity.ok(plannerService.saveGoals(req));
    }

    @PutMapping("/goals")
    public ResponseEntity<PlannerDto> updateGoals(@Valid @RequestBody UpdateGoalsRequest req) {
        return ResponseEntity.ok(plannerService.saveGoals(req));
    }
}
