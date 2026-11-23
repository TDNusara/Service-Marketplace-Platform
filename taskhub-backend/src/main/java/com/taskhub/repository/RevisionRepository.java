package com.taskhub.repository;

import com.taskhub.entity.Revision;
import com.taskhub.entity.enums.RevisionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RevisionRepository extends JpaRepository<Revision, Long> {

    List<Revision> findByOrderIdOrderByRevisionNumberAsc(Long orderId);

    int countByOrderId(Long orderId);

    Optional<Revision> findTopByOrderIdAndStatusOrderByRevisionNumberDesc(Long orderId, RevisionStatus status);
}
