package com.taskhub.controller;

import com.taskhub.dto.request.RefundRequest;
import com.taskhub.dto.response.ApiResponse;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.PaymentResponse;
import com.taskhub.entity.enums.PaymentStatus;
import com.taskhub.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/payments")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminPaymentController {

    private final PaymentService paymentService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<PaymentResponse>>> getAllPayments(
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageResponse<PaymentResponse> response = paymentService.getAllPaymentsForAdmin(status, page, size);
        return ResponseEntity.ok(ApiResponse.success("All platform payments retrieved", response));
    }

    @PostMapping("/{id}/refund")
    public ResponseEntity<ApiResponse<PaymentResponse>> refundPayment(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody RefundRequest request
    ) {
        PaymentResponse response = paymentService.refundPayment(id, request, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Payment refunded successfully", response));
    }
}
