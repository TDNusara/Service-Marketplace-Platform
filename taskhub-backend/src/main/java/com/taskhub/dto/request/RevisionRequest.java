package com.taskhub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RevisionRequest {

    @NotBlank(message = "Revision reason is required")
    @Size(min = 10, max = 2000, message = "Revision reason must be between 10 and 2000 characters")
    private String reason;
}
