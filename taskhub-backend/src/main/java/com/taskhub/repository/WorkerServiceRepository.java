package com.taskhub.repository;

import com.taskhub.entity.WorkerService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkerServiceRepository extends JpaRepository<WorkerService, Long> {

    List<WorkerService> findByWorkerProfileId(Long workerProfileId);

    Optional<WorkerService> findByWorkerProfileIdAndServiceId(Long workerProfileId, Long serviceId);

    boolean existsByWorkerProfileIdAndServiceId(Long workerProfileId, Long serviceId);
}
