package com.taskhub.dto.request;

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
public class OrderAssignRequest {

    @NotNull(message = "Worker Profile ID is required")
    private Long workerProfileId;

    @Size(max = 500, message = "Assignment note cannot exceed 500 characters")
    private String note;
}
