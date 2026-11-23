package com.taskhub.controller;

import com.taskhub.dto.request.OrderAssignRequest;
import com.taskhub.dto.response.ApiResponse;
import com.taskhub.dto.response.OrderResponse;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminOrderController {

    private final OrderService orderService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<OrderResponse>>> getAllOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageResponse<OrderResponse> response = orderService.getAllOrdersForAdmin(status, page, size);
        return ResponseEntity.ok(ApiResponse.success("Admin orders retrieved successfully", response));
    }

    @PutMapping("/{id}/assign")
    public ResponseEntity<ApiResponse<OrderResponse>> assignWorker(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody OrderAssignRequest request
    ) {
        OrderResponse response = orderService.assignWorker(id, request, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Worker assigned to order successfully", response));
    }
}
