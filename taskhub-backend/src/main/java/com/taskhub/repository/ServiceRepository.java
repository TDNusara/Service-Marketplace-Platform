package com.taskhub.repository;

import com.taskhub.entity.Service;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ServiceRepository extends JpaRepository<Service, Long>, JpaSpecificationExecutor<Service> {

    List<Service> findByCategoryId(Long categoryId);

    boolean existsByTitleIgnoreCaseAndCategoryId(String title, Long categoryId);

    boolean existsByTitleIgnoreCaseAndCategoryIdAndIdNot(String title, Long categoryId, Long id);
}
