import api from './api';
import { ApiResponse, PageResponse, PayHereCheckoutInit, Payment, PaymentStatus, PaymentMethod } from '../types';

export const paymentService = {
  async checkout(data: {
    orderId: number;
    paymentMethod: PaymentMethod;
    cardNumber?: string;
    cardHolderName?: string;
    expiryMonth?: number;
    expiryYear?: number;
    cvv?: string;
  }) {
    const response = await api.post<ApiResponse<Payment>>('/payments/checkout', data);
    return response.data;
  },

  async getMyPayments(params?: { page?: number; size?: number }) {
    const response = await api.get<ApiResponse<PageResponse<Payment>>>('/payments/my-payments', { params });
    return response.data;
  },

  async initPayHere(orderId: number) {
    const response = await api.post<ApiResponse<PayHereCheckoutInit>>(`/payments/payhere/init/${orderId}`);
    return response.data;
  },

  async confirmPayHereSandbox(orderId: number) {
    const response = await api.post<ApiResponse<Payment>>(`/payments/payhere/confirm/${orderId}`);
    return response.data;
  },

  async getPaymentByOrderId(orderId: number) {
    const response = await api.get<ApiResponse<Payment>>(`/payments/order/${orderId}`);
    return response.data;
  },

  // Admin Payment operations
  async getAllPaymentsForAdmin(params?: { status?: PaymentStatus; page?: number; size?: number }) {
    const response = await api.get<ApiResponse<PageResponse<Payment>>>('/admin/payments', { params });
    return response.data;
  },

  async refundPayment(paymentId: number, reason: string) {
    const response = await api.post<ApiResponse<Payment>>(`/admin/payments/${paymentId}/refund`, { reason });
    return response.data;
  },
};
