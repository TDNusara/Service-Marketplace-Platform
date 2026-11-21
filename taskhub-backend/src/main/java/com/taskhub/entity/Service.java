package com.taskhub.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

/**
 * Represents a specific service offered on the marketplace (e.g. "Logo Design", "Bug Fixing").
 * Each Service belongs to exactly one Category (ManyToOne).
 */
@Entity
@Table(name = "services", indexes = {
        @Index(name = "idx_services_category_id", columnList = "category_id"),
        @Index(name = "idx_services_is_active", columnList = "is_active")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Service extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    // Use BigDecimal for financial amounts to avoid floating-point inaccuracies
    @Column(name = "base_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;

    @Column(name = "delivery_time_days", nullable = false)
    private Integer deliveryTimeDays;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    /**
     * Many Services belong to One Category.
     * FetchType.LAZY avoids loading Category data unless explicitly accessed.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;
}
