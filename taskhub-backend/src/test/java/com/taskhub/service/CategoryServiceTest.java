package com.taskhub.service;

import com.taskhub.dto.request.CategoryRequest;
import com.taskhub.dto.response.CategoryResponse;
import com.taskhub.entity.Category;
import com.taskhub.exception.DuplicateResourceException;
import com.taskhub.repository.CategoryRepository;
import com.taskhub.service.impl.CategoryServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryServiceImpl categoryService;

    @Test
    @DisplayName("Should create category successfully")
    void createCategory_success() {
        CategoryRequest request = CategoryRequest.builder()
                .name("Development Services")
                .description("Web and mobile engineering")
                .build();

        when(categoryRepository.existsByNameIgnoreCase("Development Services")).thenReturn(false);

        Category savedCategory = Category.builder()
                .id(1L)
                .name("Development Services")
                .description("Web and mobile engineering")
                .isActive(true)
                .build();
        when(categoryRepository.save(any(Category.class))).thenReturn(savedCategory);

        CategoryResponse response = categoryService.createCategory(request);

        assertNotNull(response);
        assertEquals("Development Services", response.getName());
        verify(categoryRepository, times(1)).save(any(Category.class));
    }

    @Test
    @DisplayName("Should reject duplicate category name")
    void createCategory_duplicateName_throwsDuplicateResourceException() {
        CategoryRequest request = CategoryRequest.builder()
                .name("Design Services")
                .build();

        when(categoryRepository.existsByNameIgnoreCase("Design Services")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> categoryService.createCategory(request));
        verify(categoryRepository, never()).save(any(Category.class));
    }
}
