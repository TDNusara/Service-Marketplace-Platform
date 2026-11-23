import api from './api';
import { ApiResponse, PageResponse, Order, OrderDetails, OrderStatus } from '../types';

export const orderService = {
  async createOrder(data: { serviceId: number; requirements: string; preferredWorkerId?: number }) {
    const response = await api.post<ApiResponse<Order>>('/orders', data);
    return response.data;
  },

  async getMyOrdersAsCustomer(params?: { status?: OrderStatus; page?: number; size?: number }) {
    const response = await api.get<ApiResponse<PageResponse<Order>>>('/orders/my-orders', { params });
    return response.data;
  },

  async getMyOrdersAsWorker(params?: { status?: OrderStatus; page?: number; size?: number }) {
    const response = await api.get<ApiResponse<PageResponse<Order>>>('/orders/worker-orders', { params });
    return response.data;
  },

  async getOrderDetails(orderId: number) {
    const response = await api.get<ApiResponse<OrderDetails>>(`/orders/${orderId}`);
    return response.data;
  },

  async approveWork(orderId: number) {
    const response = await api.put<ApiResponse<Order>>(`/orders/${orderId}/approve`);
    return response.data;
  },

  async cancelOrder(orderId: number, reason?: string) {
    const response = await api.put<ApiResponse<Order>>(`/orders/${orderId}/cancel`, { reason });
    return response.data;
  },

  async acceptOrder(orderId: number) {
    const response = await api.put<ApiResponse<Order>>(`/orders/${orderId}/accept`);
    return response.data;
  },

  async rejectOrder(orderId: number, reason?: string) {
    const response = await api.put<ApiResponse<Order>>(`/orders/${orderId}/reject`, { reason });
    return response.data;
  },

  async startWork(orderId: number) {
    const response = await api.put<ApiResponse<Order>>(`/orders/${orderId}/start`);
    return response.data;
  },

  async submitWork(orderId: number, notes?: string) {
    const response = await api.put<ApiResponse<Order>>(`/orders/${orderId}/submit`, { reason: notes });
    return response.data;
  },

  // Admin Operations
  async getAllOrdersForAdmin(params?: { status?: OrderStatus; page?: number; size?: number }) {
    const response = await api.get<ApiResponse<PageResponse<Order>>>('/admin/orders', { params });
    return response.data;
  },

  async assignWorker(orderId: number, data: { workerProfileId: number; note?: string }) {
    const response = await api.put<ApiResponse<Order>>(`/admin/orders/${orderId}/assign`, data);
    return response.data;
  },
};
