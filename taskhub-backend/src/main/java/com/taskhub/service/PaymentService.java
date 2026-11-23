package com.taskhub.service;

import com.taskhub.dto.request.PaymentCheckoutRequest;
import com.taskhub.dto.request.RefundRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.PaymentResponse;
import com.taskhub.entity.enums.PaymentStatus;

public interface PaymentService {

    PaymentResponse processCheckout(String customerEmail, PaymentCheckoutRequest request);

    PaymentResponse getPaymentByOrderId(Long orderId, String userEmail);

    PageResponse<PaymentResponse> getMyPayments(String customerEmail, int page, int size);

    PageResponse<PaymentResponse> getAllPaymentsForAdmin(PaymentStatus status, int page, int size);

    PaymentResponse refundPayment(Long paymentId, RefundRequest request, String adminEmail);
}
