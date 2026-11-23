package com.taskhub.dto.response;

import com.taskhub.entity.enums.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderStatusHistoryResponse {

    private Long id;
    private OrderStatus fromStatus;
    private OrderStatus toStatus;
    private Long changedByUserId;
    private String changedByName;
    private String changedByRole;
    private String comment;
    private LocalDateTime timestamp;
}
