package com.taskhub.controller;

import com.taskhub.dto.request.RevisionRequest;
import com.taskhub.dto.response.ApiResponse;
import com.taskhub.dto.response.RevisionResponse;
import com.taskhub.service.RevisionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders/{orderId}/revisions")
@RequiredArgsConstructor
public class RevisionController {

    private final RevisionService revisionService;

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<RevisionResponse>> requestRevision(
            Authentication authentication,
            @PathVariable Long orderId,
            @Valid @RequestBody RevisionRequest request
    ) {
        RevisionResponse response = revisionService.requestRevision(orderId, request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Revision requested successfully", response));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<RevisionResponse>>> getRevisions(
            Authentication authentication,
            @PathVariable Long orderId
    ) {
        List<RevisionResponse> responses = revisionService.getRevisions(orderId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order revisions retrieved successfully", responses));
    }
}
