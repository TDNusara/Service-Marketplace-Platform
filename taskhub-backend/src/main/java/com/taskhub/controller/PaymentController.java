package com.taskhub.controller;

import com.taskhub.dto.request.PaymentCheckoutRequest;
import com.taskhub.dto.response.ApiResponse;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.PayHereCheckoutInitResponse;
import com.taskhub.dto.response.PaymentResponse;
import com.taskhub.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/checkout")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<PaymentResponse>> processCheckout(
            Authentication authentication,
            @Valid @RequestBody PaymentCheckoutRequest request
    ) {
        PaymentResponse response = paymentService.processCheckout(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Payment processed successfully", response));
    }

    @PostMapping("/payhere/init/{orderId}")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<PayHereCheckoutInitResponse>> initPayHereCheckout(
            Authentication authentication,
            @PathVariable Long orderId
    ) {
        PayHereCheckoutInitResponse response = paymentService.initPayHereCheckout(orderId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("PayHere checkout initialized", response));
    }

    @PostMapping("/payhere/confirm/{orderId}")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<PaymentResponse>> confirmPayHereSandbox(
            Authentication authentication,
            @PathVariable Long orderId
    ) {
        PaymentResponse response = paymentService.confirmPayHereSandboxPayment(orderId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("PayHere sandbox payment confirmed", response));
    }

    @PostMapping(value = "/payhere/notify", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public ResponseEntity<String> handlePayHereNotify(@RequestParam Map<String, String> params) {
        paymentService.handlePayHereNotification(params);
        return ResponseEntity.ok("OK");
    }

    @GetMapping("/my-payments")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<PageResponse<PaymentResponse>>> getMyPayments(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageResponse<PaymentResponse> response = paymentService.getMyPayments(
                authentication.getName(), page, size
        );
        return ResponseEntity.ok(ApiResponse.success("Customer payment history retrieved", response));
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<PaymentResponse>> getPaymentByOrderId(
            Authentication authentication,
            @PathVariable Long orderId
    ) {
        PaymentResponse response = paymentService.getPaymentByOrderId(orderId, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Order payment details retrieved", response));
    }
}
