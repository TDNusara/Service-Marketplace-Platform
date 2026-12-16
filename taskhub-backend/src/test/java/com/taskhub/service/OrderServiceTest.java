package com.taskhub.service;

import com.taskhub.dto.request.OrderCreateRequest;
import com.taskhub.dto.response.OrderResponse;
import com.taskhub.entity.*;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.entity.enums.Role;
import com.taskhub.exception.InvalidOrderStatusException;
import com.taskhub.repository.*;
import com.taskhub.service.impl.OrderServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderStatusHistoryRepository statusHistoryRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ServiceRepository serviceRepository;

    @Mock
    private WorkerProfileRepository workerProfileRepository;

    @Mock
    private WorkerServiceRepository workerServiceRepository;

    @Mock
    private RevisionRepository revisionRepository;

    @InjectMocks
    private OrderServiceImpl orderService;

    private User customer;
    private com.taskhub.entity.Service service;
    private Order order;

    @BeforeEach
    void setUp() {
        customer = User.builder()
                .id(1L)
                .fullName("Alice Customer")
                .email("alice@example.com")
                .role(Role.CUSTOMER)
                .build();

        Category category = Category.builder().id(1L).name("Design").build();

        service = com.taskhub.entity.Service.builder()
                .id(1L)
                .title("Logo Design")
                .category(category)
                .basePrice(new BigDecimal("49.99"))
                .deliveryTimeDays(3)
                .isActive(true)
                .build();

        order = Order.builder()
                .id(10L)
                .orderNumber("ORD-TEST-001")
                .customer(customer)
                .service(service)
                .requirements("Clean vector logo")
                .price(new BigDecimal("49.99"))
                .status(OrderStatus.SUBMITTED)
                .build();
    }

    @Test
    @DisplayName("Should successfully create order in PENDING status")
    void createOrder_success() {
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(customer));
        when(serviceRepository.findById(1L)).thenReturn(Optional.of(service));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
            Order o = invocation.getArgument(0);
            o.setId(10L);
            return o;
        });

        OrderCreateRequest request = OrderCreateRequest.builder()
                .serviceId(1L)
                .requirements("I need a modern minimalist logo")
                .build();

        OrderResponse response = orderService.createOrder("alice@example.com", request);

        assertNotNull(response);
        assertEquals(OrderStatus.PENDING, response.getStatus());
        assertEquals(new BigDecimal("49.99"), response.getPrice());
        verify(orderRepository, times(1)).save(any(Order.class));
        verify(statusHistoryRepository, times(1)).save(any(OrderStatusHistory.class));
    }

    @Test
    @DisplayName("Should approve work and transition SUBMITTED order to COMPLETED")
    void approveWork_success() {
        User workerUser = User.builder()
                .id(20L)
                .fullName("David Worker")
                .email("david@example.com")
                .role(Role.WORKER)
                .build();

        WorkerProfile worker = WorkerProfile.builder()
                .id(2L)
                .user(workerUser)
                .totalCompletedOrders(5)
                .build();
        order.setWorker(worker);

        when(orderRepository.findById(10L)).thenReturn(Optional.of(order));
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(customer));
        when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

        OrderResponse response = orderService.approveWork(10L, "alice@example.com");

        assertEquals(OrderStatus.COMPLETED, response.getStatus());
        assertEquals(6, worker.getTotalCompletedOrders());
        verify(workerProfileRepository, times(1)).save(worker);
    }
}
