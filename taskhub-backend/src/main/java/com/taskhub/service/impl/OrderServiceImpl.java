package com.taskhub.service.impl;

import com.taskhub.dto.request.OrderAssignRequest;
import com.taskhub.dto.request.OrderCreateRequest;
import com.taskhub.dto.response.OrderDetailsResponse;
import com.taskhub.dto.response.OrderResponse;
import com.taskhub.dto.response.OrderStatusHistoryResponse;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.entity.*;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.entity.enums.Role;
import com.taskhub.entity.enums.WorkerApprovalStatus;
import com.taskhub.exception.InvalidOrderStatusException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.repository.*;
import com.taskhub.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository statusHistoryRepository;
    private final UserRepository userRepository;
    private final ServiceRepository serviceRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final WorkerServiceRepository workerServiceRepository;
    private final RevisionRepository revisionRepository;

    @Override
    @Transactional
    public OrderResponse createOrder(String customerEmail, OrderCreateRequest request) {
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        com.taskhub.entity.Service service = serviceRepository.findById(request.getServiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Service not found with id: " + request.getServiceId()));

        if (!Boolean.TRUE.equals(service.getIsActive())) {
            throw new IllegalArgumentException("Cannot place order for an inactive service");
        }

        WorkerProfile assignedWorker = null;
        BigDecimal orderPrice = service.getBasePrice();
        OrderStatus initialStatus = OrderStatus.PENDING;

        // If customer selected a preferred worker
        if (request.getPreferredWorkerId() != null) {
            assignedWorker = workerProfileRepository.findById(request.getPreferredWorkerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Worker not found with id: " + request.getPreferredWorkerId()));

            if (assignedWorker.getApprovalStatus() != WorkerApprovalStatus.APPROVED || !Boolean.TRUE.equals(assignedWorker.getIsAvailable())) {
                throw new IllegalArgumentException("Selected worker is currently unavailable or unapproved");
            }

            Optional<WorkerService> workerServiceOpt = workerServiceRepository.findByWorkerProfileIdAndServiceId(
                    assignedWorker.getId(), service.getId()
            );

            if (workerServiceOpt.isPresent() && workerServiceOpt.get().getCustomPrice() != null) {
                orderPrice = workerServiceOpt.get().getCustomPrice();
            }

            initialStatus = OrderStatus.ASSIGNED;
        }

        LocalDateTime estimatedDelivery = LocalDateTime.now().plusDays(service.getDeliveryTimeDays());

        Order order = Order.builder()
                .orderNumber(generateOrderNumber())
                .customer(customer)
                .worker(assignedWorker)
                .service(service)
                .requirements(request.getRequirements().trim())
                .price(orderPrice)
                .status(initialStatus)
                .estimatedDeliveryDate(estimatedDelivery)
                .build();

        Order savedOrder = orderRepository.save(order);

        // Record initial status in history
        recordStatusHistory(savedOrder, null, initialStatus, customer, "Order created by customer");

        return mapToOrderResponse(savedOrder);
    }

    @Override
    public PageResponse<OrderResponse> getMyOrdersAsCustomer(String customerEmail, OrderStatus status, int page, int size) {
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Order> orderPage = (status != null)
                ? orderRepository.findByCustomerIdAndStatus(customer.getId(), status, pageable)
                : orderRepository.findByCustomerId(customer.getId(), pageable);

        return PageResponse.of(orderPage.map(this::mapToOrderResponse));
    }

    @Override
    public PageResponse<OrderResponse> getMyOrdersAsWorker(String workerEmail, OrderStatus status, int page, int size) {
        WorkerProfile worker = workerProfileRepository.findByUserEmail(workerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Worker profile not found for email: " + workerEmail));

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Order> orderPage = (status != null)
                ? orderRepository.findByWorkerIdAndStatus(worker.getId(), status, pageable)
                : orderRepository.findByWorkerId(worker.getId(), pageable);

        return PageResponse.of(orderPage.map(this::mapToOrderResponse));
    }

    @Override
    public OrderDetailsResponse getOrderDetails(Long orderId, String userEmail) {
        Order order = findOrderOrThrow(orderId);
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        // Access check: Customer, Assigned Worker, or Admin
        boolean isCustomer = order.getCustomer().getId().equals(user.getId());
        boolean isWorker = order.getWorker() != null && order.getWorker().getUser().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isCustomer && !isWorker && !isAdmin) {
            throw new AccessDeniedException("You are not authorized to view this order");
        }

        List<OrderStatusHistory> history = statusHistoryRepository.findByOrderIdOrderByTimestampAsc(orderId);
        List<OrderStatusHistoryResponse> historyResponses = history.stream()
                .map(this::mapToHistoryResponse)
                .toList();

        return OrderDetailsResponse.builder()
                .order(mapToOrderResponse(order))
                .statusHistory(historyResponses)
                .build();
    }

    @Override
    @Transactional
    public OrderResponse assignWorker(Long orderId, OrderAssignRequest request, String adminEmail) {
        Order order = findOrderOrThrow(orderId);
        User admin = userRepository.findByEmail(adminEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found: " + adminEmail));

        WorkerProfile worker = workerProfileRepository.findById(request.getWorkerProfileId())
                .orElseThrow(() -> new ResourceNotFoundException("Worker not found with id: " + request.getWorkerProfileId()));

        if (worker.getApprovalStatus() != WorkerApprovalStatus.APPROVED || !Boolean.TRUE.equals(worker.getIsAvailable())) {
            throw new IllegalArgumentException("Cannot assign worker: worker is unapproved or currently unavailable");
        }

        transitionStatus(order, OrderStatus.ASSIGNED, admin,
                request.getNote() != null ? request.getNote() : "Assigned to worker: " + worker.getUser().getFullName());

        order.setWorker(worker);
        Order updated = orderRepository.save(order);
        return mapToOrderResponse(updated);
    }

    @Override
    @Transactional
    public OrderResponse acceptOrder(Long orderId, String workerEmail) {
        Order order = findOrderOrThrow(orderId);
        WorkerProfile worker = verifyAssignedWorker(order, workerEmail);

        transitionStatus(order, OrderStatus.ACCEPTED, worker.getUser(), "Worker accepted the assignment");

        Order updated = orderRepository.save(order);
        return mapToOrderResponse(updated);
    }

    @Override
    @Transactional
    public OrderResponse rejectOrder(Long orderId, String reason, String workerEmail) {
        Order order = findOrderOrThrow(orderId);
        WorkerProfile worker = verifyAssignedWorker(order, workerEmail);

        String rejectionReason = (reason != null && !reason.isBlank()) ? reason : "Worker declined assignment";

        // Transition back to PENDING so Admin can reassign
        transitionStatus(order, OrderStatus.PENDING, worker.getUser(), "Worker rejected: " + rejectionReason);
        order.setWorker(null);

        Order updated = orderRepository.save(order);
        return mapToOrderResponse(updated);
    }

    @Override
    @Transactional
    public OrderResponse startWork(Long orderId, String workerEmail) {
        Order order = findOrderOrThrow(orderId);
        WorkerProfile worker = verifyAssignedWorker(order, workerEmail);

        transitionStatus(order, OrderStatus.IN_PROGRESS, worker.getUser(), "Worker started working on order");

        Order updated = orderRepository.save(order);
        return mapToOrderResponse(updated);
    }

    @Override
    @Transactional
    public OrderResponse submitWork(Long orderId, String notes, String workerEmail) {
        Order order = findOrderOrThrow(orderId);
        WorkerProfile worker = verifyAssignedWorker(order, workerEmail);

        transitionStatus(order, OrderStatus.SUBMITTED, worker.getUser(), "Worker submitted completed work");
        order.setSubmissionNotes(notes);

        // If this submission resolves a pending revision request, mark it resolved
        revisionRepository.findTopByOrderIdAndStatusOrderByRevisionNumberDesc(orderId, com.taskhub.entity.enums.RevisionStatus.PENDING)
                .ifPresent(rev -> {
                    rev.setStatus(com.taskhub.entity.enums.RevisionStatus.RESOLVED);
                    rev.setResolvedAt(LocalDateTime.now());
                    revisionRepository.save(rev);
                });

        Order updated = orderRepository.save(order);
        return mapToOrderResponse(updated);
    }

    @Override
    @Transactional
    public OrderResponse approveWork(Long orderId, String customerEmail) {
        Order order = findOrderOrThrow(orderId);
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new AccessDeniedException("Only the ordering customer can approve this order");
        }

        transitionStatus(order, OrderStatus.COMPLETED, customer, "Customer approved completed work");
        order.setCompletedAt(LocalDateTime.now());

        // Increment worker completed order counter
        if (order.getWorker() != null) {
            WorkerProfile worker = order.getWorker();
            worker.setTotalCompletedOrders(worker.getTotalCompletedOrders() + 1);
            workerProfileRepository.save(worker);
        }

        Order updated = orderRepository.save(order);
        return mapToOrderResponse(updated);
    }

    @Override
    @Transactional
    public OrderResponse cancelOrder(Long orderId, String reason, String userEmail) {
        Order order = findOrderOrThrow(orderId);
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userEmail));

        boolean isAdmin = user.getRole() == Role.ADMIN;
        boolean isCustomer = order.getCustomer().getId().equals(user.getId());

        if (!isAdmin && !isCustomer) {
            throw new AccessDeniedException("You are not authorized to cancel this order");
        }

        // Customers can only cancel in PENDING or ASSIGNED (before worker has accepted or started)
        if (isCustomer && order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.ASSIGNED) {
            throw new InvalidOrderStatusException("Customers can only cancel orders before work has started. Current status: " + order.getStatus());
        }

        String cancelMsg = (reason != null && !reason.isBlank()) ? reason : "Order cancelled by " + user.getRole().name();
        transitionStatus(order, OrderStatus.CANCELLED, user, cancelMsg);
        order.setCancellationReason(cancelMsg);

        Order updated = orderRepository.save(order);
        return mapToOrderResponse(updated);
    }

    @Override
    public PageResponse<OrderResponse> getAllOrdersForAdmin(OrderStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Order> orderPage = (status != null)
                ? orderRepository.findByStatus(status, pageable)
                : orderRepository.findAll(pageable);

        return PageResponse.of(orderPage.map(this::mapToOrderResponse));
    }

    // ==========================================
    // Internal Helper Methods
    // ==========================================

    private void transitionStatus(Order order, OrderStatus newStatus, User changedBy, String comment) {
        if (!order.getStatus().canTransitionTo(newStatus)) {
            throw new InvalidOrderStatusException(
                    "Invalid order status transition from '" + order.getStatus() + "' to '" + newStatus + "'"
            );
        }

        OrderStatus oldStatus = order.getStatus();
        order.setStatus(newStatus);
        recordStatusHistory(order, oldStatus, newStatus, changedBy, comment);
    }

    private void recordStatusHistory(Order order, OrderStatus from, OrderStatus to, User changedBy, String comment) {
        OrderStatusHistory history = OrderStatusHistory.builder()
                .order(order)
                .fromStatus(from)
                .toStatus(to)
                .changedBy(changedBy)
                .comment(comment)
                .timestamp(LocalDateTime.now())
                .build();
        statusHistoryRepository.save(history);
    }

    private Order findOrderOrThrow(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));
    }

    private WorkerProfile verifyAssignedWorker(Order order, String workerEmail) {
        WorkerProfile worker = workerProfileRepository.findByUserEmail(workerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Worker profile not found for email: " + workerEmail));

        if (order.getWorker() == null || !order.getWorker().getId().equals(worker.getId())) {
            throw new AccessDeniedException("This order is not assigned to you");
        }
        return worker;
    }

    private String generateOrderNumber() {
        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
        String shortUuid = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        return "ORD-" + timestamp + "-" + shortUuid;
    }

    private OrderResponse mapToOrderResponse(Order order) {
        return OrderResponse.builder()
                .id(order.getId())
                .orderNumber(order.getOrderNumber())
                .customerId(order.getCustomer().getId())
                .customerName(order.getCustomer().getFullName())
                .customerEmail(order.getCustomer().getEmail())
                .workerProfileId(order.getWorker() != null ? order.getWorker().getId() : null)
                .workerName(order.getWorker() != null ? order.getWorker().getUser().getFullName() : null)
                .workerEmail(order.getWorker() != null ? order.getWorker().getUser().getEmail() : null)
                .serviceId(order.getService().getId())
                .serviceTitle(order.getService().getTitle())
                .categoryName(order.getService().getCategory().getName())
                .requirements(order.getRequirements())
                .price(order.getPrice())
                .status(order.getStatus())
                .estimatedDeliveryDate(order.getEstimatedDeliveryDate())
                .completedAt(order.getCompletedAt())
                .submissionNotes(order.getSubmissionNotes())
                .cancellationReason(order.getCancellationReason())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }

    private OrderStatusHistoryResponse mapToHistoryResponse(OrderStatusHistory history) {
        return OrderStatusHistoryResponse.builder()
                .id(history.getId())
                .fromStatus(history.getFromStatus())
                .toStatus(history.getToStatus())
                .changedByUserId(history.getChangedBy().getId())
                .changedByName(history.getChangedBy().getFullName())
                .changedByRole(history.getChangedBy().getRole().name())
                .comment(history.getComment())
                .timestamp(history.getTimestamp())
                .build();
    }
}
