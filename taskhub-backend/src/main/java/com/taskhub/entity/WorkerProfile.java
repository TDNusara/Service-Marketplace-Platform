package com.taskhub.entity;

import com.taskhub.entity.enums.WorkerApprovalStatus;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

/**
 * WorkerProfile holds all professional information for users registered as WORKER.
 * Has a strict 1-to-1 relationship with User.
 */
@Entity
@Table(name = "worker_profiles", indexes = {
        @Index(name = "idx_worker_profiles_user_id", columnList = "user_id", unique = true),
        @Index(name = "idx_worker_profiles_approval_status", columnList = "approval_status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkerProfile extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "profile_image_url", length = 500)
    private String profileImageUrl;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "worker_skills", joinColumns = @JoinColumn(name = "worker_profile_id"))
    @Column(name = "skill", nullable = false, length = 50)
    @Builder.Default
    private List<String> skills = new ArrayList<>();

    @Column(name = "experience_years")
    private Integer experienceYears;

    @Column(columnDefinition = "TEXT")
    private String qualifications;

    @Enumerated(EnumType.STRING)
    @Column(name = "approval_status", nullable = false, length = 20)
    @Builder.Default
    private WorkerApprovalStatus approvalStatus = WorkerApprovalStatus.PENDING;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Builder.Default
    @Column(name = "is_available", nullable = false)
    private Boolean isAvailable = true;

    @Builder.Default
    @Column(name = "average_rating", nullable = false)
    private Double averageRating = 0.0;

    @Builder.Default
    @Column(name = "total_reviews", nullable = false)
    private Integer totalReviews = 0;

    @Builder.Default
    @Column(name = "total_completed_orders", nullable = false)
    private Integer totalCompletedOrders = 0;
}
