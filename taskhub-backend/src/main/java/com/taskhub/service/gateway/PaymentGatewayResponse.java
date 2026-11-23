package com.taskhub.service.gateway;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentGatewayResponse {

    private boolean successful;
    private String transactionId;
    private BigDecimal amount;
    private String currency;
    private String message;
    private String rawGatewayResponse;
}
