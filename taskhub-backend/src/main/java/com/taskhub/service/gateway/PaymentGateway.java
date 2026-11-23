package com.taskhub.service.gateway;

import java.math.BigDecimal;

public interface PaymentGateway {

    PaymentGatewayResponse processPayment(PaymentGatewayRequest request);

    PaymentGatewayResponse refundPayment(String transactionId, BigDecimal amount, String reason);
}
