package com.taskhub.repository;

import com.taskhub.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {

    Optional<Review> findByOrderId(Long orderId);

    boolean existsByOrderId(Long orderId);

    Page<Review> findByWorkerId(Long workerProfileId, Pageable pageable);

    @Query("SELECT COALESCE(ROUND(CAST(AVG(r.rating) AS numeric), 1), 0.0) FROM Review r WHERE r.worker.id = :workerId")
    Double calculateAverageRatingForWorker(@Param("workerId") Long workerId);

    @Query("SELECT COUNT(r) FROM Review r WHERE r.worker.id = :workerId")
    Integer countReviewsForWorker(@Param("workerId") Long workerId);
}
