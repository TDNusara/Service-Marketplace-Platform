package com.taskhub.controller;

import com.taskhub.dto.response.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/test")
public class TestController {

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, String>>> testEndpoint() {
        Map<String, String> statusInfo = Map.of(
                "application", "TaskHub Backend",
                "status", "UP",
                "version", "1.0.0"
        );
        return ResponseEntity.ok(ApiResponse.success("TaskHub API is up and running!", statusInfo));
    }
}
