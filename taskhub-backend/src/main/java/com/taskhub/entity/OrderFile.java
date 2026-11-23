package com.taskhub.entity;

import com.taskhub.entity.enums.FileCategory;
import jakarta.persistence.*;
import lombok.*;

/**
 * Stores metadata for files attached to an order (requirement docs or worker deliverables).
 */
@Entity
@Table(name = "order_files", indexes = {
        @Index(name = "idx_order_files_order_id", columnList = "order_id"),
        @Index(name = "idx_order_files_category", columnList = "file_category")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderFile extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "uploaded_by_user_id", nullable = false)
    private User uploadedBy;

    @Column(name = "original_file_name", nullable = false, length = 255)
    private String originalFileName;

    @Column(name = "stored_file_name", nullable = false, length = 255)
    private String storedFileName;

    @Column(name = "file_type", length = 100)
    private String fileType;

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    @Enumerated(EnumType.STRING)
    @Column(name = "file_category", nullable = false, length = 30)
    private FileCategory fileCategory;
}
