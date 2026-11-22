package com.taskhub.repository;

import com.taskhub.entity.WorkerProfile;
import com.taskhub.entity.enums.WorkerApprovalStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WorkerProfileRepository extends JpaRepository<WorkerProfile, Long> {

    Optional<WorkerProfile> findByUserId(Long userId);

    Optional<WorkerProfile> findByUserEmail(String email);

    Page<WorkerProfile> findByApprovalStatus(WorkerApprovalStatus status, Pageable pageable);

    Page<WorkerProfile> findByApprovalStatusAndIsAvailableTrue(WorkerApprovalStatus status, Pageable pageable);
}
