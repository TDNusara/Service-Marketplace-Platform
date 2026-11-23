package com.taskhub.dto.response;

import com.taskhub.entity.enums.RevisionStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevisionResponse {

    private Long id;
    private Long orderId;
    private Integer revisionNumber;
    private String reason;
    private Long requestedByUserId;
    private String requestedByName;
    private RevisionStatus status;
    private LocalDateTime resolvedAt;
    private LocalDateTime createdAt;
}
