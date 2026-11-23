package com.taskhub.service.impl;

import com.taskhub.dto.request.PaymentCheckoutRequest;
import com.taskhub.dto.request.RefundRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.PaymentResponse;
import com.taskhub.entity.Order;
import com.taskhub.entity.Payment;
import com.taskhub.entity.User;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.entity.enums.PaymentStatus;
import com.taskhub.entity.enums.Role;
import com.taskhub.exception.InvalidOrderStatusException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.repository.OrderRepository;
import com.taskhub.repository.PaymentRepository;
import com.taskhub.repository.UserRepository;
import com.taskhub.service.PaymentService;
import com.taskhub.service.gateway.PaymentGateway;
import com.taskhub.service.gateway.PaymentGatewayRequest;
import com.taskhub.service.gateway.PaymentGatewayResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final PaymentGateway paymentGateway;

    @Override
    @Transactional
    public PaymentResponse processCheckout(String customerEmail, PaymentCheckoutRequest request) {
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + request.getOrderId()));

        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new AccessDeniedException("You can only pay for your own orders");
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new InvalidOrderStatusException("Cannot pay for a CANCELLED order");
        }

        // Check if order was already paid
        Optional<Payment> existingPaymentOpt = paymentRepository.findByOrderId(order.getId());
        if (existingPaymentOpt.isPresent() && existingPaymentOpt.get().getPaymentStatus() == PaymentStatus.PAID) {
            throw new IllegalStateException("Order '" + order.getOrderNumber() + "' is already paid");
        }

        // Prepare request for Payment Gateway
        PaymentGatewayRequest gatewayRequest = PaymentGatewayRequest.builder()
                .orderNumber(order.getOrderNumber())
                .amount(order.getPrice())
                .currency("USD")
                .paymentMethod(request.getPaymentMethod())
                .customerEmail(customerEmail)
                .cardNumber(request.getCardNumber())
                .cardHolderName(request.getCardHolderName())
                .expiryMonth(request.getExpiryMonth())
                .expiryYear(request.getExpiryYear())
                .cvv(request.getCvv())
                .build();

        PaymentGatewayResponse gatewayResponse = paymentGateway.processPayment(gatewayRequest);

        Payment payment = existingPaymentOpt.orElseGet(() -> Payment.builder()
                .order(order)
                .customer(customer)
                .amount(order.getPrice())
                .currency("USD")
                .paymentMethod(request.getPaymentMethod())
                .build()
        );

        payment.setTransactionId(gatewayResponse.getTransactionId());
        payment.setGatewayResponse(gatewayResponse.getRawGatewayResponse());
        payment.setPaymentMethod(request.getPaymentMethod());

        if (gatewayResponse.isSuccessful()) {
            payment.setPaymentStatus(PaymentStatus.PAID);
            payment.setPaidAt(LocalDateTime.now());
            payment.setFailureReason(null);
        } else {
            payment.setPaymentStatus(PaymentStatus.FAILED);
            payment.setFailureReason(gatewayResponse.getMessage());
        }

        Payment savedPayment = paymentRepository.save(payment);
        return mapToPaymentResponse(savedPayment);
    }

    @Override
    public PaymentResponse getPaymentByOrderId(Long orderId, String userEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        boolean isCustomer = order.getCustomer().getId().equals(user.getId());
        boolean isWorker = order.getWorker() != null && order.getWorker().getUser().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isCustomer && !isWorker && !isAdmin) {
            throw new AccessDeniedException("You are not authorized to view payment information for this order");
        }

        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("No payment record found for order id: " + orderId));

        return mapToPaymentResponse(payment);
    }

    @Override
    public PageResponse<PaymentResponse> getMyPayments(String customerEmail, int page, int size) {
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Payment> paymentPage = paymentRepository.findByCustomerId(customer.getId(), pageable);

        return PageResponse.of(paymentPage.map(this::mapToPaymentResponse));
    }

    @Override
    public PageResponse<PaymentResponse> getAllPaymentsForAdmin(PaymentStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Payment> paymentPage = (status != null)
                ? paymentRepository.findByPaymentStatus(status, pageable)
                : paymentRepository.findAll(pageable);

        return PageResponse.of(paymentPage.map(this::mapToPaymentResponse));
    }

    @Override
    @Transactional
    public PaymentResponse refundPayment(Long paymentId, RefundRequest request, String adminEmail) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found with id: " + paymentId));

        if (payment.getPaymentStatus() != PaymentStatus.PAID) {
            throw new IllegalStateException("Only PAID payments can be refunded. Current status: " + payment.getPaymentStatus());
        }

        PaymentGatewayResponse refundResponse = paymentGateway.refundPayment(
                payment.getTransactionId(), payment.getAmount(), request.getReason()
        );

        if (refundResponse.isSuccessful()) {
            payment.setPaymentStatus(PaymentStatus.REFUNDED);
            payment.setRefundedAt(LocalDateTime.now());
            payment.setFailureReason("Refund reason: " + request.getReason());
        } else {
            throw new IllegalStateException("Gateway refund failed: " + refundResponse.getMessage());
        }

        Payment saved = paymentRepository.save(payment);
        return mapToPaymentResponse(saved);
    }

    private PaymentResponse mapToPaymentResponse(Payment payment) {
        return PaymentResponse.builder()
                .id(payment.getId())
                .orderId(payment.getOrder().getId())
                .orderNumber(payment.getOrder().getOrderNumber())
                .customerId(payment.getCustomer().getId())
                .customerName(payment.getCustomer().getFullName())
                .customerEmail(payment.getCustomer().getEmail())
                .transactionId(payment.getTransactionId())
                .amount(payment.getAmount())
                .currency(payment.getCurrency())
                .paymentStatus(payment.getPaymentStatus())
                .paymentMethod(payment.getPaymentMethod())
                .paidAt(payment.getPaidAt())
                .refundedAt(payment.getRefundedAt())
                .failureReason(payment.getFailureReason())
                .createdAt(payment.getCreatedAt())
                .build();
    }
}
