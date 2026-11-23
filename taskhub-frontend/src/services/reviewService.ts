import api from './api';
import { ApiResponse, PageResponse, Review } from '../types';

export const reviewService = {
  async createReview(data: { orderId: number; rating: number; comment: string }) {
    const response = await api.post<ApiResponse<Review>>('/reviews', data);
    return response.data;
  },

  async getReviewsForWorker(workerId: number, params?: { page?: number; size?: number }) {
    const response = await api.get<ApiResponse<PageResponse<Review>>>(`/reviews/worker/${workerId}`, { params });
    return response.data;
  },

  async getReviewByOrderId(orderId: number) {
    const response = await api.get<ApiResponse<Review>>(`/reviews/order/${orderId}`);
    return response.data;
  },

  async deleteReview(reviewId: number) {
    const response = await api.delete<ApiResponse<null>>(`/admin/reviews/${reviewId}`);
    return response.data;
  },
};
