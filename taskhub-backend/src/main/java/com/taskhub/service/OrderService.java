package com.taskhub.service;

import com.taskhub.dto.request.OrderAssignRequest;
import com.taskhub.dto.request.OrderCreateRequest;
import com.taskhub.dto.response.OrderDetailsResponse;
import com.taskhub.dto.response.OrderResponse;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.entity.enums.OrderStatus;

public interface OrderService {

    // Customer operations
    OrderResponse createOrder(String customerEmail, OrderCreateRequest request);

    PageResponse<OrderResponse> getMyOrdersAsCustomer(String customerEmail, OrderStatus status, int page, int size);

    OrderResponse approveWork(Long orderId, String customerEmail);

    // Worker operations
    PageResponse<OrderResponse> getMyOrdersAsWorker(String workerEmail, OrderStatus status, int page, int size);

    OrderResponse acceptOrder(Long orderId, String workerEmail);

    OrderResponse rejectOrder(Long orderId, String reason, String workerEmail);

    OrderResponse startWork(Long orderId, String workerEmail);

    OrderResponse submitWork(Long orderId, String notes, String workerEmail);

    // Shared / Admin operations
    OrderDetailsResponse getOrderDetails(Long orderId, String userEmail);

    OrderResponse cancelOrder(Long orderId, String reason, String userEmail);

    PageResponse<OrderResponse> getAllOrdersForAdmin(OrderStatus status, int page, int size);

    OrderResponse assignWorker(Long orderId, OrderAssignRequest request, String adminEmail);
}
