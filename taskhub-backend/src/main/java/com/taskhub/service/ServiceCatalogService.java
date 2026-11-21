package com.taskhub.service;

import com.taskhub.dto.request.ServiceRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.ServiceResponse;

import java.math.BigDecimal;

public interface ServiceCatalogService {

    ServiceResponse createService(ServiceRequest request);

    PageResponse<ServiceResponse> getServices(
            String keyword,
            Long categoryId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean isActive,
            int page,
            int size,
            String sortBy,
            String sortDir
    );

    ServiceResponse getServiceById(Long id);

    ServiceResponse updateService(Long id, ServiceRequest request);

    void deleteService(Long id);
}
