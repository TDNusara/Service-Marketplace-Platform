package com.taskhub.controller;

import com.taskhub.dto.request.OrderCreateRequest;
import com.taskhub.dto.request.OrderStatusUpdateRequest;
import com.taskhub.dto.response.ApiResponse;
import com.taskhub.dto.response.OrderDetailsResponse;
import com.taskhub.dto.response.OrderResponse;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    // ==========================================
    // Customer Endpoints
    // ==========================================

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<OrderResponse>> createOrder(
            Authentication authentication,
            @Valid @RequestBody OrderCreateRequest request
    ) {
        OrderResponse response = orderService.createOrder(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Order created successfully", response));
    }

    @GetMapping("/my-orders")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<PageResponse<OrderResponse>>> getMyOrdersAsCustomer(
            Authentication authentication,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageResponse<OrderResponse> response = orderService.getMyOrdersAsCustomer(
                authentication.getName(), status, page, size
        );
        return ResponseEntity.ok(ApiResponse.success("Customer orders retrieved successfully", response));
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<OrderResponse>> approveWork(
            Authentication authentication,
            @PathVariable Long id
    ) {
        OrderResponse response = orderService.approveWork(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order work approved and marked as COMPLETED", response));
    }

    // ==========================================
    // Worker Endpoints
    // ==========================================

    @GetMapping("/worker-orders")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<PageResponse<OrderResponse>>> getMyOrdersAsWorker(
            Authentication authentication,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageResponse<OrderResponse> response = orderService.getMyOrdersAsWorker(
                authentication.getName(), status, page, size
        );
        return ResponseEntity.ok(ApiResponse.success("Worker orders retrieved successfully", response));
    }

    @PutMapping("/{id}/accept")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<OrderResponse>> acceptOrder(
            Authentication authentication,
            @PathVariable Long id
    ) {
        OrderResponse response = orderService.acceptOrder(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order assignment accepted", response));
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<OrderResponse>> rejectOrder(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody(required = false) OrderStatusUpdateRequest request
    ) {
        String reason = (request != null) ? request.getReason() : null;
        OrderResponse response = orderService.rejectOrder(id, reason, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order assignment rejected and returned to pending pool", response));
    }

    @PutMapping("/{id}/start")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<OrderResponse>> startWork(
            Authentication authentication,
            @PathVariable Long id
    ) {
        OrderResponse response = orderService.startWork(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order status updated to IN_PROGRESS", response));
    }

    @PutMapping("/{id}/submit")
    @PreAuthorize("hasRole('WORKER')")
    public ResponseEntity<ApiResponse<OrderResponse>> submitWork(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody(required = false) OrderStatusUpdateRequest request
    ) {
        String notes = (request != null) ? request.getReason() : "Completed work submitted";
        OrderResponse response = orderService.submitWork(id, notes, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order work submitted for customer review", response));
    }

    // ==========================================
    // Shared / Cancellation Endpoints
    // ==========================================

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDetailsResponse>> getOrderDetails(
            Authentication authentication,
            @PathVariable Long id
    ) {
        OrderDetailsResponse response = orderService.getOrderDetails(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order details retrieved successfully", response));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<OrderResponse>> cancelOrder(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody(required = false) OrderStatusUpdateRequest request
    ) {
        String reason = (request != null) ? request.getReason() : null;
        OrderResponse response = orderService.cancelOrder(id, reason, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order cancelled successfully", response));
    }
}
