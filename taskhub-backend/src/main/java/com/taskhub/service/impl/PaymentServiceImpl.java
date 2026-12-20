package com.taskhub.service.impl;

import com.taskhub.dto.request.PaymentCheckoutRequest;
import com.taskhub.dto.request.RefundRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.PayHereCheckoutInitResponse;
import com.taskhub.dto.response.PaymentResponse;
import com.taskhub.entity.Order;
import com.taskhub.entity.Payment;
import com.taskhub.entity.User;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.entity.enums.PaymentMethod;
import com.taskhub.entity.enums.PaymentStatus;
import com.taskhub.entity.enums.Role;
import com.taskhub.exception.InvalidOrderStatusException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.repository.OrderRepository;
import com.taskhub.repository.PaymentRepository;
import com.taskhub.repository.UserRepository;
import com.taskhub.service.PaymentService;
import com.taskhub.service.gateway.PayHereHashUtil;
import com.taskhub.service.gateway.PaymentGateway;
import com.taskhub.service.gateway.PaymentGatewayRequest;
import com.taskhub.service.gateway.PaymentGatewayResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final PaymentGateway paymentGateway;

    @Value("${payhere.sandbox:true}")
    private boolean payhereSandbox;

    @Value("${payhere.merchant-id:}")
    private String payhereMerchantId;

    @Value("${payhere.merchant-secret:}")
    private String payhereMerchantSecret;

    @Value("${payhere.notify-url:http://localhost:8080/api/payments/payhere/notify}")
    private String payhereNotifyUrl;

    @Value("${payhere.return-url:http://localhost:5174/customer/payments}")
    private String payhereReturnUrl;

    @Value("${payhere.cancel-url:http://localhost:5174/customer/orders}")
    private String payhereCancelUrl;

    private record PayableOrderContext(User customer, Order order, Optional<Payment> existingPayment) {
    }

    private PayableOrderContext validatePayableOrder(Long orderId, String customerEmail) {
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new AccessDeniedException("You can only pay for your own orders");
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new InvalidOrderStatusException("Cannot pay for a CANCELLED order");
        }

        Optional<Payment> existingPaymentOpt = paymentRepository.findByOrderId(order.getId());
        if (existingPaymentOpt.isPresent() && existingPaymentOpt.get().getPaymentStatus() == PaymentStatus.PAID) {
            throw new IllegalStateException("Order '" + order.getOrderNumber() + "' is already paid");
        }

        return new PayableOrderContext(customer, order, existingPaymentOpt);
    }

    @Override
    @Transactional
    public PaymentResponse processCheckout(String customerEmail, PaymentCheckoutRequest request) {
        PayableOrderContext ctx = validatePayableOrder(request.getOrderId(), customerEmail);
        User customer = ctx.customer();
        Order order = ctx.order();
        Optional<Payment> existingPaymentOpt = ctx.existingPayment();

        // Prepare request for Payment Gateway
        PaymentGatewayRequest gatewayRequest = PaymentGatewayRequest.builder()
                .orderNumber(order.getOrderNumber())
                .amount(order.getPrice())
                .currency("LKR")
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
                .currency("LKR")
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
    @Transactional
    public PayHereCheckoutInitResponse initPayHereCheckout(Long orderId, String customerEmail) {
        PayableOrderContext ctx = validatePayableOrder(orderId, customerEmail);
        User customer = ctx.customer();
        Order order = ctx.order();

        String formattedAmount = String.format(Locale.US, "%.2f", order.getPrice());
        String currency = "LKR";
        boolean isConfigured = payhereMerchantId != null && !payhereMerchantId.isBlank()
                && payhereMerchantSecret != null && !payhereMerchantSecret.isBlank();

        if (!isConfigured) {
            return PayHereCheckoutInitResponse.builder()
                    .configured(false)
                    .sandbox(payhereSandbox)
                    .orderId(order.getOrderNumber())
                    .items(order.getService().getTitle())
                    .currency(currency)
                    .amount(formattedAmount)
                    .build();
        }

        Payment payment = ctx.existingPayment().orElseGet(() -> Payment.builder()
                .order(order)
                .customer(customer)
                .amount(order.getPrice())
                .currency(currency)
                .paymentMethod(PaymentMethod.PAYHERE_SANDBOX)
                .build());

        if (payment.getTransactionId() == null || payment.getTransactionId().isBlank()) {
            payment.setTransactionId("ph_pending_" + order.getOrderNumber());
        }
        payment.setPaymentMethod(PaymentMethod.PAYHERE_SANDBOX);
        payment.setPaymentStatus(PaymentStatus.PENDING);
        paymentRepository.save(payment);

        String hash = PayHereHashUtil.generateCheckoutHash(
                payhereMerchantId.trim(),
                order.getOrderNumber(),
                formattedAmount,
                currency,
                payhereMerchantSecret.trim()
        );

        String[] nameParts = sanitizePayHereText(customer.getFullName(), "Customer User").split("\\s+", 2);
        String firstName = nameParts.length > 0 && !nameParts[0].isBlank() ? nameParts[0] : "Customer";
        String lastName = nameParts.length > 1 && !nameParts[1].isBlank() ? nameParts[1] : "User";
        String safeItems = sanitizePayHereText(order.getService().getTitle(), "TaskHub Service");
        String safePhone = sanitizePhone(customer.getPhoneNumber());

        return PayHereCheckoutInitResponse.builder()
                .configured(true)
                .sandbox(payhereSandbox)
                .merchantId(payhereMerchantId.trim())
                .returnUrl(payhereReturnUrl)
                .cancelUrl(payhereCancelUrl)
                .notifyUrl(payhereNotifyUrl)
                .orderId(order.getOrderNumber())
                .items(safeItems)
                .currency(currency)
                .amount(formattedAmount)
                .hash(hash)
                .firstName(firstName)
                .lastName(lastName)
                .email(customer.getEmail().trim())
                .phone(safePhone)
                .address("No. 1, Galle Road")
                .city("Colombo")
                .country("Sri Lanka")
                .deliveryAddress("No. 1, Galle Road")
                .deliveryCity("Colombo")
                .deliveryCountry("Sri Lanka")
                .custom1(String.valueOf(order.getId()))
                .custom2("TASKHUB_LKR")
                .build();
    }

    private String sanitizePayHereText(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        // Strip script/HTML tags and unsupported emojis/non-ASCII symbols per PayHere error handling guidelines
        String cleaned = value
                .replaceAll("<[^>]*>", " ")
                .replaceAll("[^\\p{L}\\p{N}\\p{P}\\p{Z}]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        return cleaned.isBlank() ? fallback : cleaned;
    }

    private String sanitizePhone(String phone) {
        if (phone != null) {
            String digits = phone.replaceAll("[^0-9+]", "");
            if (digits.length() >= 9) {
                return digits;
            }
        }
        return "0771234567";
    }

    @Override
    @Transactional
    public void handlePayHereNotification(Map<String, String> params) {
        String merchantId = params.get("merchant_id");
        String orderNumber = params.get("order_id");
        String payhereAmount = params.get("payhere_amount");
        String payhereCurrency = params.get("payhere_currency");
        String statusCode = params.get("status_code");
        String md5sig = params.get("md5sig");
        String paymentId = params.get("payment_id");
        String statusMessage = params.get("status_message");
        String method = params.get("method");
        String cardNo = params.get("card_no");

        if (payhereMerchantId == null || !payhereMerchantId.trim().equals(merchantId)) {
            throw new IllegalArgumentException("Invalid PayHere merchant ID");
        }

        boolean validSig = PayHereHashUtil.verifyNotifySignature(
                merchantId,
                orderNumber,
                payhereAmount,
                payhereCurrency,
                statusCode,
                payhereMerchantSecret.trim(),
                md5sig
        );
        if (!validSig) {
            throw new SecurityException("Invalid PayHere md5sig signature");
        }

        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found for PayHere order_id: " + orderNumber));

        Payment payment = paymentRepository.findByOrderId(order.getId()).orElseGet(() -> Payment.builder()
                .order(order)
                .customer(order.getCustomer())
                .amount(order.getPrice())
                .currency(payhereCurrency != null ? payhereCurrency : "LKR")
                .paymentMethod(PaymentMethod.PAYHERE_SANDBOX)
                .build());

        payment.setPaymentMethod(PaymentMethod.PAYHERE_SANDBOX);
        if (paymentId != null && !paymentId.isBlank()) {
            payment.setTransactionId("ph_" + paymentId);
        }
        payment.setGatewayResponse(String.format(
                "{\"gateway\":\"PAYHERE\",\"status_code\":\"%s\",\"method\":\"%s\",\"card_no\":\"%s\",\"message\":\"%s\"}",
                statusCode != null ? statusCode : "",
                method != null ? method : "",
                cardNo != null ? cardNo : "",
                statusMessage != null ? statusMessage.replace("\"", "'") : ""
        ));

        switch (statusCode != null ? statusCode : "") {
            case "2" -> {
                payment.setPaymentStatus(PaymentStatus.PAID);
                payment.setPaidAt(LocalDateTime.now());
                payment.setFailureReason(null);
            }
            case "0" -> {
                payment.setPaymentStatus(PaymentStatus.PENDING);
                payment.setFailureReason(null);
            }
            case "-1" -> {
                payment.setPaymentStatus(PaymentStatus.FAILED);
                payment.setFailureReason(statusMessage != null && !statusMessage.isBlank()
                        ? statusMessage : "Payment canceled by customer");
            }
            case "-3" -> {
                payment.setPaymentStatus(PaymentStatus.FAILED);
                payment.setFailureReason(statusMessage != null && !statusMessage.isBlank()
                        ? "Chargedback: " + statusMessage : "Payment charged back");
            }
            default -> {
                payment.setPaymentStatus(PaymentStatus.FAILED);
                payment.setFailureReason(statusMessage != null && !statusMessage.isBlank()
                        ? statusMessage : "PayHere payment status code: " + statusCode);
            }
        }

        paymentRepository.save(payment);
        log.info("Processed PayHere notification for order '{}' (method={}, status_code={})", orderNumber, method, statusCode);
    }

    @Override
    @Transactional
    public PaymentResponse confirmPayHereSandboxPayment(Long orderId, String customerEmail) {
        if (!payhereSandbox) {
            throw new IllegalStateException("Direct sandbox confirmation is disabled outside sandbox mode");
        }

        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new AccessDeniedException("You can only confirm payments for your own orders");
        }

        Optional<Payment> existingPaymentOpt = paymentRepository.findByOrderId(order.getId());
        if (existingPaymentOpt.isPresent() && existingPaymentOpt.get().getPaymentStatus() == PaymentStatus.PAID) {
            return mapToPaymentResponse(existingPaymentOpt.get());
        }

        Payment payment = existingPaymentOpt.orElseGet(() -> Payment.builder()
                .order(order)
                .customer(customer)
                .amount(order.getPrice())
                .currency("LKR")
                .paymentMethod(PaymentMethod.PAYHERE_SANDBOX)
                .build());

        payment.setPaymentMethod(PaymentMethod.PAYHERE_SANDBOX);
        if (payment.getTransactionId() == null || payment.getTransactionId().startsWith("ph_pending_")) {
            payment.setTransactionId("ph_sb_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16));
        }
        payment.setPaymentStatus(PaymentStatus.PAID);
        payment.setPaidAt(LocalDateTime.now());
        payment.setFailureReason(null);
        payment.setGatewayResponse("{\"gateway\":\"PAYHERE_SANDBOX\",\"status\":\"COMPLETED_CALLBACK\"}");

        Payment saved = paymentRepository.save(payment);
        return mapToPaymentResponse(saved);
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
