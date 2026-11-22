package com.taskhub.dto.request;

import com.taskhub.entity.enums.WorkerApprovalStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerApprovalRequest {

    @NotNull(message = "Approval status is required (APPROVED or REJECTED)")
    private WorkerApprovalStatus status;

    @Size(max = 500, message = "Rejection reason cannot exceed 500 characters")
    private String rejectionReason;
}
