package com.taskhub.service.impl;

import com.taskhub.dto.request.ReviewCreateRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.ReviewResponse;
import com.taskhub.entity.Order;
import com.taskhub.entity.Review;
import com.taskhub.entity.User;
import com.taskhub.entity.WorkerProfile;
import com.taskhub.entity.enums.OrderStatus;
import com.taskhub.exception.DuplicateResourceException;
import com.taskhub.exception.InvalidOrderStatusException;
import com.taskhub.exception.ResourceNotFoundException;
import com.taskhub.repository.OrderRepository;
import com.taskhub.repository.ReviewRepository;
import com.taskhub.repository.UserRepository;
import com.taskhub.repository.WorkerProfileRepository;
import com.taskhub.service.ReviewService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReviewServiceImpl implements ReviewService {

    private final ReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final WorkerProfileRepository workerProfileRepository;

    @Override
    @Transactional
    public ReviewResponse createReview(String customerEmail, ReviewCreateRequest request) {
        User customer = userRepository.findByEmail(customerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerEmail));

        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + request.getOrderId()));

        // 1. Ownership check: Only the customer who placed the order can review it
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new AccessDeniedException("You can only review orders that you placed");
        }

        // 2. Lifecycle check: Reviews are only allowed after order is COMPLETED
        if (order.getStatus() != OrderStatus.COMPLETED) {
            throw new InvalidOrderStatusException("Reviews can only be submitted for COMPLETED orders. Current status: " + order.getStatus());
        }

        // 3. Worker check
        if (order.getWorker() == null) {
            throw new IllegalStateException("Order has no assigned worker to review");
        }

        // 4. Duplicate review check: One review per order
        if (reviewRepository.existsByOrderId(order.getId())) {
            throw new DuplicateResourceException("You have already reviewed order '" + order.getOrderNumber() + "'");
        }

        Review review = Review.builder()
                .order(order)
                .customer(customer)
                .worker(order.getWorker())
                .rating(request.getRating())
                .comment(request.getComment().trim())
                .build();

        Review savedReview = reviewRepository.save(review);

        // 5. Update worker reputation (recalculate average rating and review count)
        updateWorkerReputation(order.getWorker().getId());

        return mapToResponse(savedReview);
    }

    @Override
    public PageResponse<ReviewResponse> getReviewsForWorker(Long workerProfileId, int page, int size) {
        if (!workerProfileRepository.existsById(workerProfileId)) {
            throw new ResourceNotFoundException("Worker profile not found with id: " + workerProfileId);
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Review> reviewPage = reviewRepository.findByWorkerId(workerProfileId, pageable);

        return PageResponse.of(reviewPage.map(this::mapToResponse));
    }

    @Override
    public ReviewResponse getReviewByOrderId(Long orderId) {
        Review review = reviewRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("No review found for order id: " + orderId));

        return mapToResponse(review);
    }

    @Override
    @Transactional
    public void deleteReview(Long reviewId, String adminEmail) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found with id: " + reviewId));

        Long workerId = review.getWorker().getId();
        reviewRepository.delete(review);

        // Recalculate worker rating after review deletion
        updateWorkerReputation(workerId);
        log.info("Review #{} deleted by admin '{}'", reviewId, adminEmail);
    }

    private void updateWorkerReputation(Long workerId) {
        WorkerProfile worker = workerProfileRepository.findById(workerId)
                .orElseThrow(() -> new ResourceNotFoundException("Worker not found with id: " + workerId));

        Double rawAvg = reviewRepository.calculateAverageRatingForWorker(workerId);
        double avgRating = rawAvg != null ? Math.round(rawAvg * 10.0) / 10.0 : 0.0;
        Integer reviewCount = reviewRepository.countReviewsForWorker(workerId);

        worker.setAverageRating(avgRating);
        worker.setTotalReviews(reviewCount != null ? reviewCount : 0);
        workerProfileRepository.save(worker);

        log.info("Updated worker #{} reputation: avgRating={}, totalReviews={}", workerId, avgRating, reviewCount);
    }

    private ReviewResponse mapToResponse(Review review) {
        return ReviewResponse.builder()
                .id(review.getId())
                .orderId(review.getOrder().getId())
                .orderNumber(review.getOrder().getOrderNumber())
                .customerId(review.getCustomer().getId())
                .customerName(review.getCustomer().getFullName())
                .workerProfileId(review.getWorker().getId())
                .workerName(review.getWorker().getUser().getFullName())
                .serviceTitle(review.getOrder().getService().getTitle())
                .rating(review.getRating())
                .comment(review.getComment())
                .createdAt(review.getCreatedAt())
                .build();
    }
}
