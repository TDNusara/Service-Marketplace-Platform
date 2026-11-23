package com.taskhub.service;

import com.taskhub.dto.request.ReviewCreateRequest;
import com.taskhub.dto.response.PageResponse;
import com.taskhub.dto.response.ReviewResponse;

public interface ReviewService {

    ReviewResponse createReview(String customerEmail, ReviewCreateRequest request);

    PageResponse<ReviewResponse> getReviewsForWorker(Long workerProfileId, int page, int size);

    ReviewResponse getReviewByOrderId(Long orderId);

    void deleteReview(Long reviewId, String adminEmail);
}
