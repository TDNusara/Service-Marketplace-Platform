package com.taskhub.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * Represents a customer review and rating for a completed order.
 * Strictly 1-to-1 with Order.
 */
@Entity
@Table(name = "reviews", indexes = {
        @Index(name = "idx_reviews_order_id", columnList = "order_id", unique = true),
        @Index(name = "idx_reviews_worker_id", columnList = "worker_profile_id"),
        @Index(name = "idx_reviews_customer_id", columnList = "customer_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Review extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "worker_profile_id", nullable = false)
    private WorkerProfile worker;

    @Column(nullable = false)
    private Integer rating;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String comment;
}
