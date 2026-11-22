package com.taskhub.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerProfileUpdateRequest {

    @Size(max = 2000, message = "Bio cannot exceed 2000 characters")
    private String bio;

    private String profileImageUrl;

    private List<String> skills;

    @Min(value = 0, message = "Experience years cannot be negative")
    private Integer experienceYears;

    @Size(max = 2000, message = "Qualifications cannot exceed 2000 characters")
    private String qualifications;

    private Boolean isAvailable;
}
