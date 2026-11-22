package com.taskhub.service;

import com.taskhub.dto.request.WorkerApprovalRequest;
import com.taskhub.dto.request.WorkerProfileUpdateRequest;
import com.taskhub.dto.request.WorkerServiceRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.WorkerProfileResponse;
import com.taskhub.dto.response.WorkerServiceResponse;
import com.taskhub.entity.enums.WorkerApprovalStatus;

import java.util.List;

public interface WorkerManagementService {

    // Worker operations (acting on own profile)
    WorkerProfileResponse getMyProfile(String userEmail);

    WorkerProfileResponse updateMyProfile(String userEmail, WorkerProfileUpdateRequest request);

    List<WorkerServiceResponse> getMyServices(String userEmail);

    WorkerServiceResponse addMyService(String userEmail, WorkerServiceRequest request);

    void removeMyService(String userEmail, Long serviceId);

    // Public / Customer operations
    PageResponse<WorkerProfileResponse> getApprovedWorkers(int page, int size, String sortBy, String sortDir);

    WorkerProfileResponse getWorkerById(Long id);

    List<WorkerServiceResponse> getWorkerServices(Long workerProfileId);

    // Admin operations
    PageResponse<WorkerProfileResponse> getAllWorkersForAdmin(WorkerApprovalStatus status, int page, int size, String sortBy, String sortDir);

    WorkerProfileResponse updateWorkerApproval(Long workerProfileId, WorkerApprovalRequest request);
}
