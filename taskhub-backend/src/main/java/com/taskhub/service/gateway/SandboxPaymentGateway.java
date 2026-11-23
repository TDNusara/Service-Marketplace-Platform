package com.taskhub.service.gateway;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Sandbox payment gateway simulating card processing and instant refunds.
 * Test Cards:
 *  - Cards ending in "0000": Simulated DECLINE (insufficient funds / fraud check)
 *  - All other numbers (or null): Simulated SUCCESS
 */
@Slf4j
@Service
public class SandboxPaymentGateway implements PaymentGateway {

    @Override
    public PaymentGatewayResponse processPayment(PaymentGatewayRequest request) {
        log.info("Processing sandbox payment for order '{}' with amount: {} {}",
                request.getOrderNumber(), request.getAmount(), request.getCurrency());

        // Simulated decline if test card ends in "0000"
        if (request.getCardNumber() != null && request.getCardNumber().endsWith("0000")) {
            log.warn("Sandbox payment declined for test card ending in 0000");
            return PaymentGatewayResponse.builder()
                    .successful(false)
                    .transactionId("txn_failed_" + UUID.randomUUID())
                    .amount(request.getAmount())
                    .currency(request.getCurrency())
                    .message("Card declined: Insufficient funds or invalid card details")
                    .rawGatewayResponse("{\"status\":\"DECLINED\",\"code\":\"INSUFFICIENT_FUNDS\"}")
                    .build();
        }

        // Successful transaction
        String transactionId = "txn_sb_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);

        return PaymentGatewayResponse.builder()
                .successful(true)
                .transactionId(transactionId)
                .amount(request.getAmount())
                .currency(request.getCurrency())
                .message("Payment authorized and captured successfully via TaskHub Sandbox")
                .rawGatewayResponse("{\"status\":\"SUCCESS\",\"authCode\":\"AUTH" + System.currentTimeMillis() + "\"}")
                .build();
    }

    @Override
    public PaymentGatewayResponse refundPayment(String transactionId, BigDecimal amount, String reason) {
        log.info("Processing sandbox refund for transaction '{}' with amount: {}", transactionId, amount);

        String refundTxnId = "ref_sb_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);

        return PaymentGatewayResponse.builder()
                .successful(true)
                .transactionId(refundTxnId)
                .amount(amount)
                .currency("USD")
                .message("Refund of " + amount + " processed successfully. Reason: " + reason)
                .rawGatewayResponse("{\"status\":\"REFUNDED\",\"originalTxn\":\"" + transactionId + "\"}")
                .build();
    }
}
