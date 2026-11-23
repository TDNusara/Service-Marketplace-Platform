package com.taskhub.entity;

import com.taskhub.entity.enums.RevisionStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * Tracks customer revision requests and worker resubmission status.
 */
@Entity
@Table(name = "revisions", indexes = {
        @Index(name = "idx_revisions_order_id", columnList = "order_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Revision extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Column(name = "revision_number", nullable = false)
    private Integer revisionNumber;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String reason;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requested_by_user_id", nullable = false)
    private User requestedBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private RevisionStatus status = RevisionStatus.PENDING;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;
}
