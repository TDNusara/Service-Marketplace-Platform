package com.taskhub.repository;

import com.taskhub.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    // Spring Data JPA derives the query automatically:
    // SELECT COUNT(*) > 0 FROM categories WHERE LOWER(name) = LOWER(?1)
    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    // Fetch only active categories (useful for public-facing customer views)
    List<Category> findByIsActiveTrue();
}
