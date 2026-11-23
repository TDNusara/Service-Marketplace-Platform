package com.taskhub.dto.response;

import com.taskhub.entity.enums.OrderStatus;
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
public class OrderResponse {

    private Long id;
    private String orderNumber;

    // Customer info
    private Long customerId;
    private String customerName;
    private String customerEmail;

    // Worker info (nullable if not yet assigned)
    private Long workerProfileId;
    private String workerName;
    private String workerEmail;

    // Service info
    private Long serviceId;
    private String serviceTitle;
    private String categoryName;

    private String requirements;
    private BigDecimal price;
    private OrderStatus status;

    private LocalDateTime estimatedDeliveryDate;
    private LocalDateTime completedAt;
    private String submissionNotes;
    private String cancellationReason;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
