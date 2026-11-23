package com.taskhub.service.impl;

import com.taskhub.dto.response.OrderFileResponse;
import com.taskhub.entity.Order;
import com.taskhub.entity.OrderFile;
import com.taskhub.entity.User;
import com.taskhub.entity.enums.FileCategory;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.entity.enums.Role;
import com.taskhub.exception.FileStorageException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.repository.OrderFileRepository;
import com.taskhub.repository.OrderRepository;
import com.taskhub.repository.UserRepository;
import com.taskhub.service.OrderFileService;
import com.taskhub.service.StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderFileServiceImpl implements OrderFileService {

    private final OrderFileRepository orderFileRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final StorageService storageService;

    @Override
    @Transactional
    public List<OrderFileResponse> uploadFiles(Long orderId, List<MultipartFile> files, FileCategory category, String userEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        // Security & Permission check based on category
        boolean isCustomer = order.getCustomer().getId().equals(user.getId());
        boolean isWorker = order.getWorker() != null && order.getWorker().getUser().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (category == FileCategory.REQUIREMENT) {
            if (!isCustomer && !isAdmin) {
                throw new AccessDeniedException("Only the ordering customer can upload requirement files");
            }
            if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELLED) {
                throw new IllegalStateException("Cannot upload requirement files to a closed order");
            }
        } else if (category == FileCategory.DELIVERABLE) {
            if (!isWorker && !isAdmin) {
                throw new AccessDeniedException("Only the assigned worker can upload deliverables");
            }
            if (order.getStatus() != OrderStatus.IN_PROGRESS && order.getStatus() != OrderStatus.REVISION_REQUESTED) {
                throw new IllegalStateException("Deliverables can only be uploaded when order is IN_PROGRESS or REVISION_REQUESTED. Current status: " + order.getStatus());
            }
        }

        if (files == null || files.isEmpty()) {
            throw new FileStorageException("No files provided for upload");
        }

        List<OrderFileResponse> responses = new ArrayList<>();
        String subDir = "orders/" + orderId;

        for (MultipartFile file : files) {
            if (file.isEmpty()) continue;

            String storedFileName = storageService.storeFile(file, subDir);

            OrderFile orderFile = OrderFile.builder()
                    .order(order)
                    .uploadedBy(user)
                    .originalFileName(file.getOriginalFilename())
                    .storedFileName(storedFileName)
                    .fileType(file.getContentType())
                    .fileSize(file.getSize())
                    .fileCategory(category)
                    .build();

            OrderFile saved = orderFileRepository.save(orderFile);
            responses.add(mapToResponse(saved));
        }

        return responses;
    }

    @Override
    public Resource loadFileForDownload(Long fileId, String userEmail) {
        OrderFile orderFile = getFileMetadata(fileId, userEmail);
        String subDir = "orders/" + orderFile.getOrder().getId();
        return storageService.loadFileAsResource(orderFile.getStoredFileName(), subDir);
    }

    @Override
    public OrderFile getFileMetadata(Long fileId, String userEmail) {
        OrderFile orderFile = orderFileRepository.findById(fileId)
                .orElseThrow(() -> new ResourceNotFoundException("File not found with id: " + fileId));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        Order order = orderFile.getOrder();
        boolean isCustomer = order.getCustomer().getId().equals(user.getId());
        boolean isWorker = order.getWorker() != null && order.getWorker().getUser().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isCustomer && !isWorker && !isAdmin) {
            throw new AccessDeniedException("You are not authorized to access files for this order");
        }

        return orderFile;
    }

    @Override
    public List<OrderFileResponse> getOrderFiles(Long orderId, String userEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        boolean isCustomer = order.getCustomer().getId().equals(user.getId());
        boolean isWorker = order.getWorker() != null && order.getWorker().getUser().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isCustomer && !isWorker && !isAdmin) {
            throw new AccessDeniedException("You are not authorized to view files for this order");
        }

        List<OrderFile> files = orderFileRepository.findByOrderId(orderId);
        return files.stream().map(this::mapToResponse).toList();
    }

    private OrderFileResponse mapToResponse(OrderFile file) {
        return OrderFileResponse.builder()
                .id(file.getId())
                .orderId(file.getOrder().getId())
                .originalFileName(file.getOriginalFileName())
                .fileType(file.getFileType())
                .fileSize(file.getFileSize())
                .fileCategory(file.getFileCategory())
                .uploadedByUserId(file.getUploadedBy().getId())
                .uploadedByName(file.getUploadedBy().getFullName())
                .downloadUrl("/api/orders/files/" + file.getId() + "/download")
                .createdAt(file.getCreatedAt())
                .build();
    }
}
