package com.dsajourney.controller;

import com.dsajourney.dto.TrackerDtos.DatasetReportDto;
import com.dsajourney.service.DatasetImportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class DatasetController {

    private final DatasetImportService datasetImportService;

    public DatasetController(DatasetImportService datasetImportService) {
        this.datasetImportService = datasetImportService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of("status", "UP", "service", "dsa-journey-backend"));
    }

    @GetMapping("/dataset/report")
    public ResponseEntity<DatasetReportDto> getReport() {
        return ResponseEntity.ok(datasetImportService.getDatasetReport());
    }

    @PostMapping("/dataset/import")
    public ResponseEntity<Map<String, Object>> importDataset(@RequestParam("file") MultipartFile file) throws Exception {
        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        if (filename.endsWith(".csv")) {
            return ResponseEntity.ok(datasetImportService.importCsvStream(file.getInputStream()));
        }
        return ResponseEntity.ok(datasetImportService.importJsonStream(file.getInputStream()));
    }
}
