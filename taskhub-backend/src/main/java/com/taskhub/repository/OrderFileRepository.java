package com.taskhub.repository;

import com.taskhub.entity.OrderFile;
import com.taskhub.entity.enums.FileCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderFileRepository extends JpaRepository<OrderFile, Long> {

    List<OrderFile> findByOrderId(Long orderId);

    List<OrderFile> findByOrderIdAndFileCategory(Long orderId, FileCategory category);
}
