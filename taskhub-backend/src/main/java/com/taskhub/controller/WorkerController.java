package com.taskhub.controller;

import com.taskhub.dto.request.WorkerProfileUpdateRequest;
import com.taskhub.dto.request.WorkerServiceRequest;
import com.taskhub.dto.response.ApiResponse;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.WorkerProfileResponse;
import com.taskhub.dto.response.WorkerServiceResponse;
import com.taskhub.service.WorkerManagementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/workers")
@RequiredArgsConstructor
public class WorkerController {

    private final WorkerManagementService workerService;

    // ==========================================
    // Public / Customer Endpoints
    // ==========================================

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<WorkerProfileResponse>>> getApprovedWorkers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "averageRating") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        PageResponse<WorkerProfileResponse> response = workerService.getApprovedWorkers(page, size, sortBy, sortDir);
        return ResponseEntity.ok(ApiResponse.success("Approved workers retrieved successfully", response));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<WorkerProfileResponse>> getWorkerById(@PathVariable Long id) {
        WorkerProfileResponse response = workerService.getWorkerById(id);
        return ResponseEntity.ok(ApiResponse.success("Worker profile retrieved successfully", response));
    }

    @GetMapping("/{id}/services")
    public ResponseEntity<ApiResponse<List<WorkerServiceResponse>>> getWorkerServices(@PathVariable Long id) {
        List<WorkerServiceResponse> response = workerService.getWorkerServices(id);
        return ResponseEntity.ok(ApiResponse.success("Worker services retrieved successfully", response));
    }

    // ==========================================
    // Worker Self-Management Endpoints (WORKER role)
    // ==========================================

    @GetMapping("/me")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<WorkerProfileResponse>> getMyProfile(Authentication authentication) {
        WorkerProfileResponse response = workerService.getMyProfile(authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Worker profile retrieved successfully", response));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<WorkerProfileResponse>> updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody WorkerProfileUpdateRequest request
    ) {
        WorkerProfileResponse response = workerService.updateMyProfile(authentication.getName(), request);
        return ResponseEntity.ok(ApiResponse.success("Worker profile updated successfully", response));
    }

    @GetMapping("/me/services")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<List<WorkerServiceResponse>>> getMyServices(Authentication authentication) {
        List<WorkerServiceResponse> response = workerService.getMyServices(authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Worker services retrieved successfully", response));
    }

    @PostMapping("/me/services")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<WorkerServiceResponse>> addMyService(
            Authentication authentication,
            @Valid @RequestBody WorkerServiceRequest request
    ) {
        WorkerServiceResponse response = workerService.addMyService(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Service added to your profile successfully", response));
    }

    @DeleteMapping("/me/services/{serviceId}")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<Void>> removeMyService(
            Authentication authentication,
            @PathVariable Long serviceId
    ) {
        workerService.removeMyService(authentication.getName(), serviceId);
        return ResponseEntity.ok(ApiResponse.success("Service removed from your profile successfully", null));
    }
}
