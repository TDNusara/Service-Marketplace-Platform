package com.taskhub.service.impl;

import com.taskhub.dto.request.WorkerApprovalRequest;
import com.taskhub.dto.request.WorkerProfileUpdateRequest;
import com.taskhub.dto.request.WorkerServiceRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.WorkerProfileResponse;
import com.taskhub.dto.response.WorkerServiceResponse;
import com.taskhub.entity.WorkerProfile;
import com.taskhub.entity.WorkerService;
import com.taskhub.entity.enums.WorkerApprovalStatus;
import com.taskhub.exception.DuplicateResourceException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.repository.ServiceRepository;
import com.taskhub.repository.WorkerProfileRepository;
import com.taskhub.repository.WorkerServiceRepository;
import com.taskhub.service.WorkerManagementService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class WorkerManagementServiceImpl implements WorkerManagementService {

    private final WorkerProfileRepository workerProfileRepository;
    private final WorkerServiceRepository workerServiceRepository;
    private final ServiceRepository serviceRepository;

    @Override
    public WorkerProfileResponse getMyProfile(String userEmail) {
        WorkerProfile profile = findProfileByEmailOrThrow(userEmail);
        return mapToProfileResponse(profile);
    }

    @Override
    @Transactional
    public WorkerProfileResponse updateMyProfile(String userEmail, WorkerProfileUpdateRequest request) {
        WorkerProfile profile = findProfileByEmailOrThrow(userEmail);

        if (request.getBio() != null) profile.setBio(request.getBio());
        if (request.getProfileImageUrl() != null) profile.setProfileImageUrl(request.getProfileImageUrl());
        if (request.getSkills() != null) profile.setSkills(request.getSkills());
        if (request.getExperienceYears() != null) profile.setExperienceYears(request.getExperienceYears());
        if (request.getQualifications() != null) profile.setQualifications(request.getQualifications());
        if (request.getIsAvailable() != null) profile.setIsAvailable(request.getIsAvailable());

        WorkerProfile updated = workerProfileRepository.save(profile);
        return mapToProfileResponse(updated);
    }

    @Override
    public List<WorkerServiceResponse> getMyServices(String userEmail) {
        WorkerProfile profile = findProfileByEmailOrThrow(userEmail);
        List<WorkerService> services = workerServiceRepository.findByWorkerProfileId(profile.getId());
        return services.stream().map(this::mapToWorkerServiceResponse).toList();
    }

    @Override
    @Transactional
    public WorkerServiceResponse addMyService(String userEmail, WorkerServiceRequest request) {
        WorkerProfile profile = findProfileByEmailOrThrow(userEmail);

        // Security / Business rule: Worker must be approved before adding services
        if (profile.getApprovalStatus() != WorkerApprovalStatus.APPROVED) {
            throw new IllegalStateException("Your worker profile is not approved yet. Current status: " + profile.getApprovalStatus());
        }

        com.taskhub.entity.Service service = serviceRepository.findById(request.getServiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Service not found with id: " + request.getServiceId()));

        if (workerServiceRepository.existsByWorkerProfileIdAndServiceId(profile.getId(), service.getId())) {
            throw new DuplicateResourceException("You have already added the service: '" + service.getTitle() + "'");
        }

        WorkerService workerService = WorkerService.builder()
                .workerProfile(profile)
                .service(service)
                .customPrice(request.getCustomPrice())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        WorkerService saved = workerServiceRepository.save(workerService);
        return mapToWorkerServiceResponse(saved);
    }

    @Override
    @Transactional
    public void removeMyService(String userEmail, Long serviceId) {
        WorkerProfile profile = findProfileByEmailOrThrow(userEmail);

        WorkerService workerService = workerServiceRepository.findByWorkerProfileIdAndServiceId(profile.getId(), serviceId)
                .orElseThrow(() -> new ResourceNotFoundException("Service offering not found for service id: " + serviceId));

        workerServiceRepository.delete(workerService);
    }

    @Override
    public PageResponse<WorkerProfileResponse> getApprovedWorkers(int page, int size, String sortBy, String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        Page<WorkerProfile> profilePage = workerProfileRepository.findByApprovalStatusAndIsAvailableTrue(
                WorkerApprovalStatus.APPROVED, pageable
        );
        Page<WorkerProfileResponse> responsePage = profilePage.map(this::mapToProfileResponse);
        return PageResponse.of(responsePage);
    }

    @Override
    public WorkerProfileResponse getWorkerById(Long id) {
        WorkerProfile profile = workerProfileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Worker profile not found with id: " + id));

        return mapToProfileResponse(profile);
    }

    @Override
    public List<WorkerServiceResponse> getWorkerServices(Long workerProfileId) {
        List<WorkerService> services = workerServiceRepository.findByWorkerProfileId(workerProfileId);
        return services.stream()
                .filter(ws -> Boolean.TRUE.equals(ws.getIsActive()))
                .map(this::mapToWorkerServiceResponse)
                .toList();
    }

    @Override
    public PageResponse<WorkerProfileResponse> getAllWorkersForAdmin(WorkerApprovalStatus status, int page, int size, String sortBy, String sortDir) {
        Sort sort = sortDir.equalsIgnoreCase("asc") ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);

        Page<WorkerProfile> profilePage;
        if (status != null) {
            profilePage = workerProfileRepository.findByApprovalStatus(status, pageable);
        } else {
            profilePage = workerProfileRepository.findAll(pageable);
        }

        return PageResponse.of(profilePage.map(this::mapToProfileResponse));
    }

    @Override
    @Transactional
    public WorkerProfileResponse updateWorkerApproval(Long workerProfileId, WorkerApprovalRequest request) {
        WorkerProfile profile = workerProfileRepository.findById(workerProfileId)
                .orElseThrow(() -> new ResourceNotFoundException("Worker profile not found with id: " + workerProfileId));

        profile.setApprovalStatus(request.getStatus());
        if (request.getStatus() == WorkerApprovalStatus.REJECTED) {
            profile.setRejectionReason(request.getRejectionReason());
        } else {
            profile.setRejectionReason(null);
        }

        WorkerProfile saved = workerProfileRepository.save(profile);
        return mapToProfileResponse(saved);
    }

    private WorkerProfile findProfileByEmailOrThrow(String email) {
        return workerProfileRepository.findByUserEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("No worker profile associated with user: " + email));
    }

    private WorkerProfileResponse mapToProfileResponse(WorkerProfile profile) {
        return WorkerProfileResponse.builder()
                .id(profile.getId())
                .userId(profile.getUser().getId())
                .fullName(profile.getUser().getFullName())
                .email(profile.getUser().getEmail())
                .phoneNumber(profile.getUser().getPhoneNumber())
                .bio(profile.getBio())
                .profileImageUrl(profile.getProfileImageUrl())
                .skills(profile.getSkills())
                .experienceYears(profile.getExperienceYears())
                .qualifications(profile.getQualifications())
                .approvalStatus(profile.getApprovalStatus())
                .rejectionReason(profile.getRejectionReason())
                .isAvailable(profile.getIsAvailable())
                .averageRating(profile.getAverageRating())
                .totalReviews(profile.getTotalReviews())
                .totalCompletedOrders(profile.getTotalCompletedOrders())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())
                .build();
    }

    private WorkerServiceResponse mapToWorkerServiceResponse(WorkerService ws) {
        BigDecimal effectivePrice = ws.getCustomPrice() != null ? ws.getCustomPrice() : ws.getService().getBasePrice();

        return WorkerServiceResponse.builder()
                .id(ws.getId())
                .serviceId(ws.getService().getId())
                .serviceTitle(ws.getService().getTitle())
                .categoryName(ws.getService().getCategory().getName())
                .basePrice(ws.getService().getBasePrice())
                .customPrice(ws.getCustomPrice())
                .effectivePrice(effectivePrice)
                .deliveryTimeDays(ws.getService().getDeliveryTimeDays())
                .isActive(ws.getIsActive())
                .createdAt(ws.getCreatedAt())
                .build();
    }
}
