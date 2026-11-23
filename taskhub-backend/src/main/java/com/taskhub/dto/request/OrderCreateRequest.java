package com.taskhub.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class OrderCreateRequest {

    @NotNull(message = "Service ID is required")
    private Long serviceId;

    @NotBlank(message = "Requirements description is required")
    @Size(min = 10, max = 4000, message = "Requirements must be between 10 and 4000 characters")
    private String requirements;

    /**
     * Optional: Customer can request a specific worker they discovered in the marketplace,
     * or leave null for admin assignment.
     */
    private Long preferredWorkerId;
}
