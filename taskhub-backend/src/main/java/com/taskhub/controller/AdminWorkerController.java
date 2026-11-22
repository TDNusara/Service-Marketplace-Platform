package com.taskhub.controller;

import com.taskhub.dto.request.WorkerApprovalRequest;
import com.taskhub.dto.response.ApiResponse;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.WorkerProfileResponse;
import com.taskhub.entity.enums.WorkerApprovalStatus;
import com.taskhub.service.WorkerManagementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/workers")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminWorkerController {

    private final WorkerManagementService workerService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<WorkerProfileResponse>>> getAllWorkers(
            @RequestParam(required = false) WorkerApprovalStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        PageResponse<WorkerProfileResponse> response = workerService.getAllWorkersForAdmin(
                status, page, size, sortBy, sortDir
        );
        return ResponseEntity.ok(ApiResponse.success("Workers list retrieved successfully", response));
    }

    @PutMapping("/{id}/approval")
    public ResponseEntity<ApiResponse<WorkerProfileResponse>> updateWorkerApproval(
            @PathVariable Long id,
            @Valid @RequestBody WorkerApprovalRequest request
    ) {
        WorkerProfileResponse response = workerService.updateWorkerApproval(id, request);
        return ResponseEntity.ok(ApiResponse.success("Worker approval status updated successfully", response));
    }
}
