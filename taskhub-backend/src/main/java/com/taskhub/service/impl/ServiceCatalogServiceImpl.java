package com.taskhub.service.impl;

import com.taskhub.dto.request.ServiceRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.ServiceResponse;
import com.taskhub.entity.Category;
import com.taskhub.entity.Service;
import com.taskhub.exception.DuplicateResourceException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.repository.CategoryRepository;
import com.taskhub.repository.ServiceRepository;
import com.taskhub.service.ServiceCatalogService;
import com.taskhub.specification.ServiceSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ServiceCatalogServiceImpl implements ServiceCatalogService {

    private final ServiceRepository serviceRepository;
    private final CategoryRepository categoryRepository;

    @Override
    @Transactional
    public ServiceResponse createService(ServiceRequest request) {
        Category category = findCategoryOrThrow(request.getCategoryId());

        String trimmedTitle = request.getTitle().trim();
        if (serviceRepository.existsByTitleIgnoreCaseAndCategoryId(trimmedTitle, category.getId())) {
            throw new DuplicateResourceException(
                    "Service with title '" + trimmedTitle + "' already exists in category '" + category.getName() + "'"
            );
        }

        Service service = Service.builder()
                .title(trimmedTitle)
                .description(request.getDescription())
                .basePrice(request.getBasePrice())
                .deliveryTimeDays(request.getDeliveryTimeDays())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .category(category)
                .build();

        Service savedService = serviceRepository.save(service);
        return mapToResponse(savedService);
    }

    @Override
    public PageResponse<ServiceResponse> getServices(
            String keyword,
            Long categoryId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean isActive,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase(Sort.Direction.ASC.name())
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageable = PageRequest.of(page, size, sort);

        Specification<Service> spec = ServiceSpecification.filterServices(
                keyword, categoryId, minPrice, maxPrice, isActive
        );

        Page<Service> servicePage = serviceRepository.findAll(spec, pageable);
        Page<ServiceResponse> responsePage = servicePage.map(this::mapToResponse);

        return PageResponse.of(responsePage);
    }

    @Override
    public ServiceResponse getServiceById(Long id) {
        Service service = findServiceOrThrow(id);
        return mapToResponse(service);
    }

    @Override
    @Transactional
    public ServiceResponse updateService(Long id, ServiceRequest request) {
        Service service = findServiceOrThrow(id);
        Category category = findCategoryOrThrow(request.getCategoryId());

        String trimmedTitle = request.getTitle().trim();
        if (serviceRepository.existsByTitleIgnoreCaseAndCategoryIdAndIdNot(trimmedTitle, category.getId(), id)) {
            throw new DuplicateResourceException(
                    "Another service with title '" + trimmedTitle + "' already exists in category '" + category.getName() + "'"
            );
        }

        service.setTitle(trimmedTitle);
        service.setDescription(request.getDescription());
        service.setBasePrice(request.getBasePrice());
        service.setDeliveryTimeDays(request.getDeliveryTimeDays());
        if (request.getIsActive() != null) {
            service.setIsActive(request.getIsActive());
        }
        service.setCategory(category);

        Service updatedService = serviceRepository.save(service);
        return mapToResponse(updatedService);
    }

    @Override
    @Transactional
    public void deleteService(Long id) {
        Service service = findServiceOrThrow(id);
        serviceRepository.delete(service);
    }

    private Service findServiceOrThrow(Long id) {
        return serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service not found with id: " + id));
    }

    private Category findCategoryOrThrow(Long categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
    }

    private ServiceResponse mapToResponse(Service service) {
        return ServiceResponse.builder()
                .id(service.getId())
                .title(service.getTitle())
                .description(service.getDescription())
                .basePrice(service.getBasePrice())
                .deliveryTimeDays(service.getDeliveryTimeDays())
                .isActive(service.getIsActive())
                .categoryId(service.getCategory().getId())
                .categoryName(service.getCategory().getName())
                .createdAt(service.getCreatedAt())
                .updatedAt(service.getUpdatedAt())
                .build();
    }
}
