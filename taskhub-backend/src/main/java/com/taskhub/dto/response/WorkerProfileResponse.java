package com.taskhub.dto.response;

import com.taskhub.entity.enums.WorkerApprovalStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkerProfileResponse {

    private Long id;
    private Long userId;
    private String fullName;
    private String email;
    private String phoneNumber;
    private String bio;
    private String profileImageUrl;
    private List<String> skills;
    private Integer experienceYears;
    private String qualifications;
    private WorkerApprovalStatus approvalStatus;
    private String rejectionReason;
    private Boolean isAvailable;
    private Double averageRating;
    private Integer totalReviews;
    private Integer totalCompletedOrders;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
