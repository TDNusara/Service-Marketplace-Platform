package com.taskhub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerServiceResponse {

    private Long id;
    private Long serviceId;
    private String serviceTitle;
    private String categoryName;
    private BigDecimal basePrice;
    private BigDecimal customPrice;
    private BigDecimal effectivePrice;
    private Integer deliveryTimeDays;
    private Boolean isActive;
    private LocalDateTime createdAt;
}
