package com.taskhub.service.impl;

import com.taskhub.dto.request.RevisionRequest;
import com.taskhub.dto.response.RevisionResponse;
import com.taskhub.entity.Order;
import com.taskhub.entity.OrderStatusHistory;
import com.taskhub.entity.Revision;
import com.taskhub.entity.User;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.entity.enums.RevisionStatus;
import com.taskhub.entity.enums.Role;
import com.taskhub.exception.InvalidOrderStatusException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.repository.OrderRepository;
import com.taskhub.repository.OrderStatusHistoryRepository;
import com.taskhub.repository.RevisionRepository;
import com.taskhub.repository.UserRepository;
import com.taskhub.service.RevisionService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RevisionServiceImpl implements RevisionService {

    private final RevisionRepository revisionRepository;
    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository statusHistoryRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public RevisionResponse requestRevision(Long orderId, RevisionRequest request, String customerEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new AccessDeniedException("Only the ordering customer can request revisions for this order");
        }

        // Revisions can only be requested when work is SUBMITTED
        if (order.getStatus() != OrderStatus.SUBMITTED) {
            throw new InvalidOrderStatusException("Cannot request revision when order status is " + order.getStatus() + ". Must be SUBMITTED.");
        }

        // Transition order status to REVISION_REQUESTED
        order.setStatus(OrderStatus.REVISION_REQUESTED);
        orderRepository.save(order);

        int nextRevisionNumber = revisionRepository.countByOrderId(orderId) + 1;

        Revision revision = Revision.builder()
                .order(order)
                .revisionNumber(nextRevisionNumber)
                .reason(request.getReason().trim())
                .requestedBy(customer)
                .status(RevisionStatus.PENDING)
                .build();

        Revision saved = revisionRepository.save(revision);

        // Record in order status history
        OrderStatusHistory history = OrderStatusHistory.builder()
                .order(order)
                .fromStatus(OrderStatus.SUBMITTED)
                .toStatus(OrderStatus.REVISION_REQUESTED)
                .changedBy(customer)
                .comment("Revision #" + nextRevisionNumber + " requested: " + request.getReason().trim())
                .timestamp(LocalDateTime.now())
                .build();
        statusHistoryRepository.save(history);

        return mapToResponse(saved);
    }

    @Override
    public List<RevisionResponse> getRevisions(Long orderId, String userEmail) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        boolean isCustomer = order.getCustomer().getId().equals(user.getId());
        boolean isWorker = order.getWorker() != null && order.getWorker().getUser().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isCustomer && !isWorker && !isAdmin) {
            throw new AccessDeniedException("You are not authorized to view revisions for this order");
        }

        List<Revision> revisions = revisionRepository.findByOrderIdOrderByRevisionNumberAsc(orderId);
        return revisions.stream().map(this::mapToResponse).toList();
    }

    private RevisionResponse mapToResponse(Revision revision) {
        return RevisionResponse.builder()
                .id(revision.getId())
                .orderId(revision.getOrder().getId())
                .revisionNumber(revision.getRevisionNumber())
                .reason(revision.getReason())
                .requestedByUserId(revision.getRequestedBy().getId())
                .requestedByName(revision.getRequestedBy().getFullName())
                .status(revision.getStatus())
                .resolvedAt(revision.getResolvedAt())
                .createdAt(revision.getCreatedAt())
                .build();
    }
}
